CREATE TABLE "courses" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"provider" text NOT NULL,
	"year" text NOT NULL,
	"duration" text NOT NULL,
	"focus" text NOT NULL,
	"takeaways" jsonb NOT NULL,
	"credential_url" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "courses_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "experiences" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"role" text NOT NULL,
	"company" text NOT NULL,
	"location" text NOT NULL,
	"period" text NOT NULL,
	"current" boolean DEFAULT false NOT NULL,
	"summary" text NOT NULL,
	"achievements" jsonb NOT NULL,
	"stack" jsonb NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiences_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "owner_users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "owner_users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "project_embeddings" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"chunk_index" integer NOT NULL,
	"section_title" text,
	"content" text NOT NULL,
	"embedding" vector(768) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"tagline" text NOT NULL,
	"summary" text NOT NULL,
	"kind" text NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"year" text NOT NULL,
	"role" text NOT NULL,
	"stack" jsonb NOT NULL,
	"live_url" text,
	"github_url" text,
	"github_repo" text,
	"status_label" text NOT NULL,
	"metrics" jsonb NOT NULL,
	"highlights" jsonb NOT NULL,
	"architecture" text NOT NULL,
	"readme_markdown" text,
	"accent_color" text DEFAULT '#10b981' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"category_id" text NOT NULL,
	"category_title" text NOT NULL,
	"category_subtitle" text NOT NULL,
	"name" text NOT NULL,
	"context" text NOT NULL,
	"level" text DEFAULT 'Proficient' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skills_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "project_embeddings" ADD CONSTRAINT "project_embeddings_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_embeddings_embedding_idx" ON "project_embeddings" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "project_embeddings_project_idx" ON "project_embeddings" USING btree ("project_id");