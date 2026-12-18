import { asc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import type {
  CourseItem,
  ExperienceItem,
  Project,
  SkillCategory,
  SkillItem,
  SocialLink,
} from "@/data/portfolio";
import { getDb, isDatabaseConfigured } from "@/db";
import { courses, experiences, ownerProfile, projects, skills } from "@/db/schema";
import {
  SKILL_CATEGORY_META,
  inferSkillCategory,
} from "@/lib/skill-categories";

export interface DynamicPortfolioData {
  profile: {
    name: string;
    handle: string;
    title: string;
    headline: string;
    subheadline: string;
    location: string;
    availability: string;
    email: string;
    stats: readonly { label: string; value: string }[];
    socials: readonly SocialLink[];
  };
  projects: Project[];
  skillCategories: SkillCategory[];
  experience: ExperienceItem[];
  courses: CourseItem[];
  source: "database" | "empty";
}

const CATEGORY_ORDER = ["frontend", "backend", "data", "craft"] as const;

function deriveSkillCategoriesFromProjects(
  projectList: Project[],
): SkillCategory[] {
  const skillMap = new Map<
    string,
    { name: string; projects: string[]; categoryId: keyof typeof SKILL_CATEGORY_META }
  >();

  for (const project of projectList) {
    for (const tech of project.stack) {
      const key = tech.trim().toLowerCase();
      if (!key) continue;
      const existing = skillMap.get(key);
      if (existing) {
        if (!existing.projects.includes(project.title)) {
          existing.projects.push(project.title);
        }
      } else {
        skillMap.set(key, {
          name: tech.trim(),
          projects: [project.title],
          categoryId: inferSkillCategory(tech),
        });
      }
    }
  }

  const categoryMap = new Map<string, SkillCategory>();
  for (const entry of skillMap.values()) {
    const rating = Math.min(96, 76 + entry.projects.length * 8);
    const level: SkillItem["level"] =
      rating >= 85 ? "Core" : rating >= 65 ? "Proficient" : "Exploring";
    const meta = SKILL_CATEGORY_META[entry.categoryId];

    const skillItem: SkillItem = {
      name: entry.name,
      context: `Used in ${entry.projects.join(", ")}`,
      level,
      rating,
    };

    const existingCat = categoryMap.get(entry.categoryId);
    if (existingCat) {
      existingCat.skills.push(skillItem);
    } else {
      categoryMap.set(entry.categoryId, {
        id: entry.categoryId,
        title: meta.title,
        subtitle: meta.subtitle,
        skills: [skillItem],
      });
    }
  }

  return Array.from(categoryMap.values()).sort((a, b) => {
    const idxA = CATEGORY_ORDER.indexOf(
      a.id as (typeof CATEGORY_ORDER)[number],
    );
    const idxB = CATEGORY_ORDER.indexOf(
      b.id as (typeof CATEGORY_ORDER)[number],
    );
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

function emptyPortfolio(): DynamicPortfolioData {
  return {
    profile: {
      name: "Portfolio Owner",
      handle: "@portfolio",
      title: "Software Engineer",
      headline: "Building software and shipping products.",
      subheadline: "Use the AI assistant in Super User Mode to set up your portfolio profile, projects, skills, and experience.",
      location: "Remote",
      availability: "Setting up portfolio",
      email: "owner@example.com",
      stats: [],
      socials: [],
    },
    projects: [],
    skillCategories: [],
    experience: [],
    courses: [],
    source: "empty",
  };
}

export async function fetchPortfolioDataUncached(): Promise<DynamicPortfolioData> {
  if (!isDatabaseConfigured()) {
    console.warn("[portfolio-queries] DATABASE_URL not configured. Please set up your database to use the portfolio.");
    return emptyPortfolio();
  }

  try {
    const db = getDb();

    console.log("[portfolio-queries] Fetching data from database...");

    const [profileRows, projectRows, skillRows, experienceRows, courseRows] =
      await Promise.all([
        db.select().from(ownerProfile).limit(1),
        db
          .select()
          .from(projects)
          .orderBy(asc(projects.sortOrder), asc(projects.id)),
        db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)),
        db
          .select()
          .from(experiences)
          .orderBy(asc(experiences.sortOrder), asc(experiences.id)),
        db
          .select()
          .from(courses)
          .orderBy(asc(courses.sortOrder), asc(courses.id)),
      ]);

    console.log("[portfolio-queries] Database fetch results:", {
      profileCount: profileRows.length,
      projectCount: projectRows.length,
      skillCount: skillRows.length,
      experienceCount: experienceRows.length,
      courseCount: courseRows.length,
    });

    if (projectRows.length > 0) {
      console.log("[portfolio-queries] First project from DB:", {
        slug: projectRows[0].slug,
        title: projectRows[0].title,
        kind: projectRows[0].kind,
      });
    }

    // If no profile exists yet, return empty state
    if (profileRows.length === 0) {
      console.log("[portfolio-queries] No profile found, returning empty portfolio");
      return emptyPortfolio();
    }

    const profileRow = profileRows[0];

    const mappedProjects: Project[] = projectRows.map((row) => ({
      slug: row.slug,
      title: row.title,
      tagline: row.tagline,
      summary: row.summary,
      kind: row.kind,
      featured: row.featured,
      year: row.year,
      role: row.role,
      stack: row.stack,
      liveUrl: row.liveUrl ?? undefined,
      githubUrl: row.githubUrl ?? undefined,
      githubRepos: row.githubRepos ?? [],
      links: row.links ?? [],
      statusLabel: row.statusLabel,
      metrics: row.metrics,
      highlights: row.highlights,
      architecture: row.architecture,
      accentColor: row.accentColor,
    }));

    const categoryMap = new Map<string, SkillCategory>();
    for (const row of skillRows) {
      const existing = categoryMap.get(row.categoryId);
      if (existing) {
        existing.skills.push({
          name: row.name,
          context: row.context,
          level: row.level,
          rating: row.rating,
        });
      } else {
        categoryMap.set(row.categoryId, {
          id: row.categoryId,
          title: row.categoryTitle,
          subtitle: row.categorySubtitle,
          skills: [
            {
              name: row.name,
              context: row.context,
              level: row.level,
              rating: row.rating,
            },
          ],
        });
      }
    }

    const mappedCategories = Array.from(categoryMap.values()).sort((a, b) => {
      const idxA = CATEGORY_ORDER.indexOf(
        a.id as (typeof CATEGORY_ORDER)[number],
      );
      const idxB = CATEGORY_ORDER.indexOf(
        b.id as (typeof CATEGORY_ORDER)[number],
      );
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    });

    const mappedExperience: ExperienceItem[] = experienceRows.map((row) => ({
      id: row.slug,
      role: row.role,
      company: row.company,
      location: row.location,
      period: row.period,
      current: row.current,
      summary: row.summary,
      achievements: row.achievements,
      stack: row.stack,
    }));

    const mappedCourses: CourseItem[] = courseRows.map((row) => ({
      id: row.slug,
      title: row.title,
      provider: row.provider,
      year: row.year,
      duration: row.duration,
      focus: row.focus,
      takeaways: row.takeaways,
      credentialUrl: row.credentialUrl ?? undefined,
    }));

    const resolvedSkillCategories =
      mappedCategories.length > 0
        ? mappedCategories
        : mappedProjects.length > 0
          ? deriveSkillCategoriesFromProjects(mappedProjects)
          : [];

    const result = {
      profile: {
        name: profileRow.name,
        handle: profileRow.handle,
        title: profileRow.title,
        headline: profileRow.headline,
        subheadline: profileRow.subheadline,
        location: profileRow.location,
        availability: profileRow.availability,
        email: profileRow.email,
        stats: profileRow.stats,
        socials: profileRow.socials,
      },
      projects: mappedProjects,
      skillCategories: resolvedSkillCategories,
      experience: mappedExperience,
      courses: mappedCourses,
      source: "database" as const,
    };

    console.log("[portfolio-queries] Returning data:", {
      profileName: result.profile.name,
      projectCount: result.projects.length,
      skillCategoryCount: result.skillCategories.length,
      experienceCount: result.experience.length,
      courseCount: result.courses.length,
      source: result.source,
    });

    return result;
  } catch (error) {
    console.error(
      "[portfolio-queries] Database error, returning empty portfolio:",
      error instanceof Error ? error.message : error,
    );
    return emptyPortfolio();
  }
}

export async function getPortfolioData(): Promise<DynamicPortfolioData> {
  "use cache";
  cacheTag("portfolio");
  cacheLife("hours");

  return fetchPortfolioDataUncached();
}
