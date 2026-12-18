"use client";

import {
  ArrowUpRight,
  GitBranch,
  GithubLogo,
  Globe,
  RocketLaunch,
  X,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Reveal, SpotlightCard } from "@/components/motion/primitives";
import type { Project, ProjectKind } from "@/data/portfolio";
import { cn } from "@/lib/utils";

type FilterValue = "all" | ProjectKind;

const FILTER_TABS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All Work" },
  { value: "production", label: "Live in Production" },
  { value: "github", label: "GitHub / OSS" },
];

interface ProjectsSectionProps {
  projects: Project[];
  activeSkillFilter: string | null;
  onClearSkillFilter: () => void;
  onOpenProject: (project: Project) => void;
}

export function ProjectsSection({
  projects,
  activeSkillFilter,
  onClearSkillFilter,
  onOpenProject,
}: ProjectsSectionProps) {
  const [filter, setFilter] = useState<FilterValue>("all");

  const filteredProjects = useMemo(() => {
      return projects.filter((project) => {
        const matchesKind = filter === "all" || project.kind === filter;
        const matchesSkill =
          !activeSkillFilter ||
          project.stack.some(
            (tech) => tech.toLowerCase() === activeSkillFilter.toLowerCase(),
          );
        return matchesKind && matchesSkill;
      });
  }, [projects, filter, activeSkillFilter]);

  const counts = useMemo(
    () => ({
      all: projects.length,
      production: projects.filter((p) => p.kind === "production").length,
      github: projects.filter((p) => p.kind === "github").length,
    }),
    [projects],
  );

  return (
    <section
      id="projects"
      className="relative border-b border-border/70 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-signal">
                01 / Selected Work
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Production systems &amp; open-source code
              </h2>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                A mix of live deployed web applications serving real users and
                focused developer tools published on GitHub.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter projects by deployment type"
                className="inline-flex rounded-xl border border-border bg-card/80 p-1"
              >
                {FILTER_TABS.map((tab) => {
                  const isActive = filter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setFilter(tab.value)}
                      className={cn(
                        "relative rounded-lg px-3 py-1.5 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="project-filter-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-lg border border-border bg-secondary"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <span>{tab.label}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {counts[tab.value]}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Reveal>

        <AnimatePresence>
          {activeSkillFilter && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-5 flex items-center gap-2"
            >
              <span className="font-mono text-xs text-muted-foreground">
                Filtered by skill:
              </span>
              <button
                type="button"
                onClick={onClearSkillFilter}
                className="inline-flex items-center gap-1.5 rounded-full border border-signal/40 bg-signal-muted px-3 py-1 font-mono text-xs text-foreground transition-colors hover:border-signal"
              >
                <span>{activeSkillFilter}</span>
                <X className="size-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {filteredProjects.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
            <p className="font-mono text-sm text-muted-foreground">
              No projects match both{" "}
              <span className="text-foreground">{filter}</span> and{" "}
              <span className="text-foreground">{activeSkillFilter}</span>.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                onClearSkillFilter();
              }}
              className="mt-4 inline-flex items-center rounded-lg border border-border bg-card px-4 py-2 font-mono text-xs text-foreground hover:border-signal/50"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <motion.div
            layout
            className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((project) => {
                const isProd = project.kind === "production";
                return (
                  <motion.article
                    key={project.slug}
                    layout
                    initial={{ opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full"
                  >
                    <SpotlightCard className="flex h-full flex-col">
                      <div className="flex h-full flex-col justify-between p-6">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px]",
                                isProd
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400"
                                  : "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400",
                              )}
                            >
                              {isProd ? (
                                <>
                                  <span className="size-1.5 animate-pulse rounded-full bg-current" />
                                  <RocketLaunch
                                    className="size-3"
                                    weight="duotone"
                                  />
                                </>
                              ) : (
                                <GitBranch
                                  className="size-3"
                                  weight="duotone"
                                />
                              )}
                              <span>
                                {isProd ? "Production" : "GitHub OSS"}
                              </span>
                            </span>

                            <span className="font-mono text-[11px] text-muted-foreground">
                              {project.year}
                            </span>
                          </div>

                          <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
                            {project.title}
                          </h3>
                          <p className="mt-1 text-xs font-medium text-signal">
                            {project.tagline}
                          </p>
                          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                            {project.summary}
                          </p>

                          <div className="mt-5 grid grid-cols-3 gap-2 rounded-lg border border-border/70 bg-background/50 p-2.5">
                            {project.metrics.map((metric) => (
                              <div key={metric.label} className="min-w-0">
                                <div className="truncate font-mono text-xs font-semibold text-foreground">
                                  {metric.value}
                                </div>
                                <div className="truncate font-mono text-[10px] text-muted-foreground">
                                  {metric.label}
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {project.stack.slice(0, 4).map((tech) => (
                              <span
                                key={tech}
                                className="rounded border border-border/80 bg-secondary/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                              >
                                {tech}
                              </span>
                            ))}
                            {project.stack.length > 4 && (
                              <span className="rounded border border-border/80 bg-secondary/40 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                                +{project.stack.length - 4}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-6 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
                          <button
                            type="button"
                            onClick={() => onOpenProject(project)}
                            className="inline-flex items-center gap-1 font-mono text-xs font-medium text-foreground transition-colors hover:text-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span>Case study</span>
                            <ArrowUpRight className="size-3.5" />
                          </button>

                          <div className="flex items-center gap-2">
                            {project.kind !== "production" && project.githubUrl && (
                              <a
                                href={project.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${project.title} source on GitHub`}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background/60 text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                              >
                                <GithubLogo
                                  className="size-4"
                                  weight="duotone"
                                />
                              </a>
                            )}

                            {(project.liveUrl ||
                              project.links?.find((l) => l.kind === "production")) && (
                              <a
                                href={
                                  project.liveUrl ||
                                  project.links?.find((l) => l.kind === "production")?.url
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Visit live ${project.title} app`}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-signal/35 bg-signal-muted px-2.5 font-mono text-[11px] font-medium text-foreground transition-colors hover:border-signal"
                              >
                                <Globe className="size-3.5 text-signal" />
                                <span>Live</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </SpotlightCard>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  );
}
