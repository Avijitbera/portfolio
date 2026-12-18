import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  vector,
} from "drizzle-orm/pg-core";
import type {
  ProjectKind,
  ProjectLink,
  ProjectMetric,
  SocialLink,
} from "@/data/portfolio";

export const ownerProfile = pgTable("owner_profile", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  handle: text("handle").notNull(),
  title: text("title").notNull(),
  headline: text("headline").notNull(),
  subheadline: text("subheadline").notNull(),
  location: text("location").notNull(),
  availability: text("availability").notNull(),
  email: text("email").notNull(),
  stats: jsonb("stats").$type<{ label: string; value: string }[]>().notNull(),
  socials: jsonb("socials").$type<SocialLink[]>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  tagline: text("tagline").notNull(),
  summary: text("summary").notNull(),
  kind: text("kind").$type<ProjectKind>().notNull(),
  featured: boolean("featured").notNull().default(false),
  year: text("year").notNull(),
  role: text("role").notNull(),
  stack: jsonb("stack").$type<string[]>().notNull(),
  liveUrl: text("live_url"),
  githubUrl: text("github_url"),
  githubRepo: text("github_repo"),
  githubRepos: jsonb("github_repos").$type<string[]>().notNull().default([]),
  links: jsonb("links").$type<ProjectLink[]>().notNull().default([]),
  statusLabel: text("status_label").notNull(),
  metrics: jsonb("metrics").$type<ProjectMetric[]>().notNull(),
  highlights: jsonb("highlights").$type<string[]>().notNull(),
  architecture: text("architecture").notNull(),
  readmeMarkdown: text("readme_markdown"),
  accentColor: text("accent_color").notNull().default("#10b981"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const projectEmbeddings = pgTable(
  "project_embeddings",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    sectionTitle: text("section_title"),
    content: text("content").notNull(),
    // Matches Cloudflare Workers AI @cf/baai/bge-base-en-v1.5 (768 dimensions)
    embedding: vector("embedding", { dimensions: 768 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("project_embeddings_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
    index("project_embeddings_project_idx").on(table.projectId),
  ],
);

export const skills = pgTable("skills", {
  id: serial("id").primaryKey(),
  categoryId: text("category_id").notNull(),
  categoryTitle: text("category_title").notNull(),
  categorySubtitle: text("category_subtitle").notNull(),
  name: text("name").notNull().unique(),
  context: text("context").notNull(),
  level: text("level")
    .$type<"Core" | "Proficient" | "Exploring">()
    .notNull()
    .default("Proficient"),
  rating: integer("rating").notNull().default(80),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const experiences = pgTable("experiences", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  role: text("role").notNull(),
  company: text("company").notNull(),
  location: text("location").notNull(),
  period: text("period").notNull(),
  current: boolean("current").notNull().default(false),
  summary: text("summary").notNull(),
  achievements: jsonb("achievements").$type<string[]>().notNull(),
  stack: jsonb("stack").$type<string[]>().notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  provider: text("provider").notNull(),
  year: text("year").notNull(),
  duration: text("duration").notNull(),
  focus: text("focus").notNull(),
  takeaways: jsonb("takeaways").$type<string[]>().notNull(),
  credentialUrl: text("credential_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const ownerUsers = pgTable("owner_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
