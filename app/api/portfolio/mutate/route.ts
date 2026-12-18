import { eq, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { projects, skills, experiences, courses, ownerProfile } from "@/db/schema";
import { upsertProjectEmbeddings } from "@/lib/ai/vector-index";
import { verifyOwnerFromRequest } from "@/lib/auth";
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";
import {
  courseInputSchema,
  projectInputSchema,
  skillInputSchema,
  experienceInputSchema,
  profileInputSchema,
} from "@/lib/portfolio-schema";
import { SKILL_CATEGORY_META } from "@/lib/skill-categories";

const mutatePayloadSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert_project"),
    project: projectInputSchema,
    skills: z.array(skillInputSchema).max(16).optional(),
  }),
  z.object({
    action: z.literal("delete_project"),
    slug: z.string().min(2).max(80),
  }),
  z.object({
    action: z.literal("upsert_skill"),
    skill: skillInputSchema,
  }),
  z.object({
    action: z.literal("delete_skill"),
    skillName: z.string().min(1).max(60),
  }),
  z.object({
    action: z.literal("upsert_experience"),
    experience: experienceInputSchema,
  }),
  z.object({
    action: z.literal("delete_experience"),
    slug: z.string().min(2).max(80),
  }),
  z.object({
    action: z.literal("upsert_course"),
    course: courseInputSchema,
  }),
  z.object({
    action: z.literal("delete_course"),
    slug: z.string().min(2).max(80),
  }),
  z.object({
    action: z.literal("update_profile"),
    profile: profileInputSchema,
  }),
]);

