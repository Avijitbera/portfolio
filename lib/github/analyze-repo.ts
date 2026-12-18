import { generateText } from "ai";
import { getCloudflareChatModel, isCloudflareAiConfigured } from "@/lib/ai/cloudflare";
import { chunkMarkdownForVectors } from "@/lib/ai/vector-index";
import { fetchPortfolioDataUncached } from "@/lib/portfolio-queries";
import type { ProjectLink } from "@/data/portfolio";
import {
  projectInputSchema,
  skillInputSchema,
  type ProjectInput,
  type SkillInput,
} from "@/lib/portfolio-schema";
import { inferSkillCategory } from "@/lib/skill-categories";

export interface GithubRepoContext {
  owner: string;
  repo: string;
  fullName: string;
  htmlUrl: string;
  description: string | null;
  homepage: string | null;
  stars: number;
  forks: number;
  primaryLanguage: string | null;
  languages: string[];
  languageBytes: Record<string, number>;
  topics: string[];
  updatedAt: string;
  license: string | null;
  packageDependencies: string[];
  readmeMarkdown: string;
}

export interface SuggestedSkillItem extends SkillInput {
  isNew: boolean;
  previousRating?: number;
}

const KNOWN_DEP_SKILLS: Record<
  string,
  { name: string; categoryId: SkillInput["categoryId"]; context: string }
> = {
  next: {
    name: "Next.js",
    categoryId: "frontend",
    context: "App Router, server components & API routes",
  },
  react: {
    name: "React",
    categoryId: "frontend",
    context: "Interactive component UI & client hooks",
  },
  typescript: {
    name: "TypeScript",
    categoryId: "frontend",
    context: "End-to-end static typing & schemas",
  },
  tailwindcss: {
    name: "Tailwind CSS",
    categoryId: "frontend",
    context: "Utility-first styling & design tokens",
  },
  motion: {
    name: "Motion",
    categoryId: "frontend",
    context: "Spring choreography & layout transitions",
  },
  "framer-motion": {
    name: "Motion",
    categoryId: "frontend",
    context: "Spring choreography & layout transitions",
  },
  lenis: {
    name: "Lenis",
    categoryId: "frontend",
    context: "Smooth inertial scroll synchronization",
  },
  "drizzle-orm": {
    name: "Drizzle ORM",
    categoryId: "data",
    context: "Type-safe SQL schemas, migrations & vector queries",
  },
  postgres: {
    name: "PostgreSQL",
    categoryId: "data",
    context: "Relational modeling, indexing & vector storage",
  },
  pg: {
    name: "PostgreSQL",
    categoryId: "data",
    context: "Relational queries & database persistence",
  },
  "@neondatabase/serverless": {
    name: "PostgreSQL",
    categoryId: "data",
    context: "Serverless Postgres data layer",
  },
  redis: {
    name: "Redis",
    categoryId: "data",
    context: "Low-latency caching, streams & rate limiting",
  },
  ioredis: {
    name: "Redis",
    categoryId: "data",
    context: "Low-latency caching & pub/sub streams",
  },
  "@upstash/redis": {
    name: "Redis",
    categoryId: "data",
    context: "Serverless Redis caching & rate limits",
  },
  ai: {
    name: "Vercel AI SDK",
    categoryId: "backend",
    context: "Streaming LLM responses, tool calling & embeddings",
  },
  "@ai-sdk/react": {
    name: "Vercel AI SDK",
    categoryId: "backend",
    context: "Streaming chat UI & tool orchestration",
  },
  stripe: {
    name: "Stripe",
    categoryId: "backend",
    context: "Checkout sessions & webhook billing",
  },
  hono: {
    name: "Node.js",
    categoryId: "backend",
    context: "Lightweight API routes & edge handlers",
  },
  express: {
    name: "Node.js",
    categoryId: "backend",
    context: "REST services & backend middleware",
  },
  zod: {
    name: "Zod",
    categoryId: "craft",
    context: "Runtime payload & schema validation",
  },
  vitest: {
    name: "Vitest / Playwright",
    categoryId: "craft",
    context: "Automated unit & integration testing",
  },
  playwright: {
    name: "Vitest / Playwright",
    categoryId: "craft",
    context: "End-to-end browser verification",
  },
  fastapi: {
    name: "FastAPI",
    categoryId: "backend",
    context: "High-performance async Python REST APIs",
  },
  langchain: {
    name: "LangChain",
    categoryId: "backend",
    context: "LLM orchestration, chunking & RAG pipelines",
  },
  "langchain-core": {
    name: "LangChain",
    categoryId: "backend",
    context: "LLM orchestration & retrieval pipelines",
  },
  pinecone: {
    name: "Pinecone",
    categoryId: "data",
    context: "Managed vector indexing & semantic reranking",
  },
  "pinecone-client": {
    name: "Pinecone",
    categoryId: "data",
    context: "Managed vector indexing & semantic search",
  },
  flutter: {
    name: "Flutter",
    categoryId: "frontend",
    context: "Cross-platform reactive mobile UI & packages",
  },
};

