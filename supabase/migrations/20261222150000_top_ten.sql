-- Top 10 (format `top10`) joined the trivia games: a host-led quiz of five rankings, written in the builder like the
-- other trivia games. So it is counted like them, and a finished draft of it can be saved to an account and shared.
-- The events table and the function that fills it each list the games they take, and both learn the new one here;
-- the function is the one from the `count_under_the_hammer` migration with the longer list, and keeps who may call
-- it. The saved games' own check gains the format too. Nothing else changes.
alter table public.saved_games drop constraint saved_games_format_check;
alter table public.saved_games add constraint saved_games_format_check
  check (format in ('board', 'quiz', 'connection', 'top10', 'likely', 'never'));

alter table public.site_events drop constraint site_events_format_check;
alter table public.site_events add constraint site_events_format_check
  check (format in ('board', 'quiz', 'connection', 'likely', 'never', 'truth-dare', 'dragon', 'advent', 'auction', 'top10'));

create or replace function public.track(batch jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  headers json := nullif(current_setting('request.headers', true), '')::json;
  land text := upper(coalesce(headers ->> 'cf-ipcountry', ''));
  who text;
  added integer;
begin
  if batch is null or jsonb_typeof(batch) <> 'object' or jsonb_typeof(batch -> 'events') is distinct from 'array'
     or octet_length(batch::text) > 12000 or coalesce(batch ->> 'visit', '') !~ '^[A-Za-z0-9_-]{8,24}$' then
    return;
  end if;
  who := public.site_visitor();
  -- The flood guards: one visitor adds at most 300 events a day and the whole site 40 000, so the open address
  -- cannot be used to fill the database.
  if (select events from public.site_days where day = today) >= 40000
     or (select count(*) from public.site_events where visitor = who) >= 300 then
    return;
  end if;
  insert into public.site_events (visitor, visit, name, page, format, language, device, source, country, detail)
  select who, batch ->> 'visit', entry ->> 'name',
    case when entry ->> 'page' in ('home', 'edit', 'setup', 'play', 'done') then entry ->> 'page' end,
    case when entry ->> 'format' in ('board', 'quiz', 'connection', 'likely', 'never', 'truth-dare', 'dragon', 'advent', 'auction', 'top10')
      then entry ->> 'format' end,
    case when batch ->> 'language' in ('en', 'da', 'de', 'fr', 'ja') then batch ->> 'language' end,
    case when batch ->> 'device' in ('phone', 'tablet', 'desktop') then batch ->> 'device' end,
    case when lower(batch ->> 'source') ~ '^[a-z0-9._-]{1,80}$' then lower(batch ->> 'source') end,
    case when land ~ '^[A-Z]{2}$' and land <> 'XX' then land end,
    case when jsonb_typeof(entry -> 'detail') = 'object' and octet_length((entry -> 'detail')::text) <= 600
      then entry -> 'detail' else '{}'::jsonb end
  from jsonb_array_elements(batch -> 'events') with ordinality as list (entry, place)
  where place <= 20 and jsonb_typeof(entry) = 'object'
    and entry ->> 'name' in ('visit', 'view', 'draft', 'draft_failed', 'start', 'finish', 'save', 'share',
      'shared_open', 'signup', 'language', 'feedback', 'error');
  get diagnostics added = row_count;
  update public.site_days set events = events + added where day = today;
end;
$$;
