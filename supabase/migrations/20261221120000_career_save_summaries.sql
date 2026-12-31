-- Keep the cloud library small even for long-running careers. Older clients
-- may still write payloads without a summary, so derive it in the database.
alter table public.career_saves add column if not exists save_summary jsonb;

create or replace function public.set_career_save_summary()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  payload jsonb := new.career_payload;
  club jsonb;
  club_name text;
  manager_name text;
  timeline_name text;
begin
  select item into club
  from jsonb_array_elements(
    case when jsonb_typeof(payload -> 'clubs') = 'array'
      then payload -> 'clubs' else '[]'::jsonb end
  ) as item
  where item ->> 'id' = payload ->> 'clubId'
  limit 1;

  club_name := coalesce(nullif(club ->> 'name', ''), 'Unknown club');
  manager_name := coalesce(payload ->> 'manager', '');
  timeline_name := nullif(payload #>> '{timelineOrigin,saveName}', '');
  new.save_summary := jsonb_build_object(
    'id', new.career_id::text,
    'name', coalesce(nullif(btrim(payload ->> 'saveName'), ''), manager_name || ' · ' || club_name),
    'lineage', case when timeline_name is null then null else 'Alternate timeline · from ' || timeline_name end,
    'manager', manager_name,
    'club', club_name,
    'country', coalesce(nullif(club ->> 'country', ''), 'Unknown country'),
    'season', coalesce(nullif(payload -> 'season', 'null'::jsonb), '1'::jsonb),
    'round', coalesce(nullif(payload -> 'round', 'null'::jsonb), '1'::jsonb),
    'updatedAt', new.updated_at
  );
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.career_saves'::regclass
      and tgname = 'career_save_summary_on_write' and not tgisinternal) then
    create trigger career_save_summary_on_write
    before insert or update of career_payload, updated_at on public.career_saves
    for each row execute function public.set_career_save_summary();
  end if;
end;
$$;
-- Existing saves receive a summary on their next write. The library already
-- supports missing summaries, so no bulk rewrite is required.
