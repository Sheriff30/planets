# The Planets

The eight planets up close: what they are, where they are tonight, and what you’d weigh there.

**Live:** https://planets-snowy-theta.vercel.app

## What it does

- A page for each planet in three parts, from a design by Frontend Mentor, matched at three sizes, in English and Arabic, light and dark
- The solar system on any day from 1800 to 2050: run the days, see how far each planet is and when it comes closest
- Your weight, your jump and your age on each planet; nothing you type leaves the page
- A quiz that makes up its questions from the facts, against the clock, with a board of the best
- The arrow keys, or a finger across the page, go from one planet to the next

## How it is built

- Next.js 16 (App Router): pages are Server Components, changes are server actions, and forms work before the scripts arrive
- Supabase for accounts and data, reached only from the server. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- Tailwind CSS 4, Radix UI, Zod
- English and Arabic, light and dark, each language with its own addresses
- The positions come from JPL’s orbital elements and Kepler’s equation, tested against days that happened: Jupiter and Saturn meeting in 2020, Mars at its nearest in 2003
- The quiz’s answers and its clock live in the database: the page is told what was right only after it has answered
- The design’s files are not in this repository

## Run it

```bash
pnpm install
cp .env.example .env.local   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `planets` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins**.

`pnpm check` runs the formatting, lint, type and test checks.
