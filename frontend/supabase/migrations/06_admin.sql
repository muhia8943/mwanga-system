-- =====================================================================
-- 06 — Admin section: settings, audit log, business rules, admin functions, report views
-- Run AFTER 01-05. Safe to run once.
-- Admins already have full access through the admin_all_* policies; this file adds the things the
-- admin portal needs on top (and a few rules so a mis-click cannot corrupt the books).
-- =====================================================================

-- ---------- Helper: who is acting? ----------
create or replace function public.actor_label()
returns table (actor_id uuid, actor_name text, actor_role text) language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return query select null::uuid, 'System'::text, 'system'::text;
  else
    return query select p.id, coalesce(nullif(p.full_name, ''), p.email), p.role::text from public.profiles p where p.id = auth.uid();
  end if;
end $$;

-- ---------- Audit log (append-only; only triggers/functions write to it) ----------
create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid,
  actor_name  text not null default 'System',
  actor_role  text not null default 'system',
  action      text not null,
  target      text not null default '',
  created_at  timestamptz not null default now()
);
create index on public.audit_log (created_at desc);
alter table public.audit_log enable row level security;
create policy audit_admin_read on public.audit_log for select to authenticated using (public.is_admin());
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

create or replace function public.write_audit(p_action text, p_target text)
returns void language plpgsql security definer set search_path = public as $$
declare a record;
begin
  select * into a from public.actor_label();
  insert into public.audit_log (actor_id, actor_name, actor_role, action, target)
  values (a.actor_id, coalesce(a.actor_name, 'Unknown'), coalesce(a.actor_role, 'system'), p_action, p_target);
end $$;
revoke execute on function public.write_audit(text, text) from public, anon, authenticated;

-- ---------- System settings ----------
create table public.app_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles(id)
);
alter table public.app_settings enable row level security;
create policy settings_admin_all  on public.app_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy settings_read       on public.app_settings for select to authenticated using (true);

insert into public.app_settings (key, value) values
  ('organization_name',        to_jsonb('Mwanga Comforts'::text)),
  ('support_email',            to_jsonb('info@mwangacomforts.co.ke'::text)),
  ('support_phone',            to_jsonb('0750 858282'::text)),
  ('registration_fee',         to_jsonb(200)),
  ('payment_reminder_days',    to_jsonb(5)),
  ('auto_suspend_overdue_days', to_jsonb(60)),
  ('maintenance_mode',         to_jsonb(false))
on conflict (key) do nothing;

create or replace function public.setting_num(p_key text, p_default numeric)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::numeric from public.app_settings where key = p_key and jsonb_typeof(value) = 'number'), p_default);
$$;

