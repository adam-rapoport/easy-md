# Easy MD

A fast, lightweight Markdown viewer/editor for Mac, styled with the Dad Vibe Code design system. Built with Tauri v2 — under 10 MB, opens in under a second.

Free and open source under the [MIT license](LICENSE). By [Adam Rapoport](https://dadvibecoding.vercel.app).

## Features

- **Three view modes** — Edit (raw text), Preview (rendered), Split (live side-by-side) via the toolbar toggle or ⌘1/⌘2/⌘3
- **Opens files like a real Mac app** — double-click `.md` files in Finder, ⌘O, or drag-and-drop onto the window
- **Recents sidebar** (⌘B to toggle) — your recently opened files, one click away
- **Light/dark theme** — follows macOS automatically, with a manual override (toolbar button)
- **Safe by design** — rendered Markdown is sanitized, so a malicious file can't run code; external links open in your browser, never inside the app
- **GitHub-flavored Markdown** — tables, task lists, fenced code, strikethrough, autolinks

## Install (first time)

1. Build it (takes a few minutes the first time):
   ```bash
   npm install && npm run build
   ```
2. Open `src-tauri/target/release/bundle/dmg/Easy MD_0.1.0_aarch64.dmg` and drag **Easy MD** into **Applications**
3. Launch it once from Applications
4. Make it the default for Markdown: right-click any `.md` file in Finder → **Get Info** → **Open with:** Easy MD → **Change All…**

## Development

```bash
npm run dev    # live-reloading dev window
npm run build  # produce .app + .dmg in src-tauri/target/release/bundle/
```

Note: Finder double-click integration only works in the built app, not in dev mode.

## Architecture

- `src/` — the interface: plain HTML/CSS/JS, no framework, no bundler. `css/tokens.css` is a verbatim copy of the design system tokens; fonts are bundled locally in `assets/fonts/`
- `src/vendor/` — pinned copies of `marked` (Markdown → HTML) and `DOMPurify` (sanitizer)
- `src-tauri/` — the native shell: file read/write commands, Finder open-file events, window config, file associations

Design system source: `/Users/you/Documents/Claude Code/Dad vibe coding design system`

## Deferred to v2

AI features (plain-English file explanations, writing help via the Claude API), autosave, find-in-file (⌘F), syntax highlighting inside code blocks, New File / Save As, tabs, watching for external file changes, code signing for sharing with others.
