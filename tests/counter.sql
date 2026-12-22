do $test$
declare
 a uuid:=gen_random_uuid(); s uuid:=gen_random_uuid(); e text:=gen_random_uuid()::text;
 reg uuid; attempt uuid:=gen_random_uuid(); h text:=repeat('a',64);
 result jsonb;
begin
begin
 insert into auth.users(id) values(a);
 insert into auth.sessions(id,user_id,created_at,updated_at) values(s,a,now(),now());
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',s,'role','authenticated')::text,true);
 insert into public.dinner_events(event,dinner_date,registration_open,upi) values(e,current_date,true,'test@invalid');
 begin
  perform public.dinner_counter(e);
  raise exception 'unauthorized';
 exception when insufficient_privilege then null; end;
 insert into public.dinner_operators(user_id,role) values(a,'scanner');
 insert into public.dinner_registrations(event,student,email,category,enrolment,meal,card,status,reviewed_by,reviewed_at)
 values(e,'Test','test@example.invalid','Staff','NIL','Veg','AB','approved',a,now()) returning id into reg;
 insert into public.dinner_passes(registration_id,token_hash,issued_by) values(reg,h,a);
 if public.dinner_counter(e,'Veg',h,attempt)->>'result'<>'closed' then raise exception 'closed'; end if;
 update public.dinner_events set scanning_open=true where event=e;
 if public.dinner_counter(e,'Veg',repeat('d',64),attempt)->>'result'<>'invalid' then raise exception 'invalid'; end if;
 if public.dinner_counter(e,'Non-veg',h,attempt)->>'result'<>'wrong_counter' then raise exception 'wrong counter'; end if;
 result:=public.dinner_counter(e,'Veg',h,attempt);
 if result->>'result'<>'accepted' or result->>'veg'<>'1' then raise exception 'failed first use'; end if;
 if public.dinner_counter(e,'Veg',h,attempt)->>'result'<>'recorded' then raise exception 'retry'; end if;
 if public.dinner_counter(e,'Veg',h,gen_random_uuid())->>'result'<>'used' then raise exception 'second use'; end if;
 update public.dinner_operators set active=false where user_id=a;
 begin
  perform public.dinner_counter(e);
  raise exception 'disabled';
 exception when insufficient_privilege then null; end;
 raise exception sqlstate 'ZX001' using message='rollback';
exception when sqlstate 'ZX001' then null; end;
end $test$;
select scanning_open, registration_open, (select count(*) from public.dinner_passes) passes,has_function_privilege('anon','public.dinner_counter(text,text,text,uuid)','execute') anon_grant,has_function_privilege('authenticated','public.dinner_counter(text,text,text,uuid)','execute') authenticated_grant from public.dinner_events;
