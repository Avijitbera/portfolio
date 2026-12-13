"use client";

import { Briefcase } from "@phosphor-icons/react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";
import { Reveal, SpotlightCard } from "@/components/motion/primitives";
import type { ExperienceItem } from "@/data/portfolio";
import { cn } from "@/lib/utils";

  export function ExperienceSection({
    experience,
  }: {
    experience: ExperienceItem[];
  }) {
    const timelineRef = useRef<HTMLDivElement>(null);
    const prefersReduced = useReducedMotion();

    const { scrollYProgress } = useScroll({
      target: timelineRef,
      offset: ["start 75%", "end 60%"],
    });

    const scaleY = useSpring(scrollYProgress, {
      stiffness: 180,
      damping: 28,
      restDelta: 0.001,
    });

    return (
      <section
        id="experience"
        className="relative border-b border-border/70 py-20 sm:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="max-w-2xl">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-signal">
                03 / Experience
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Roles &amp; engineering impact
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Hands-on product engineering across real-time SaaS, checkout
                infrastructure, and client delivery.
              </p>
            </div>
          </Reveal>

          <div ref={timelineRef} className="relative mt-12 pl-7 sm:pl-10">
            <div
              aria-hidden="true"
              className="absolute bottom-2 left-2.5 top-2 w-px bg-border sm:left-3.5"
            />

            {!prefersReduced && (
              <motion.div
                aria-hidden="true"
                style={{ scaleY }}
                className="absolute bottom-2 left-2.5 top-2 w-px origin-top bg-signal sm:left-3.5"
              />
            )}

            <div className="space-y-8">
                {
                  experience.map((item, index) => (
                    <Reveal key={item.id} delay={index * 0.06}>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute -left-[25px] top-6 flex size-4 items-center justify-center rounded-full border sm:-left-[33px]",
                            item.current
                              ? "border-signal bg-background shadow-[0_0_12px_var(--signal)]"
                              : "border-border bg-card",
                          )}
                        >
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              item.current ? "bg-signal" : "bg-muted-foreground",
                            )}
                          />
                        </span>

                        <SpotlightCard className="p-6">
                          <div className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg font-semibold tracking-tight text-foreground">
                                  {item.role}
                                </h3>
                                {item.current && (
                                  <span className="rounded-full border border-signal/35 bg-signal-muted px-2.5 py-0.5 font-mono text-[10px] font-medium text-signal">
                                    Current
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5 text-foreground">
                                  <Briefcase
                                    className="size-3.5 text-signal"
                                    weight="duotone"
                                  />
                                  {item.company}
                                </span>
                                <span>·</span>
                                <span>{item.location}</span>
                              </div>
                            </div>

                            <span className="w-fit rounded-md border border-border bg-background/60 px-2.5 py-1 font-mono text-xs text-muted-foreground">
                              {item.period}
                            </span>
                          </div>

                          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                            {item.summary}
                          </p>

                          <ul className="mt-4 space-y-2">
                            {item.achievements.map((achievement) => (
                              <li
                                key={achievement}
                                className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                              >
                                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-signal/80" />
                                <span>{achievement}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-5 flex flex-wrap gap-1.5">
                            {item.stack.map((tech) => (
                              <span
                                key={tech}
                                className="rounded border border-border/80 bg-secondary/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </SpotlightCard>
                      </div>
                    </Reveal>
                  ))
                }
          </div>
          </div>
        </div>
      </section>
    );
  }
