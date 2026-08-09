# Rousseau's Archive

Homework planner built with React, Vite, Zustand, and Supabase.

## Local development

```bash
npm install
npm run dev
```

Create `.env.local` from `.env.example` and add the Supabase project URL and publishable key.

## One-time Supabase setup

1. Open the Supabase project dashboard.
2. Go to **SQL Editor**.
3. Run [`supabase/planner_data.sql`](./supabase/planner_data.sql).
4. Go to **Authentication → URL Configuration**.
5. Set the production **Site URL** after publishing.
6. Add the local preview URL and production URL to **Redirect URLs**.

Supabase Auth handles signup, login, email verification, and verified password recovery. The
`planner_data` table uses Row Level Security so signed-in users can only access their own planner.

## Checks

```bash
npm run build
npm run lint
```
