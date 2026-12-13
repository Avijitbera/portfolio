export type SkillCategoryId = "frontend" | "backend" | "data" | "craft";

export const SKILL_CATEGORY_META: Record<
  SkillCategoryId,
  { title: string; subtitle: string }
> = {
  frontend: {
    title: "Frontend & Mobile UI",
    subtitle: "Web/mobile frameworks, state architecture, and fluid interfaces",
  },
  backend: {
    title: "Backend & AI Services",
    subtitle: "APIs, inference pipelines, streaming data, and runtimes",
  },
  data: {
    title: "Data & Vector Infrastructure",
    subtitle: "Databases, vector stores, caching, and cloud deployments",
  },
  craft: {
    title: "Engineering Craft",
    subtitle: "Validation, testing, performance, and system design",
  },
};

export function inferSkillCategory(skillName: string): SkillCategoryId {
  const lower = skillName.toLowerCase();

  if (
    /(react|next|typescript|javascript|tailwind|css|html|flutter|dart|motion|lenis|vue|svelte|astro|ui)/.test(
      lower,
    )
  ) {
    return "frontend";
  }

  if (
    /(postgres|sql|redis|pinecone|vector|pgvector|drizzle|prisma|mongo|sqlite|supabase|neon|docker|kubernetes|aws|vercel|github actions|cloudflare)/.test(
      lower,
    )
  ) {
    return lower.includes("workers ai") ? "backend" : "data";
  }

  if (
    /(python|fastapi|flask|django|node|express|hono|go|rust|java|ai|langchain|llm|rag|stripe|graphql|rest|websocket|sse)/.test(
      lower,
    )
  ) {
    return "backend";
  }

  return "craft";
}
