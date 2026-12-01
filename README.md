# Study Hub '27

The combined successor of [dev-sandakelum/notes](https://github.com/dev-sandakelum/notes) (Note Gallery — Digital Book) and [dev-sandakelum/web_lib](https://github.com/dev-sandakelum/web_lib) (ICT HUB), rebuilt from scratch as one **fully static site** — plain HTML/CSS/JS, zero frameworks, zero build step, works offline.

## What's inside

| Section | Contents |
|---|---|
| **Course books** (`book/`) | 7 interactive books · 86 chapters · 690 quiz questions · 198 flashcards · 17 econ charts · 21 interactive visualizers · worked examples, cheat sheets, practice exams |
| **Quiz Center** (`quiz/`) | 115 quizzes / ~2,440 questions (book quizzes + 1,750-question MCQ archive bank) + 115-question networking Q&A bank |
| **Flashcards** (`flashcards/`) | 198 flip cards, filterable by course |
| **Archive notes** (`notes/`) | Full networking notes (10 sections), IS full notes, ICT1161, computer architecture (8 sections + study guide), memory notes, Cisco Packet Tracer labs |
| **Tools** (`tools/`) | Birthday Post Studio (1080×1350 posts, offline HD PNG export), Calculator, Class-Rep Voting simulator |
| **PDF Library** (`pdf/`) | 7 study PDFs, self-hosted |
| **Players** (`play/`) | 21 full-screen interactive visualizers (stack/queue/BST/AVL/sorting/hashing/traversals/PPC/parabola…) |

## Features

- **Theme management** — light/dark mode + 5 accent palettes (indigo, emerald, amber, rose, cyan), remembered per device, follows system preference by default
- **Next-level mobile** — bottom navigation with safe-area insets, swipe-to-close chapter drawer, bottom-sheet quiz drawer, ≥44px touch targets, fluid `clamp()` type, horizontally scrollable tables — verified at 375px
- **Progress tracking** — chapter completion, reading progress bars, and quiz answers persist in `localStorage`
- **Instant + offline** — every page is fully pre-rendered static HTML with self-hosted subset fonts (~90KB total); no CDN, no build, no server

## Run it

Open `index.html` — or serve the folder (`python3 -m http.server`) / drop it on GitHub Pages. No install, no build.

Generated from the two source projects by `scripts/site/` (content extracted from the source repos' typed data + React components rendered to static HTML, re-skinned through one token-based design system).
