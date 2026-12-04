# Year Wrapped

Your year with Claude Code, plus your GitHub contributions, as 1080x1920 story slides ready for Instagram.

Eight slides: user rank, GitHub contributions with heatmap, hours spent, top model, API-price value, output (lines, files, commits, subagents), hour-of-day clock, and personality. Counts and categories only: no project names, prompts or chat titles.

## Install

As a Claude Code skill:

```
git clone https://github.com/khach-m/year-wrapped ~/.claude/skills/year-wrapped
cd ~/.claude/skills/year-wrapped && npm install
```

Then ask Claude Code for "my year wrapped".

## Run by hand

```
node scripts/scan.mjs --year 2026 --out ~/year-wrapped
node scripts/render.mjs --stats ~/year-wrapped/stats-2026.json --github <your-username>
```

Needs Node 18+ and Chrome or Edge. Without either browser, run `npx playwright-core install chromium-headless-shell` first.

## Good to know

- Claude Code keeps 30 days of history by default. Set `"cleanupPeriodDays": 400` in `~/.claude/settings.json` to keep a full year.
- GitHub numbers come from your public contribution calendar. Private repos count only if your profile shows private contributions.
- "Top N%" and the dollar value are estimates at API list prices, as the slides note.

## Credits

The history scanner is adapted from [nateherkai/claude-wrapped](https://github.com/nateherkai/claude-wrapped) (MIT). Unofficial; not affiliated with Anthropic or GitHub.
