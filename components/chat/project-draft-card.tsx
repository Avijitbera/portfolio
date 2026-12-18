"use client";

import {
  Check,
  Database,
  GitBranch,
  RocketLaunch,
  Sparkle,
  Trash,
  User,
  X,
} from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SuggestedSkillItem } from "@/lib/github/analyze-repo";
import { getOwnerAuthHeaders } from "@/lib/owner-session-client";
import type {
  CourseInput,
  ProjectInput,
  SkillInput,
  ExperienceInput,
  ProfileInput,
} from "@/lib/portfolio-schema";
import { cn } from "@/lib/utils";

export type DraftPayload =
  | {
      type: "draft_ready";
      action: "upsert_project";
      mode?: string;
      draft: ProjectInput;
      suggestedSkills?: SuggestedSkillItem[];
      readmeChunkEstimate?: number;
      repoMeta?: {
        fullName: string;
        repos?: string[];
        stars: number;
        forks: number;
        primaryLanguage: string | null;
        hasReadme: boolean;
      };
    }
  | {
      type: "draft_ready";
      action: "delete_project";
      slug: string;
      title: string;
    }
  | {
      type: "draft_ready";
      action: "upsert_skill";
      draft: SkillInput;
    }
  | {
      type: "draft_ready";
      action: "delete_skill";
      skillName: string;
    }
  | {
      type: "draft_ready";
      action: "upsert_experience";
      draft: ExperienceInput;
    }
  | {
      type: "draft_ready";
      action: "delete_experience";
      slug: string;
      title: string;
    }
  | {
      type: "draft_ready";
      action: "upsert_course";
      draft: CourseInput;
    }
  | {
      type: "draft_ready";
      action: "delete_course";
      slug: string;
      title: string;
    }
  | {
      type: "draft_ready";
      action: "update_profile";
      draft: ProfileInput;
    };

