import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { embed, embedMany } from "ai";

export const DEFAULT_CHAT_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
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

export function getCloudflareProvider() {
  const apiKey = process.env.CLOUDFLARE_API_TOKEN?.trim();
  return createOpenAICompatible({
    name: "cloudflare-workers-ai",
    baseURL: getCloudflareBaseUrl(),
    apiKey,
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
