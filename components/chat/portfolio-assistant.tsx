"use client";

import { useChat } from "@ai-sdk/react";
import {
  CircleNotch,
  LockKeyOpen,
  PaperPlaneRight,
  ShieldCheck,
  Sparkle,
  StopCircle,
  Terminal,
  X,
} from "@phosphor-icons/react";
import {
  DefaultChatTransport,
  getToolName,
  isTextUIPart,
  isToolUIPart,
} from "ai";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { ChatMarkdown } from "@/components/chat/chat-markdown";
import {
  ChatProjectChips,
  type ChatProjectRef,
} from "@/components/chat/chat-project-chip";
import { OwnerLoginCard } from "@/components/chat/owner-login-card";
import {
  ProjectDraftCard,
  type DraftPayload,
} from "@/components/chat/project-draft-card";
import { useLenisControl } from "@/components/motion/motion-provider";
import { Magnetic } from "@/components/motion/primitives";
import type { Project } from "@/data/portfolio";
import {
  fetchOwnerSession,
  getOwnerAuthHeaders,
  performOwnerLogout,
} from "@/lib/owner-session-client";
import { cn } from "@/lib/utils";

const STARTER_PROMPTS = [
  "Which production projects have you shipped?",
  "Show your open-source GitHub tools",
  "Summarize your skills, experience & courses",
] as const;

const SECTION_SHORTCUTS = [
  { label: "Projects", target: "#projects" },
  { label: "Skills", target: "#skills" },
  { label: "Experience", target: "#experience" },
  { label: "Courses", target: "#courses" },
  { label: "Contact", target: "#contact" },
] as const;

interface PortfolioAssistantProps {
  ownerName: string;
  projects: Project[];
  onOpenProject: (project: Project) => void;
}

function extractProjectRefs(output: unknown): ChatProjectRef[] {
  if (!output || typeof output !== "object") return [];
  const record = output as Record<string, unknown>;

  if (Array.isArray(record.hits)) {
    return record.hits
      .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === "object"))
      .map((h) => ({
        slug: String(h.slug ?? ""),
        title: String(h.title ?? ""),
        kind: String(h.kind ?? "github"),
        liveUrl: typeof h.liveUrl === "string" ? h.liveUrl : null,
        githubUrl: typeof h.githubUrl === "string" ? h.githubUrl : null,
      }))
      .filter((h) => h.slug && h.title);
  }

  if (Array.isArray(record.projects)) {
    return record.projects
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
      .map((p) => ({
        slug: String(p.slug ?? ""),
        title: String(p.title ?? ""),
        kind: String(p.kind ?? "github"),
        liveUrl: typeof p.liveUrl === "string" ? p.liveUrl : null,
        githubUrl: typeof p.githubUrl === "string" ? p.githubUrl : null,
      }))
      .filter((p) => p.slug && p.title);
  }

  return [];
}