export function parseGithubRepoIdentifier(input: string): {
  owner: string;
  repo: string;
} {
  const trimmed = input.trim().replace(/\.git$/i, "").replace(/\/+$/, "");

  const urlMatch = trimmed.match(
    /^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\/.*)?$/i,
  );
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }

  const slugMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (slugMatch) {
    return { owner: slugMatch[1], repo: slugMatch[2] };
  }

  throw new Error(
    `Invalid GitHub repository "${input}". Provide "owner/repo" or a full https://github.com/owner/repo URL.`,
  );
}

function getGithubHeaders(): HeadersInit {
  const pat = process.env.GITHUB_PAT?.trim();
  if (!pat) {
    throw new Error(
      "GITHUB_PAT is not configured. Set GITHUB_PAT in .env to fetch repositories.",
    );
  }

  return {
    Authorization: `Bearer ${pat}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "portfolio-assistant",
  };
}

async function fetchGithubJson<T>(url: string, headers: HeadersInit): Promise<T> {
  const response = await fetch(url, { headers, cache: "no-store" });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `GitHub API ${response.status} for ${url}: ${body.slice(0, 200)}`,
    );
  }
  return (await response.json()) as T;
}

export async function fetchGithubRepoContext(
  repoInput: string,
): Promise<GithubRepoContext> {
  const { owner, repo } = parseGithubRepoIdentifier(repoInput);
  const headers = getGithubHeaders();
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  const repoMeta = await fetchGithubJson<{
    name: string;
    full_name: string;
    html_url: string;
    description: string | null;
    homepage: string | null;
    stargazers_count: number;
    forks_count: number;
    language: string | null;
    topics?: string[];
    updated_at: string;
    license?: { spdx_id?: string | null; name?: string | null } | null;
  }>(base, headers);

  const [
    languagesMap,
    readmeResult,
    packageResult,
    requirementsResult,
    pubspecResult,
  ] = await Promise.allSettled([
    fetchGithubJson<Record<string, number>>(`${base}/languages`, headers),
    fetchGithubJson<{ content?: string; encoding?: string }>(
      `${base}/readme`,
      headers,
    ),
    fetchGithubJson<{ content?: string; encoding?: string }>(
      `${base}/contents/package.json`,
      headers,
    ),
    fetchGithubJson<{ content?: string; encoding?: string }>(
      `${base}/contents/requirements.txt`,
      headers,
    ),
    fetchGithubJson<{ content?: string; encoding?: string }>(
      `${base}/contents/pubspec.yaml`,
      headers,
    ),
  ]);

  const languageBytes =
    languagesMap.status === "fulfilled" ? languagesMap.value : {};

  const languages =
    Object.keys(languageBytes).length > 0
      ? Object.keys(languageBytes).slice(0, 8)
      : repoMeta.language
        ? [repoMeta.language]
        : [];

  let readmeMarkdown = "";
  if (
    readmeResult.status === "fulfilled" &&
    readmeResult.value.content &&
    readmeResult.value.encoding === "base64"
  ) {
    readmeMarkdown = Buffer.from(
      readmeResult.value.content,
      "base64",
    ).toString("utf8");
  }

  let packageDependencies: string[] = [];
  if (
    packageResult.status === "fulfilled" &&
    packageResult.value.content &&
    packageResult.value.encoding === "base64"
  ) {
    try {
      const pkg = JSON.parse(
        Buffer.from(packageResult.value.content, "base64").toString("utf8"),
      ) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      packageDependencies = [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
      ].slice(0, 24);
    } catch {
      // Ignore malformed package.json
    }
  }

  if (
    requirementsResult.status === "fulfilled" &&
    requirementsResult.value.content &&
    requirementsResult.value.encoding === "base64"
  ) {
    const reqText = Buffer.from(
      requirementsResult.value.content,
      "base64",
    ).toString("utf8");
    const pyDeps = reqText
      .split("\n")
      .map((line) => line.split(/[=<>!~\s[#]/)[0]?.trim().toLowerCase())
      .filter(Boolean);
    packageDependencies = Array.from(
      new Set([...packageDependencies, ...pyDeps]),
    ).slice(0, 28);
  }

  if (
    pubspecResult.status === "fulfilled" &&
    pubspecResult.value.content &&
    pubspecResult.value.encoding === "base64"
  ) {
    const pubspecText = Buffer.from(
      pubspecResult.value.content,
      "base64",
    ).toString("utf8");
    if (/\bflutter\b/i.test(pubspecText)) {
      packageDependencies = Array.from(
        new Set([...packageDependencies, "flutter"]),
      );
    }
  }

  return {
    owner,
    repo,
    fullName: repoMeta.full_name,
    htmlUrl: repoMeta.html_url,
    description: repoMeta.description,
    homepage: repoMeta.homepage?.trim() || null,
    stars: repoMeta.stargazers_count,
    forks: repoMeta.forks_count,
    primaryLanguage: repoMeta.language,
    languages,
    languageBytes,
    topics: repoMeta.topics ?? [],
    updatedAt: repoMeta.updated_at,
    license: repoMeta.license?.spdx_id ?? repoMeta.license?.name ?? null,
    packageDependencies,
    readmeMarkdown,
  };
}

function toSafeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "github-project"
  );
}

function clampString(
  value: unknown,
  fallback: string,
  min: number,
  max: number,
): string {
  const str = typeof value === "string" ? value.trim() : "";
  if (str.length < min) return fallback.slice(0, max);
  return str.slice(0, max);
}

function ratingToLevel(rating: number): SkillInput["level"] {
  if (rating >= 85) return "Core";
  if (rating >= 65) return "Proficient";
  return "Exploring";
}

function clampRating(value: unknown, fallback = 75): number {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.min(99, Math.max(35, Math.round(value)));
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  const candidate = cleaned.slice(firstBrace, lastBrace + 1);
  try {
    const parsed = JSON.parse(candidate) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function buildFallbackDraft(
  repoContext: GithubRepoContext,
  inferredKind: "production" | "github",
): ProjectInput {
  const defaultYear = repoContext.updatedAt.slice(0, 4) || "2026";
  const mappedDeps = repoContext.packageDependencies
    .map((dep) => KNOWN_DEP_SKILLS[dep]?.name)
    .filter((name): name is string => Boolean(name));

  const stack = Array.from(
    new Set([
      ...mappedDeps,
      ...repoContext.languages.slice(0, 4),
      ...repoContext.topics.slice(0, 4),
    ]),
  ).slice(0, 8);

  return projectInputSchema.parse({
    slug: toSafeSlug(repoContext.repo),
    title: repoContext.repo,
    tagline:
      repoContext.description?.slice(0, 140) ||
      `${repoContext.primaryLanguage ?? "Software"} project on GitHub`,
    summary:
      repoContext.description && repoContext.description.length >= 10
        ? repoContext.description
        : `Imported from ${repoContext.fullName}. Built with ${stack.join(", ") || "modern software tooling"}.`,
    kind: inferredKind,
    featured: false,
    year: defaultYear,
    role: "Author & Maintainer",
    stack: stack.length > 0 ? stack : ["TypeScript"],
    liveUrl: repoContext.homepage ?? "",
    githubUrl: repoContext.htmlUrl,
    githubRepo: repoContext.fullName,
    statusLabel:
      inferredKind === "production"
        ? "Live in Production"
        : `Open Source${repoContext.license ? ` · ${repoContext.license}` : ""}`,
    metrics: [
      { label: "GitHub Stars", value: String(repoContext.stars) },
      { label: "Forks", value: String(repoContext.forks) },
      { label: "Primary", value: repoContext.primaryLanguage ?? "Code" },
    ],
    highlights: [
      `Repository ${repoContext.fullName} with ${repoContext.stars} GitHub stars.`,
      ...(repoContext.topics.length > 0
        ? [`Topics: ${repoContext.topics.slice(0, 5).join(", ")}`]
        : []),
    ],
    architecture:
      repoContext.description && repoContext.description.length >= 10
        ? repoContext.description
        : `Built with ${stack.join(", ") || "modern web tooling"} in ${repoContext.fullName}.`,
    readmeMarkdown: repoContext.readmeMarkdown || undefined,
    accentColor: inferredKind === "production" ? "#10b981" : "#38bdf8",
  });
}

function buildFallbackSkills(
  repoContext: GithubRepoContext,
  draftStack: string[],
  existingSkillMap: Map<string, { name: string; rating: number }>,
  projectFrequencyMap: Map<string, number>,
): SuggestedSkillItem[] {
  const totalBytes = Object.values(repoContext.languageBytes).reduce(
    (sum, n) => sum + n,
    0,
  );
  const candidates = new Map<string, SkillInput>();

  // 1. Rate significant languages by byte share (ignore tiny platform boilerplate < 8%)
  for (const [lang, bytes] of Object.entries(repoContext.languageBytes)) {
    const share = totalBytes > 0 ? bytes / totalBytes : 0.5;
    if (share < 0.08 && lang !== repoContext.primaryLanguage) {
      continue;
    }
    const freqBonus = Math.min(
      10,
      (projectFrequencyMap.get(lang.toLowerCase()) ?? 0) * 4,
    );
    const rating = clampRating(Math.round(64 + share * 28 + freqBonus), 75);

    candidates.set(lang.toLowerCase(), {
      categoryId: inferSkillCategory(lang),
      name: lang,
      context: `Used in ${repoContext.repo} (${Math.round(share * 100)}% of codebase)`,
      level: ratingToLevel(rating),
      rating,
    });
  }

  // 2. Rate detected package/requirements/pubspec dependencies
  for (const dep of repoContext.packageDependencies) {
    const mapped = KNOWN_DEP_SKILLS[dep];
    if (!mapped) continue;
    const key = mapped.name.toLowerCase();
    const freqBonus = Math.min(10, (projectFrequencyMap.get(key) ?? 0) * 4);
    const baseRating =
      mapped.name === "Next.js" ||
      mapped.name === "React" ||
      mapped.name === "TypeScript" ||
      mapped.name === "PostgreSQL" ||
      mapped.name === "FastAPI" ||
      mapped.name === "Flutter"
        ? 86
        : 78;
    const rating = clampRating(baseRating + freqBonus, 78);

    const existing = candidates.get(key);
    candidates.set(key, {
      categoryId: mapped.categoryId,
      name: mapped.name,
      context: existing?.context ?? mapped.context,
      level: ratingToLevel(Math.max(existing?.rating ?? 0, rating)),
      rating: Math.max(existing?.rating ?? 0, rating),
    });
  }

  // 3. Ensure core stack tags detected for the project are included and rated
  for (const [idx, tech] of draftStack.entries()) {
    const key = tech.trim().toLowerCase();
    if (!key || candidates.has(key)) continue;
    const freqBonus = Math.min(10, (projectFrequencyMap.get(key) ?? 0) * 4);
    const rating = clampRating(84 - idx * 3 + freqBonus, 76);

    candidates.set(key, {
      categoryId: inferSkillCategory(tech),
      name: tech.trim(),
      context: `Core stack technology in ${repoContext.repo}`,
      level: ratingToLevel(rating),
      rating,
    });
  }

  return Array.from(candidates.values())
    .slice(0, 8)
    .map((skill) => {
      const prior = existingSkillMap.get(skill.name.toLowerCase());
      const finalRating = prior
        ? Math.max(prior.rating, skill.rating)
        : skill.rating;

      const parsed = skillInputSchema.parse({
        ...skill,
        name: prior?.name ?? skill.name,
        rating: finalRating,
        level: ratingToLevel(finalRating),
      });

      return {
        ...parsed,
        isNew: !prior,
        previousRating: prior?.rating,
      };
    });
}

function normalizeAiDraft(
  raw: Record<string, unknown>,
  fallback: ProjectInput,
  repoContext: GithubRepoContext,
  inferredKind: "production" | "github",
): ProjectInput {
  const rawStack = Array.isArray(raw.stack)
    ? raw.stack
        .map((s) => (typeof s === "string" ? s.trim().slice(0, 40) : ""))
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const rawMetrics = Array.isArray(raw.metrics)
    ? raw.metrics
        .filter(
          (m): m is Record<string, unknown> =>
            Boolean(m && typeof m === "object"),
        )
        .map((m) => ({
          label: clampString(m.label, "Metric", 1, 40),
          value: clampString(m.value, "—", 1, 40),
        }))
        .slice(0, 3)
    : [];

  const rawHighlights = Array.isArray(raw.highlights)
    ? raw.highlights
        .map((h) => (typeof h === "string" ? h.trim().slice(0, 280) : ""))
        .filter((h) => h.length >= 4)
        .slice(0, 6)
    : [];

  const rawLiveUrl =
    typeof raw.liveUrl === "string" && /^https?:\/\//i.test(raw.liveUrl.trim())
      ? raw.liveUrl.trim()
      : fallback.liveUrl;

  const rawAccent =
    typeof raw.accentColor === "string" &&
    /^#[0-9a-fA-F]{6}$/.test(raw.accentColor.trim())
      ? raw.accentColor.trim()
      : fallback.accentColor;

  return projectInputSchema.parse({
    slug: toSafeSlug(
      typeof raw.slug === "string" && raw.slug.trim()
        ? raw.slug
        : fallback.slug,
    ),
    title: clampString(raw.title, fallback.title, 2, 100),
    tagline: clampString(raw.tagline, fallback.tagline, 4, 160),
    summary: clampString(raw.summary, fallback.summary, 10, 1200),
    kind: inferredKind,
    featured: typeof raw.featured === "boolean" ? raw.featured : false,
    year: clampString(raw.year, fallback.year, 4, 16),
    role: clampString(raw.role, fallback.role, 2, 100),
    stack: rawStack.length > 0 ? rawStack : fallback.stack,
    liveUrl: rawLiveUrl,
    githubUrl: repoContext.htmlUrl,
    githubRepo: repoContext.fullName,
    statusLabel: clampString(raw.statusLabel, fallback.statusLabel, 2, 60),
    metrics: rawMetrics.length > 0 ? rawMetrics : fallback.metrics,
    highlights:
      rawHighlights.length > 0 ? rawHighlights : fallback.highlights,
    architecture: clampString(
      raw.architecture,
      fallback.architecture,
      10,
      1500,
    ),
    readmeMarkdown: repoContext.readmeMarkdown || undefined,
    accentColor: rawAccent,
  });
}

function normalizeAiSkills(
  rawSkills: unknown,
  fallbackSkills: SuggestedSkillItem[],
  existingSkillMap: Map<string, { name: string; rating: number }>,
): SuggestedSkillItem[] {
  if (!Array.isArray(rawSkills) || rawSkills.length === 0) {
    return fallbackSkills;
  }

  const validCategories = new Set(["frontend", "backend", "data", "craft"]);
  const deduped = new Map<string, SuggestedSkillItem>();

  for (const entry of rawSkills) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    const rawName = typeof rec.name === "string" ? rec.name.trim().slice(0, 60) : "";
    if (!rawName) continue;

    const prior = existingSkillMap.get(rawName.toLowerCase());
    const canonicalName = prior?.name ?? rawName;
    const categoryId =
      typeof rec.categoryId === "string" && validCategories.has(rec.categoryId)
        ? (rec.categoryId as SkillInput["categoryId"])
        : "frontend";

    const analyzedRating = clampRating(rec.rating, 76);
    const finalRating = prior
      ? Math.max(prior.rating, analyzedRating)
      : analyzedRating;

    const parsed = skillInputSchema.safeParse({
      categoryId,
      name: canonicalName,
      context: clampString(
        rec.context,
        `Applied in ${canonicalName} workflows`,
        4,
        160,
      ),
      level: ratingToLevel(finalRating),
      rating: finalRating,
    });

    if (!parsed.success) continue;

    deduped.set(canonicalName.toLowerCase(), {
      ...parsed.data,
      isNew: !prior,
      previousRating: prior?.rating,
    });
  }

  const list = Array.from(deduped.values()).slice(0, 8);
  return list.length > 0 ? list : fallbackSkills;
}

export interface AnalyzeGithubProjectOptions {
  kindOverride?: "production" | "github";
  liveUrlOverride?: string;
  links?: ProjectLink[];
  hideGithubLink?: boolean;
}

function mergeGithubRepoContexts(
  contexts: GithubRepoContext[],
): GithubRepoContext {
  if (contexts.length === 1) {
    return contexts[0];
  }

  const primary = contexts[0];
  const languageBytes: Record<string, number> = {};
  const languagesSet = new Set<string>();
  const topicsSet = new Set<string>();
  const depsSet = new Set<string>();
  const readmeSections: string[] = [];

  for (const ctx of contexts) {
    for (const [lang, bytes] of Object.entries(ctx.languageBytes)) {
      languageBytes[lang] = (languageBytes[lang] ?? 0) + bytes;
    }
    for (const lang of ctx.languages) languagesSet.add(lang);
    for (const topic of ctx.topics) topicsSet.add(topic);
    for (const dep of ctx.packageDependencies) depsSet.add(dep);
    if (ctx.readmeMarkdown.trim()) {
      readmeSections.push(`## Repository: ${ctx.fullName}\n\n${ctx.readmeMarkdown.trim()}`);
    }
  }

  const sortedLanguages = Object.entries(languageBytes)
    .sort((a, b) => b[1] - a[1])
    .map(([lang]) => lang);

  return {
    owner: primary.owner,
    repo: primary.repo,
    fullName: primary.fullName,
    htmlUrl: primary.htmlUrl,
    description:
      contexts.map((c) => c.description).filter(Boolean).join(" · ") || null,
    homepage: contexts.find((c) => Boolean(c.homepage))?.homepage ?? null,
    stars: contexts.reduce((sum, c) => sum + c.stars, 0),
    forks: contexts.reduce((sum, c) => sum + c.forks, 0),
    primaryLanguage: sortedLanguages[0] ?? primary.primaryLanguage,
    languages: sortedLanguages.length > 0 ? sortedLanguages : Array.from(languagesSet),
    languageBytes,
    topics: Array.from(topicsSet),
    updatedAt: primary.updatedAt,
    license: contexts.find((c) => Boolean(c.license))?.license ?? null,
    packageDependencies: Array.from(depsSet),
    readmeMarkdown: readmeSections.join("\n\n---\n\n"),
  };
}

