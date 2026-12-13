import { randomBytes, scryptSync } from "node:crypto";
import { portfolioData } from "@/data/portfolio";
import { getDb, getSqlClient } from "@/db";
import { courses, experiences, ownerProfile, ownerUsers, projects, skills } from "@/db/schema";

try {
  process.loadEnvFile(".env.local");
} catch {
  try {
    process.loadEnvFile(".env");
  } catch {
    // Environment variables may already be injected by the shell.
  }
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

async function seed() {
  const sql = getSqlClient();
  const db = getDb();

  console.log("Ensuring pgvector extension is enabled...");
  await sql`CREATE EXTENSION IF NOT EXISTS vector`;

  console.log(`Seeding ${portfolioData.projects.length} projects...`);
  for (const [index, project] of portfolioData.projects.entries()) {
    await db
      .insert(projects)
      .values({
        slug: project.slug,
        title: project.title,
        tagline: project.tagline,
        summary: project.summary,
        kind: project.kind,
        featured: Boolean(project.featured),
        year: project.year,
        role: project.role,
        stack: [...project.stack],
        liveUrl: project.liveUrl ?? null,
        githubUrl: project.githubUrl ?? null,
        githubRepo: null,
        statusLabel: project.statusLabel,
        metrics: [...project.metrics],
        highlights: [...project.highlights],
        architecture: project.architecture,
        readmeMarkdown: null,
        accentColor: project.accentColor,
        sortOrder: index,
      })
      .onConflictDoUpdate({
        target: projects.slug,
        set: {
          title: project.title,
          tagline: project.tagline,
          summary: project.summary,
          kind: project.kind,
          featured: Boolean(project.featured),
          year: project.year,
          role: project.role,
          stack: [...project.stack],
          liveUrl: project.liveUrl ?? null,
          githubUrl: project.githubUrl ?? null,
          statusLabel: project.statusLabel,
          metrics: [...project.metrics],
          highlights: [...project.highlights],
          architecture: project.architecture,
          accentColor: project.accentColor,
          sortOrder: index,
          updatedAt: new Date(),
        },
      });
  }

  console.log("Seeding skills...");
  let skillOrder = 0;
  for (const category of portfolioData.skillCategories) {
    for (const skill of category.skills) {
      const rating =
        skill.level === "Core" ? 92 : skill.level === "Proficient" ? 78 : 58;
      await db
        .insert(skills)
        .values({
          categoryId: category.id,
          categoryTitle: category.title,
          categorySubtitle: category.subtitle,
          name: skill.name,
          context: skill.context,
          level: skill.level,
          rating,
          sortOrder: skillOrder++,
        })
        .onConflictDoUpdate({
          target: skills.name,
          set: {
            categoryId: category.id,
            categoryTitle: category.title,
            categorySubtitle: category.subtitle,
            context: skill.context,
            level: skill.level,
            rating,
            sortOrder: skillOrder - 1,
          },
        });
    }
  }

  console.log(`Seeding ${portfolioData.experience.length} experiences...`);
  for (const [index, item] of portfolioData.experience.entries()) {
    await db
      .insert(experiences)
      .values({
        slug: item.id,
        role: item.role,
        company: item.company,
        location: item.location,
        period: item.period,
        current: Boolean(item.current),
        summary: item.summary,
        achievements: [...item.achievements],
        stack: [...item.stack],
        sortOrder: index,
      })
      .onConflictDoUpdate({
        target: experiences.slug,
        set: {
          role: item.role,
          company: item.company,
          location: item.location,
          period: item.period,
          current: Boolean(item.current),
          summary: item.summary,
          achievements: [...item.achievements],
          stack: [...item.stack],
          sortOrder: index,
        },
      });
  }

  console.log(`Seeding ${portfolioData.courses.length} courses...`);
  for (const [index, course] of portfolioData.courses.entries()) {
    await db
      .insert(courses)
      .values({
        slug: course.id,
        title: course.title,
        provider: course.provider,
        year: course.year,
        duration: course.duration,
        focus: course.focus,
        takeaways: [...course.takeaways],
        credentialUrl: course.credentialUrl ?? null,
        sortOrder: index,
      })
      .onConflictDoUpdate({
        target: courses.slug,
        set: {
          title: course.title,
          provider: course.provider,
          year: course.year,
          duration: course.duration,
          focus: course.focus,
          takeaways: [...course.takeaways],
          credentialUrl: course.credentialUrl ?? null,
          sortOrder: index,
        },
      });
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    console.log(`Seeding owner user (${adminEmail})...`);
    await db
      .insert(ownerUsers)
      .values({
        email: adminEmail,
        passwordHash: hashPassword(adminPassword),
      })
      .onConflictDoUpdate({
        target: ownerUsers.email,
        set: {
          passwordHash: hashPassword(adminPassword),
          updatedAt: new Date(),
        },
      });
  } else {
    console.log(
      "Skipping owner_users seed (set ADMIN_EMAIL and ADMIN_PASSWORD to seed an admin login).",
    );
  }

  console.log("Seeding owner profile...");
  await db
    .insert(ownerProfile)
    .values({
      name: portfolioData.profile.name,
      handle: portfolioData.profile.handle,
      title: portfolioData.profile.title,
      headline: portfolioData.profile.headline,
      subheadline: portfolioData.profile.subheadline,
      location: portfolioData.profile.location,
      availability: portfolioData.profile.availability,
      email: portfolioData.profile.email,
      stats: [...portfolioData.profile.stats],
      socials: [...portfolioData.profile.socials],
    })
    .onConflictDoNothing();

  await sql.end();
  console.log("Database seed completed successfully.");
}

seed().catch((error) => {
  console.error("Database seed failed:", error);
  process.exit(1);
});
