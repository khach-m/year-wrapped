---
name: year-wrapped
description: Turn a year of Claude Code history, plus an optional public GitHub contribution calendar, into 1080x1920 Instagram/story PNG slides (user rank, GitHub contributions, hours, top model, API-price value, output, clock, personality). Use when the user asks for their Claude Code wrapped, year in review, year wrapped, or story images of their Claude or GitHub stats.
---

# Year Wrapped

Everything runs locally. The only network calls are Google Fonts and, if a username is given, the public GitHub contribution calendar.

## Steps

1. Ask for the user's GitHub username if they want the contributions slide (optional). No token is needed. Private-repo activity is counted only if their profile shows private contributions.
2. Install once, in this skill's folder: `npm install` (or `bun install`). Rendering uses an installed Chrome or Edge. If neither is present, run `npx playwright-core install chromium-headless-shell`.
3. Scan: `node scripts/scan.mjs [--year 2026] [--out <dir>]`. This writes `stats-<year>.json` (default folder `~/year-wrapped`). For the claude.ai app as well, add `--chat <data export zip>`. Ask before using an export found in Downloads.
4. Render: `node scripts/render.mjs --stats <dir>/stats-<year>.json [--github <username>] [--out <dir>/story] [--slides 01,02,03,04,05,99] [--repo <link>] [--format story|feed]`. `feed` renders 1080x1350 (4:5) carousel slides; `story` (default) renders 1080x1920. Default is five stat slides plus a closing "make yours" slide linking `--repo`. Other slides: 06 output, 07 clock, 08 personality; `--slides all` renders everything.
5. Open each PNG and check it before handing over. Report the folder and the per-slide figures.

## What the slides never show

Project names, prompts, chat titles, skill names and connector names. Keep it that way when adding slides: counts and categories only.

## Notes

- Claude Code deletes transcripts after 30 days by default, so the scan warns when history is partial. `"cleanupPeriodDays": 400` in `~/.claude/settings.json` keeps a full year from now on.
- "Top N%" is an estimate from daily API-price spend against Anthropic's published Claude Code average, not a real ranking. The slide says so.
- The value slide is token counts times list prices. It is not what a subscription bills.
