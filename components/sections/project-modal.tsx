"use client";

import {
  ArrowUpRight,
  GitBranch,
  GithubLogo,
  Globe,
  RocketLaunch,
  X,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { useLenisControl } from "@/components/motion/motion-provider";
import type { Project } from "@/data/portfolio";

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const prefersReduced = useReducedMotion();
  const { pauseScroll, resumeScroll } = useLenisControl();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (project) {
      if (!dialog.open) {
        dialog.showModal();
        pauseScroll();
      }
    } else if (dialog.open) {
      dialog.close();
      resumeScroll();
    }
  }, [project, pauseScroll, resumeScroll]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      resumeScroll();
      onClose();
    };

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose, resumeScroll]);

  // Progressive light-dismiss fallback for browsers without native `closedby="any"`.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto max-h-[88dvh] w-[min(94vw,44rem)] overflow-y-auto rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-2xl open:block"
    >
      {project && (
        <motion.div
          key={project.slug}
          initial={
            prefersReduced
              ? { opacity: 1 }
              : { opacity: 0, y: 12, scale: 0.985 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col"
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border/80 bg-card/95 px-6 py-5 backdrop-blur-md">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span
                  className={
                    project.kind === "production"
                      ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-400"
                      : "inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-sky-400"
                  }
                >
                  {project.kind === "production" ? (
                    <RocketLaunch className="size-3" weight="duotone" />
                  ) : (
                    <GitBranch className="size-3" weight="duotone" />
                  )}
                  <span>{project.statusLabel}</span>
                </span>
                <span className="text-muted-foreground">{project.year}</span>
                <span className="text-border">·</span>
                <span className="text-muted-foreground">{project.role}</span>
              </div>

              <h1
                id={titleId}
                className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
              >
                {project.title}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {project.tagline}
              </p>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              aria-label="Close project details"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background/70 text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="space-y-6 p-6">
            <div className="grid grid-cols-3 gap-3">
              {project.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-lg border border-border/80 bg-background/60 p-3"
                >
                  <div className="font-mono text-base font-semibold text-foreground sm:text-lg">
                    {metric.value}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <h2 className="font-mono text-xs uppercase tracking-wider text-signal">
                Overview
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {project.summary}
              </p>
            </div>

            <div>
              <h2 className="font-mono text-xs uppercase tracking-wider text-signal">
                Architecture &amp; Engineering
              </h2>
              <p className="mt-2 rounded-lg border border-border/80 bg-background/50 p-4 text-sm leading-relaxed text-muted-foreground">
                {project.architecture}
              </p>
            </div>

            <div>
              <h2 className="font-mono text-xs uppercase tracking-wider text-signal">
                Key Highlights
              </h2>
              <ul className="mt-2.5 space-y-2">
                {project.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                  >
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-signal" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-xs uppercase tracking-wider text-signal">
                Stack
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-border bg-secondary/70 px-2.5 py-1 font-mono text-xs text-foreground"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border/80 pt-5">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-foreground px-4 font-mono text-xs font-medium text-background transition-opacity hover:opacity-90"
                >
                  <Globe className="size-4" weight="duotone" />
                  <span>Visit Live App</span>
                  <ArrowUpRight className="size-3.5" />
                </a>
              )}

              {(project.links ?? [])
                .filter((link) => link.url !== project.liveUrl)
                .map((link) => (
                  <a
                    key={`${link.kind}-${link.url}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background/70 px-4 font-mono text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary/70"
                  >
                    <Globe className="size-4 text-signal" weight="duotone" />
                    <span>{link.label}</span>
                    <ArrowUpRight className="size-3.5 text-muted-foreground" />
                  </a>
                ))}

              {project.kind !== "production" && project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background/70 px-4 font-mono text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary/70"
                >
                  <GithubLogo className="size-4" weight="duotone" />
                  <span>View Source on GitHub</span>
                  <ArrowUpRight className="size-3.5 text-muted-foreground" />
                </a>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </dialog>
  );
}
