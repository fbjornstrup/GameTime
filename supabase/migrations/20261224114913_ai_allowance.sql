-- Writing a game costs money at the AI provider, so the server takes an allowance here before it asks the AI
-- (server/allowance.mjs). One row a day for each visitor and one, named '*', for the whole site. A visitor goes by
-- a fingerprint made with the day's secret, as in the counting of visits, so no address is stored; the rows go with
-- the day they belong to, and their secret with them.
create table public.ai_usage (
  day date not null references public.site_days (day) on delete cascade,
  who text not null,
  -- AI calls taken today, and since `since`, which starts a new count every ten minutes.
  used integer not null default 0,
  recent integer not null default 0,
  since timestamptz not null default now(),
  primary key (day, who)
);

alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated, public;

-- Takes `cost` AI calls for whoever is at `address`, or answers false and takes nothing when that would go over a
-- limit: 120 in ten minutes and 600 a day for one visitor, 6 000 a day for the whole site. A Jeopardy board with its
-- check is 14 and a Truth or Dare turn is 1. Anyone may call it, since the server has no key of its own here: the
-- most that can be done with it is to use up the day's allowance, and then the ready-made games still work.
create function public.take_ai_turn(address text, cost integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  visitor text;
  site public.ai_usage;
  mine public.ai_usage;
begin
  if address is null or char_length(address) not between 1 and 64 or cost is null or cost not between 1 and 60 then
    return false;
  end if;
  -- Makes the day's row, with its secret, when this is the first thing to happen today, and clears the days before.
  perform public.site_visitor();
  select left(encode(sha256(convert_to(salt || '|ai|' || address, 'UTF8')), 'hex'), 24) into visitor
    from public.site_days where day = today;
  insert into public.ai_usage (day, who) values (today, '*') on conflict do nothing;
  select * into site from public.ai_usage where day = today and who = '*' for update;
  if site.used + cost > 6000 then
    return false;
  end if;
  insert into public.ai_usage (day, who) values (today, visitor) on conflict do nothing;
  select * into mine from public.ai_usage where day = today and who = visitor for update;
  if mine.since < now() - interval '10 minutes' then
    mine.recent := 0;
    mine.since := now();
  end if;
  if mine.recent + cost > 120 or mine.used + cost > 600 then
    return false;
  end if;
  update public.ai_usage set used = used + cost, recent = mine.recent + cost, since = mine.since
    where day = today and who = visitor;
  update public.ai_usage set used = used + cost where day = today and who = '*';
  return true;
end;
$$;

revoke execute on function public.take_ai_turn(text, integer) from public;
grant execute on function public.take_ai_turn(text, integer) to anon, authenticated;
