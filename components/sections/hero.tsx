"use client";

import {
  ArrowDown,
  ArrowUpRight,
  GitBranch,
  GithubLogo,
  RocketLaunch,
  Terminal,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useLenisControl } from "@/components/motion/motion-provider";
import {
  KineticText,
  Magnetic,
  SpotlightCard,
} from "@/components/motion/primitives";
import type {
  CourseItem,
  ExperienceItem,
  Project,
} from "@/data/portfolio";
import type { DynamicPortfolioData } from "@/lib/portfolio-queries";

  interface HeroSectionProps {
    profile: DynamicPortfolioData["profile"];
    projects: Project[];
    courses: CourseItem[];
    experience: ExperienceItem[];
  }

  export function HeroSection({
    profile,
    projects,
    courses,
    experience,
  }: HeroSectionProps) {
    const { scrollToTarget } = useLenisControl();
    const prefersReduced = useReducedMotion();

    const productionCount = projects.filter(
      (p) => p.kind === "production",
    ).length;
    const githubCount = projects.filter((p) => p.kind === "github").length;
    const githubUrl =
      profile.socials.find((s) => s.label === "GitHub")?.href ??
      "https://github.com";

    return (
      <section className="relative overflow-hidden border-b border-border/70">
        <div
          aria-hidden="true"
          className="bg-tech-grid pointer-events-none absolute inset-0 opacity-75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-[460px] max-w-4xl rounded-full bg-signal/12 blur-[120px]"
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-24">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="mb-6 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-border bg-card/85 px-3.5 py-1.5 backdrop-blur-sm"
              >
                <span className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-signal" />
                </span>
                <span className="font-mono text-xs text-foreground">
                  {profile.availability}
                </span>
                <span className="hidden text-border sm:inline">|</span>
                <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                  {profile.location}
                </span>
              </motion.div>

              <motion.p
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.05 }}
                className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-signal"
              >
                {profile.name} · {profile.title}
              </motion.p>

              <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
                <KineticText key={profile.headline} text={profile.headline} delay={0.1} />
              </h1>

              <motion.p
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
              >
                {profile.subheadline}
              </motion.p>

              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="mt-8 flex flex-wrap items-center gap-3.5"
              >
                <Magnetic>
                  <button
                    type="button"
                    onClick={() => scrollToTarget("#projects")}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 font-mono text-xs font-medium text-background transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Explore Projects</span>
                    <ArrowDown className="size-3.5" weight="bold" />
                  </button>
                </Magnetic>

                <Magnetic strength={0.2}>
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card/85 px-5 font-mono text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <GithubLogo className="size-4" weight="duotone" />
                    <span>GitHub Profile</span>
                    <ArrowUpRight className="size-3.5 text-muted-foreground" />
                  </a>
                </Magnetic>

                <button
                  type="button"
                  onClick={() => scrollToTarget("#contact")}
                  className="inline-flex h-11 items-center px-3 font-mono text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                  Get in touch →
                </button>
              </motion.div>
            </div>

            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : { opacity: 0, y: 20, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="lg:col-span-5"
            >
              <SpotlightCard className="border-border/90 bg-card/90 shadow-2xl shadow-black/20">
                <div className="flex items-center justify-between border-b border-border/80 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-rose-500/80" />
                    <span className="size-2.5 rounded-full bg-amber-400/80" />
                    <span className="size-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    telemetry.ts
                  </span>
                  <Terminal className="size-3.5 text-signal" weight="duotone" />
                </div>

                <div className="space-y-4 p-5 font-mono text-xs">
                  <div className="space-y-2 rounded-lg border border-border/70 bg-background/60 p-3.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>release_targets</span>
                      <span className="text-signal">active</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => scrollToTarget("#projects")}
                        className="flex items-center gap-2 rounded-md border border-border/80 bg-card px-2.5 py-2 text-left transition-colors hover:border-signal/50"
                      >
                        <RocketLaunch
                          className="size-4 shrink-0 text-signal"
                          weight="duotone"
                        />
                        <div>
                          <div className="font-semibold text-foreground">
                            {productionCount} Live
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            Production
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => scrollToTarget("#projects")}
                        className="flex items-center gap-2 rounded-md border border-border/80 bg-card px-2.5 py-2 text-left transition-colors hover:border-signal/50"
                      >
                        <GitBranch
                          className="size-4 shrink-0 text-sky-400"
                          weight="duotone"
                        />
                        <div>
                          <div className="font-semibold text-foreground">
                            {githubCount} Repos
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            GitHub OSS
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 text-[11px]">
                    <div className="text-muted-foreground">
                      <span className="text-signal">$</span> background --verify
                    </div>
                    <div className="rounded-lg border border-border/70 bg-background/50 p-3 leading-relaxed text-muted-foreground">
                      <div>
                        <span className="text-foreground">experience:</span>{" "}
                        {experience.length > 0
                          ? `${experience.length} roles (${experience[0].period})`
                          : "0 roles"}
                      </div>
                      <div>
                        <span className="text-foreground">learning:</span>{" "}
                        {courses.length} intensive courses & workshops
                      </div>
                      <div>
                        <span className="text-foreground">focus:</span>{" "}
                        Next.js, TypeScript, Motion, Distributed APIs
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {[
                      { label: "jump: #projects", target: "#projects" },
                      { label: "jump: #skills", target: "#skills" },
                      { label: "jump: #courses", target: "#courses" },
                    ].map((cmd) => (
                      <button
                        key={cmd.target}
                        type="button"
                        onClick={() => scrollToTarget(cmd.target)}
                        className="rounded-md border border-border/80 bg-secondary/60 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-signal/40 hover:text-foreground"
                      >
                        {cmd.label}
                      </button>
                    ))}
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          </div>

          {profile.stats.length > 0 && (
            <motion.div
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.5 }}
              className="mt-14 grid grid-cols-2 gap-4 border-t border-border/70 pt-8 sm:grid-cols-4"
            >
              {profile.stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-border/60 bg-card/50 px-4 py-3.5"
                >
                  <div className="font-mono text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    {stat.value}
                  </div>
                  <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    {stat.label}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </div>
      </section>
    );
  }
