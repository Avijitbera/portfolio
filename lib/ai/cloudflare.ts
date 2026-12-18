import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { embed, embedMany } from "ai";

export const DEFAULT_CHAT_MODEL = "@cf/mistralai/mistral-small-3.1-24b-instruct";
export const DEFAULT_EMBEDDING_MODEL = "@cf/baai/bge-base-en-v1.5";
export const EMBEDDING_DIMENSIONS = 768;

export function isCloudflareAiConfigured(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_ACCOUNT_ID?.trim() &&
      process.env.CLOUDFLARE_API_TOKEN?.trim(),
  );
}

function getCloudflareBaseUrl(): string {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const gateway = process.env.CLOUDFLARE_AI_GATEWAY?.trim();

  if (!accountId || !apiToken) {
    throw new Error(
      "Cloudflare Workers AI is not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env.local.",
    );
  }

  if (gateway) {
    return `https://gateway.ai.cloudflare.com/v1/${accountId}/${gateway}/compat`;
  }

  return `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`;
}

function normalizeSseDataLine(line: string): string {
  if (!line.startsWith("data:")) return line;
  const payload = line.slice(5).trim();
  if (!payload || payload === "[DONE]") return line;

  try {
    const json = JSON.parse(payload) as {
      choices?: Array<{
        delta?: {
          content?: unknown;
          reasoning_content?: unknown;
          tool_calls?: Array<{
            function?: {
              name?: unknown;
              arguments?: unknown;
            };
          }>;
        };
      }>;
    };

    if (!Array.isArray(json.choices)) return line;

    let mutated = false;
    for (const choice of json.choices) {
      const delta = choice?.delta;
      if (!delta) continue;

      // Cloudflare Workers AI sometimes emits numeric/boolean tokens unquoted (e.g. `delta: { content: 1 }`).
      if (
        delta.content !== undefined &&
        delta.content !== null &&
        typeof delta.content !== "string" &&
        !Array.isArray(delta.content)
      ) {
        delta.content = String(delta.content);
        mutated = true;
      }

      if (
        delta.reasoning_content !== undefined &&
        delta.reasoning_content !== null &&
        typeof delta.reasoning_content !== "string"
      ) {
        delta.reasoning_content = String(delta.reasoning_content);
        mutated = true;
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          if (
            tc?.function?.name !== undefined &&
            tc.function.name !== null &&
            typeof tc.function.name !== "string"
          ) {
            tc.function.name = String(tc.function.name);
            mutated = true;
          }
          if (
            tc?.function?.arguments !== undefined &&
            tc.function.arguments !== null &&
            typeof tc.function.arguments !== "string"
          ) {
            tc.function.arguments = JSON.stringify(tc.function.arguments);
            mutated = true;
          }
        }
      }
    }

    return mutated ? `data: ${JSON.stringify(json)}` : line;
  } catch {
    return line;
  }
}

async function cloudflareSafeFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const response = await fetch(input, init);
  const contentType = response.headers.get("content-type") ?? "";

  if (!response.body || !contentType.includes("text/event-stream")) {
    return response;
  }

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  const transformedStream = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        if (lines.length > 0) {
          const out = lines.map(normalizeSseDataLine).join("\n") + "\n";
          controller.enqueue(encoder.encode(out));
        }
      },
      flush(controller) {
        buffer += decoder.decode();
        if (buffer.length > 0) {
          const out = buffer
            .split("\n")
            .map(normalizeSseDataLine)
            .join("\n");
          controller.enqueue(encoder.encode(out));
        }
      },
    }),
  );

  return new Response(transformedStream, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

export function getCloudflareProvider() {
  const apiKey = process.env.CLOUDFLARE_API_TOKEN?.trim();
  return createOpenAICompatible({
    name: "cloudflare-workers-ai",
    baseURL: getCloudflareBaseUrl(),
    apiKey,
    fetch: cloudflareSafeFetch,
  });
}

export function getCloudflareChatModel(modelId = DEFAULT_CHAT_MODEL) {
  return getCloudflareProvider().chatModel(modelId);
}

export function getCloudflareEmbeddingModel(modelId = DEFAULT_EMBEDDING_MODEL) {
  return getCloudflareProvider().embeddingModel(modelId);
}

export async function embedQuery(text: string): Promise<number[]> {
  const { embedding } = await embed({
    model: getCloudflareEmbeddingModel(),
    value: text,
  });
  return embedding;
}

export async function embedDocuments(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];

  const batchSize = 32;
  const allEmbeddings: number[][] = [];
  const model = getCloudflareEmbeddingModel();

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const { embeddings } = await embedMany({
      model,
      values: batch,
    });
    allEmbeddings.push(...embeddings);
  }

  return allEmbeddings;
}
