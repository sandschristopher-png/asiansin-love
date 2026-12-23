-- Two leftover read rules from the old site. Safe to run again. No row or file is deleted.
drop policy if exists "Members read upcoming trips" on public.user_trips;
drop policy if exists "Authenticated users can read voice notes" on storage.objects;
