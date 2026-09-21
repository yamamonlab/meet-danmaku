# meet-danmaku — Repository Agent Contract

Chrome Manifest V3 extension for Google Meet chat overlays. If the yamamon-lab workspace is available, use `$YAMAMON_LAB_ROOT/contexts/global-contract.md` when not already loaded; this file keeps browser-extension constraints local.

- Preserve Manifest V3 boundaries and existing content-script/background/popup separation.
- Google Meet DOM is an external UI contract. Inspect the current selector/event behavior before changing observers; do not guess that a selector still exists.
- Do not collect, persist, transmit, or log meeting/chat content beyond the user-visible extension behavior requested by the task.
- Changes to permissions, host matches, externally transmitted data, or Chrome storage scope require explicit review of the manifest/security impact.
- Build/code changes: run `npm run build` and focused browser/extension checks relevant to the changed surface. Docs-only edits do not require unrelated browser setup.
- Keep `dist/`, local profiles, session/browser state, secrets, and generated artifacts out of Git.
- Report manual Chrome verification separately from build success.
