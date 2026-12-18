import { asc, cosineDistance, eq, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { projectEmbeddings, projects } from "@/db/schema";
import {
  embedDocuments,
  embedQuery,
  isCloudflareAiConfigured,
} from "@/lib/ai/cloudflare";

export interface MarkdownChunk {
  chunkIndex: number;
  sectionTitle: string | null;
  content: string;
}

export interface VectorSearchHit {
  slug: string;
  title: string;
  kind: string;
  sectionTitle: string | null;
  content: string;
  similarity: number;
  liveUrl: string | null;
  githubUrl: string | null;
}

const MAX_CHUNK_CHARS = 560;
const CHUNK_OVERLAP_CHARS = 90;

function splitOversizedSection(
  sectionTitle: string | null,
  body: string,
): Omit<MarkdownChunk, "chunkIndex">[] {
  const cleaned = body.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];

  if (cleaned.length <= MAX_CHUNK_CHARS) {
    return [{ sectionTitle, content: cleaned }];
  }

  const chunks: Omit<MarkdownChunk, "chunkIndex">[] = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + MAX_CHUNK_CHARS, cleaned.length);
    if (end < cleaned.length) {
      const breakPoint = cleaned.lastIndexOf("\n", end);
      const spacePoint = cleaned.lastIndexOf(" ", end);
      if (breakPoint > start + 220) {
        end = breakPoint;
      } else if (spacePoint > start + 220) {
        end = spacePoint;
      }
    }

    const slice = cleaned.slice(start, end).trim();
    if (slice) {
      chunks.push({ sectionTitle, content: slice });
    }

    if (end >= cleaned.length) break;
    start = Math.max(end - CHUNK_OVERLAP_CHARS, start + 1);
  }

  return chunks;
}

export function chunkMarkdownForVectors(input: {
  title: string;
  tagline: string;
  summary: string;
  architecture: string;
  highlights: string[];
  stack: string[];
  readmeMarkdown?: string | null;
}): MarkdownChunk[] {
  const rawChunks: Omit<MarkdownChunk, "chunkIndex">[] = [];

  const overviewBlock = [
    `Project: ${input.title} — ${input.tagline}`,
    `Summary: ${input.summary}`,
    `Stack: ${input.stack.join(", ")}`,
    `Architecture: ${input.architecture}`,
    input.highlights.length > 0
      ? `Highlights:\n- ${input.highlights.join("\n- ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  rawChunks.push(...splitOversizedSection("Overview & Architecture", overviewBlock));

  if (input.readmeMarkdown?.trim()) {
    const normalized = input.readmeMarkdown.replace(/\r\n/g, "\n");
    const lines = normalized.split("\n");
    let currentTitle: string | null = "README";
    let buffer: string[] = [];

    const flush = () => {
      const text = buffer.join("\n").trim();
      if (text) {
        rawChunks.push(...splitOversizedSection(currentTitle, text));
      }
      buffer = [];
    };

    for (const line of lines) {
      const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
      if (headingMatch) {
        flush();
        currentTitle = headingMatch[1].trim();
      } else {
        buffer.push(line);
      }
    }
    flush();
  }

  return rawChunks.map((chunk, chunkIndex) => ({
    chunkIndex,
    sectionTitle: chunk.sectionTitle,
    content: chunk.content,
  }));
}

export async function upsertProjectEmbeddings(
  projectId: number,
  input: {
    title: string;
    tagline: string;
    summary: string;
    architecture: string;
    highlights: string[];
    stack: string[];
    readmeMarkdown?: string | null;
  },
): Promise<{ indexedChunks: number }> {
  if (!isDatabaseConfigured() || !isCloudflareAiConfigured()) {
    return { indexedChunks: 0 };
  }

  const chunks = chunkMarkdownForVectors(input);
  if (chunks.length === 0) {
    return { indexedChunks: 0 };
  }

  const textsToEmbed = chunks.map((chunk) =>
    chunk.sectionTitle
      ? `${input.title} — ${chunk.sectionTitle}\n${chunk.content}`
      : `${input.title}\n${chunk.content}`,
  );

  const embeddings = await embedDocuments(textsToEmbed);
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx
      .delete(projectEmbeddings)
      .where(eq(projectEmbeddings.projectId, projectId));

    await tx.insert(projectEmbeddings).values(
      chunks.map((chunk, idx) => ({
        projectId,
        chunkIndex: chunk.chunkIndex,
        sectionTitle: chunk.sectionTitle,
        content: chunk.content,
        embedding: embeddings[idx],
      })),
    );
  });

  return { indexedChunks: chunks.length };
}

export async function searchProjectEmbeddings(
  query: string,
  limit = 5,
): Promise<VectorSearchHit[]> {
  if (!isDatabaseConfigured() || !isCloudflareAiConfigured()) {
    return [];
  }

  const queryVector = await embedQuery(query);
  const db = getDb();
  const distance = cosineDistance(projectEmbeddings.embedding, queryVector);

  const rows = await db
    .select({
      slug: projects.slug,
      title: projects.title,
      kind: projects.kind,
      sectionTitle: projectEmbeddings.sectionTitle,
      content: projectEmbeddings.content,
      distance,
      similarity: sql<number>`1 - (${distance})`,
      liveUrl: projects.liveUrl,
      githubUrl: projects.githubUrl,
    })
    .from(projectEmbeddings)
    .innerJoin(projects, eq(projectEmbeddings.projectId, projects.id))
    .orderBy(asc(distance))
    .limit(Math.min(Math.max(limit, 1), 12));

  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    kind: row.kind,
    sectionTitle: row.sectionTitle,
    content: row.content,
    similarity: Number(row.similarity),
    liveUrl: row.liveUrl,
    githubUrl: row.kind === "production" ? null : row.githubUrl,
  }));
}
