# BunkClass

**Your Attendance. Your Rules.**

A premium college attendance manager and bunk calculator for students. Know exactly how many classes you can skip — and which ones you absolutely cannot — before you decide to stay in bed.

Built by **Yuvi**.

**Live:** https://bunkclass.vercel.app

## Why BunkClass

Most attendance apps just show a percentage. BunkClass answers the real question:

- **Safe** — you are above target, and it tells you exactly how many more classes you can miss.
- **Warning** — you are on the edge. One wrong bunk and you drop below.
- **Critical** — you are below target, and it tells you exactly how many classes in a row you must attend to recover.

No stress, no fear. Just clear numbers and smart bunking tips.

## Features

- Personal account with a private dashboard — your data is yours alone
- Add subjects with your existing portal counts (attended / total)
- One-tap Present / Absent marking, with Undo
- Automatic attendance percentage per subject and overall
- Safe-bunk count and must-attend recovery count for any target (75% by default)
- Bunk calculator with what-if simulation: "what if I miss the next 3 classes?"
- Subject-wise analytics, weekly trends, and monthly history
- Weekly timetable with today's classes ready to mark
- Full attendance history with CSV export
- Midnight Violet design: light airy lavender/white composition, deep-violet accents, floating glass shards, flowing liquid ribbon, glassmorphism, fluid animations

## The maths

For attended `A`, total `T`, and target `t` (for example 0.75):

- Classes you can safely miss: `floor(A / t - T)`
- Classes you must attend in a row to recover: `ceil((t * T - A) / (1 - t))`

Verified against millions of combinations, including exact-boundary cases like 15/20 = 75% with 0 safe bunks.

## Tech stack

- React + Vite
- Tailwind CSS
- Motion for animations
- Lucide icons
- Supabase for authentication and database

## Status

BunkClass was first built and tested with real students, who reviewed it before this public version. The public version is live:

- [x] Landing page and complete student dashboard
- [x] Accounts with private per-student data
- [x] End-to-end testing audit and pre-public fixes
- [x] Supabase integration (email verification, password reset)
- [x] Public deployment on Vercel
