"use client";

import { ArrowUpRight, GitBranch, Globe, RocketLaunch } from "@phosphor-icons/react";
import type { Project } from "@/data/portfolio";

export interface ChatProjectRef {
  slug: string;
  title: string;
  kind: string;
  liveUrl?: string | null;
  githubUrl?: string | null;
}

export function ChatProjectChips({
  refs,
  projects,
  onOpenProject,
}: {
  refs: ChatProjectRef[];
  projects: Project[];
  onOpenProject: (project: Project) => void;
}) {
  if (refs.length === 0) return null;

  const uniqueRefs = refs.filter(
    (item, idx, arr) => arr.findIndex((x) => x.slug === item.slug) === idx,
  );

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {uniqueRefs.slice(0, 4).map((ref) => {
        const matched = projects.find((p) => p.slug === ref.slug);
        const isProd = ref.kind === "production";

        return (
          <div
            key={ref.slug}
            className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-card/85 font-mono text-[11px]"
          >
            <button
              type="button"
              onClick={() => matched && onOpenProject(matched)}
              disabled={!matched}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-foreground transition-colors hover:bg-secondary disabled:opacity-70"
            >
              {isProd ? (
                <RocketLaunch className="size-3 text-signal" weight="duotone" />
              ) : (
                <GitBranch className="size-3 text-sky-400" weight="duotone" />
              )}
              <span>{ref.title}</span>
            </button>

            {ref.liveUrl && (
              <a
                href={ref.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${ref.title} live`}
                className="border-l border-border px-2 py-1 text-muted-foreground transition-colors hover:text-signal"
              >
                <Globe className="size-3" />
              </a>
            )}

            {!isProd && ref.githubUrl && (
              <a
                href={ref.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${ref.title} on GitHub`}
                className="border-l border-border px-2 py-1 text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowUpRight className="size-3" />
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}
