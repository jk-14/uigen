# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run setup      # First-time setup: install deps, generate Prisma client, run migrations
npm run dev        # Start dev server with Turbopack
npm run build      # Production build
npm run test       # Run all Vitest tests
npm run lint       # Run ESLint
npm run db:reset   # Reset the SQLite database
npx prisma studio  # Open Prisma DB GUI
```

Run a single test file:
```bash
npx vitest run src/lib/__tests__/file-system.test.ts
```

## Environment

Copy `.env` and set `ANTHROPIC_API_KEY` for real Claude responses. Without it, the app uses `MockLanguageModel` (see `src/lib/provider.ts`) which returns hardcoded demo components — useful for UI development without API costs.

## Architecture

**UIGen** is a Next.js 15 App Router app that lets users describe React components in chat and get AI-generated code with a live preview.

### Request Flow

1. User types in `ChatInterface` → `ChatProvider` calls `/api/chat` via Vercel AI SDK `useChat`
2. `/api/chat/route.ts` streams a response from Claude (or MockLanguageModel), injecting the system prompt from `src/lib/prompts/generation.tsx`
3. Claude calls tools (`str_replace_editor`, `file_manager`) to write/edit files
4. `FileSystemContext` receives tool calls via `handleToolCall()`, updating its in-memory `VirtualFileSystem`
5. `PreviewFrame` detects file changes → `jsx-transformer.ts` transpiles JSX with Babel, builds an ESM import map (local files as blob URLs, third-party from esm.sh CDN), and sets `iframe.srcdoc`
6. On stream finish, `/api/chat` serializes messages + VirtualFileSystem to Prisma `Project.data`

### Key Concepts

**Virtual File System** (`src/lib/file-system.ts`): All generated files live in memory as a `VirtualFileSystem` instance. It serializes to JSON for database storage (`Project.data`). Every project's entry point must be `/App.jsx`.

**Three-panel layout** (`src/app/main-content.tsx`): Chat (35%) | Preview or Code (65%). The Code view shows a `FileTree` (30%) + Monaco `CodeEditor` (70%).

**State management**: Two React contexts:
- `FileSystemContext` — owns the virtual FS; processes tool calls from AI
- `ChatContext` — wraps Vercel AI SDK `useChat`; passes serialized FS to the API on each message

**Tools** (`src/lib/tools/`):
- `str_replace_editor` — view/create/edit files (str_replace, insert, undo)
- `file_manager` — rename/delete files

**Auth**: JWT cookies via `jose`. Sessions last 7 days. Middleware (`src/middleware.ts`) protects `/api/projects` and `/api/filesystem`. Users can generate components anonymously; work is tracked for optional save-on-signup.

**Prisma + SQLite**: Schema is the source of truth for all data structures — refer to `prisma/schema.prisma` whenever you need to understand stored data. `Project.messages` and `Project.data` store JSON as strings. `userId` is optional to support anonymous projects.

### Path Alias

`@/*` maps to `src/*` (defined in `tsconfig.json`). Generated components should use `@/` for cross-file imports.

### Testing

Tests use Vitest + jsdom + Testing Library. Test files live in `__tests__/` subdirectories next to the code they test.

## Code Style

Use comments sparingly. Only comment complex or non-obvious code.