export async function analyzeGithubRepoToProject(
  repoInput: string | string[],
  optionsOrKind?: "production" | "github" | AnalyzeGithubProjectOptions,
): Promise<{
  draft: ProjectInput;
  suggestedSkills: SuggestedSkillItem[];
  repoContext: GithubRepoContext;
  repoContexts: GithubRepoContext[];
  readmeChunkEstimate: number;
}> {
  const opts: AnalyzeGithubProjectOptions =
    typeof optionsOrKind === "string"
      ? { kindOverride: optionsOrKind }
      : (optionsOrKind ?? {});

  const repoList = (Array.isArray(repoInput) ? repoInput : [repoInput])
    .map((r) => r.trim())
    .filter(Boolean);

  if (repoList.length === 0) {
    throw new Error("Provide at least one GitHub repository or URL.");
  }

  const [repoContexts, portfolio] = await Promise.all([
    Promise.all(repoList.map((repo) => fetchGithubRepoContext(repo))),
    fetchPortfolioDataUncached(),
  ]);

  const repoContext = mergeGithubRepoContexts(repoContexts);
  const hasMultipleRepos = repoContexts.length > 1;
  const inferredKind: "production" | "github" =
    opts.kindOverride ??
    (opts.liveUrlOverride ||
    repoContext.homepage ||
    (opts.links && opts.links.length > 0)
      ? "production"
      : "github");

  const existingSkillMap = new Map<string, { name: string; rating: number }>();
  for (const cat of portfolio.skillCategories) {
    for (const skill of cat.skills) {
      const fallbackScore =
        skill.level === "Core" ? 92 : skill.level === "Proficient" ? 78 : 58;
      existingSkillMap.set(skill.name.toLowerCase(), {
        name: skill.name,
        rating: skill.rating ?? fallbackScore,
      });
    }
  }

  const projectFrequencyMap = new Map<string, number>();
  for (const proj of portfolio.projects) {
    for (const tech of proj.stack) {
      const key = tech.toLowerCase();
      projectFrequencyMap.set(key, (projectFrequencyMap.get(key) ?? 0) + 1);
    }
  }

  const fallbackDraft = buildFallbackDraft(repoContext, inferredKind);
  let fallbackSkills = buildFallbackSkills(
    repoContext,
    fallbackDraft.stack,
    existingSkillMap,
    projectFrequencyMap,
  );

  let draft = fallbackDraft;
  let suggestedSkills = fallbackSkills;

  if (isCloudflareAiConfigured()) {
    const readmeSnippet = repoContext.readmeMarkdown.slice(0, 7500);
    const existingSkillsSummary = Array.from(existingSkillMap.values())
      .map((s) => `${s.name} (${s.rating})`)
      .join(", ");

    const totalBytes = Object.values(repoContext.languageBytes).reduce(
      (sum, n) => sum + n,
      0,
    );
    const languageSummary =
      Object.entries(repoContext.languageBytes)
        .map(([lang, bytes]) => {
          const pct = totalBytes > 0 ? Math.round((bytes / totalBytes) * 100) : 0;
          return `${lang} (${pct}%)`;
        })
        .join(", ") || "none";

    const prompt = [
      "Analyze this GitHub repository and return ONLY a single valid JSON object (no markdown fences, no commentary) matching this exact schema:",
      "{",
      '  "slug": "lowercase-hyphen-slug",',
      '  "title": "Project Title",',
      '  "tagline": "Short 1-line hook (max 140 chars)",',
      '  "summary": "2-3 sentence developer summary grounded in the repo/README",',
      '  "featured": false,',
      '  "year": "2026",',
      '  "role": "Author & Maintainer",',
      '  "stack": ["TypeScript", "Next.js"],',
      '  "liveUrl": "",',
      '  "statusLabel": "Live in Production or Open Source · MIT",',
      '  "metrics": [{"label": "GitHub Stars", "value": "12"}],',
      '  "highlights": ["Concrete technical highlight 1", "Highlight 2"],',
      '  "architecture": "Technical architecture overview from repo/README",',
      '  "accentColor": "#10b981",',
      '  "skills": [',
      '    { "categoryId": "frontend|backend|data|craft", "name": "Skill Name", "context": "How it is used in this repo (max 120 chars)", "rating": 90 }',
      "  ]",
      "}",
      "",
      "Rules:",
      "- Do NOT invent metrics or URLs not supported by the repository context.",
      "- Extract 3 to 8 key technical skills in `skills` (skip trivial build/lint packages like eslint, @types/*).",
      "- Match existing portfolio skill names verbatim when applicable.",
      "- Rate each skill `rating` from 35 to 98 based on depth of usage in the repo + README + existing portfolio:",
      "  * 85-98: Core (primary language/framework central to architecture or used across multiple projects)",
      "  * 65-84: Proficient (significant backend, database, styling, or tooling dependency actively used)",
      "  * 35-64: Exploring (secondary/supporting tool used lightly)",
      "- Return raw JSON only.",
      "",
      `Repositories: ${repoContexts.map((c) => c.fullName).join(", ")}`,
      `GitHub URL: ${repoContext.htmlUrl}`,
      `Homepage / Live URL: ${repoContext.homepage ?? "none"}`,
      `Description: ${repoContext.description ?? "none"}`,
      `Kind: ${inferredKind}`,
      `Stars: ${repoContext.stars}, Forks: ${repoContext.forks}`,
      `Languages by byte share: ${languageSummary}`,
      `Topics: ${repoContext.topics.join(", ") || "none"}`,
      `License: ${repoContext.license ?? "none"}`,
      `Package Dependencies: ${repoContext.packageDependencies.join(", ") || "none"}`,
      `Existing Portfolio Skills: ${existingSkillsSummary || "none"}`,
      "",
      "README.md excerpt:",
      readmeSnippet || "(No README found)",
    ].join("\n");

    try {
      const { text } = await generateText({
        model: getCloudflareChatModel(),
        system:
          "You extract structured developer portfolio project metadata and rated technical skills from GitHub repositories. Output valid JSON only.",
        prompt,
        maxOutputTokens:4000
      });

      const parsedJson = extractJsonObject(text);
      if (parsedJson) {
        draft = normalizeAiDraft(
          parsedJson,
          fallbackDraft,
          repoContext,
          inferredKind,
        );
        fallbackSkills = buildFallbackSkills(
          repoContext,
          draft.stack,
          existingSkillMap,
          projectFrequencyMap,
        );
        suggestedSkills = normalizeAiSkills(
          parsedJson.skills,
          fallbackSkills,
          existingSkillMap,
        );
      }
    } catch (error) {
      console.warn(
        "[analyze-repo] Falling back to repository metadata draft:",
        error instanceof Error ? error.message : error,
      );
    }
  }

  const hideGithub =
    opts.hideGithubLink ?? (inferredKind === "production");

  draft = projectInputSchema.parse({
    ...draft,
    liveUrl: opts.liveUrlOverride?.trim() || draft.liveUrl || "",
    githubUrl: hideGithub ? "" : draft.githubUrl,
    githubRepos: repoContexts.map((c) => c.fullName),
    links: opts.links ?? draft.links ?? [],
    ...(hasMultipleRepos && !opts.kindOverride
      ? { kind: inferredKind }
      : {}),
  });

  const chunks = chunkMarkdownForVectors({
    title: draft.title,
    tagline: draft.tagline,
    summary: draft.summary,
    architecture: draft.architecture,
    highlights: draft.highlights,
    stack: draft.stack,
    readmeMarkdown: draft.readmeMarkdown,
  });

  return {
    draft,
    suggestedSkills,
    repoContext,
    repoContexts,
    readmeChunkEstimate: chunks.length,
  };
}
