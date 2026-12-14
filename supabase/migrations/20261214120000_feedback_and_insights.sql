-- Feedback from the people who play, anonymous counts of what happens on the site, and the admins who may read
-- both. A visitor can only add: one message, or a batch of events. Nothing here can be read without being an admin.

-- Who may open the admin panel. Nobody reads or changes this list over the API; is_admin() answers for the caller.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated, public;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- An admin is made with a link that carries a one-time code. Only the code's fingerprint is kept, so reading this
-- table gives nobody a way in.
create table public.admin_invites (
  code_hash text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz
);

alter table public.admin_invites enable row level security;
revoke all on public.admin_invites from anon, authenticated, public;

-- Makes the signed-in caller an admin if the code is an invite that has not been used and has not run out.
create function public.claim_admin(code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  taken text;
begin
  if me is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if code is null or code !~ '^[A-Za-z0-9_-]{24,64}$' then
    return false;
  end if;
  update public.admin_invites
    set used_by = me, used_at = now()
    where code_hash = encode(sha256(convert_to(code, 'UTF8')), 'hex') and used_at is null and expires_at > now()
    returning code_hash into taken;
  if taken is null then
    return false;
  end if;
  insert into public.admins (user_id) values (me) on conflict (user_id) do nothing;
  return true;
end;
$$;

revoke execute on function public.claim_admin(text) from public, anon;
grant execute on function public.claim_admin(text) to authenticated;

-- One row a day: the secret that turns a visitor's address into that day's number, and how many events the day has
-- taken. The row goes when the day is over, and its secret with it, so an old number cannot be traced to anyone.
create table public.site_days (
  day date primary key,
  salt text not null,
  events integer not null default 0
);

alter table public.site_days enable row level security;
revoke all on public.site_days from anon, authenticated, public;

-- What happened on the site: a page shown, a game written, started or finished. No account, no address and no
-- cookie: `visitor` is the day's number for whoever sent it, and `visit` a random name for one opening of the site.
create table public.site_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  visitor text not null,
  visit text not null check (visit ~ '^[A-Za-z0-9_-]{8,24}$'),
  name text not null check (name in ('visit', 'view', 'draft', 'draft_failed', 'start', 'finish', 'save', 'share',
    'shared_open', 'signup', 'language', 'feedback', 'error')),
  page text check (page in ('home', 'edit', 'setup', 'play', 'done')),
  format text check (format in ('board', 'quiz', 'connection', 'likely', 'never', 'truth-dare', 'dragon', 'advent')),
  language text check (language in ('en', 'da', 'de', 'fr', 'ja')),
  device text check (device in ('phone', 'tablet', 'desktop')),
  source text check (source ~ '^[a-z0-9._-]{1,80}$'),
  country text check (country ~ '^[A-Z]{2}$'),
  detail jsonb not null default '{}'::jsonb check (jsonb_typeof(detail) = 'object' and octet_length(detail::text) <= 600)
);

create index site_events_at on public.site_events (at);
create index site_events_visitor on public.site_events (visitor);

alter table public.site_events enable row level security;
revoke all on public.site_events from anon, authenticated, public;

-- The caller's number for today: a fingerprint of the day's secret, their address and their browser. The address
-- and the browser are read from the request and never stored.
create function public.site_visitor()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  headers json := nullif(current_setting('request.headers', true), '')::json;
  secret text;
