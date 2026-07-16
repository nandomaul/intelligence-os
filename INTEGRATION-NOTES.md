# Integration Notes

This version intentionally separates the user interface from secret-bearing services.

## Recommended production flow

1. The user sends a chat request.
2. The frontend sends the request and current project context to a protected backend.
3. The backend calls the selected LLM.
4. The LLM may request an approved tool such as place search, project memory, or market data.
5. The backend executes the tool and records source metadata.
6. The frontend receives structured text and optional canvas data.
7. The user approves sensitive actions before execution.

## Suggested modules for the next phase

- Authentication and workspace membership.
- Supabase conversations, projects, messages, memory, evidence, and storage tables.
- Streaming chat endpoint.
- Tool registry and permission rules.
- Google Maps JavaScript rendering adapter.
- Server-side Places and Routes connector.
- Decision memory and outcome feedback loop.
- Scheduled opportunity checks and daily highlights.

## Important security rule

Never store unrestricted OpenAI, Google Places, payment, email, or messaging API keys in `VITE_*` variables. Vite variables are delivered to the browser. Only public browser-restricted keys belong there.