create or replace function public.app_settings_rules()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.key in ('registration_fee', 'payment_reminder_days', 'auto_suspend_overdue_days') then
    if jsonb_typeof(new.value) <> 'number' or (new.value #>> '{}')::numeric < 0 then
      raise exception 'Setting % must be a number of 0 or more.', new.key;
    end if;
    if new.key <> 'registration_fee' and (new.value #>> '{}')::numeric < 1 then
      raise exception 'Setting % must be at least 1.', new.key;
    end if;
  elsif new.key = 'maintenance_mode' then
    if jsonb_typeof(new.value) <> 'boolean' then raise exception 'maintenance_mode must be true or false.'; end if;
  elsif new.key in ('organization_name', 'support_email', 'support_phone') then
    if jsonb_typeof(new.value) <> 'string' or trim(new.value #>> '{}') = '' then
      raise exception 'Setting % cannot be empty.', new.key;
    end if;
  else
    raise exception 'Unknown setting %.', new.key;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
create trigger app_settings_rules_trg before insert or update on public.app_settings
  for each row execute function public.app_settings_rules();

create or replace function public.audit_settings()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.value is distinct from old.value then
    perform public.write_audit('Changed setting', new.key || ': ' || (old.value #>> '{}') || ' -> ' || (new.value #>> '{}'));
  end if;
  return null;
end $$;
create trigger app_settings_audit after update on public.app_settings
  for each row execute function public.audit_settings();

-- Registration fee comes from the settings table now (the client-supplied value is ignored).
create or replace function public.agent_register_member(
  p_full_name       text,
  p_phone           text,
  p_id_number       text,
  p_date_of_birth   date,
  p_gender          text,
  p_plan_id         uuid,
  p_grade           text,
  p_mpesa_code      text,
  p_email           text default '',
  p_marital_status  text default 'Single',
  p_village_or_town text default '',
  p_registration_fee numeric default 200
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_member_id uuid;
  v_fee numeric := public.setting_num('registration_fee', 200);
begin
  if not public.is_agent() then
    raise exception 'Only agents can register members.' using errcode = '42501';
  end if;
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_phone), '') = '' or coalesce(trim(p_id_number), '') = '' then
    raise exception 'Full name, phone number and ID number are required.';
  end if;
  if not exists (select 1 from public.plan_grades g join public.plans pl on pl.id = g.plan_id
                  where g.plan_id = p_plan_id and g.grade = p_grade and pl.is_active) then
    raise exception 'Please choose a valid plan and grade.';
  end if;
  if exists (select 1 from public.members where id_number = trim(p_id_number)) then
    raise exception 'A member with this ID number is already registered.';
  end if;

  insert into public.members (full_name, email, phone, id_number, date_of_birth, gender, marital_status,
                              village_or_town, plan_id, grade, status, registered_by_agent_id, assigned_agent_id)
  values (trim(p_full_name), lower(trim(coalesce(p_email, ''))), trim(p_phone), trim(p_id_number), p_date_of_birth,
          nullif(p_gender, ''), coalesce(nullif(p_marital_status, ''), 'Single'), trim(coalesce(p_village_or_town, '')),
          p_plan_id, p_grade, 'pending', auth.uid(), auth.uid())
  returning id into v_member_id;

  if coalesce(trim(p_mpesa_code), '') <> '' and v_fee > 0 then
    insert into public.payments (member_id, amount, method, mpesa_code, status, purpose, recorded_by)
    values (v_member_id, v_fee, 'mpesa', upper(trim(p_mpesa_code)), 'pending', 'registration_fee', auth.uid());
  end if;

  return v_member_id;
end $$;

-- ---------- Business rules ----------
-- Payments: only a PENDING payment can be decided; a decided payment is final.
create or replace function public.payments_rules()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status <> 'pending' and (new.status is distinct from old.status or new.amount is distinct from old.amount
                                  or new.member_id is distinct from old.member_id or new.mpesa_code is distinct from old.mpesa_code) then
    raise exception 'This payment has already been %. Decided payments cannot be changed.', old.status;
  end if;
  return new;
end $$;
create trigger payments_rules_trg before update on public.payments
  for each row execute function public.payments_rules();

-- Claims: sensible approval flow.
create or replace function public.claims_rules()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status in ('rejected', 'paid') and (new.status is distinct from old.status or new.amount_approved is distinct from old.amount_approved) then
    raise exception 'This claim is already %. It cannot be changed.', old.status;
  end if;
  if new.status is distinct from old.status then
    if new.status = 'paid' and old.status <> 'approved' then
      raise exception 'Only an approved claim can be marked as paid.';
    end if;
    if new.status = 'approved' then
      if coalesce(new.amount_approved, 0) <= 0 then raise exception 'Enter the approved amount.'; end if;
      if new.amount_approved > new.amount_requested then raise exception 'The approved amount cannot be more than the amount requested.'; end if;
    end if;
    if new.status = 'rejected' and coalesce(trim(new.notes), '') = '' then
      raise exception 'Please add a note explaining why the claim was rejected.';
    end if;
    if new.status in ('approved', 'rejected') then new.reviewed_date := current_date; end if;
  end if;
  return new;
end $$;
create trigger claims_rules_trg before update on public.claims
  for each row execute function public.claims_rules();

-- Members: cannot be activated without a plan and grade.
create or replace function public.members_admin_rules()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'active' and old.status is distinct from 'active' and (new.plan_id is null or new.grade is null) then
    raise exception 'Choose a plan and grade before activating this member.';
  end if;
  if new.assigned_agent_id is distinct from old.assigned_agent_id and new.assigned_agent_id is not null
     and not exists (select 1 from public.profiles where id = new.assigned_agent_id and role = 'agent') then
    raise exception 'That user is not an agent.';
  end if;
  if new.grade is distinct from old.grade or new.plan_id is distinct from old.plan_id then
    if new.plan_id is not null and not exists (select 1 from public.plan_grades where plan_id = new.plan_id and grade = new.grade) then
      raise exception 'That grade does not exist on the selected plan.';
    end if;
  end if;
  return new;
end $$;
create trigger members_admin_rules_trg before update on public.members
  for each row execute function public.members_admin_rules();

-- ---------- Audit triggers ----------
create or replace function public.audit_payments()
returns trigger language plpgsql security definer set search_path = public as $$
declare m record;
begin
  select member_number, full_name into m from public.members where id = new.member_id;
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      perform public.write_audit('Recorded payment', 'Ksh ' || new.amount || ' for ' || m.member_number || ' (' || new.purpose::text || ')');
    end if;
  elsif new.status is distinct from old.status then
    perform public.write_audit(case new.status when 'confirmed' then 'Confirmed payment' else 'Rejected payment' end,
                               'Ksh ' || new.amount || ' from ' || m.full_name || ' (' || m.member_number || ')');
  end if;
  return null;
end $$;
create trigger payments_audit after insert or update of status on public.payments
  for each row execute function public.audit_payments();

create or replace function public.audit_claims()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then perform public.write_audit('Filed claim', new.claim_number); end if;
  elsif new.status is distinct from old.status then
    perform public.write_audit('Claim ' || replace(new.status::text, '_', ' '), new.claim_number
      || case when new.amount_approved is not null then ' (Ksh ' || new.amount_approved || ')' else '' end);
  end if;
  return null;
end $$;
create trigger claims_audit after insert or update of status on public.claims
  for each row execute function public.audit_claims();

create or replace function public.audit_members()
returns trigger language plpgsql security definer set search_path = public as $$
declare lbl text;
begin
  lbl := new.full_name || ' (' || new.member_number || ')';
  if tg_op = 'INSERT' then
    if auth.uid() is not null and new.registered_by_agent_id is not null then
      perform public.write_audit('Registered member', lbl);
    end if;
    return null;
  end if;
  if new.status is distinct from old.status then
    perform public.write_audit('Member ' || new.status::text, lbl);
  end if;
  if new.plan_id is distinct from old.plan_id or new.grade is distinct from old.grade then
    perform public.write_audit('Changed plan/grade', lbl);
  end if;
  if new.assigned_agent_id is distinct from old.assigned_agent_id then
    perform public.write_audit('Assigned agent', lbl);
  end if;
  return null;
end $$;
create trigger members_audit after insert or update on public.members
  for each row execute function public.audit_members();

create or replace function public.audit_profiles()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role then
    perform public.write_audit('Role changed to ' || new.role::text, coalesce(nullif(new.full_name, ''), new.email));
  end if;
  if new.is_active is distinct from old.is_active then
    perform public.write_audit(case when new.is_active then 'Reactivated user' else 'Deactivated user' end, coalesce(nullif(new.full_name, ''), new.email));
  end if;
  return null;
end $$;
create trigger profiles_audit after update on public.profiles
  for each row execute function public.audit_profiles();

create or replace function public.audit_plans()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_audit('Created plan', new.name);
  elsif tg_op = 'UPDATE' and (new.name, new.description, new.max_compensation, new.is_active, new.type)
                              is distinct from (old.name, old.description, old.max_compensation, old.is_active, old.type) then
    perform public.write_audit('Updated plan', new.name);
  end if;
  return null;
end $$;
create trigger plans_audit after insert or update on public.plans
  for each row execute function public.audit_plans();

-- ---------- Admin functions ----------
create or replace function public.require_admin() returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
end $$;

-- Create or update a plan together with its grade rates, atomically.
create or replace function public.admin_save_plan(
  p_id uuid, p_name text, p_type public.plan_type, p_description text,
  p_max_compensation numeric, p_is_active boolean, p_grades jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := p_id;
  g jsonb;
  v_codes text[] := '{}';
begin
  perform public.require_admin();
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_description), '') = '' then
    raise exception 'Plan name and description are required.';
  end if;
  if p_max_compensation < 0 then raise exception 'Maximum compensation cannot be negative.'; end if;
  if p_grades is null or jsonb_typeof(p_grades) <> 'array' or jsonb_array_length(p_grades) = 0 then
    raise exception 'Add at least one grade.';
  end if;

  for g in select * from jsonb_array_elements(p_grades) loop
    if coalesce(trim(g->>'grade'), '') = '' or coalesce(trim(g->>'label'), '') = '' then
      raise exception 'Every grade needs a code and a label.';
    end if;
    if coalesce((g->>'monthlyAmount')::numeric, -1) <= 0 then
      raise exception 'Grade % needs a monthly amount above zero.', g->>'grade';
    end if;
    if trim(g->>'grade') = any (v_codes) then raise exception 'Grade code % is used twice.', g->>'grade'; end if;
    v_codes := v_codes || trim(g->>'grade');
  end loop;

  if v_id is null then
    insert into public.plans (name, type, description, max_compensation, is_active)
    values (trim(p_name), p_type, trim(p_description), p_max_compensation, p_is_active) returning id into v_id;
  else
    update public.plans set name = trim(p_name), type = p_type, description = trim(p_description),
           max_compensation = p_max_compensation, is_active = p_is_active where id = v_id;
    if not found then raise exception 'Plan not found.'; end if;
    -- A grade that members are on cannot be removed.
    if exists (select 1 from public.members m where m.plan_id = v_id and m.grade is not null and not (m.grade = any (v_codes))) then
      raise exception 'Some members are on a grade you removed. Move them to another grade first.';
    end if;
    delete from public.plan_grades where plan_id = v_id and not (grade = any (v_codes));
  end if;

  for g in select * from jsonb_array_elements(p_grades) loop
    insert into public.plan_grades (plan_id, grade, label, monthly_amount)
    values (v_id, trim(g->>'grade'), trim(g->>'label'), (g->>'monthlyAmount')::numeric)
    on conflict (plan_id, grade) do update set label = excluded.label, monthly_amount = excluded.monthly_amount;
  end loop;

  perform public.write_audit('Saved plan rates', trim(p_name));
  return v_id;
end $$;

-- Turn an existing account into an agent (by email) and set their region.
create or replace function public.admin_promote_agent(p_email text, p_region text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_role public.user_role;
begin
  perform public.require_admin();
  select id, role into v_id, v_role from public.profiles where lower(email) = lower(trim(p_email));
  if v_id is null then raise exception 'No account found for that email. Ask them to register first.'; end if;
  if v_role = 'admin' then raise exception 'That user is an admin.'; end if;
  update public.profiles set role = 'agent', is_active = true where id = v_id;
  update public.agents set region = trim(coalesce(p_region, '')) where user_id = v_id;
  return v_id;
end $$;

-- Take the agent role away (members keep their data; they just need a new agent).
create or replace function public.admin_demote_agent(p_agent_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if not exists (select 1 from public.profiles where id = p_agent_id and role = 'agent') then raise exception 'That user is not an agent.'; end if;
  update public.members set assigned_agent_id = null where assigned_agent_id = p_agent_id;
  update public.profiles set role = 'member' where id = p_agent_id;
  delete from public.agents where user_id = p_agent_id;
end $$;

-- Approve or reject a member's plan change request (applies the new plan/grade when approved).
create or replace function public.admin_resolve_plan_request(p_request_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  perform public.require_admin();
  select * into r from public.plan_change_requests where id = p_request_id for update;
  if not found then raise exception 'Request not found.'; end if;
  if r.status <> 'pending' then raise exception 'This request has already been %.', r.status; end if;
  if p_approve then
    if r.requested_grade is null or not exists (select 1 from public.plan_grades where plan_id = r.requested_plan_id and grade = r.requested_grade) then
      raise exception 'The requested grade is no longer available.';
    end if;
    update public.members set plan_id = r.requested_plan_id, grade = r.requested_grade where id = r.member_id;
  end if;
  update public.plan_change_requests set status = case when p_approve then 'approved' else 'rejected' end::public.request_status where id = p_request_id;
  insert into public.notifications (user_id, title, message, type)
  select m.user_id, 'Plan change ' || case when p_approve then 'approved' else 'declined' end,
         case when p_approve then 'Your plan change request was approved.' else 'Your plan change request was declined.' end, 'system'
    from public.members m where m.id = r.member_id and m.user_id is not null;
  perform public.write_audit('Plan change ' || case when p_approve then 'approved' else 'rejected' end,
                             (select member_number from public.members where id = r.member_id));
end $$;

-- Billing tasks (also runnable from cron). Returns how many rows were affected.
--   contributions : create this month's contributions for active members
--   overdue       : mark unpaid contributions past their due date as overdue
--   reminders     : in-app reminders for contributions due within the reminder window
--   suspend       : suspend active members whose contribution is overdue by more than the setting
create or replace function public.run_billing_task(p_task text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer := 0;
begin
  if auth.uid() is not null then perform public.require_admin(); end if;

  if p_task = 'contributions' then
    n := public.generate_monthly_contributions();
  elsif p_task = 'overdue' then
    n := public.mark_overdue_contributions();
  elsif p_task = 'reminders' then
    insert into public.notifications (user_id, title, message, type)
    select m.user_id, 'Contribution reminder',
           'Your ' || c.period || ' contribution of Ksh ' || c.amount || ' is due on ' || to_char(c.due_date, 'DD Mon YYYY') || '.', 'reminder'
      from public.contributions c join public.members m on m.id = c.member_id
     where c.status = 'due' and m.user_id is not null
       and c.due_date between current_date and current_date + public.setting_num('payment_reminder_days', 5)::int
       and not exists (select 1 from public.notifications x where x.user_id = m.user_id and x.type = 'reminder'
                          and x.message like 'Your ' || c.period || ' contribution%');
    get diagnostics n = row_count;
  elsif p_task = 'suspend' then
    update public.members m set status = 'suspended'
     where m.status = 'active'
       and exists (select 1 from public.contributions c where c.member_id = m.id and c.status = 'overdue'
                      and c.due_date < current_date - public.setting_num('auto_suspend_overdue_days', 60)::int);
    get diagnostics n = row_count;
  else
    raise exception 'Unknown billing task.';
  end if;

  perform public.write_audit('Billing: ' || p_task, n || ' affected');
  return n;
end $$;
revoke execute on function public.run_billing_task(text) from public, anon;
grant  execute on function public.run_billing_task(text) to authenticated;

revoke execute on function public.admin_save_plan(uuid, text, public.plan_type, text, numeric, boolean, jsonb) from public, anon;
revoke execute on function public.admin_promote_agent(text, text)  from public, anon;
revoke execute on function public.admin_demote_agent(uuid)         from public, anon;
revoke execute on function public.admin_resolve_plan_request(uuid, boolean) from public, anon;
revoke execute on function public.require_admin() from public, anon;
grant execute on function public.admin_save_plan(uuid, text, public.plan_type, text, numeric, boolean, jsonb) to authenticated;
grant execute on function public.admin_promote_agent(text, text)  to authenticated;
grant execute on function public.admin_demote_agent(uuid)         to authenticated;
grant execute on function public.admin_resolve_plan_request(uuid, boolean) to authenticated;
grant execute on function public.require_admin() to authenticated;

-- ---------- Report views (security_invoker: non-admins see nothing because RLS hides the rows) ----------
create view public.admin_overview with (security_invoker = true) as
select
  (select count(*) from public.members)::int                                                    as members_total,
  (select count(*) from public.members where status = 'active')::int                            as members_active,
  (select count(*) from public.members where status = 'pending')::int                           as members_pending,
  (select count(*) from public.agents)::int                                                     as agents_total,
  coalesce((select sum(amount) from public.payments where status = 'confirmed'), 0)             as total_collected,
  (select count(*) from public.payments where status = 'pending')::int                          as payments_pending,
  (select count(*) from public.claims where status in ('submitted', 'under_review'))::int       as claims_open,
  coalesce((select sum(amount_approved) from public.claims where status = 'paid'), 0)           as claims_paid_out,
  coalesce((select sum(balance) from public.members), 0)                                        as outstanding_balance;

create view public.admin_members_by_plan with (security_invoker = true) as
select pl.id as plan_id, pl.name, count(m.id)::int as members
  from public.plans pl left join public.members m on m.plan_id = pl.id
 group by pl.id, pl.name;

create view public.admin_members_by_town with (security_invoker = true) as
select coalesce(nullif(trim(village_or_town), ''), 'Not stated') as town, count(*)::int as members
  from public.members group by 1;

create view public.admin_agents with (security_invoker = true) as
select p.id, a.agent_code, a.region, p.full_name, p.email, p.phone, p.is_active, p.created_at,
       s.members_total, s.members_active, s.total_collected, s.claims_filed, s.claims_resolved,
       s.collection_rate, s.retention_rate, s.performance_score
  from public.agents a
  join public.profiles p on p.id = a.user_id
  left join public.agent_stats s on s.agent_id = a.user_id;

revoke all on public.admin_overview, public.admin_members_by_plan, public.admin_members_by_town, public.admin_agents from anon;

-- ---------- Optional cron (enable pg_cron first) ----------
-- select cron.schedule('mwanga-monthly-contribs', '0 0 1 * *',  $$select public.run_billing_task('contributions')$$);
-- select cron.schedule('mwanga-mark-overdue',     '0 1 * * *',  $$select public.run_billing_task('overdue')$$);
-- select cron.schedule('mwanga-reminders',        '0 7 * * *',  $$select public.run_billing_task('reminders')$$);
-- select cron.schedule('mwanga-auto-suspend',     '0 2 * * *',  $$select public.run_billing_task('suspend')$$);
-- (cron jobs run with no signed-in user, so the admin check is skipped for them.)

-- ---------- Making the first admin ----------
--   update public.profiles set role = 'admin' where email = 'you@example.com';