begin
  select salt into secret from public.site_days where day = today;
  if secret is null then
    insert into public.site_days (day, salt)
      values (today, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
      on conflict (day) do nothing;
    select salt into secret from public.site_days where day = today;
    -- A new day: the earlier secrets go, and so do events older than 400 days.
    delete from public.site_days where day < today;
    delete from public.site_events where at < now() - interval '400 days';
  end if;
  return left(encode(sha256(convert_to(
    secret || '|' || coalesce(split_part(headers ->> 'x-forwarded-for', ',', 1), '') || '|' || coalesce(headers ->> 'user-agent', ''),
    'UTF8')), 'hex'), 24);
end;
$$;

revoke execute on function public.site_visitor() from public, anon, authenticated;

-- Takes a batch of events from the site: { visit, language, device, source, events: [{ name, page, format, detail }] }.
-- Anyone may call it. What does not fit is left out without an error, so counting never gets in a visitor's way.
create function public.track(batch jsonb)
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
    case when entry ->> 'format' in ('board', 'quiz', 'connection', 'likely', 'never', 'truth-dare', 'dragon', 'advent')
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

revoke execute on function public.track(jsonb) from public;
grant execute on function public.track(jsonb) to anon, authenticated;

-- What visitors write to the people who make the site: a bug, an idea or anything else, with an address to answer
-- to if they gave one, and the page and browser it was sent from. `sender` is the day's number of whoever sent it.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('bug', 'idea', 'other')),
  message text not null check (char_length(message) between 3 and 2000),
  contact text not null default '' check (char_length(contact) <= 254),
  context jsonb not null default '{}'::jsonb check (jsonb_typeof(context) = 'object' and octet_length(context::text) <= 3000),
  sender text not null,
  done_at timestamptz
);

create index feedback_created on public.feedback (created_at desc);

alter table public.feedback enable row level security;

create policy "Admins read feedback" on public.feedback
  for select to authenticated using ((select public.is_admin()));
create policy "Admins mark feedback as done" on public.feedback
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete feedback" on public.feedback
  for delete to authenticated using ((select public.is_admin()));

revoke all on public.feedback from anon, authenticated, public;
grant select (id, created_at, kind, message, contact, context, done_at), delete on public.feedback to authenticated;
grant update (done_at) on public.feedback to authenticated;

