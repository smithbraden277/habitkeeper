-- 75 Hard Crew: let each person choose their own daily tasks.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run.
-- Everyone keeps the standard six tasks until they change them, and everything already logged is kept.

-- Each person's task list. Each item: {"id": "...", "label": "...", "sub": "...", "icon": "..."}.
-- Only the owner can change it (the existing "update own profile" policy covers this).
alter table public.hard_profiles
  add column tasks jsonb not null default '[
    {"id": "workout1", "label": "Workout 1", "sub": "45 minutes, any kind", "icon": "🏋️"},
    {"id": "workout2", "label": "Workout 2, outdoors", "sub": "45 minutes, outside", "icon": "🌤️"},
    {"id": "diet", "label": "Followed my diet", "sub": "No cheat meals, no alcohol", "icon": "🥗"},
    {"id": "water", "label": "Drank a gallon", "sub": "1 gallon (3.8 L) of water", "icon": "💧"},
    {"id": "reading", "label": "Read 10 pages", "sub": "Nonfiction", "icon": "📖"},
    {"id": "photo", "label": "Progress photo", "sub": "One photo, every day", "icon": "📸"}
  ]'::jsonb
  check (jsonb_typeof(tasks) = 'array' and jsonb_array_length(tasks) between 1 and 12);

-- Each day now records which tasks were done (`done`) and which tasks the
-- person had that day (`required`), so changing the list later never breaks past days.
alter table public.hard_days
  add column done text[] not null default '{}',
  add column required text[];

-- Carry over everything already logged.
update public.hard_days set
  done = array_remove(array[
    case when workout1 then 'workout1' end,
    case when workout2 then 'workout2' end,
    case when diet then 'diet' end,
    case when water then 'water' end,
    case when reading then 'reading' end,
    case when photo then 'photo' end
  ], null),
  required = array['workout1', 'workout2', 'diet', 'water', 'reading', 'photo'];
