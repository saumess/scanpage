-- Only a live authenticated operator may read totals or present a pass.
alter table public.dinner_passes add column scan_attempt uuid;
create unique index dinner_attempt_once on public.dinner_passes(scan_attempt) where scan_attempt is not null;

create function public.dinner_counter(
 p_event text, p_counter text default null, p_hash text default null, p_attempt uuid default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 enabled boolean;
 outcome text := 'status';
 ticket record;
 veg integer;
 nonveg integer;
begin
 if actor is null or not exists (
   select 1 from auth.sessions s where s.user_id=actor and s.id::text=auth.jwt()->>'session_id'
   and (s.not_after is null or s.not_after > now())
 ) then raise insufficient_privilege; end if;
 perform 1 from public.dinner_operators where user_id=actor and active and role in ('scanner','admin') for share;
 if not found then raise insufficient_privilege; end if;

 select scanning_open into enabled from public.dinner_events where event=p_event for share;
 if not found then raise invalid_parameter_value; end if;
 if p_hash is not null or p_counter is not null or p_attempt is not null then
   if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or p_counter is null or p_counter not in ('Veg','Non-veg') or p_attempt is null then
     outcome:='invalid';
   elsif not enabled then
     outcome:='closed';
   elsif public.dinner_redeem(p_event,p_hash,p_counter,actor) then
     update public.dinner_passes set scan_attempt=p_attempt where token_hash=p_hash;
     outcome:='accepted';
   else
     select r.meal,p.used_at,p.used_by,p.scan_attempt into ticket
     from public.dinner_passes p join public.dinner_registrations r on p.registration_id=r.id
     where p.token_hash=p_hash and r.event=p_event and r.status='approved';
     if not found then outcome:='invalid';
     elsif ticket.used_at is not null then
       outcome:=case when ticket.scan_attempt=p_attempt and ticket.used_by=actor and ticket.meal=p_counter then 'recorded' else 'used' end;
     elsif ticket.meal<>p_counter then outcome:='wrong_counter';
     else outcome:='invalid'; end if;
   end if;
 end if;

 select count(*) filter(where r.meal='Veg'),count(*) filter(where r.meal='Non-veg')
 into veg,nonveg from public.dinner_passes p join public.dinner_registrations r on r.id=p.registration_id
 where r.event=p_event and p.used_at is not null;
 return jsonb_build_object('result',outcome,'open',enabled,'veg',veg,'nonveg',nonveg);
end $$;
revoke all on function public.dinner_counter(text,text,text,uuid) from public,anon;
grant execute on function public.dinner_counter(text,text,text,uuid) to authenticated;