-- Sends one message. Anyone may call it, signed in or not.
create function public.send_feedback(kind text, message text, contact text default '', context jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  who text := public.site_visitor();
  note text := btrim(coalesce(message, ''));
begin
  if kind is null or kind not in ('bug', 'idea', 'other') or char_length(note) < 3 or char_length(note) > 2000 then
    raise exception 'feedback_invalid' using errcode = 'P0001';
  end if;
  -- Five messages an hour from one visitor and three hundred a day in all, so the form cannot flood the inbox.
  if (select count(*) from public.feedback f where f.sender = who and f.created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.feedback f where f.created_at > now() - interval '1 day') >= 300 then
    raise exception 'feedback_busy' using errcode = 'P0001';
  end if;
  insert into public.feedback (kind, message, contact, context, sender)
  values (kind, note, left(btrim(coalesce(contact, '')), 254),
    case when jsonb_typeof(context) = 'object' and octet_length(context::text) <= 3000 then context else '{}'::jsonb end,
    who);
end;
$$;

revoke execute on function public.send_feedback(text, text, text, jsonb) from public;
grant execute on function public.send_feedback(text, text, text, jsonb) to anon, authenticated;

-- The admin panel's overview of the last `days` days, with days counted in the admin's own time zone: visits and
-- games day by day, the same totals for the days before (to compare with), how far visits got, each game's numbers,
-- where visitors came from, and the errors their browsers reported. Only an admin gets an answer.
create function public.site_overview(days integer default 30, zone text default 'UTC')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  tz text := coalesce((select name from pg_catalog.pg_timezone_names where name = zone), 'UTC');
  span integer := least(greatest(coalesce(days, 30), 1), 366);
  last_day date;
  first_day date;
  since timestamptz;
  earlier timestamptz;
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  last_day := (now() at time zone tz)::date;
  first_day := last_day - (span - 1);
  since := first_day::timestamp at time zone tz;
  earlier := (first_day - span)::timestamp at time zone tz;

  with events as (
    select e.*, (e.at at time zone tz)::date as day from public.site_events e where e.at >= since
  ),
  before as (
    select e.* from public.site_events e where e.at >= earlier and e.at < since
  ),
  daily as (
    select calendar.day::date as day,
      count(distinct e.visitor) as visitors,
      count(distinct e.visit) as visits,
      count(*) filter (where e.name = 'start') as started,
      count(*) filter (where e.name = 'finish') as finished
    from generate_series(first_day::timestamp, last_day::timestamp, interval '1 day') as calendar (day)
    left join events e on e.day = calendar.day::date
    group by calendar.day
  ),
  -- How far each visit got. Every step holds the steps after it, so the numbers can only fall.
  stages as (
    select visit,
      bool_or(name = 'finish') as finished,
      bool_or(name in ('start', 'finish') or page = 'play') as played,
      bool_or(name in ('start', 'finish') or page in ('edit', 'setup', 'play')) as opened
    from events group by visit
  ),
  landings as (
    select * from events where name = 'visit'
  ),
  games as (
    select format,
      count(distinct visit) filter (where name = 'view' and page in ('edit', 'setup')) as opened,
      count(*) filter (where name = 'draft') as drafts,
      count(*) filter (where name = 'start') as started,
      count(*) filter (where name = 'finish') as finished
    from events where format is not null group by format
  ),
  problems as (
    select left(detail ->> 'message', 200) as message, count(*) as count, count(distinct visit) as visits, max(at) as last
    from events where name = 'error' and detail ->> 'message' is not null
    group by 1 order by count(*) desc, max(at) desc limit 10
  ),
  refusals as (
    select coalesce(detail ->> 'code', 'unknown') as name, count(*) as count
    from events where name = 'draft_failed' group by 1 order by count(*) desc limit 8
  )
  select jsonb_build_object(
    'from', first_day,
    'to', last_day,
    'zone', tz,
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'visitors', visitors, 'visits', visits,
      'started', started, 'finished', finished) order by day), '[]'::jsonb) from daily),
    'totals', (select jsonb_build_object('visitors', count(distinct visitor), 'visits', count(distinct visit),
      'started', count(*) filter (where name = 'start'), 'finished', count(*) filter (where name = 'finish')) from events),
    'before', (select jsonb_build_object('visitors', count(distinct visitor), 'visits', count(distinct visit),
      'started', count(*) filter (where name = 'start'), 'finished', count(*) filter (where name = 'finish')) from before),
    'funnel', (select jsonb_build_object('visited', count(*), 'opened', count(*) filter (where opened),
      'played', count(*) filter (where played), 'finished', count(*) filter (where finished)) from stages),
    'games', (select coalesce(jsonb_agg(jsonb_build_object('format', format, 'opened', opened, 'drafts', drafts,
      'started', started, 'finished', finished) order by started desc, opened desc, format), '[]'::jsonb) from games),
    'languages', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'count', count) order by count desc, name), '[]'::jsonb)
      from (select language as name, count(*) as count from landings where language is not null group by 1) list),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'count', count) order by count desc, name), '[]'::jsonb)
      from (select device as name, count(*) as count from landings where device is not null group by 1) list),
    'sources', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'count', count) order by count desc, name), '[]'::jsonb)
      from (select coalesce(source, '') as name, count(*) as count from landings group by 1 order by 2 desc limit 8) list),
    'countries', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'count', count) order by count desc, name), '[]'::jsonb)
      from (select country as name, count(*) as count from landings where country is not null group by 1 order by 2 desc limit 8) list),
    'drafts', (select jsonb_build_object(
      'ai', count(*) filter (where name = 'draft' and detail ->> 'source' = 'ai'),
      'surprise', count(*) filter (where name = 'draft' and detail ->> 'source' = 'surprise'),
      'library', count(*) filter (where name = 'draft' and detail ->> 'source' = 'library'),
      'failed', count(*) filter (where name = 'draft_failed')) from events),
    'refusals', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'count', count) order by count desc, name), '[]'::jsonb)
      from refusals),
    'actions', (select jsonb_build_object(
      'again', count(*) filter (where name = 'start' and detail ->> 'again' = 'true'),
      'save', count(*) filter (where name = 'save'),
      'share', count(*) filter (where name = 'share'),
      'shared_open', count(*) filter (where name = 'shared_open'),
      'signup', count(*) filter (where name = 'signup'),
      'language', count(*) filter (where name = 'language'),
      'feedback', count(*) filter (where name = 'feedback')) from events),
    'errors', (select coalesce(jsonb_agg(jsonb_build_object('message', message, 'count', count, 'visits', visits,
      'last', last) order by count desc, last desc), '[]'::jsonb) from problems)
  ) into result;
  return result;
end;
$$;

revoke execute on function public.site_overview(integer, text) from public, anon;
grant execute on function public.site_overview(integer, text) to authenticated;