export function ProjectDraftCard({
  payload,
  onMutated,
}: {
  payload: DraftPayload;
  onMutated?: (message: string) => void;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<
    "idle" | "saving" | "saved" | "discarded" | "error"
  >("idle");
  const [resultNote, setResultNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedSkillNames, setSelectedSkillNames] = useState<string[]>(() =>
    payload.action === "upsert_project" && payload.suggestedSkills
      ? payload.suggestedSkills.map((s) => s.name)
      : [],
  );

  if (status === "discarded") {
    return (
      <div className="mt-2 rounded-xl border border-dashed border-border bg-background/50 px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground">
        Draft discarded — no changes were saved.
      </div>
    );
  }

  const toggleSkill = (name: string) => {
    setSelectedSkillNames((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
    );
  };

  const handleConfirm = async () => {
    setStatus("saving");
    setErrorMsg(null);

    let requestBody: unknown;
    if (payload.action === "upsert_project") {
      const skillsToSave = (payload.suggestedSkills ?? [])
        .filter((s) => selectedSkillNames.includes(s.name))
        .map((s) => ({
          categoryId: s.categoryId,
          name: s.name,
          context: s.context,
          level: s.level,
          rating: s.rating,
        }));

      requestBody = {
        action: "upsert_project",
        project: payload.draft,
        ...(skillsToSave.length > 0 ? { skills: skillsToSave } : {}),
      };
    } else if (payload.action === "delete_project") {
      requestBody = { action: "delete_project", slug: payload.slug };
    } else if (payload.action === "upsert_skill") {
      requestBody = { action: "upsert_skill", skill: payload.draft };
    } else if (payload.action === "delete_skill") {
      requestBody = { action: "delete_skill", skillName: payload.skillName };
    } else if (payload.action === "upsert_experience") {
      requestBody = { action: "upsert_experience", experience: payload.draft };
    } else if (payload.action === "delete_experience") {
      requestBody = { action: "delete_experience", slug: payload.slug };
    } else if (payload.action === "upsert_course") {
      requestBody = { action: "upsert_course", course: payload.draft };
    } else if (payload.action === "delete_course") {
      requestBody = { action: "delete_course", slug: payload.slug };
    } else {
      requestBody = { action: "update_profile", profile: payload.draft };
    }

    try {
      const response = await fetch("/api/portfolio/mutate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getOwnerAuthHeaders(),
        },
        body: JSON.stringify(requestBody),
      });

      const resJson = (await response.json()) as {
        ok?: boolean;
        error?: string;
        indexedChunks?: number;
        updatedSkillsCount?: number;
        vectorWarning?: string;
      };

      if (!response.ok || !resJson.ok) {
        setStatus("error");
        setErrorMsg(resJson.error ?? "Failed to save mutation.");
        return;
      }

      const skillsSummary =
        resJson.updatedSkillsCount && resJson.updatedSkillsCount > 0
          ? ` & updated ${resJson.updatedSkillsCount} skill(s)`
          : "";

      const note =
        payload.action === "upsert_project"
          ? `Saved project, indexed ${resJson.indexedChunks ?? 0} vector chunk(s)${skillsSummary}.${resJson.vectorWarning ? ` (${resJson.vectorWarning})` : ""}`
          : "Saved changes to live portfolio database.";

      setStatus("saved");
      setResultNote(note);
      router.refresh();
      onMutated?.(note);
    } catch {
      setStatus("error");
      setErrorMsg("Network error while saving to database.");
    }
  };

  return (
    <div className="mt-2 rounded-xl border border-signal/35 bg-background/85 p-3.5">
      {payload.action === "upsert_project" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-signal">
              {payload.draft.kind === "production" ? (
                <RocketLaunch className="size-3.5" weight="duotone" />
              ) : (
                <GitBranch className="size-3.5" weight="duotone" />
              )}
              <span>
                {payload.mode === "github_import"
                  ? "GitHub PAT Import Draft"
                  : payload.mode === "update"
                    ? "Project Update Draft"
                    : "New Project Draft"}
              </span>
            </span>

            {typeof payload.readmeChunkEstimate === "number" && (
              <span className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                <Database className="size-3 text-signal" />
                <span>{payload.readmeChunkEstimate} vector chunks</span>
              </span>
            )}
          </div>

          <div>
            <div className="text-sm font-semibold text-foreground">
              {payload.draft.title}
            </div>
            <div className="text-xs text-signal">{payload.draft.tagline}</div>
            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
              {payload.draft.summary}
            </p>
          </div>

          <div className="flex flex-wrap gap-1">
            {payload.draft.stack.slice(0, 6).map((tech) => (
              <span
                key={tech}
                className="rounded border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
              >
                {tech}
              </span>
            ))}
          </div>

          {((payload.draft.githubRepos && payload.draft.githubRepos.length > 0) ||
            (payload.draft.links && payload.draft.links.length > 0) ||
            payload.draft.liveUrl) && (
            <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
              {payload.draft.liveUrl && (
                <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
                  Live: {payload.draft.liveUrl}
                </span>
              )}
              {(payload.draft.links ?? []).map((link) => (
                <span
                  key={`${link.kind}-${link.url}`}
                  className="rounded border border-border bg-card px-2 py-0.5 text-muted-foreground"
                >
                  {link.label}: {link.url}
                </span>
              ))}
              {(payload.draft.githubRepos ?? []).map((repo) => (
                <span
                  key={repo}
                  className="rounded border border-border/80 bg-background/60 px-2 py-0.5 text-muted-foreground"
                >
                  repo: {repo}
                </span>
              ))}
            </div>
          )}

          {payload.suggestedSkills && payload.suggestedSkills.length > 0 && (
            <div className="space-y-2 rounded-lg border border-border/80 bg-card/60 p-2.5">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  <Sparkle className="size-3 text-signal" weight="duotone" />
                  <span>
                    Rated Skills ({selectedSkillNames.length}/
                    {payload.suggestedSkills.length})
                  </span>
                </span>
                <span className="text-muted-foreground">
                  Click to toggle
                </span>
              </div>

              <div className="grid gap-1.5">
                {payload.suggestedSkills.map((skill) => {
                  const checked = selectedSkillNames.includes(skill.name);
                  const upgraded =
                    typeof skill.previousRating === "number" &&
                    skill.rating > skill.previousRating;

                  return (
                    <button
                      key={skill.name}
                      type="button"
                      disabled={status === "saving" || status === "saved"}
                      onClick={() => toggleSkill(skill.name)}
                      className={cn(
                        "flex flex-col gap-1 rounded-md border px-2.5 py-1.5 text-left transition-colors",
                        checked
                          ? "border-signal/45 bg-background/80"
                          : "border-border/60 bg-background/30 opacity-55",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "inline-flex size-3.5 items-center justify-center rounded border",
                              checked
                                ? "border-signal bg-signal text-background"
                                : "border-border",
                            )}
                          >
                            {checked && <Check className="size-2.5" weight="bold" />}
                          </span>
                          <span className="font-semibold text-foreground">
                            {skill.name}
                          </span>
                          <span className="text-[9px] text-muted-foreground">
                            {skill.isNew
                              ? "new"
                              : upgraded
                                ? `↑ ${skill.previousRating}%`
                                : "sync"}
                          </span>
                        </div>

                        <span className="text-signal">
                          {skill.level} · {skill.rating}%
                        </span>
                      </div>

                      <div className="h-1 w-full overflow-hidden rounded-full bg-border/70">
                        <div
                          className="h-full rounded-full bg-signal transition-all"
                          style={{ width: `${skill.rating}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {payload.action === "delete_project" && (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-destructive">
            <Trash className="size-3.5" />
            <span>Delete Project</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Remove <span className="text-foreground">{payload.title}</span> (
            <code>{payload.slug}</code>) and its vector embeddings from
            PostgreSQL?
          </p>
        </div>
      )}

      {payload.action === "upsert_skill" && (
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] font-semibold text-signal">
            Skill Update Draft · {payload.draft.categoryId}
          </div>
          <div className="text-sm font-semibold text-foreground">
            {payload.draft.name}{" "}
            <span className="font-mono text-[11px] font-normal text-muted-foreground">
              ({payload.draft.level} · {payload.draft.rating}%)
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {payload.draft.context}
          </p>
        </div>
      )}

      {payload.action === "delete_skill" && (
        <div className="space-y-1">
          <div className="font-mono text-xs font-semibold text-destructive">
            Remove Skill
          </div>
          <p className="text-xs text-muted-foreground">
            Delete <span className="text-foreground">{payload.skillName}</span>{" "}
            from your live skills matrix?
          </p>
        </div>
      )}

      {payload.action === "upsert_experience" && (
        <div className="space-y-2">
          <div className="font-mono text-[11px] font-semibold text-signal">
            Experience Entry Draft
          </div>
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="text-sm font-semibold text-foreground">
                  {payload.draft.role}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {payload.draft.company} · {payload.draft.location}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-signal">
                  {payload.draft.period}
                  {payload.draft.current && " · Current"}
                </div>
              </div>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {payload.draft.summary}
            </p>

            <div className="mt-2 space-y-1">
              <div className="font-mono text-[10px] text-muted-foreground">
                Key Achievements:
              </div>
              {payload.draft.achievements.slice(0, 3).map((achievement, idx) => (
                <div
                  key={idx}
                  className="flex gap-1.5 text-xs text-muted-foreground"
                >
                  <span className="text-signal">•</span>
                  <span className="flex-1">{achievement}</span>
                </div>
              ))}
              {payload.draft.achievements.length > 3 && (
                <div className="font-mono text-[10px] text-muted-foreground">
                  + {payload.draft.achievements.length - 3} more
                </div>
              )}
            </div>

            <div className="mt-2 flex flex-wrap gap-1">
              {payload.draft.stack.slice(0, 8).map((tech) => (
                <span
                  key={tech}
                  className="rounded border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {payload.action === "delete_experience" && (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-destructive">
            <Trash className="size-3.5" />
            <span>Delete Experience</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Remove <span className="text-foreground">{payload.title}</span> (
            <code>{payload.slug}</code>) from your work history?
          </p>
        </div>
      )}

      {payload.action === "upsert_course" && (
        <div className="space-y-2">
          <div className="font-mono text-[11px] font-semibold text-signal">
            Course / Training Draft
          </div>
          <div>
            <div className="text-sm font-semibold text-foreground">
              {payload.draft.title}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {payload.draft.provider} · {payload.draft.year} ·{" "}
              {payload.draft.duration}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {payload.draft.focus}
            </p>
            <div className="mt-2 space-y-1">
              {payload.draft.takeaways.slice(0, 3).map((takeaway, idx) => (
                <div
                  key={idx}
                  className="flex gap-1.5 text-xs text-muted-foreground"
                >
                  <span className="text-signal">•</span>
                  <span>{takeaway}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {payload.action === "delete_course" && (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-destructive">
            <Trash className="size-3.5" />
            <span>Delete Course</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Remove <span className="text-foreground">{payload.title}</span> (
            <code>{payload.slug}</code>) from your courses?
          </p>
        </div>
      )}

      {payload.action === "update_profile" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-signal">
            <User className="size-4" weight="duotone" />
            <span>Profile Update Draft</span>
          </div>

          <div className="space-y-2">
            <div>
              <div className="text-sm font-semibold text-foreground">
                {payload.draft.name}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                {payload.draft.handle}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-foreground">
                {payload.draft.title}
              </div>
              <p className="mt-1 text-xs text-signal">
                {payload.draft.headline}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {payload.draft.subheadline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-2 font-mono text-[10px] text-muted-foreground">
              <span>{payload.draft.location}</span>
              <span>•</span>
              <span>{payload.draft.availability}</span>
              <span>•</span>
              <span>{payload.draft.email}</span>
            </div>

            {payload.draft.stats.length > 0 && (
              <div className="space-y-1">
                <div className="font-mono text-[10px] text-muted-foreground">
                  Stats:
                </div>
                <div className="flex flex-wrap gap-2">
                  {payload.draft.stats.map((stat, idx) => (
                    <div
                      key={idx}
                      className="rounded border border-border bg-secondary/70 px-2 py-1"
                    >
                      <div className="text-[10px] text-muted-foreground">
                        {stat.label}
                      </div>
                      <div className="font-mono text-xs font-semibold text-foreground">
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {payload.draft.socials.length > 0 && (
              <div className="space-y-1">
                <div className="font-mono text-[10px] text-muted-foreground">
                  Social Links:
                </div>
                {payload.draft.socials.map((social, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded border border-border bg-background/60 px-2 py-1 text-xs"
                  >
                    <span className="font-semibold text-foreground">
                      {social.label}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {social.handle}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="mt-2 font-mono text-[11px] text-destructive">
          {errorMsg}
        </p>
      )}

      {status === "saved" ? (
        <div className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
          <Check className="size-3.5" weight="bold" />
          <span>{resultNote}</span>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-end gap-2 border-t border-border/70 pt-2.5">
          <button
            type="button"
            disabled={status === "saving"}
            onClick={() => setStatus("discarded")}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
          >
            <X className="size-3" />
            <span>Discard</span>
          </button>

          <button
            type="button"
            disabled={status === "saving"}
            onClick={handleConfirm}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-foreground px-3 font-mono text-[11px] font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Check className="size-3.5" weight="bold" />
            <span>
              {status === "saving" ? "Saving..." : "Confirm & Save"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
