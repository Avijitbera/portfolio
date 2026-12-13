CREATE TABLE "owner_profile" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"handle" text NOT NULL,
	"title" text NOT NULL,
	"headline" text NOT NULL,
	"subheadline" text NOT NULL,
	"location" text NOT NULL,
	"availability" text NOT NULL,
	"email" text NOT NULL,
	"stats" jsonb NOT NULL,
	"socials" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
