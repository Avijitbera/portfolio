"use client";

import { ArrowUp } from "@phosphor-icons/react";
import { useLenisControl } from "@/components/motion/motion-provider";
import type { DynamicPortfolioData } from "@/lib/portfolio-queries";

export function Footer({
  profile,
}: {
  profile: DynamicPortfolioData["profile"];
}) {
  const { scrollToTarget } = useLenisControl();

  return (
    <footer className="border-t border-border/70 bg-card/30">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {profile.name}
          </span>
          <span>·</span>
          <span>Built with Next.js, Motion &amp; Lenis</span>
        </div>

        <button
          type="button"
          onClick={() => scrollToTarget(0)}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
        >
          <span>Back to top</span>
          <ArrowUp className="size-3.5" />
        </button>
      </div>
    </footer>
  );
}
