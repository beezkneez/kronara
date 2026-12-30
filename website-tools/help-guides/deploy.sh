#!/bin/bash
# Build the guides, copy them into the website worktree, commit, push and deploy kronara.app.
set -e
G="C:/Users/judbe/AppData/Local/Temp/claude/s/701887104325/scratchpad/guides"
W="C:/dev/Kronara/kronara-website-help"
cd "$G" && node build.js
cp "$G"/site/*.html "$W/docs/help/"
# only images a page actually uses
for f in $(grep -oh 'img/[A-Za-z0-9._-]*\.webp' "$G"/site/*.html | sort -u); do cp "$G/$f" "$W/docs/help/$f"; done
cd "$W"
git add docs/help
if git diff --cached --quiet; then echo "nothing new"; exit 0; fi
git commit -q -m "Help: ${1:-more guides}

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012qeFLsJ7R2Mn72Ubyf1mRC"
git fetch -q origin
git merge-base --is-ancestor origin/main HEAD
git push -q origin HEAD:main
git push -q github HEAD:main
git push -q origin help-guides 2>/dev/null || true
npx wrangler deploy 2>&1 | grep -E "Current Version|rror"
