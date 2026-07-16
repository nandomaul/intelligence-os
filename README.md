# Intelligence OS — Chat First V1

A clean conversational workspace prototype rebuilt as a separate project. The old project is not required and is not overwritten.

## Run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:3000`.

## Production check

```bash
npm run typecheck
npm run build
npm run preview
```

## Included in this V1

- Chat is the default home.
- Minimal desktop icon rail and expandable project/chat panel.
- Mobile-specific navigation drawer and safe-area composer.
- New chat, project sub-chat, pinned chat, search, and recents.
- Save a conversation as a new project.
- Transparent project memory: goal, focus, last decision, next action.
- Dynamic conversation modes: General, Opportunity, Development, Workspace, System.
- Adaptive canvas that expands or minimizes without leaving the chat.
- File, image, link, memory, and location attachment UI.
- Thinking stages, timer, and stop button.
- Local demo response engine with optional API endpoint adapter.
- Profile, appearance, memory, and integration settings.
- Local persistence through browser localStorage.

## API adapter

The UI works without an API. To connect your own secure AI gateway, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Then set:

```env
VITE_AI_API_URL=https://your-server.example.com/api/chat
```

The endpoint should accept JSON shaped like:

```json
{
  "message": "user message",
  "mode": "opportunity",
  "projectName": "Restoran Khabila",
  "attachments": []
}
```

Return either:

```json
{ "text": "assistant response" }
```

or:

```json
{ "message": "assistant response" }
```

Do not put an unrestricted LLM secret key directly in Vite/browser code. Use a server-side API, Supabase Edge Function, or another protected backend.

## Google Maps

The Opportunity canvas includes a visual map preview and location context flow. Real Maps/Places integration needs a restricted browser key for map rendering and a protected server connector for place search/details. The intended result should be returned as structured data and rendered inside `AdaptiveCanvas.tsx`.

## Main files

- `src/App.tsx` — application orchestration and dialogs.
- `src/components/IconRail.tsx` — minimal desktop navigation.
- `src/components/LibraryPanel.tsx` — projects, sub-chats, search, pinned, recent.
- `src/components/ChatSurface.tsx` — greeting, updates, messages, thinking state.
- `src/components/Composer.tsx` — attachment controls and dynamic mode selector.
- `src/components/AdaptiveCanvas.tsx` — contextual opportunity/development/workspace/system surfaces.
- `src/hooks/useIntelligenceStore.ts` — local project and conversation state.
- `src/services/ai.ts` — optional AI endpoint with local fallback.
- `src/styles.css` — desktop and mobile design system.

## Reset demo data

Open Profile → Memory → **Reset local prototype data**.
