"use client";

import { ArrowUpRight, Stack } from "@phosphor-icons/react";
import { useLenisControl } from "@/components/motion/motion-provider";
import {
  Reveal,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/primitives";
import type { Project, SkillCategory } from "@/data/portfolio";
import { cn } from "@/lib/utils";

interface SkillsSectionProps {
  skillCategories: SkillCategory[];
  projects: Project[];
  activeSkillFilter: string | null;
  onSelectSkill: (skillName: string) => void;
}

export function SkillsSection({
  skillCategories,
  projects,
  activeSkillFilter,
  onSelectSkill,
}: SkillsSectionProps) {
  const { scrollToTarget } = useLenisControl();

  const countMatchingProjects = (skillName: string) =>
      projects.filter((project) =>
        project.stack.some(
          (tech) => tech.toLowerCase() === skillName.toLowerCase(),
        ),
      ).length;

  const handleSkillClick = (skillName: string, matchCount: number) => {
    if (matchCount === 0) return;
    onSelectSkill(skillName);
    scrollToTarget("#projects");
  };

  return (
    <section
      id="skills"
      className="relative border-b border-border/70 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-signal">
                02 / Technical Stack
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Tools I ship with daily
              </h2>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Organized by how I use them in production. Select any stack tag
                with linked projects to filter the work showcase above.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Stack className="size-4 text-signal" weight="duotone" />
              <span>Interactive project cross-filtering enabled</span>
            </div>
          </div>
        </Reveal>

        <StaggerContainer className="mt-10 grid gap-5 md:grid-cols-2">
            {
              skillCategories.map((category) => (
                <StaggerItem key={category.id}>
                  <SpotlightCard className="h-full p-6">
                    <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-4">
                      <div>
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">
                          {category.title}
                        </h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {category.subtitle}
                        </p>
                      </div>
                      <span className="rounded-md border border-border bg-background/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {category.skills.length} tools
                      </span>
                    </div>

                    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                      {category.skills.map((skill) => {
                        const matchCount = countMatchingProjects(skill.name);
                        const isSelected =
                          activeSkillFilter?.toLowerCase() ===
                          skill.name.toLowerCase();
                        const rating =
                          skill.rating ??
                          (skill.level === "Core"
                            ? 92
                            : skill.level === "Proficient"
                              ? 78
                              : 58);

                        return (
                          <button
                            key={skill.name}
                            type="button"
                            disabled={matchCount === 0}
                            onClick={() => handleSkillClick(skill.name, matchCount)}
                            className={cn(
                              "group/skill flex flex-col justify-between rounded-lg border p-3 text-left transition-all",
                              isSelected
                                ? "border-signal bg-signal-muted"
                                : "border-border/80 bg-background/50",
                              matchCount > 0
                                ? "cursor-pointer hover:border-signal/50 hover:bg-secondary/60"
                                : "cursor-default opacity-90",
                            )}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs font-semibold text-foreground">
                                  {skill.name}
                                </span>
                                <span
                                  className={cn(
                                    "font-mono text-[10px]",
                                    matchCount > 0
                                      ? "inline-flex items-center gap-0.5 text-signal"
                                      : "text-muted-foreground",
                                  )}
                                >
                                  {matchCount > 0 ? (
                                    <>
                                      <span>{matchCount} proj</span>
                                      <ArrowUpRight className="size-3 transition-transform group-hover/skill:-translate-y-0.5 group-hover/skill:translate-x-0.5" />
                                    </>
                                  ) : (
                                    skill.level
                                  )}
                                </span>
                              </div>
                              <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                                {skill.context}
                              </p>
                            </div>

                            <div className="mt-2.5 flex items-center gap-2">
                              <div className="h-1 flex-1 overflow-hidden rounded-full bg-border/70">
                                <div
                                  className="h-full rounded-full bg-signal/80"
                                  style={{ width: `${rating}%` }}
                                />
                              </div>
                              <span className="font-mono text-[9px] text-muted-foreground">
                                {skill.level} · {rating}%
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              ))
            }
        </StaggerContainer>
      </div>
    </section>
  );
}
