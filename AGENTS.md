# meet-danmaku agent guide

This file is the agent contract for a standalone checkout of meet-danmaku, a Manifest V3 Chrome extension that shows Google Meet chat as on-screen danmaku. Repository-specific rules in this file take precedence over any optional external contract.

## Optional shared contract

`$YAMAMON_LAB_ROOT/contexts/global-contract.md` is an optional shared lab policy. Read it only when `YAMAMON_LAB_ROOT` is set and that file is readable. When the variable is unset or the file is missing, continue with this guide. A standalone public checkout does not include that path.

## Responsibilities

- Preserve Manifest V3 boundaries. Content scripts live in `src/content/`, the service worker in `src/background/`, the popup in `src/popup/`, and the shareable danmaku window in `src/danmaku-window/`.
- Treat the Google Meet DOM as an external contract. Inspect the current selector and event behavior before changing `src/content/chat-observer.ts`.
- Keep meeting and chat content inside the user-visible overlay. Store extension settings in `chrome.storage`. Keep any additional transmission limited to the existing local overlay socket.
- Review `manifest.json` before changing permissions, host matches, or the Chrome storage scope.
- Leave `dist/`, `node_modules/`, local browser profiles, secrets, and other generated files untracked.
- Run the verification commands for every change. For a behavior change, also check the affected surface in Chrome and report that manual result separately from the build.

## Verification

From the repository root, with Node.js and npm available:

```bash
npm ci
npm run build
```

`npm ci` installs dependencies from `package-lock.json`. `npm run build` runs `vite build` and writes `dist/`. Both commands must exit 0. This repository has no test script and no GitHub Actions workflow.

## Issue and pull request close conventions

- Record acceptance criteria, owner, the exact head SHA, and validation evidence on the Issue. Put the same record on the pull request when the Issue cannot be edited.
- Link the pull request to its Issue. Use `Fixes #N` when the pull request meets that Issue's acceptance criteria. Use `Refs #N` when the work is related and the Issue stays open.
- Request independent review for material changes. Do not self-approve a merge when an independent reviewer is unavailable.
- Run the verification commands against the current head and base. Metadata checks do not prove product behavior.
- Close an Issue when its acceptance criteria are met on the merged head. When later work supersedes an older tracking Issue, update or close that Issue with the superseding pull request, the merge commit, and the status of the old branch.
- Use trusted Docker verification only after an official GitHub billing or usage-limit notice confirms that CI stopped before every job. Record coverage and gaps. Fix a started job's failure. Treat unknown or waiting state as pending.
- A product release needs the product owner's approval and a review of the `manifest.json` version, permissions, and host matches.
