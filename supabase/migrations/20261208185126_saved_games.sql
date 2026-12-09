-- Games a signed-in host has saved from the builder. Each row belongs to one account and only that account can
-- read or change it. The app checks a row's shape again when it reads it, as it does for local saves.
create table public.saved_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  format text not null check (format in ('board', 'quiz', 'connection', 'likely', 'never')),
  title text not null default '' check (char_length(title) <= 72),
  language text not null default 'en' check (language in ('en', 'da', 'de', 'fr', 'ja')),
  game jsonb not null check (jsonb_typeof(game) = 'object' and octet_length(game::text) <= 100000),
  brief jsonb not null default '{}'::jsonb check (jsonb_typeof(brief) = 'object' and octet_length(brief::text) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index saved_games_user_updated on public.saved_games (user_id, updated_at desc);

alter table public.saved_games enable row level security;

create policy "Own saved games are readable" on public.saved_games
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own saved games can be added" on public.saved_games
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own saved games can be changed" on public.saved_games
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own saved games can be deleted" on public.saved_games
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.saved_games from anon, public;
grant select, insert, update, delete on public.saved_games to authenticated;

-- Keeps updated_at current and stops a row from moving to another account.
create function public.saved_games_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  new.user_id := old.user_id;
  return new;
end;
$$;

create trigger saved_games_touch before update on public.saved_games
  for each row execute function public.saved_games_touch();

-- One account holds at most 200 saved games, so the open sign-up cannot be used as free storage.
create function public.saved_games_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.saved_games where user_id = new.user_id) >= 200 then
    raise exception 'saved_games_limit' using errcode = 'P0001', hint = 'saved_games_limit';
  end if;
  return new;
end;
$$;

revoke execute on function public.saved_games_limit() from public, anon, authenticated;

create trigger saved_games_limit before insert on public.saved_games
  for each row execute function public.saved_games_limit();

-- Lets a signed-in person delete their own account; their saved games go with it.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
