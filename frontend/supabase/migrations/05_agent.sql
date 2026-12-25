-- =====================================================================
-- 05 — Agent section
-- Run AFTER 01–04. Adds: agents table, agent assignment, registration-fee payments,
-- agent access rules (RLS), atomic "register member" function, performance stats view,
-- and automatic linking of a field-registered member to their account on first sign-in.
-- =====================================================================

-- ---------- Payment purpose (registration fee must NOT settle monthly contributions) ----------
create type public.payment_purpose as enum ('contribution', 'registration_fee');
alter table public.payments add column purpose public.payment_purpose not null default 'contribution';

create or replace function public.on_payment_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  remaining numeric;
  c record;
begin
  if new.status = 'confirmed' and new.purpose = 'contribution'
     and (tg_op = 'INSERT' or old.status is distinct from 'confirmed') then
    remaining := new.amount;
    for c in
      select id, amount from public.contributions
       where member_id = new.member_id and status in ('due', 'overdue')
       order by due_date
    loop
      exit when remaining < c.amount;
      update public.contributions set status = 'paid', paid_date = current_date where id = c.id;
      remaining := remaining - c.amount;
    end loop;
  end if;

  if tg_op = 'UPDATE' and old.status is distinct from new.status and new.status in ('confirmed', 'failed') then
    insert into public.notifications (user_id, title, message, type)
    select m.user_id,
           case when new.status = 'confirmed' then 'Payment Confirmed' else 'Payment Not Confirmed' end,
           case when new.status = 'confirmed'
                then 'Your payment of Ksh ' || new.amount || ' was confirmed. Thank you.'
                else 'We could not confirm your payment of Ksh ' || new.amount || ' (code ' || coalesce(new.mpesa_code, '-') || '). Please contact us.' end,
           'payment'
      from public.members m
     where m.id = new.member_id and m.user_id is not null;
  end if;
  return new;
end $$;

-- Members may only submit plain contribution payments themselves.
drop policy payments_insert_own on public.payments;
create policy payments_insert_own on public.payments for insert to authenticated
  with check (member_id = public.my_member_id() and status = 'pending' and method = 'mpesa'
              and purpose = 'contribution' and recorded_by = auth.uid());

-- ---------- Agent assignment on members ----------
alter table public.members add column assigned_agent_id uuid references public.profiles(id) on delete set null;
update public.members set assigned_agent_id = registered_by_agent_id where registered_by_agent_id is not null;
create index on public.members (assigned_agent_id);

-- Members must not be able to reassign themselves to another agent.
create or replace function public.guard_member_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and coalesce(current_setting('app.internal_write', true), 'off') <> 'on'
     and not public.is_admin() then
    if new.id is distinct from old.id or new.user_id is distinct from old.user_id
       or new.member_number is distinct from old.member_number or new.email is distinct from old.email
       or new.id_number is distinct from old.id_number or new.date_of_birth is distinct from old.date_of_birth
       or new.gender is distinct from old.gender or new.plan_id is distinct from old.plan_id
       or new.grade is distinct from old.grade or new.status is distinct from old.status
       or new.registered_by_agent_id is distinct from old.registered_by_agent_id
       or new.assigned_agent_id is distinct from old.assigned_agent_id
       or new.joined_date is distinct from old.joined_date or new.balance is distinct from old.balance then
      raise exception 'You can only change your name, phone, marital status or village/town.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- ---------- agents table (one row per user whose role is 'agent') ----------
create sequence public.agent_code_seq start 1;

create table public.agents (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  agent_code  text unique not null default ('AG-' || lpad(nextval('public.agent_code_seq')::text, 3, '0')),
  region      text not null default '',
  created_at  timestamptz not null default now()
);
alter table public.agents enable row level security;

create or replace function public.ensure_agent_row()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'agent' then
    insert into public.agents (user_id) values (new.id) on conflict (user_id) do nothing;
  end if;
  return new;
end $$;

create trigger profiles_ensure_agent
  after insert or update of role on public.profiles
  for each row execute function public.ensure_agent_row();

insert into public.agents (user_id) select id from public.profiles where role = 'agent' on conflict do nothing;

-- ---------- helpers ----------
create or replace function public.is_agent()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'agent' and is_active);
$$;

