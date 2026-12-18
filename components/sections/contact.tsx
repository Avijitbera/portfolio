"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  EnvelopeSimple,
  GithubLogo,
  LinkedinLogo,
  XLogo,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import {
  Magnetic,
  Reveal,
  SpotlightCard,
} from "@/components/motion/primitives";
import type { DynamicPortfolioData } from "@/lib/portfolio-queries";

function SocialIcon({ label }: { label: string }) {
  if (label === "GitHub") return <GithubLogo className="size-5" weight="duotone" />;
  if (label === "LinkedIn")
    return <LinkedinLogo className="size-5" weight="duotone" />;
  return <XLogo className="size-5" weight="duotone" />;
}

export function ContactSection({
  profile,
}: {
  profile: DynamicPortfolioData["profile"];
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <section id="contact" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <SpotlightCard className="border-border/90 bg-card/85 p-7 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-signal">
                  05 / Contact
                </span>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Let&apos;s build something fast, resilient, and memorable.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Whether you&apos;re hiring for a full-stack or frontend role,
                  shipping a new product, or collaborating on open source, my
                  inbox is open.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Magnetic>
                    <a
                      href={`mailto:${profile.email}`}
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 font-mono text-xs font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <EnvelopeSimple className="size-4" weight="duotone" />
                      <span>Email Me</span>
                    </a>
                  </Magnetic>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-background/70 px-4 font-mono text-xs text-foreground transition-colors hover:border-signal/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {copied ? (
                        <motion.span
                          key="copied"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          className="inline-flex items-center gap-1.5 text-signal"
                        >
                          <Check className="size-4" weight="bold" />
                          <span>Copied {profile.email}</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="copy"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Copy className="size-4 text-muted-foreground" />
                          <span>{profile.email}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
                {profile.socials.length > 0 ? (
                  profile.socials.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between rounded-lg border border-border/80 bg-background/60 px-4 py-3 transition-colors hover:border-signal/40 hover:bg-secondary/60"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground transition-colors group-hover:text-signal">
                          <SocialIcon label={social.label} />
                        </span>
                        <div>
                          <div className="font-mono text-xs font-medium text-foreground">
                            {social.label}
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground">
                            {social.handle}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </a>
                  ))
                ) : (
                  <div className="rounded-lg border border-dashed border-border/80 bg-background/40 p-4 font-mono text-xs text-muted-foreground">
                    {profile.location} · {profile.availability}
                  </div>
                )}
              </div>
            </div>
          </SpotlightCard>
        </Reveal>
      </div>
    </section>
  );
}
