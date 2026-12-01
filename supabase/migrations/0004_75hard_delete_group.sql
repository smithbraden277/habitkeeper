-- 75 Hard Crew: let the person who created a group delete it.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run.
-- Deleting a group removes its member list (everyone lands back on "Find your crew").
-- Nobody's own progress, tasks or photos are deleted.

create policy "creator deletes group" on public.hard_groups for delete to authenticated using (created_by = auth.uid());
