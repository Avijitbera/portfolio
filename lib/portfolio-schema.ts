import { z } from "zod";

export const projectKindSchema = z.enum(["production", "github"]);

export const projectLinkKindSchema = z.enum([
  "production",
  "docs",
  "sdk",
  "demo",
  "other",
]);

export const projectLinkSchema = z.object({
  label: z.string().min(1).max(40),
  url: z.string().url(),
  kind: projectLinkKindSchema.default("production"),
});

export const projectMetricSchema = z.object({
  label: z.string().min(1).max(40),
  value: z.string().min(1).max(40),
});

export const projectInputSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  title: z.string().min(2).max(100),
  tagline: z.string().min(4).max(160),
  summary: z.string().min(10).max(1200),
  kind: projectKindSchema,
  featured: z.boolean().default(false),
  year: z.string().min(4).max(16),
  role: z.string().min(2).max(100),
  stack: z.array(z.string().min(1).max(40)).min(1).max(16),
  liveUrl: z.string().url().optional().or(z.literal("")),
  githubUrl: z.string().url().optional().or(z.literal("")),
  githubRepo: z.string().max(120).optional(),
  githubRepos: z.array(z.string().min(3).max(120)).max(12).optional().default([]),
  links: z.array(projectLinkSchema).max(10).optional().default([]),
  statusLabel: z.string().min(2).max(60),
  metrics: z.array(projectMetricSchema).min(1).max(3),
  highlights: z.array(z.string().min(4).max(280)).min(1).max(6),
  architecture: z.string().min(10).max(1500),
  readmeMarkdown: z.string().max(120000).optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#10b981"),
});

export const skillLevelSchema = z.enum(["Core", "Proficient", "Exploring"]);

export const skillInputSchema = z.object({
  categoryId: z.enum(["frontend", "backend", "data", "craft"]),
  name: z.string().min(1).max(60),
  context: z.string().min(4).max(160),
  level: skillLevelSchema.default("Proficient"),
  rating: z.number().int().min(1).max(100).default(75),
});

export const experienceInputSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  role: z.string().min(2).max(100),
  company: z.string().min(2).max(100),
  location: z.string().min(2).max(100),
  period: z.string().min(4).max(60),
  current: z.boolean().default(false),
  summary: z.string().min(10).max(600),
  achievements: z.array(z.string().min(4).max(240)).min(1).max(8),
  stack: z.array(z.string().min(1).max(40)).min(1).max(16),
});

export const courseInputSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  title: z.string().min(2).max(120),
  provider: z.string().min(2).max(100),
  year: z.string().min(4).max(16),
  duration: z.string().min(2).max(40),
  focus: z.string().min(4).max(200),
  takeaways: z.array(z.string().min(4).max(200)).min(1).max(6),
  credentialUrl: z.string().url().optional().or(z.literal("")),
});

export const profileInputSchema = z.object({
  name: z.string().min(2).max(100),
  handle: z.string().min(2).max(60).optional().default("@portfolio"),
  title: z.string().min(4).max(120),
  headline: z.string().min(10).max(200).optional().default("Building software and shipping products."),
  subheadline: z.string().min(20).max(400).optional().default("Passionate about creating user-friendly applications with modern technologies."),
  location: z.string().min(4).max(100).optional().default("Remote"),
  availability: z.string().min(4).max(100).optional().default("Open to opportunities"),
  email: z.string().email().max(100).optional().default("contact@example.com"),
  stats: z.array(
    z.object({
      label: z.string().min(2).max(40),
      value: z.string().min(1).max(20),
    })
  ).min(0).max(6).default([]),
  socials: z.array(
    z.object({
      label: z.string().min(2).max(40),
      href: z.string().url(),
      handle: z.string().min(2).max(60),
    })
  ).min(0).max(8).default([]),
});

export type ProjectInput = z.infer<typeof projectInputSchema>;
export type SkillInput = z.infer<typeof skillInputSchema>;
export type ExperienceInput = z.infer<typeof experienceInputSchema>;
export type CourseInput = z.infer<typeof courseInputSchema>;
export type ProfileInput = z.infer<typeof profileInputSchema>;
