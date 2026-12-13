"use client";

import { ArrowUpRight, BookOpen, Certificate } from "@phosphor-icons/react";
import {
  Reveal,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/primitives";
import type { CourseItem } from "@/data/portfolio";

  export function CoursesSection({ courses }: { courses: CourseItem[] }) {
    return (
      <section
        id="courses"
        className="relative border-b border-border/70 py-20 sm:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-signal">
                  04 / Courses &amp; Continuous Learning
                </span>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Focused technical training
                </h2>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Instead of traditional degree coursework, my foundation is built
                  through specialized engineering programs, workshops, and
                  production capstones.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <Certificate className="size-4 text-signal" weight="duotone" />
                <span>{courses.length} featured programs</span>
              </div>
            </div>
          </Reveal>

          <StaggerContainer className="mt-10 grid gap-5 md:grid-cols-2">
              {
                courses.map((course) => (
                  <StaggerItem key={course.id}>
                    <SpotlightCard className="flex h-full flex-col p-6">
                      <div className="flex h-full flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                              <BookOpen
                                className="size-3.5 text-signal"
                                weight="duotone"
                              />
                              <span>{course.provider}</span>
                            </span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {course.year}
                            </span>
                          </div>

                          <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
                            {course.title}
                          </h3>
                          <p className="mt-1 font-mono text-xs text-signal">
                            {course.focus}
                          </p>

                          <ul className="mt-4 space-y-2">
                            {course.takeaways.map((takeaway) => (
                              <li
                                key={takeaway}
                                className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                              >
                                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-signal/80" />
                                <span>{takeaway}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-4 font-mono text-[11px] text-muted-foreground">
                          <span>{course.duration}</span>
                          {course.credentialUrl && (
                            <a
                              href={course.credentialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-foreground transition-colors hover:text-signal"
                            >
                              <span>Program</span>
                              <ArrowUpRight className="size-3.5" />
                            </a>
                          )}
                        </div>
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