export function PortfolioAssistant({
  ownerName,
  projects,
  onOpenProject,
}: PortfolioAssistantProps) {
  const { scrollToTarget } = useLenisControl();
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [ownerSession, setOwnerSession] = useState<{
    authenticated: boolean;
    email?: string;
  }>({ authenticated: false });

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const handledLogoutCallsRef = useRef<Set<string>>(new Set());

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        headers: () => getOwnerAuthHeaders(),
      }),
    [],
  );

  const { messages, sendMessage, status, error, stop, setMessages } = useChat({
    transport,
  });

  const isBusy = status === "submitted" || status === "streaming";

  // Check per-tab session on mount (wipes automatically when browser tab closes).
  useEffect(() => {
    let active = true;
    fetchOwnerSession().then((session) => {
      if (active) setOwnerSession(session);
    });
    return () => {
      active = false;
    };
  }, []);

  // Keyboard shortcuts:
  // Cmd/Ctrl + / -> toggle drawer
  // Cmd/Ctrl + K -> clear conversation when open
  // Cmd/Ctrl + . -> stop active stream
  // Escape -> close drawer
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;

      if (mod && event.key === "/") {
        event.preventDefault();
        setOpen((prev) => !prev);
        return;
      }

      if (!open) return;

      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMessages([]);
        return;
      }

      if (mod && event.key === "." && isBusy) {
        event.preventDefault();
        stop();
        return;
      }

      if (event.key === "Escape") {
        const hasOpenModal = Boolean(document.querySelector("dialog[open]"));
        if (hasOpenModal) return;
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isBusy, stop, setMessages]);

  // Focus input when opening drawer.
  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 140);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  // Auto-scroll message list during streaming.
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  // Handle conversational logoutOwner tool results.
  useEffect(() => {
    for (const msg of messages) {
      for (const part of msg.parts) {
        if (!isToolUIPart(part) || part.state !== "output-available") continue;
        if (getToolName(part) !== "logoutOwner") continue;
        if (handledLogoutCallsRef.current.has(part.toolCallId)) continue;

        handledLogoutCallsRef.current.add(part.toolCallId);
        void performOwnerLogout().then(() => {
          setOwnerSession({ authenticated: false });
        });
      }
    }
  }, [messages]);

  const handleSendText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    setInput("");
    await sendMessage({ text: trimmed });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await handleSendText(input);
  };

  return (
    <>
      {/* Floating Launcher */}
      <div className="fixed bottom-5 right-5 z-40 sm:bottom-6 sm:right-6">
        <Magnetic strength={0.22}>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label={open ? "Close Ask AI assistant" : "Open Ask AI assistant"}
            className={cn(
              "group relative inline-flex h-14 items-center gap-3 rounded-2xl border px-5 font-mono text-sm font-medium shadow-2xl backdrop-blur-xl transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
              ownerSession.authenticated
                ? open
                  ? "border-emerald-500/60 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-foreground shadow-emerald-500/25 ring-emerald-500 ring-offset-background"
                  : "border-emerald-500/40 bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-foreground shadow-emerald-500/20 hover:border-emerald-500/60 hover:shadow-emerald-500/30"
                : open
                  ? "border-signal/60 bg-card text-foreground shadow-black/35 ring-signal ring-offset-background"
                  : "border-border bg-card/90 text-foreground shadow-black/30 hover:border-signal/50 hover:shadow-black/40",
            )}
          >
            <span className="relative flex size-2.5">
              <span
                className={cn(
                  "absolute inline-flex h-full w-full animate-ping rounded-full opacity-75",
                  ownerSession.authenticated ? "bg-emerald-400" : "bg-signal",
                )}
              />
              <span
                className={cn(
                  "relative inline-flex size-2.5 rounded-full",
                  ownerSession.authenticated ? "bg-emerald-400" : "bg-signal",
                )}
              />
            </span>
            <Sparkle
              className={cn(
                "size-5 transition-colors",
                ownerSession.authenticated ? "text-emerald-400" : "text-signal",
              )}
              weight="duotone"
            />
            <span>Ask AI</span>
            {ownerSession.authenticated && (
              <span className="absolute -right-1 -top-1 rounded-full bg-emerald-500 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow-lg">
                SU
              </span>
            )}
            <kbd className="hidden rounded border border-border bg-background/70 px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline-block">
              ⌘/
            </kbd>
          </button>
        </Magnetic>
      </div>

      {/* Expandable Assistant Drawer */}
      <AnimatePresence>
        {open && (
          <motion.aside
            aria-label="Portfolio AI Assistant"
            initial={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 0, y: 20, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.97 }
            }
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "fixed bottom-20 right-3 z-40 flex h-[min(78dvh,42rem)] w-[min(94vw,28rem)] flex-col overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-2xl sm:bottom-24 sm:right-6",
              ownerSession.authenticated
                ? "border-emerald-500/40 bg-gradient-to-br from-emerald-950/40 to-teal-950/40 shadow-emerald-500/20"
                : "border-border bg-card/95 shadow-black/45",
            )}
          >
            {/* Header */}
            <div
              className={cn(
                "flex items-center justify-between gap-3 border-b px-4 py-3.5",
                ownerSession.authenticated
                  ? "border-emerald-500/30 bg-gradient-to-r from-emerald-900/30 to-teal-900/30"
                  : "border-border/80 bg-background/60",
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-xl border",
                    ownerSession.authenticated
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                      : "border-border bg-card text-signal",
                  )}
                >
                  <Terminal className="size-5" weight="duotone" />
                </span>
                <div>
                  <div className="flex items-center gap-2 font-mono text-sm font-semibold text-foreground">
                    <span>~/assistant</span>
                    {ownerSession.authenticated && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        <ShieldCheck className="size-3" weight="fill" />
                        <span>Super User</span>
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {ownerSession.authenticated
                      ? `Signed in as ${ownerSession.email}`
                      : `Ask about ${ownerName}'s work or type "login"`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    title="Clear conversation (⌘K)"
                    className={cn(
                      "inline-flex h-8 items-center rounded-lg border px-2.5 font-mono text-[10px] transition-colors",
                      ownerSession.authenticated
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-500/50 hover:bg-emerald-500/20"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Clear
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Ask AI drawer"
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-lg border transition-colors",
                    ownerSession.authenticated
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-500/50 hover:bg-emerald-500/20"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Quick Section & Action Shortcuts */}
            <div
              className={cn(
                "flex items-center gap-1.5 overflow-x-auto border-b px-3 py-2",
                ownerSession.authenticated
                  ? "border-emerald-500/20 bg-emerald-900/20"
                  : "border-border/70 bg-background/40",
              )}
            >
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                Jump:
              </span>
              {SECTION_SHORTCUTS.map((shortcut) => (
                <button
                  key={shortcut.target}
                  type="button"
                  onClick={() => scrollToTarget(shortcut.target)}
                  className={cn(
                    "shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors",
                    ownerSession.authenticated
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-500/50 hover:bg-emerald-500/20"
                      : "border-border/80 bg-card/80 text-muted-foreground hover:border-signal/45 hover:text-foreground",
                  )}
                >
                  #{shortcut.label.toLowerCase()}
                </button>
              ))}
            </div>

            {/* Message Feed */}
            <div
              ref={scrollAreaRef}
              data-lenis-prevent
              className={cn(
                "flex-1 space-y-4 overflow-y-auto px-4 py-4",
                ownerSession.authenticated && "bg-gradient-to-b from-emerald-950/5 to-transparent",
              )}
            >
              {messages.length === 0 ? (
                <div className="space-y-4">
                  <div
                    className={cn(
                      "rounded-xl border p-4 text-xs leading-relaxed",
                      ownerSession.authenticated
                        ? "border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 text-foreground"
                        : "border-border/80 bg-background/55 text-muted-foreground",
                    )}
                  >
                    <div
                      className={cn(
                        "font-mono text-xs font-semibold",
                        ownerSession.authenticated ? "text-emerald-300" : "text-foreground",
                      )}
                    >
                      {ownerSession.authenticated
                        ? "Super User Mode Active · Full Portfolio Control"
                        : "Portfolio AI · Grounded in live data & README vectors"}
                    </div>
                    <p className="mt-2 text-[11px] opacity-90">
                      {ownerSession.authenticated
                        ? "Import GitHub repos, create projects, manage skills, or type 'logout' to exit."
                        : "Ask about production architectures, open-source tools, skills, experience, or courses."}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div
                      className={cn(
                        "font-mono text-[10px] uppercase tracking-wider",
                        ownerSession.authenticated ? "text-emerald-400/80" : "text-muted-foreground",
                      )}
                    >
                      {ownerSession.authenticated ? "Quick Actions" : "Suggested prompts"}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {ownerSession.authenticated ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleSendText("Import my latest GitHub project")}
                            className="group flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-left font-mono text-[11px] text-emerald-200 transition-all hover:border-emerald-500/50 hover:bg-emerald-500/20"
                          >
                            <span>Import my latest GitHub project</span>
                            <span className="text-emerald-400 transition-transform group-hover:translate-x-0.5">
                              →
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSendText("Create a new production project")}
                            className="group flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-left font-mono text-[11px] text-emerald-200 transition-all hover:border-emerald-500/50 hover:bg-emerald-500/20"
                          >
                            <span>Create a new production project</span>
                            <span className="text-emerald-400 transition-transform group-hover:translate-x-0.5">
                              →
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSendText("Add a new work experience entry")}
                            className="group flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-left font-mono text-[11px] text-emerald-200 transition-all hover:border-emerald-500/50 hover:bg-emerald-500/20"
                          >
                            <span>Add a new work experience entry</span>
                            <span className="text-emerald-400 transition-transform group-hover:translate-x-0.5">
                              →
                            </span>
                          </button>
                        </>
                      ) : (
                        <>
                          {STARTER_PROMPTS.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              onClick={() => void handleSendText(prompt)}
                              className="group flex items-center justify-between rounded-lg border border-border/80 bg-background/60 px-3 py-2.5 text-left font-mono text-[11px] text-foreground transition-all hover:border-signal/45 hover:bg-secondary/60"
                            >
                              <span>{prompt}</span>
                              <span className="text-signal transition-transform group-hover:translate-x-0.5">
                                →
                              </span>
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((message) => {
                  const isUser = message.role === "user";

                  return (
                    <div
                      key={message.id}
                      className={cn(
                        "flex flex-col",
                        isUser ? "items-end" : "items-start",
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[92%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                          isUser
                            ? ownerSession.authenticated
                              ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20"
                              : "bg-foreground text-background"
                            : ownerSession.authenticated
                              ? "border border-emerald-500/30 bg-emerald-900/20 text-foreground"
                              : "border border-border/80 bg-background/70 text-foreground",
                        )}
                      >
                        {message.parts.map((part, idx) => {
                          if (isTextUIPart(part)) {
                            if (isUser) {
                              return (
                                <div
                                  key={`${message.id}-text-${idx}`}
                                  className="whitespace-pre-wrap break-words"
                                >
                                  {part.text}
                                </div>
                              );
                            }

                            return (
                              <ChatMarkdown
                                key={`${message.id}-text-${idx}`}
                                content={part.text}
                              />
                            );
                          }

                          if (isToolUIPart(part)) {
                            const toolName = getToolName(part);

                            if (
                              part.state === "input-streaming" ||
                              part.state === "input-available"
                            ) {
                              return (
                                <div
                                  key={`${part.toolCallId}-pending`}
                                  className="my-1.5 inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[10px] text-muted-foreground"
                                >
                                  <CircleNotch className="size-3 animate-spin text-signal" />
                                  <span>Running {toolName}...</span>
                                </div>
                              );
                            }

                            if (part.state === "output-error") {
                              return (
                                <div
                                  key={`${part.toolCallId}-err`}
                                  className="my-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 font-mono text-[11px] text-destructive"
                                >
                                  {part.errorText || `Tool ${toolName} failed.`}
                                </div>
                              );
                            }

                            if (part.state === "output-available") {
                              const output = part.output as Record<
                                string,
                                unknown
                              > | null;

                              if (toolName === "requestOwnerLogin") {
                                return (
                                  <OwnerLoginCard
                                    key={part.toolCallId}
                                    reason={
                                      typeof output?.reason === "string"
                                        ? output.reason
                                        : undefined
                                    }
                                    alreadyAuthenticated={
                                      ownerSession.authenticated
                                    }
                                    authenticatedEmail={ownerSession.email}
                                    onAuthenticated={(email) =>
                                      setOwnerSession({
                                        authenticated: true,
                                        email,
                                      })
                                    }
                                  />
                                );
                              }

                              if (
                                output &&
                                output.type === "draft_ready" &&
                                (toolName === "importProjectFromGithub" ||
                                  toolName === "draftProjectChange" ||
                                  toolName === "draftSkillChange" ||
                                  toolName === "draftDeleteProject" ||
                                  toolName === "draftExperienceChange" ||
                                  toolName === "updateOwnerProfile")
                              ) {
                                return (
                                  <ProjectDraftCard
                                    key={part.toolCallId}
                                    payload={output as DraftPayload}
                                  />
                                );
                              }

                              if (
                                toolName === "logoutOwner" &&
                                output?.type === "owner_logout_requested"
                              ) {
                                return (
                                  <div
                                    key={part.toolCallId}
                                    className="my-1.5 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground"
                                  >
                                    <LockKeyOpen className="size-3.5 text-signal" />
                                    <span>Super User Mode locked</span>
                                  </div>
                                );
                              }

                              if (
                                toolName === "searchProjectKnowledge" ||
                                toolName === "listPortfolioProjects"
                              ) {
                                const refs = extractProjectRefs(output);
                                return (
                                  <ChatProjectChips
                                    key={part.toolCallId}
                                    refs={refs}
                                    projects={projects}
                                    onOpenProject={(proj) => {
                                      onOpenProject(proj);
                                    }}
                                  />
                                );
                              }
                            }
                          }

                          return null;
                        })}
                      </div>
                    </div>
                  );
                })
              )}

              {error && (
                <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 font-mono text-[11px] text-destructive">
                  {error.message || "Unable to reach ~/assistant right now."}
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className={cn(
                "border-t p-3",
                ownerSession.authenticated
                  ? "border-emerald-500/30 bg-gradient-to-r from-emerald-900/20 to-teal-900/20"
                  : "border-border/80 bg-background/60",
              )}
            >
              {ownerSession.authenticated && (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {[
                    {
                      label: "🚀 Import Repo",
                      template: "Import owner/repo from GitHub",
                    },
                    {
                      label: "🌐 Add Production App",
                      template: "Add my app from https://",
                    },
                    {
                      label: "✨ New Project",
                      template: "Create a new production project called ",
                    },
                    {
                      label: "💼 Add Experience",
                      template: "Add work experience: ",
                    },
                    {
                      label: "🎯 Add Skill",
                      template: "Add a new skill: ",
                    },
                  ].map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => {
                        setInput(action.template);
                        inputRef.current?.focus();
                      }}
                      className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] text-emerald-200 transition-all hover:border-emerald-500/50 hover:bg-emerald-500/25"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    ownerSession.authenticated
                      ? "Import repo, create project, or type 'logout'..."
                      : "Ask about projects, skills, or type 'login'..."
                  }
                  className={cn(
                    "h-11 flex-1 rounded-xl border px-3.5 font-mono text-xs transition-all focus-visible:outline-none focus-visible:ring-2",
                    ownerSession.authenticated
                      ? "border-emerald-500/40 bg-emerald-900/20 text-foreground placeholder:text-emerald-400/50 focus-visible:border-emerald-500/60 focus-visible:ring-emerald-500/30"
                      : "border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-ring",
                  )}
                />

                {isBusy ? (
                  <button
                    type="button"
                    onClick={() => stop()}
                    aria-label="Stop generating"
                    className={cn(
                      "inline-flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
                      ownerSession.authenticated
                        ? "border-red-500/40 bg-red-500/15 text-red-400 hover:border-red-500/60 hover:bg-red-500/25"
                        : "border-border bg-card text-destructive hover:border-destructive/50",
                    )}
                  >
                    <StopCircle className="size-5" weight="duotone" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className={cn(
                      "inline-flex size-11 shrink-0 items-center justify-center rounded-xl transition-all disabled:opacity-40",
                      ownerSession.authenticated
                        ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/40"
                        : "bg-foreground text-background hover:opacity-90",
                    )}
                  >
                    <PaperPlaneRight className="size-4" weight="fill" />
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5 font-mono text-[10px] text-muted-foreground">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    <kbd
                      className={cn(
                        "rounded border px-1 py-0.5 text-[9px]",
                        ownerSession.authenticated
                          ? "border-emerald-500/30 bg-emerald-900/20"
                          : "border-border bg-card",
                      )}
                    >
                      Enter
                    </kbd>{" "}
                    Send
                  </span>
                  <span>
                    <kbd
                      className={cn(
                        "rounded border px-1 py-0.5 text-[9px]",
                        ownerSession.authenticated
                          ? "border-emerald-500/30 bg-emerald-900/20"
                          : "border-border bg-card",
                      )}
                    >
                      ⌘/
                    </kbd>{" "}
                    Toggle
                  </span>
                  <span>
                    <kbd
                      className={cn(
                        "rounded border px-1 py-0.5 text-[9px]",
                        ownerSession.authenticated
                          ? "border-emerald-500/30 bg-emerald-900/20"
                          : "border-border bg-card",
                      )}
                    >
                      ⌘K
                    </kbd>{" "}
                    Clear
                  </span>
                  {isBusy && (
                    <span>
                      <kbd
                        className={cn(
                          "rounded border px-1 py-0.5 text-[9px]",
                          ownerSession.authenticated
                            ? "border-emerald-500/30 bg-emerald-900/20"
                            : "border-border bg-card",
                        )}
                      >
                        ⌘.
                      </kbd>{" "}
                      Stop
                    </span>
                  )}
                </div>
                <span>
                  <kbd
                    className={cn(
                      "rounded border px-1 py-0.5 text-[9px]",
                      ownerSession.authenticated
                        ? "border-emerald-500/30 bg-emerald-900/20"
                        : "border-border bg-card",
                    )}
                  >
                    Esc
                  </kbd>{" "}
                  Close
                </span>
              </div>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
