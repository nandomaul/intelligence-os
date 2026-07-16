# Intelligence OS V1.2 — Exact Copy/Paste Instructions

Use this only if you are updating the V1.1 folder manually.

## 1. Replace these existing files

- `package.json`
- `src/types.ts`
- `src/data/seed.ts`
- `src/hooks/useIntelligenceStore.ts`
- `src/components/Composer.tsx`
- `src/components/AdaptiveCanvas.tsx`
- `src/components/ChatSurface.tsx`
- `src/App.tsx`

## 2. Create these new files

- `src/data/toolCatalog.tsx`
- `src/toolDock.css`

`Composer.tsx` already imports `../toolDock.css`, so do not import the CSS anywhere else.

## 3. Clean install

Run these commands from the project root (the folder containing `package.json`):

```bash
rm -rf node_modules
rm -f package-lock.json
npm install
npm run dev
```

Open the local URL shown by Vite, normally:

```text
http://localhost:5173
```

## 4. What changed

- Motion for React added through the `motion` package.
- Five root tool groups remain visible in the composer.
- The selected group morphs from a circle into an active pill.
- Clicking the active pill expands its sub-tools horizontally.
- Selecting a sub-tool collapses the strip again and opens the matching adaptive canvas.
- The black grid button opens every available tool.
- Opportunity, Development, Workspace, and System features are restored as contextual tools.
- Desktop and mobile layouts are responsive.

## 5. Build verification

This package passed:

```bash
npm run typecheck
npm run build
```
