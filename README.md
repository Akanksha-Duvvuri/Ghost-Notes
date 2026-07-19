# Ghost Notes (React + TSX + Vite + Electron)

Undetectable notes overlay

## Stack

- **Renderer:** React 18 + TypeScript, built with Vite
- **Main process:** Electron (plain JS — the main process doesn't render UI,
  so there's no real benefit to TSX there; keeping it JS avoids adding a
  second build step for a few dozen lines of window-management code)
- **Markdown import:** `marked`, rendered in the main process, parsed into
  per-line blocks in the renderer

## What's implemented

Same feature set as the vanilla version:

- ✅ Capture-excluded window (`setContentProtection(true)`)
- ✅ Resizable, movable, always-on-top, transparent panel
- ✅ Translucency slider, font color picker, font size slider
- ✅ Global hotkey `Ctrl/Cmd+Shift+H` to show/hide + on-screen Hide button
- ✅ `.md`/`.txt` import preserving formatting (bold/italic/headers/lists)
- ✅ Click-to-highlight or manual `Ctrl/Cmd+↑/↓` line advance
- ❌ Voice-follow auto-highlight is still a stub (needs
  live STT + LLM fuzzy-match, a separate subsystem, not a quick add-on)

## Running it in development

You'll need to do this on your own Mac/Windows machine — Electron needs a
real display, it can't run in this sandboxed container

```bash
cd ghost-notes-react
npm install
npm run dev
```

`npm run dev` starts the Vite dev server (hot reload for your TSX changes)
and launches Electron pointed at it, via `concurrently` + `wait-on`.

## Production build / packaging

```bash
npm run build   # tsc -b + vite build -> dist/
npm run dist    # electron-builder -> installer for your OS
```

Same caveats as before: build the macOS package **on** a Mac, the Windows
package **on** Windows (cross-compiling installers is unreliable). Unsigned
macOS builds will need a one-time "allow anyway" click under
**System Settings → Privacy & Security** unless you have an Apple Developer
account for notarization.

## Project structure

```
ghost-notes-react/
├── electron/
│   ├── main.js       # window creation, content protection, global shortcuts, file dialog
│   └── preload.js    # safe IPC bridge exposed as window.ghostAPI
├── src/
│   ├── App.tsx        # the whole overlay UI
│   ├── main.tsx        # React root
│   ├── index.css       # styles
│   └── ghostApi.d.ts   # types for window.ghostAPI
├── index.html           # Vite entry
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## Editing notes

Each line is a `contentEditable` div; edits are committed to React state
`onBlur` per-line rather than on every keystroke, so a pasted/imported
line's formatting doesn't get stripped or fight the render on each key
press. If you want live-as-you-type state sync instead, that's a small
change to `App.tsx`'s `onBlur` → `onInput`, just flagging that it makes
line-highlight repositioning slightly jumpier while actively typing.
