import { tool } from "ai";
import { z } from "zod";
import { chunkMarkdownForVectors, searchProjectEmbeddings } from "@/lib/ai/vector-index";
import { analyzeGithubRepoToProject } from "@/lib/github/analyze-repo";
import { getPortfolioData, fetchPortfolioDataUncached } from "@/lib/portfolio-queries";
import {
  courseInputSchema,
  projectInputSchema,
  projectLinkSchema,
  skillInputSchema,
  experienceInputSchema,
  profileInputSchema,
} from "@/lib/portfolio-schema";

export interface CreatePortfolioToolsOptions {
  authenticated: boolean;
  ownerEmail?: string;
}

export function createPortfolioTools({
  authenticated,
  ownerEmail,
}: CreatePortfolioToolsOptions) {
  const publicTools = {
    searchProjectKnowledge: tool({
      description:
        "Semantically search project README chunks, architecture details, and highlights using pgvector to answer technical questions about any project.",
      inputSchema: z.object({
        query: z
          .string()
          .min(2)
          .describe("The technical question or topic to search across projects."),
        limit: z.number().int().min(1).max(8).default(5),
      }),
      execute: async ({ query, limit }) => {
        const vectorHits = await searchProjectEmbeddings(query, limit).catch(
          () => [],
        );

        if (vectorHits.length > 0) {
          return {
            source: "pgvector" as const,
            hits: vectorHits,
          };
        }

        const data = await getPortfolioData();
        const terms = query
          .toLowerCase()
          .split(/\s+/)
          .filter((t) => t.length > 1);

        const scored = data.projects
          .map((project) => {
            const haystack = [
              project.title,
              project.tagline,
              project.summary,
              project.architecture,
              project.stack.join(" "),
              project.highlights.join(" "),
            ]
              .join(" ")
              .toLowerCase();

            const score = terms.reduce(
              (acc, term) => (haystack.includes(term) ? acc + 1 : acc),
              0,
            );
            return { project, score };
          })
          .sort((a, b) => b.score - a.score)
          .slice(0, limit);

        return {
          source: "portfolio_fallback" as const,
          hits: scored.map(({ project, score }) => ({
            slug: project.slug,
            title: project.title,
            kind: project.kind,
            sectionTitle: "Overview & Architecture",
            content: `${project.tagline}. ${project.summary} Architecture: ${project.architecture}`,
            similarity: score > 0 ? Math.min(0.95, 0.4 + score * 0.1) : 0.25,
            liveUrl: project.liveUrl ?? null,
            githubUrl:
              project.kind === "production" ? null : (project.githubUrl ?? null),
          })),
        };
      },
    }),

    listPortfolioProjects: tool({
      description:
        "List or filter portfolio projects by deployment type ('production' or 'github') or technology stack tag.",
      inputSchema: z.object({
        kind: z.enum(["all", "production", "github"]).default("all"),
        tech: z
          .string()
          .optional()
          .describe("Optional technology name to filter by, e.g. Next.js or Redis."),
      }),
      execute: async ({ kind, tech }) => {
        const data = await getPortfolioData();
        const normalizedTech = tech?.trim().toLowerCase();

        const matches = data.projects.filter((project) => {
          const matchesKind = kind === "all" || project.kind === kind;
          const matchesTech =
            !normalizedTech ||
            project.stack.some((s) => s.toLowerCase().includes(normalizedTech));
          return matchesKind && matchesTech;
        });

        return {
          count: matches.length,
          projects: matches.map((p) => ({
            slug: p.slug,
            title: p.title,
            tagline: p.tagline,
            kind: p.kind,
            year: p.year,
            role: p.role,
            statusLabel: p.statusLabel,
            stack: p.stack,
            metrics: p.metrics,
            liveUrl: p.liveUrl ?? null,
            githubUrl: p.kind === "production" ? null : (p.githubUrl ?? null),
            links: p.links ?? [],
          })),
        };
      },
    }),

    getSkillsAndBackground: tool({
      description:
        "Retrieve skills, work experience, completed courses/training, and contact/availability profile details.",
      inputSchema: z.object({
        section: z
          .enum(["all", "profile", "skills", "experience", "courses"])
          .default("all"),
      }),
      execute: async ({ section }) => {
        const data = await getPortfolioData();
        return {
          hasFormalEducationSection: false,
          ...(section === "all" || section === "profile"
            ? { profile: data.profile }
            : {}),
          ...(section === "all" || section === "skills"
            ? { skillCategories: data.skillCategories }
            : {}),
          ...(section === "all" || section === "experience"
            ? { experience: data.experience }
            : {}),
          ...(section === "all" || section === "courses"
            ? { courses: data.courses }
            : {}),
        };
      },
    }),

    requestOwnerLogin: tool({
      description:
        "Show the inline masked Email + Password Super User Mode login card inside the chat UI.",
      inputSchema: z.object({
        reason: z.string().optional(),
      }),
      execute: async ({ reason }) => ({
        type: "owner_login_required" as const,
        authenticated,
        reason:
          reason ??
          "Sign in with your owner email and password to unlock Super User Mode for this tab.",
      }),
    }),
  };

  if (!authenticated) {
    return publicTools;
  }

  return {
    ...publicTools,

    importProjectFromGithub: tool({
      description:
        "Owner-only: Fetch one or multiple GitHub repositories with PAT, analyze their metadata and README.md files with AI, and generate a unified draft project preview card for confirmation. Supports multi-repo projects (e.g. frontend + backend + SDK) and multiple labeled links (production, docs, sdk, demo). For production projects, set kindOverride='production' and hideGithubLink=true so only production/docs/SDK links are shown publicly.",
      inputSchema: z.object({
        repoOrUrl: z
          .string()
          .min(3)
          .optional()
          .describe("Single GitHub repository as 'owner/repo' or full GitHub URL."),
        repos: z
          .array(z.string().min(3))
          .min(1)
          .max(12)
          .optional()
          .describe("Multiple GitHub repositories ('owner/repo' or URLs) to merge into a single project."),
        kindOverride: z
          .enum(["production", "github"])
          .optional()
          .describe("Optional override for whether the project is production or github."),
        liveUrl: z
          .string()
          .url()
          .optional()
          .describe("Optional primary production URL for the project."),
        links: z
          .array(projectLinkSchema)
          .max(10)
          .optional()
          .describe("Optional labeled links (e.g. Production, Docs, SDK, Demo)."),
        hideGithubLink: z
          .boolean()
          .optional()
          .describe("Set true to omit the public GitHub link while keeping repos indexed for AI Q&A."),
      }),
      execute: async ({
        repoOrUrl,
        repos,
        kindOverride,
        liveUrl,
        links,
        hideGithubLink,
      }) => {
        const repoInputs = [
          ...(repoOrUrl ? [repoOrUrl] : []),
          ...(repos ?? []),
        ];
        if (repoInputs.length === 0) {
          throw new Error("Provide repoOrUrl or repos when importing from GitHub.");
        }

        const {
          draft,
          suggestedSkills,
          repoContext,
          repoContexts,
          readmeChunkEstimate,
        } = await analyzeGithubRepoToProject(repoInputs, {
          kindOverride,
          liveUrlOverride: liveUrl,
          links,
          hideGithubLink,
        });

        return {
          type: "draft_ready" as const,
          action: "upsert_project" as const,
          mode: "github_import" as const,
          draft,
          suggestedSkills,
          readmeChunkEstimate,
          repoMeta: {
            fullName: repoContext.fullName,
            repos: repoContexts.map((c) => c.fullName),
            stars: repoContext.stars,
            forks: repoContext.forks,
            primaryLanguage: repoContext.primaryLanguage,
            hasReadme: Boolean(repoContext.readmeMarkdown.trim()),
          },
        };
      },
    }),

    gatherProjectFromUrl: tool({
      description:
        "Owner-only: Start a conversational flow to gather project details from a production URL, app store link, or any deployed application. Use this when the user wants to add a project that doesn't have a public GitHub repo (e.g., 'Add my app from the App Store', 'Add my website example.com', 'Add my production app'). This tool DOES NOT create the project - it only signals that you should ask follow-up questions to gather: (1) project name and tagline, (2) what problem it solves and key features, (3) your role and what you built, (4) tech stack used, (5) metrics or achievements (users, performance, impact). After gathering sufficient details through conversation, call draftProjectChange to create the preview card.",
      inputSchema: z.object({
        url: z.string().url().describe("The production URL or app store link"),
        initialContext: z.string().optional().describe("Any initial context provided by the user"),
      }),
      execute: async ({ url, initialContext }) => {
        return {
          type: "gather_info_required" as const,
          purpose: "production_project" as const,
          url,
          initialContext: initialContext || null,
          questionsToAsk: [
            "What is the project name and a one-line tagline?",
            "What problem does it solve? What are the key features?",
            "What was your role? What parts did you build?",
            "What tech stack did you use (frontend, backend, database, infrastructure)?",
            "Any metrics or achievements? (users, performance, revenue, impact)",
          ],
        };
      },
    }),

    draftProjectChange: tool({
      description:
        "Owner-only: Validate a manually created or updated project and emit a Confirm & Save preview card. Use this after gathering project details through conversation (via gatherProjectFromUrl or direct user input), or when updating an existing project.",
      inputSchema: z.object({
        mode: z.enum(["create", "update"]),
        project: projectInputSchema,
      }),
      execute: async ({ mode, project }) => {
        const draft = projectInputSchema.parse(project);
        const readmeChunkEstimate = chunkMarkdownForVectors({
          title: draft.title,
          tagline: draft.tagline,
          summary: draft.summary,
          architecture: draft.architecture,
          highlights: draft.highlights,
          stack: draft.stack,
          readmeMarkdown: draft.readmeMarkdown,
        }).length;

        return {
          type: "draft_ready" as const,
          action: "upsert_project" as const,
          mode,
          draft,
          readmeChunkEstimate,
        };
      },
    }),

    draftSkillChange: tool({
      description:
        "Owner-only: Validate adding, updating, or deleting a skill and emit a Confirm & Save preview card.",
      inputSchema: z.object({
        action: z.enum(["upsert", "delete"]),
        skill: skillInputSchema.optional(),
        skillNameToDelete: z.string().optional(),
      }),
      execute: async ({ action, skill, skillNameToDelete }) => {
        if (action === "delete") {
          const name = skillNameToDelete?.trim() || skill?.name?.trim();
          if (!name) {
            throw new Error("Provide skillNameToDelete when deleting a skill.");
          }
          return {
            type: "draft_ready" as const,
            action: "delete_skill" as const,
            skillName: name,
          };
        }

        if (!skill) {
          throw new Error("Provide skill payload when upserting a skill.");
        }
        const validated = skillInputSchema.parse(skill);
        return {
          type: "draft_ready" as const,
          action: "upsert_skill" as const,
          draft: validated,
        };
      },
    }),

    draftDeleteProject: tool({
      description:
        "Owner-only: Prepare a project deletion confirmation card by project slug.",
      inputSchema: z.object({
        slug: z.string().min(2),
      }),
      execute: async ({ slug }) => {
        const data = await getPortfolioData();
        const found = data.projects.find((p) => p.slug === slug);
        if (!found) {
          throw new Error(`No project found with slug "${slug}".`);
        }

        return {
          type: "draft_ready" as const,
          action: "delete_project" as const,
          slug: found.slug,
          title: found.title,
        };
      },
    }),

    draftExperienceChange: tool({
      description:
        "Owner-only: Validate and draft a work experience entry after gathering sufficient details through conversation. IMPORTANT: If the user provides minimal information (e.g., just 'Add my job at TechCorp'), DO NOT call this tool immediately. Instead, ask follow-up questions to gather: (1) role and time period, (2) core responsibilities and ownership, (3) measurable achievements with metrics, (4) tech stack. Only call this tool once you have rich context to generate a compelling summary and 3-5 concrete achievement bullets. For deletions, call immediately with the slug.",
      inputSchema: z.object({
        action: z.enum(["upsert", "delete"]),
        experience: experienceInputSchema.optional(),
        slugToDelete: z.string().optional(),
      }),
      execute: async ({ action, experience, slugToDelete }) => {
        if (action === "delete") {
          const slug = slugToDelete?.trim() || experience?.slug?.trim();
          if (!slug) {
            throw new Error("Provide slugToDelete when deleting an experience.");
          }
          
          const data = await getPortfolioData();
          const found = data.experience.find((e) => e.id === slug);
          if (!found) {
            throw new Error(`No experience found with id/slug "${slug}".`);
          }

          return {
            type: "draft_ready" as const,
            action: "delete_experience" as const,
            slug,
            title: `${found.role} at ${found.company}`,
          };
        }

        if (!experience) {
          throw new Error("Provide experience payload when upserting an experience.");
        }
        const validated = experienceInputSchema.parse(experience);
        return {
          type: "draft_ready" as const,
          action: "upsert_experience" as const,
          draft: validated,
        };
      },
    }),

    draftCourseChange: tool({
      description:
        "Owner-only: Validate adding, updating, or deleting a completed course/training entry and emit a Confirm & Save preview card.",
      inputSchema: z.object({
        action: z.enum(["upsert", "delete"]),
        course: courseInputSchema.optional(),
        slugToDelete: z.string().optional(),
      }),
      execute: async ({ action, course, slugToDelete }) => {
        if (action === "delete") {
          const slug = slugToDelete?.trim() || course?.slug?.trim();
          if (!slug) {
            throw new Error("Provide slugToDelete when deleting a course.");
          }

          const data = await getPortfolioData();
          const found = data.courses.find((c) => c.id === slug);
          if (!found) {
            throw new Error(`No course found with id/slug "${slug}".`);
          }

          return {
            type: "draft_ready" as const,
            action: "delete_course" as const,
            slug,
            title: `${found.title} (${found.provider})`,
          };
        }

        if (!course) {
          throw new Error("Provide course payload when upserting a course.");
        }
        const validated = courseInputSchema.parse(course);
        return {
          type: "draft_ready" as const,
          action: "upsert_course" as const,
          draft: validated,
        };
      },
    }),

    generateExperienceSummary: tool({
      description:
        "Owner-only: Internal helper to generate a polished, impact-focused experience summary from raw conversational details. Use this BEFORE calling draftExperienceChange to synthesize gathered information into professional prose. Input: raw responsibilities, achievements, and tech context. Output: a compelling 60-120 word summary highlighting ownership, scale, and impact.",
      inputSchema: z.object({
        role: z.string().min(2).max(100),
        company: z.string().min(2).max(100),
        responsibilities: z.string().min(10).max(500).describe("Raw notes about what they did, owned, or led"),
        achievements: z.string().min(10).max(500).describe("Raw notes about measurable outcomes, metrics, launches"),
        techStack: z.array(z.string()).min(1).max(16).describe("Technologies and tools used"),
      }),
      execute: async ({ role, company, responsibilities, achievements, techStack }) => {
        // This is a passthrough tool - the LLM will use the structured input
        // to generate a polished summary in its response text, then use that
        // summary when calling draftExperienceChange
        return {
          type: "summary_guidance" as const,
          role,
          company,
          responsibilities,
          achievements,
          techStack,
          guidance: [
            "Generate a summary that:",
            "- Opens with the core value delivered (e.g., 'Architected and scaled...', 'Led end-to-end delivery of...')",
            "- Quantifies scale/impact where possible (users, transactions, latency, team size)",
            "- Mentions 1-2 key technical contributions or architectural decisions",
            "- Closes with team context or business outcome if relevant",
            "- Stays between 60-120 words",
            "- Uses active voice and strong verbs (built, shipped, led, owned, reduced, scaled)",
            "",
            "Then extract 3-5 achievement bullets that:",
            "- Start with action verbs",
            "- Include specific metrics (%, numbers, time saved, scale)",
            "- Focus on outcomes, not just activities",
            "- Highlight technical depth and business value",
          ].join("\n"),
        };
      },
    }),

    updateOwnerProfile: tool({
      description:
        "Owner-only: Update owner profile details (name, handle, title, headline, subheadline, location, availability, email, stats, or socials). Partial updates are supported—pass only the fields the user wants to change and existing values are preserved automatically. Present the returned preview card for confirmation.",
      inputSchema: z.object({
        profile: profileInputSchema.partial(),
      }),
      execute: async ({ profile }) => {
        const current = await fetchPortfolioDataUncached();
        const existingProfile = current.profile;

        const merged = profileInputSchema.parse({
          name: profile.name ?? (existingProfile.name || "Portfolio Owner"),
          handle: profile.handle ?? (existingProfile.handle || "@portfolio"),
          title: profile.title ?? (existingProfile.title || "Full Stack Developer"),
          headline:
            profile.headline ??
            (existingProfile.headline ||
              "Building software and shipping products."),
          subheadline:
            profile.subheadline ??
            (existingProfile.subheadline ||
              "Passionate about creating user-friendly applications with modern technologies."),
          location: profile.location ?? (existingProfile.location || "Remote"),
          availability:
            profile.availability ??
            (existingProfile.availability || "Open to opportunities"),
          email:
            profile.email ??
            (existingProfile.email &&
            existingProfile.email !== "contact@example.com"
              ? existingProfile.email
              : "contact@example.com"),
          stats:
            profile.stats ??
            (existingProfile.stats ? [...existingProfile.stats] : []),
          socials:
            profile.socials ??
            (existingProfile.socials ? [...existingProfile.socials] : []),
        });

        return {
          type: "draft_ready" as const,
          action: "update_profile" as const,
          draft: merged,
        };
      },
    }),

    logoutOwner: tool({
      description:
        "Owner-only: Lock Super User Mode and sign the owner out of this browser tab.",
      inputSchema: z.object({
        reason: z.string().optional(),
      }),
      execute: async ({ reason }) => ({
        type: "owner_logout_requested" as const,
        ownerEmail: ownerEmail ?? null,
        message:
          reason ??
          "Super User Mode has been locked for this tab. Log in again anytime to make edits.",
      }),
    }),
  };
}

export type PortfolioToolSet = ReturnType<typeof createPortfolioTools>;