export async function POST(request: Request) {
  const session = verifyOwnerFromRequest(request);
  if (!session.authenticated) {
    return NextResponse.json(
      { error: "Super User Mode authentication required." },
      { status: 401 },
    );
  }

  const rateLimit = checkRateLimit(request, {
    namespace: "portfolio-mutate",
    limit: 30,
    windowMs: 60_000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(
      rateLimit,
      "Too many portfolio updates. Please wait a moment.",
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "DATABASE_URL is not configured. Configure PostgreSQL before saving changes.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = mutatePayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const db = getDb();
  const data = parsed.data;

  if (data.action === "update_profile") {
    return handleProfileUpdate(data);
  }

  if (data.action === "upsert_project") {
    const input = data.project;

    const [{ maxSort }] = await db
      .select({
        maxSort: sql<number>`coalesce(max(${projects.sortOrder}), -1)`,
      })
      .from(projects);

    const [saved] = await db
      .insert(projects)
      .values({
        slug: input.slug,
        title: input.title,
        tagline: input.tagline,
        summary: input.summary,
        kind: input.kind,
        featured: input.featured,
        year: input.year,
        role: input.role,
        stack: input.stack,
        liveUrl: input.liveUrl?.trim() || null,
        githubUrl: input.githubUrl?.trim() || null,
        githubRepo: input.githubRepo?.trim() || null,
        githubRepos: input.githubRepos ?? [],
        links: input.links ?? [],
        statusLabel: input.statusLabel,
        metrics: input.metrics,
        highlights: input.highlights,
        architecture: input.architecture,
        readmeMarkdown: input.readmeMarkdown?.trim() || null,
        accentColor: input.accentColor,
        sortOrder: Number(maxSort) + 1,
      })
      .onConflictDoUpdate({
        target: projects.slug,
        set: {
          title: input.title,
          tagline: input.tagline,
          summary: input.summary,
          kind: input.kind,
          featured: input.featured,
          year: input.year,
          role: input.role,
          stack: input.stack,
          liveUrl: input.liveUrl?.trim() || null,
          githubUrl: input.githubUrl?.trim() || null,
          githubRepo: input.githubRepo?.trim() || null,
          githubRepos: input.githubRepos ?? [],
          links: input.links ?? [],
          statusLabel: input.statusLabel,
          metrics: input.metrics,
          highlights: input.highlights,
          architecture: input.architecture,
          readmeMarkdown: input.readmeMarkdown?.trim() || null,
          accentColor: input.accentColor,
          updatedAt: new Date(),
        },
      })
      .returning({
        id: projects.id,
        slug: projects.slug,
        title: projects.title,
      });

    let updatedSkillsCount = 0;
    if (data.skills && data.skills.length > 0) {
      const [{ maxSkillSort }] = await db
        .select({
          maxSkillSort: sql<number>`coalesce(max(${skills.sortOrder}), -1)`,
        })
        .from(skills);

      let nextSort = Number(maxSkillSort) + 1;
      for (const skillItem of data.skills) {
        const meta = SKILL_CATEGORY_META[skillItem.categoryId];
        await db
          .insert(skills)
          .values({
            categoryId: skillItem.categoryId,
            categoryTitle: meta.title,
            categorySubtitle: meta.subtitle,
            name: skillItem.name.trim(),
            context: skillItem.context.trim(),
            level: skillItem.level,
            rating: skillItem.rating,
            sortOrder: nextSort++,
          })
          .onConflictDoUpdate({
            target: skills.name,
            set: {
              categoryId: skillItem.categoryId,
              categoryTitle: meta.title,
              categorySubtitle: meta.subtitle,
              context: skillItem.context.trim(),
              level: skillItem.level,
              rating: skillItem.rating,
            },
          });
        updatedSkillsCount++;
      }
    }

    let indexedChunks = 0;
    let vectorWarning: string | undefined;
    try {
      const embedResult = await upsertProjectEmbeddings(saved.id, {
        title: input.title,
        tagline: input.tagline,
        summary: input.summary,
        architecture: input.architecture,
        highlights: input.highlights,
        stack: input.stack,
        readmeMarkdown: input.readmeMarkdown,
      });
      indexedChunks = embedResult.indexedChunks;
    } catch (error) {
      vectorWarning =
        error instanceof Error
          ? error.message
          : "Vector indexing failed; project record was still saved.";
    }

    revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");

    return NextResponse.json(
      {
        ok: true,
        action: data.action,
        project: saved,
        indexedChunks,
        updatedSkillsCount,
        ...(vectorWarning ? { vectorWarning } : {}),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (data.action === "delete_project") {
    const deleted = await db
      .delete(projects)
      .where(eq(projects.slug, data.slug))
      .returning({ slug: projects.slug, title: projects.title });

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: `Project "${data.slug}" not found.` },
        { status: 404 },
      );
    }

    revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");

    return NextResponse.json(
      { ok: true, action: data.action, deleted: deleted[0] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (data.action === "upsert_skill") {
    const meta = SKILL_CATEGORY_META[data.skill.categoryId];

    const [{ maxSort }] = await db
      .select({
        maxSort: sql<number>`coalesce(max(${skills.sortOrder}), -1)`,
      })
      .from(skills);

    const [saved] = await db
      .insert(skills)
      .values({
        categoryId: data.skill.categoryId,
        categoryTitle: meta.title,
        categorySubtitle: meta.subtitle,
        name: data.skill.name.trim(),
        context: data.skill.context.trim(),
        level: data.skill.level,
        rating: data.skill.rating,
        sortOrder: Number(maxSort) + 1,
      })
      .onConflictDoUpdate({
        target: skills.name,
        set: {
          categoryId: data.skill.categoryId,
          categoryTitle: meta.title,
          categorySubtitle: meta.subtitle,
          context: data.skill.context.trim(),
          level: data.skill.level,
          rating: data.skill.rating,
        },
      })
      .returning({
        id: skills.id,
        name: skills.name,
        categoryId: skills.categoryId,
      });

    revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");

    return NextResponse.json(
      { ok: true, action: data.action, skill: saved },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (data.action === "delete_skill") {
    const deletedSkill = await db
      .delete(skills)
      .where(eq(skills.name, data.skillName.trim()))
      .returning({ name: skills.name });

    if (deletedSkill.length === 0) {
      return NextResponse.json(
        { error: `Skill "${data.skillName}" not found.` },
        { status: 404 },
      );
    }

    revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");

    return NextResponse.json(
      { ok: true, action: data.action, deleted: deletedSkill[0] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (data.action === "upsert_experience") {
    const input = data.experience;

    const [{ maxSort }] = await db
      .select({
        maxSort: sql<number>`coalesce(max(${experiences.sortOrder}), -1)`,
      })
      .from(experiences);

    const [saved] = await db
      .insert(experiences)
      .values({
        slug: input.slug,
        role: input.role,
        company: input.company,
        location: input.location,
        period: input.period,
        current: input.current,
        summary: input.summary,
        achievements: input.achievements,
        stack: input.stack,
        sortOrder: Number(maxSort) + 1,
      })
      .onConflictDoUpdate({
        target: experiences.slug,
        set: {
          role: input.role,
          company: input.company,
          location: input.location,
          period: input.period,
          current: input.current,
          summary: input.summary,
          achievements: input.achievements,
          stack: input.stack,
        },
      })
      .returning({
        id: experiences.id,
        slug: experiences.slug,
        role: experiences.role,
        company: experiences.company,
      });

    revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");

    return NextResponse.json(
      { ok: true, action: data.action, experience: saved },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (data.action === "delete_experience") {
    const deletedExperience = await db
      .delete(experiences)
      .where(eq(experiences.slug, data.slug))
      .returning({ slug: experiences.slug, role: experiences.role, company: experiences.company });

    if (deletedExperience.length === 0) {
      return NextResponse.json(
        { error: `Experience "${data.slug}" not found.` },
        { status: 404 },
      );
    }

    revalidateTag("portfolio", { expire: 0 });
    revalidatePath("/");

    return NextResponse.json(
      { ok: true, action: data.action, deleted: deletedExperience[0] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (data.action === "upsert_course") {
    const input = data.course;

    const [{ maxSort }] = await db
      .select({
        maxSort: sql<number>`coalesce(max(${courses.sortOrder}), -1)`,
      })
      .from(courses);

    const [saved] = await db
      .insert(courses)
      .values({
        slug: input.slug,
        title: input.title,
        provider: input.provider,
        year: input.year,
        duration: input.duration,
        focus: input.focus,
        takeaways: input.takeaways,
        credentialUrl: input.credentialUrl?.trim() || null,
        sortOrder: Number(maxSort) + 1,
      })
      .onConflictDoUpdate({
        target: courses.slug,
        set: {
          title: input.title,
          provider: input.provider,
          year: input.year,
          duration: input.duration,
          focus: input.focus,
          takeaways: input.takeaways,
          credentialUrl: input.credentialUrl?.trim() || null,
        },
      })
      .returning({
        id: courses.id,
        slug: courses.slug,
        title: courses.title,
        provider: courses.provider,
      });

    revalidateTag("portfolio", { expire: 0 });
    revalidatePath("/");

    return NextResponse.json(
      { ok: true, action: data.action, course: saved },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const deletedCourse = await db
    .delete(courses)
    .where(eq(courses.slug, data.slug))
    .returning({ slug: courses.slug, title: courses.title, provider: courses.provider });

  if (deletedCourse.length === 0) {
    return NextResponse.json(
      { error: `Course "${data.slug}" not found.` },
      { status: 404 },
    );
  }

  revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");

  return NextResponse.json(
    { ok: true, action: data.action, deleted: deletedCourse[0] },
    { headers: { "Cache-Control": "no-store" } },
  );
}

async function handleProfileUpdate(data: { action: "update_profile"; profile: z.infer<typeof profileInputSchema> }) {
  const db = getDb();
  const input = data.profile;

  // Apply defaults for optional fields
  const handle = input.handle || "@portfolio";
  const headline = input.headline || "Building software and shipping products.";
  const subheadline = input.subheadline || "Passionate about creating user-friendly applications with modern technologies.";
  const location = input.location || "Remote";
  const availability = input.availability || "Open to opportunities";
  const email = input.email || "contact@example.com";
  const stats = input.stats || [];
  const socials = input.socials || [];

  // Check if profile row exists
  const existing = await db.select({ id: ownerProfile.id }).from(ownerProfile).limit(1);

  let saved;
  if (existing.length === 0) {
    // Insert new profile
    [saved] = await db
      .insert(ownerProfile)
      .values({
        name: input.name,
        handle,
        title: input.title,
        headline,
        subheadline,
        location,
        availability,
        email,
        stats,
        socials,
      })
      .returning({
        id: ownerProfile.id,
        name: ownerProfile.name,
        title: ownerProfile.title,
      });
  } else {
    // Update existing profile
    [saved] = await db
      .update(ownerProfile)
      .set({
        name: input.name,
        handle,
        title: input.title,
        headline,
        subheadline,
        location,
        availability,
        email,
        stats,
        socials,
        updatedAt: new Date(),
      })
      .where(eq(ownerProfile.id, existing[0].id))
      .returning({
        id: ownerProfile.id,
        name: ownerProfile.name,
        title: ownerProfile.title,
      });
  }

  revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/");

  return NextResponse.json(
    { ok: true, action: data.action, profile: saved },
    { headers: { "Cache-Control": "no-store" } },
  );
}