create or replace function public.agent_has_member(p_member_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_agent()
     and exists (select 1 from public.members where id = p_member_id and assigned_agent_id = auth.uid());
$$;

-- ---------- RLS: agents see and act only on their assigned members ----------
create policy admin_all_agents  on public.agents for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy agents_select_own on public.agents for select to authenticated using (user_id = auth.uid());

create policy agent_select_members  on public.members         for select to authenticated using (public.is_agent() and assigned_agent_id = auth.uid());
create policy agent_select_family   on public.family_members  for select to authenticated using (public.agent_has_member(member_id));
create policy agent_select_contribs on public.contributions   for select to authenticated using (public.agent_has_member(member_id));
create policy agent_select_payments on public.payments        for select to authenticated using (public.agent_has_member(member_id));
create policy agent_select_claims   on public.claims          for select to authenticated using (public.agent_has_member(member_id));

-- Agents may record a PENDING payment for their members (staff confirm it later).
create policy agent_insert_payments on public.payments for insert to authenticated
  with check (public.agent_has_member(member_id) and status = 'pending' and recorded_by = auth.uid());

-- Agents may file a claim for their members (status is forced to 'submitted' by trigger).
create policy agent_insert_claims on public.claims for insert to authenticated
  with check (public.agent_has_member(member_id) and submitted_by = auth.uid());

-- ---------- Register a member in the field (atomic: member + registration-fee payment) ----------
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
begin
  if not public.is_agent() then
    raise exception 'Only agents can register members.' using errcode = '42501';
  end if;
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_phone), '') = '' or coalesce(trim(p_id_number), '') = '' then
    raise exception 'Full name, phone number and ID number are required.';
  end if;
  if not exists (select 1 from public.plan_grades where plan_id = p_plan_id and grade = p_grade) then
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

  if coalesce(trim(p_mpesa_code), '') <> '' then
    insert into public.payments (member_id, amount, method, mpesa_code, status, purpose, recorded_by)
    values (v_member_id, p_registration_fee, 'mpesa', upper(trim(p_mpesa_code)), 'pending', 'registration_fee', auth.uid());
  end if;

  return v_member_id;
end $$;

revoke execute on function public.agent_register_member(text, text, text, date, text, uuid, text, text, text, text, text, numeric) from public, anon;
grant  execute on function public.agent_register_member(text, text, text, date, text, uuid, text, text, text, text, text, numeric) to authenticated;

-- ---------- Performance stats (security_invoker: each user only counts what their RLS lets them see) ----------
-- performance_score = 60% collection rate + 40% member retention.
create view public.agent_stats with (security_invoker = true) as
select ag.user_id as agent_id, ag.agent_code, ag.region,
       s.members_total, s.members_active, pay.total_collected,
       cl.claims_filed, cl.claims_resolved,
       coalesce(round(100.0 * c.paid_cnt / nullif(c.due_cnt, 0)), 0)::int       as collection_rate,
       coalesce(round(100.0 * s.members_active / nullif(s.members_total, 0)), 0)::int as retention_rate,
       round(0.6 * coalesce(100.0 * c.paid_cnt / nullif(c.due_cnt, 0), 0)
           + 0.4 * coalesce(100.0 * s.members_active / nullif(s.members_total, 0), 0))::int as performance_score
  from public.agents ag
  left join lateral (
    select count(*)::int as members_total, (count(*) filter (where m.status = 'active'))::int as members_active
      from public.members m where m.assigned_agent_id = ag.user_id) s on true
  left join lateral (
    select coalesce(sum(p.amount), 0) as total_collected
      from public.payments p join public.members m on m.id = p.member_id
     where m.assigned_agent_id = ag.user_id and p.status = 'confirmed') pay on true
  left join lateral (
    select count(*)::int as claims_filed, (count(*) filter (where c.status in ('approved', 'rejected', 'paid')))::int as claims_resolved
      from public.claims c where c.submitted_by = ag.user_id) cl on true
  left join lateral (
    select (count(*) filter (where ct.status = 'paid'))::int as paid_cnt, count(*)::int as due_cnt
      from public.contributions ct join public.members m on m.id = ct.member_id
     where m.assigned_agent_id = ag.user_id and ct.due_date <= current_date) c on true;

-- ---------- Link a field-registered member to their account when they confirm their email ----------
-- An agent registers someone (optionally with an email). When that person later signs up with the same
-- email AND confirms it, their login is attached to the existing member record and the blank placeholder
-- record made at sign-up is removed. (Keep "Confirm email" ON in production — it proves they own the email.)
create or replace function public.link_member_on_confirm()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_existing uuid;
begin
  if new.email_confirmed_at is null or coalesce(new.email, '') = '' then return new; end if;
  if tg_op = 'UPDATE' and old.email_confirmed_at is not null then return new; end if;

  select id into v_existing from public.members
   where user_id is null and email <> '' and lower(email) = lower(new.email)
   order by created_at limit 1;
  if v_existing is null then return new; end if;

  delete from public.members where user_id = new.id;                    -- blank placeholder from sign-up
  update public.members set user_id = new.id where id = v_existing;     -- attach the login
  update public.profiles p set full_name = m.full_name, phone = m.phone
    from public.members m where m.id = v_existing and p.id = new.id;
  return new;
end $$;

create trigger on_auth_user_link
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.link_member_on_confirm();

-- =====================================================================
-- Create an agent:   update public.profiles set role = 'agent' where email = 'agent@example.com';
--                    (the agents row and AG-001 code are created automatically)
-- Set their region:  update public.agents set region = 'Kakamega'
--                      where user_id = (select id from public.profiles where email = 'agent@example.com');
-- Assign a member:   update public.members
--                       set assigned_agent_id = (select id from public.profiles where email = 'agent@example.com')
--                     where email = 'member@example.com';
-- =====================================================================
