export type ProjectKind = "production" | "github";

export type ProjectLinkKind = "production" | "docs" | "sdk" | "demo" | "other";

export interface ProjectLink {
  label: string;
  url: string;
  kind: ProjectLinkKind;
}

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface Project {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  kind: ProjectKind;
  featured?: boolean;
  year: string;
  role: string;
  stack: string[];
  liveUrl?: string;
  githubUrl?: string;
  githubRepos?: string[];
  links?: ProjectLink[];
  statusLabel: string;
  metrics: ProjectMetric[];
  highlights: string[];
  architecture: string;
  accentColor: string;
}

export interface SkillItem {
  name: string;
  context: string;
  level: "Core" | "Proficient" | "Exploring";
  rating?: number;
}

export interface SkillCategory {
  id: string;
  title: string;
  subtitle: string;
  skills: SkillItem[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  current?: boolean;
  summary: string;
  achievements: string[];
  stack: string[];
}

export interface CourseItem {
  id: string;
  title: string;
  provider: string;
  year: string;
  duration: string;
  focus: string;
  takeaways: string[];
  credentialUrl?: string;
}

export interface SocialLink {
  label: string;
  href: string;
  handle: string;
}

export const portfolioData = {
  profile: {
    name: "Alex Mercer",
    handle: "@alexmercer-dev",
    title: "Full-Stack & Interactive Web Engineer",
    headline: "Shipping resilient production apps and high-craft open-source tools.",
    subheadline:
      "Self-taught software engineer focused on TypeScript, Next.js, distributed backends, and fluid motion interfaces — turning complex workflows into fast, tactile software.",
    location: "Remote · Worldwide",
    availability: "Available for select roles & freelance",
    email: "hello@alexmercer.dev",
    stats: [
      { label: "Production Apps", value: "8+" },
      { label: "GitHub Repos", value: "34" },
      { label: "Years Shipping", value: "4+" },
      { label: "Completed Courses", value: "12+" },
    ],
    socials: [
      {
        label: "GitHub",
        href: "https://github.com/alexmercer-dev",
        handle: "github.com/alexmercer-dev",
      },
      {
        label: "LinkedIn",
        href: "https://linkedin.com/in/alexmercer-dev",
        handle: "in/alexmercer-dev",
      },
      {
        label: "X / Twitter",
        href: "https://x.com/alexmercer_dev",
        handle: "@alexmercer_dev",
      },
    ] satisfies SocialLink[],
  },

  projects: [
    {
      slug: "pulseops-cloud",
      title: "PulseOps Cloud",
      tagline: "Real-time observability & incident triage for edge services",
      summary:
        "Production SaaS monitoring platform ingesting 40M+ daily webhook and telemetry events with sub-second trace filtering and automated Slack/PagerDuty escalation.",
      kind: "production",
      featured: true,
      year: "2026",
      role: "Lead Full-Stack Engineer",
      stack: ["Next.js", "TypeScript", "PostgreSQL", "Redis", "Tailwind CSS", "Motion"],
      liveUrl: "https://pulseops.example.com",
      githubUrl: "https://github.com/alexmercer-dev/pulseops-ui",
      statusLabel: "Live in Production",
      metrics: [
        { label: "Daily Events", value: "40M+" },
        { label: "Query p95", value: "42ms" },
        { label: "Uptime", value: "99.98%" },
      ],
      highlights: [
        "Engineered virtualized log-stream table handling 100k+ live rows at 60fps.",
        "Built multi-tenant RBAC, API key rotation, and streaming alert pipelines.",
        "Reduced dashboard bundle size by 38% via server-first RSC boundaries.",
      ],
      architecture:
        "Edge ingestion workers push structured spans into Redis Streams before batch-flushing to partitioned PostgreSQL tables. The Next.js frontend streams live incident diffs via SSE.",
      accentColor: "#10b981",
    },
    {
      slug: "cartflow-engine",
      title: "CartFlow Checkout",
      tagline: "Headless multi-currency commerce & checkout orchestration",
      summary:
        "High-conversion checkout platform powering 14 storefront brands with dynamic tax calculation, optimistic cart state, and one-click Stripe/Apple Pay flows.",
      kind: "production",
      featured: true,
      year: "2025",
      role: "Founding Product Engineer",
      stack: ["React", "Next.js", "Stripe", "Node.js", "Cloudflare Workers", "PostgreSQL"],
      liveUrl: "https://cartflow.example.com",
      statusLabel: "Live in Production",
      metrics: [
        { label: "Monthly GMV", value: "$1.8M+" },
        { label: "Checkout Lift", value: "+19%" },
        { label: "TTFB", value: "68ms" },
      ],
      highlights: [
        "Designed idempotent payment state machine preventing duplicate charges on flaky mobile networks.",
        "Implemented optimistic line-item mutations with automatic rollback on inventory conflict.",
        "Built real-time webhook inspector for merchant integrations.",
      ],
      architecture:
        "Stateless edge validation layer sits in front of a transactional Node.js order service with outbox-pattern event delivery to fulfillment partners.",
      accentColor: "#38bdf8",
    },
    {
      slug: "documint-studio",
      title: "DocuMint Studio",
      tagline: "Collaborative API docs & interactive playground builder",
      summary:
        "Production developer portal generator that transforms OpenAPI specs into searchable, animated documentation sites with live request execution.",
      kind: "production",
      year: "2025",
      role: "Solo Creator & Maintainer",
      stack: ["TypeScript", "Next.js", "MDX", "Tailwind CSS", "Lenis", "Motion"],
      liveUrl: "https://documint.example.com",
      githubUrl: "https://github.com/alexmercer-dev/documint",
      statusLabel: "Live in Production",
      metrics: [
        { label: "Active Teams", value: "320+" },
        { label: "Lighthouse", value: "99/100" },
        { label: "Build Time", value: "<1.4s" },
      ],
      highlights: [
        "Created instant OpenAPI-to-interactive-route compiler with zero runtime overhead.",
        "Built custom command palette search with keyboard-first navigation.",
        "Added animated request/response diff viewer for API version comparisons.",
      ],
      architecture:
        "Static AST compilation pipeline converts OpenAPI 3.1 schemas into typed React modules cached at the edge, paired with a sandboxed CORS proxy for live testing.",
      accentColor: "#a78bfa",
    },
    {
      slug: "kinematic-primitives",
      title: "kinematic-ui",
      tagline: "Composable spring & scroll-choreography primitives for React 19",
      summary:
        "Open-source collection of accessible, reduced-motion-aware UI motion primitives built on top of Motion and Web Animations API.",
      kind: "github",
      featured: true,
      year: "2026",
      role: "Author & Maintainer",
      stack: ["TypeScript", "React", "Motion", "Vitest", "Storybook"],
      githubUrl: "https://github.com/alexmercer-dev/kinematic-ui",
      statusLabel: "Open Source · MIT",
      metrics: [
        { label: "GitHub Stars", value: "1.4k" },
        { label: "Gzipped", value: "4.2kB" },
        { label: "Coverage", value: "96%" },
      ],
      highlights: [
        "Zero-CLS layout projection wrappers for filterable grids and shared-element tabs.",
        "Built-in prefers-reduced-motion fallback modes with instant state transitions.",
        "Published full TypeScript definitions and interactive docs.",
      ],
      architecture:
        "Tree-shakeable ESM package exposing headless hooks and wrapper components with zero global CSS side effects.",
      accentColor: "#f59e0b",
    },
    {
      slug: "edge-ratelimit",
      title: "edge-ratelimit",
      tagline: "Distributed sliding-window rate limiter for edge runtimes",
      summary:
        "Lightweight TypeScript library implementing atomic sliding-window and token-bucket rate limiting across Redis and Durable Objects.",
      kind: "github",
      year: "2025",
      role: "Author",
      stack: ["TypeScript", "Redis", "Cloudflare Workers", "Lua"],
      githubUrl: "https://github.com/alexmercer-dev/edge-ratelimit",
      statusLabel: "Open Source · Apache-2.0",
      metrics: [
        { label: "GitHub Stars", value: "680" },
        { label: "Overhead", value: "<2ms" },
        { label: "Zero Deps", value: "Yes" },
      ],
      highlights: [
        "Atomic Lua scripts eliminate race conditions under high concurrency.",
        "Framework-agnostic middleware adapters for Next.js Route Handlers and Hono.",
        "Automated benchmark suite comparing fixed-window vs. sliding-window accuracy.",
      ],
      architecture:
        "Pluggable storage driver interface abstracts HTTP Redis REST calls and in-memory test stores behind one typed client.",
      accentColor: "#fb7185",
    },
    {
      slug: "pg-schema-diff",
      title: "pg-schema-diff",
      tagline: "Zero-downtime PostgreSQL schema diff & lock-safety linter",
      summary:
        "CLI tool that parses SQL migrations, detects table-locking DDL operations, and generates safe expand-and-contract migration plans.",
      kind: "github",
      year: "2024",
      role: "Author",
      stack: ["Node.js", "TypeScript", "PostgreSQL", "Docker"],
      githubUrl: "https://github.com/alexmercer-dev/pg-schema-diff",
      statusLabel: "Open Source · MIT",
      metrics: [
        { label: "GitHub Stars", value: "490" },
        { label: "Safety Rules", value: "28" },
        { label: "CI Ready", value: "GitHub Action" },
      ],
      highlights: [
        "Flags unsafe lock acquisitions (e.g. non-concurrent index builds or volatile defaults).",
        "Outputs human-readable terminal diffs plus JSON reports for CI pull requests.",
        "Tested against live ephemeral Postgres containers in CI.",
      ],
      architecture:
        "Compares live database catalog snapshots against target SQL ASTs to compute deterministic, lock-safe DDL steps.",
      accentColor: "#22d3ee",
    },
  ] satisfies Project[],

  skillCategories: [
    {
      id: "frontend",
      title: "Frontend & Motion",
      subtitle: "Component architecture, type safety, and 60fps interfaces",
      skills: [
        { name: "TypeScript", context: "Strict end-to-end schemas & SDKs", level: "Core" },
        { name: "Next.js", context: "App Router, RSC, caching & edge SSR", level: "Core" },
        { name: "React", context: "Concurrent UI, custom hooks & state", level: "Core" },
        { name: "Tailwind CSS", context: "Design systems & utility tokens", level: "Core" },
        { name: "Motion", context: "Spring physics, layoutId & scroll choreography", level: "Core" },
        { name: "Lenis", context: "Inertial smooth scroll synchronization", level: "Proficient" },
      ],
    },
    {
      id: "backend",
      title: "Backend & APIs",
      subtitle: "Resilient services, streaming data, and low-latency endpoints",
      skills: [
        { name: "Node.js", context: "High-throughput APIs & CLI tooling", level: "Core" },
        { name: "Cloudflare Workers", context: "Edge middleware & distributed rate limits", level: "Proficient" },
        { name: "Python", context: "Automation scripts & data pipelines", level: "Proficient" },
        { name: "Stripe", context: "Idempotent checkout & webhook billing", level: "Core" },
        { name: "REST & SSE", context: "Typed contracts & real-time streams", level: "Core" },
        { name: "WebSockets", context: "Collaborative live telemetry feeds", level: "Proficient" },
      ],
    },
    {
      id: "data",
      title: "Data & Infrastructure",
      subtitle: "Storage modeling, caching, and production deployments",
      skills: [
        { name: "PostgreSQL", context: "Indexing, partitioning & safe migrations", level: "Core" },
        { name: "Redis", context: "Streams, rate limiting & hot caching", level: "Core" },
        { name: "Docker", context: "Reproducible dev & CI test environments", level: "Proficient" },
        { name: "GitHub Actions", context: "Automated lint, test & release pipelines", level: "Core" },
        { name: "Vercel", context: "Preview deployments & edge analytics", level: "Core" },
        { name: "Linux / Shell", context: "Server debugging & deployment scripts", level: "Proficient" },
      ],
    },
    {
      id: "craft",
      title: "Engineering Craft",
      subtitle: "Quality, accessibility, and measurable user performance",
      skills: [
        { name: "Core Web Vitals", context: "LCP, INP & CLS optimization", level: "Core" },
        { name: "Accessibility", context: "Semantic HTML, keyboard nav & reduced motion", level: "Core" },
        { name: "Vitest / Playwright", context: "Unit, integration & E2E verification", level: "Proficient" },
        { name: "System Design", context: "Queues, outbox pattern & fault tolerance", level: "Proficient" },
      ],
    },
  ] satisfies SkillCategory[],

  experience: [
    {
      id: "exp-1",
      role: "Senior Full-Stack Engineer",
      company: "Northstar Telemetry",
      location: "Remote",
      period: "2024 — Present",
      current: true,
      summary:
        "Leading frontend architecture and real-time ingestion dashboards for cloud observability products serving engineering teams.",
      achievements: [
        "Architected the Next.js + TypeScript telemetry explorer, cutting initial load time by 44% and eliminating layout shifts.",
        "Built a custom motion & virtualized data layer supporting live 60fps log tailing across 100k+ records.",
        "Mentored 4 engineers on TypeScript patterns, accessible UI primitives, and automated CI verification.",
      ],
      stack: ["Next.js", "TypeScript", "PostgreSQL", "Redis", "Motion"],
    },
    {
      id: "exp-2",
      role: "Product Engineer",
      company: "CartFlow Commerce",
      location: "Remote",
      period: "2023 — 2024",
      summary:
        "Owned end-to-end checkout flows, merchant webhooks, and storefront SDKs for a multi-tenant headless commerce platform.",
      achievements: [
        "Redesigned multi-step checkout with optimistic UI and express wallets, lifting conversion by 19% across 14 brands.",
        "Implemented idempotent Stripe webhook processing and dead-letter recovery queues.",
        "Shipped edge-cached storefront components achieving sub-100ms global TTFB.",
      ],
      stack: ["React", "Node.js", "Stripe", "Cloudflare Workers", "PostgreSQL"],
    },
    {
      id: "exp-3",
      role: "Frontend Developer (Contract & Freelance)",
      company: "Independent Studio",
      location: "Remote",
      period: "2022 — 2023",
      summary:
        "Partnered with early-stage startups to design and ship marketing sites, SaaS MVPs, and interactive product demos.",
      achievements: [
        "Delivered 6 production web applications from concept to deployment with clean design systems.",
        "Introduced structured animation systems and keyboard-accessible modals across client dashboards.",
        "Set up CI/CD workflows, error tracking, and performance budgets for every launch.",
      ],
      stack: ["React", "Next.js", "Tailwind CSS", "TypeScript", "Vercel"],
    },
  ] satisfies ExperienceItem[],

  courses: [
    {
      id: "course-1",
      title: "Epic React — Advanced Patterns & Performance",
      provider: "Kent C. Dodds / EpicWeb",
      year: "2025",
      duration: "Self-paced · Capstone",
      focus: "Concurrent Rendering, Compound Components & State Machines",
      takeaways: [
        "Built zero-prop-drilling compound UI primitives and custom hook abstractions.",
        "Mastered render profiling, memoization trade-offs, and React 19 transitions.",
      ],
      credentialUrl: "https://epicreact.dev",
    },
    {
      id: "course-2",
      title: "Animations on the Web",
      provider: "Emil Kowalski",
      year: "2025",
      duration: "Workshop · Interactive Labs",
      focus: "Spring Physics, Gesture Choreography & Micro-interactions",
      takeaways: [
        "Designed natural easing curves, shared-layout transitions, and tactile drawer physics.",
        "Implemented strict prefers-reduced-motion fallbacks across interactive components.",
      ],
      credentialUrl: "https://animations.dev",
    },
    {
      id: "course-3",
      title: "Designing Data-Intensive Backend Systems",
      provider: "Frontend Masters / Self-Directed Study",
      year: "2024",
      duration: "8 Weeks · Production Labs",
      focus: "PostgreSQL Indexing, Redis Caching & Event-Driven Queues",
      takeaways: [
        "Applied outbox pattern, idempotency keys, and connection pooling under load.",
        "Benchmarked query plans and zero-downtime migration strategies.",
      ],
    },
    {
      id: "course-4",
      title: "Full-Stack TypeScript & Cloud Infrastructure",
      provider: "Total TypeScript & Cloud Foundations",
      year: "2023",
      duration: "12 Weeks · Project Track",
      focus: "Type-Level Programming, Docker & Edge Deployments",
      takeaways: [
        "Built type-safe API clients using discriminated unions and generic inference.",
        "Containerized multi-service stacks with automated GitHub Actions CI.",
      ],
    },
  ] satisfies CourseItem[],
} as const;
