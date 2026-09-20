# meet-danmaku — Repository Agent Guide

Chrome Manifest V3 extension that displays Google Meet chat as an on-screen overlay.

## Contract layers
- Common behavior belongs to the installed global contract, not another repository's AGENTS.md. When available, resolve `$YAMAMON_LAB_ROOT/contracts/AGENTS.global.md` explicitly and read it only if not already loaded.
- If required shared policy/tools are unavailable, report the gap and stop the affected operation; do not invent paths, approvals or successful checks.
- This file owns repository-specific scope. Apply more-specific local instructions without bypassing safety; preserve unrelated work and report actual validation.

## Local safeguards
- Meeting messages and participant data are private input, not logs or fixtures to commit or send externally.
- Keep extension permissions and host access minimal; do not bypass Meet or browser protections.

## Task routing and verification
- Read manifest.json, the affected src/content/, src/background/ or src/popup/ code and applicable local rules.
- Use README.md unpacked-extension development steps; verify overlay, settings and navigation in a non-sensitive test meeting.
