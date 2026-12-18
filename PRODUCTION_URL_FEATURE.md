# Production URL / App Store Project Import Feature

## ✅ Implementation Complete

Added ability to create portfolio projects from production URLs, app store links, or any deployed application through a conversational flow.

## What Was Added

### 1. New AI Tool: `gatherProjectFromUrl`

**Purpose:** Initiates a conversational flow to gather project details when user wants to add a project without a GitHub repo.

**Location:** `lib/ai/tools.ts`

**How it works:**
- User provides a production URL or app store link
- Tool signals to AI that it should ask follow-up questions
- AI gathers: name, tagline, features, role, tech stack, metrics
- Once enough details are collected, AI calls `draftProjectChange` to create the preview card

### 2. Updated System Prompt

**Location:** `lib/ai/system-prompt.ts`

**Added guidance for:**
- When to use `gatherProjectFromUrl`
- Example conversational flows
- What questions to ask (name, features, role, tech stack, achievements)
- How to synthesize gathered information into project data

### 3. UI Enhancement

**Location:** `components/chat/portfolio-assistant.tsx`

**Added button:** `🌐 Add Production App`
- Shows in Super User Mode alongside other quick actions
- Pre-fills chat with: "Add my app from https://"
- User completes the URL and conversation begins

## Usage Examples

### Example 1: Production Website
```
User: "Add my app from https://taskflow.app"

AI: "Got it! What's the project name and tagline?"
User: "TaskFlow - Team productivity without meetings"

AI: "What problem does TaskFlow solve? What are the main features?"
User: "Real-time task boards, async updates, smart notifications for remote teams"

AI: "What was your role? What parts did you build?"
User: "Solo developer, built entire stack"

AI: "What tech stack powers it?"
User: "Next.js, Node.js, PostgreSQL, Redis, Vercel"

AI: "Any metrics or achievements?"
User: "500+ users, sub-100ms response times, 99.9% uptime"

AI: [Creates project draft card with all details]
```

### Example 2: Mobile App Store
```
User: "Add my iOS app from https://apps.apple.com/app/myapp"

AI: "Great! What's the app name and tagline?"
User: "FitTracker - Personal fitness companion"

AI: "What are the key features?"
User: "Workout tracking, meal planning, progress analytics, Apple Health integration"

... [conversation continues]
```

### Example 3: Closed-Source Product
```
User: "Add my company's internal dashboard"

AI: "What's the product name and what does it do?"
User: "DataHub - Real-time analytics platform for sales teams"

... [conversation continues]
```

## Use Cases

This feature is ideal for:

1. **Production SaaS applications** - Live web apps without public repos
2. **Mobile apps** - iOS/Android apps on app stores
3. **Closed-source projects** - Proprietary/internal tools
4. **Contract work** - Client projects where code isn't public
5. **Deployed apps** - Any live application (e.g., https://example.com)
6. **API products** - Backend services or APIs
7. **Chrome extensions** - Browser extensions on Chrome Web Store

## Multi-Repo Projects

For projects with multiple repositories (frontend, backend, docs, SDK):

### Option A: Mention in architecture (Recommended)
```
1. Import main repo via GitHub
2. During conversation or update, mention other repos:
   "The frontend is at github.com/user/frontend, 
    backend at github.com/user/backend, 
    and docs at github.com/user/docs"
```

### Option B: Add as separate projects
```
Import each repo separately if they're truly independent products
```

### Option C: Future enhancement - Monorepo detection
Currently NOT implemented, but could be added to automatically detect and handle:
- Monorepo structures (`packages/`, `apps/`)
- Multiple packages in one repository
- Workspace configurations

## Technical Details

### Tool Flow
1. `gatherProjectFromUrl` → Returns `{ type: "gather_info_required", questionsToAsk: [...] }`
2. AI asks questions based on the guidance
3. AI collects answers across multiple message turns
4. `draftProjectChange` → Creates draft with mode="create"
5. ProjectDraftCard renders preview
6. User clicks "Confirm & Save"
7. API route saves to database

### Data Structure
The tool prepares the same `ProjectInput` schema used by GitHub imports:
- slug, title, tagline, summary
- kind ("production" or "github")
- year, role, stack
- liveUrl (the production URL)
- statusLabel, metrics, highlights
- architecture (synthesized from tech stack discussion)

### Validation
- All fields validated by `projectInputSchema` (Zod)
- Minimum lengths enforced for quality
- URLs validated (liveUrl, app store links)
- Stack array must have 1-16 technologies

## Files Modified

1. `lib/ai/tools.ts` - Added `gatherProjectFromUrl` tool
2. `lib/ai/system-prompt.ts` - Added conversational guidance
3. `components/chat/portfolio-assistant.tsx` - Added "Add Production App" button
4. `app/layout.tsx` - Fixed TypeScript error (LayoutProps → React.ReactNode)

## Testing

**Restart dev server** and try:

1. Click "🌐 Add Production App" button
2. Complete URL: "Add my app from https://example.com"
3. Answer AI's questions
4. Review draft card
5. Click "Confirm & Save"

Expected behavior:
- AI asks 4-5 follow-up questions
- Generates comprehensive project details
- Creates preview card with all fields populated
- Saves to database on confirmation

