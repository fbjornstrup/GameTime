-- A saved game can be shared with a link. The link carries a random code; anyone with it can read that one game
-- (never the brief, which holds the host's notes, and never who saved it), and nothing lists the shared games.
alter table public.saved_games add column share_code text unique
  check (share_code is null or share_code ~ '^[A-Za-z0-9_-]{12}$');

-- Sharing or unsharing a game is not a change to it, so only a change to what the game says moves it up the list.
create or replace function public.saved_games_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.format, new.title, new.language, new.game, new.brief) is distinct from
     (old.format, old.title, old.language, old.game, old.brief) then
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  new.created_at := old.created_at;
  new.user_id := old.user_id;
  return new;
end;
$$;

-- Gives one of the caller's own games a link code, or returns the one it has. Runs as the caller, so row-level
-- security decides which games they may share.
create function public.share_saved_game(game_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  code text;
begin
  update public.saved_games
    set share_code = coalesce(share_code, translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/', '-_'))
    where id = game_id
    returning share_code into code;
  if code is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  return code;
end;
$$;

revoke execute on function public.share_saved_game(uuid) from public, anon;
grant execute on function public.share_saved_game(uuid) to authenticated;

-- Reads the game behind a link. Anyone may call it, but only with a code: the game's content, its format,
-- title and language are returned, and nothing else.
create function public.shared_game(code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('format', format, 'title', title, 'language', language, 'game', game)
  from public.saved_games
  where share_code = code and code ~ '^[A-Za-z0-9_-]{12}$';
$$;

revoke execute on function public.shared_game(text) from public;
grant execute on function public.shared_game(text) to anon, authenticated;
