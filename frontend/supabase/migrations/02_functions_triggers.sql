-- =====================================================================
-- 02 — Helper functions and triggers
-- =====================================================================

-- ---------- Role / ownership helpers (SECURITY DEFINER avoids RLS recursion) ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active);
$$;

create or replace function public.my_member_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.members where user_id = auth.uid() limit 1;
$$;

-- ---------- New auth user -> profile + member record ----------
-- NOTE: role is ALWAYS 'member' here. Never read the role from client-supplied metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (new.id, coalesce(meta->>'full_name', ''), coalesce(new.email, ''), coalesce(meta->>'phone', ''), 'member');

  insert into public.members (user_id, full_name, email, phone, id_number)
  values (new.id, coalesce(meta->>'full_name', ''), coalesce(new.email, ''),
          coalesce(meta->>'phone', ''), coalesce(meta->>'id_number', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Keep profile name/phone in sync when a member edits their details ----------
create or replace function public.sync_profile_from_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null then
    update public.profiles set full_name = new.full_name, phone = new.phone where id = new.user_id;
  end if;
  return new;
end $$;

create trigger members_sync_profile
  after update of full_name, phone on public.members
  for each row execute function public.sync_profile_from_member();

-- ---------- members.balance = amount currently owed (due + overdue contributions) ----------
create or replace function public.recompute_member_balance()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  mid uuid := coalesce(new.member_id, old.member_id);
begin
  -- Internal write: lets this trigger update the protected 'balance' column no matter who caused it
  -- (member, agent or admin). The flag is transaction-local and cannot be set through the API.
  perform set_config('app.internal_write', 'on', true);
  update public.members
     set balance = coalesce((select sum(amount) from public.contributions
                              where member_id = mid and status in ('due', 'overdue')), 0)
   where id = mid;
  perform set_config('app.internal_write', 'off', true);
  return null;
end $$;

create trigger contributions_balance
  after insert or update or delete on public.contributions
  for each row execute function public.recompute_member_balance();

-- ---------- Payment confirmed -> settle oldest contributions + notify member ----------
create or replace function public.on_payment_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  remaining numeric;
  c record;
begin
  if new.status = 'confirmed' and (tg_op = 'INSERT' or old.status is distinct from 'confirmed') then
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

create trigger payments_after_change
  after insert or update of status on public.payments
  for each row execute function public.on_payment_change();

-- ---------- Claims: lock down inserts, notify on status change ----------
create or replace function public.claims_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Members cannot choose their own status/approval; admins can (e.g. back-office entry).
  if not public.is_admin() then
    new.status := 'submitted';
    new.amount_approved := null;
    new.reviewed_date := null;
    new.notes := null;
  end if;
  new.submitted_by := coalesce(new.submitted_by, auth.uid());
  return new;
end $$;

create trigger claims_before_insert_trg
  before insert on public.claims
  for each row execute function public.claims_before_insert();

create or replace function public.on_claim_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status is distinct from new.status then
    insert into public.notifications (user_id, title, message, type)
    select m.user_id, 'Claim Update',
           'Your claim ' || new.claim_number || ' is now ' || replace(new.status::text, '_', ' ') || '.',
           'claim'
      from public.members m
     where m.id = new.member_id and m.user_id is not null;
  end if;
  return new;
end $$;

create trigger claims_status_notify
  after update of status on public.claims
  for each row execute function public.on_claim_status_change();

-- ---------- Monthly contribution generation (run by cron / admin, not by members) ----------
create or replace function public.generate_monthly_contributions(p_month date default date_trunc('month', current_date)::date)
returns integer language plpgsql security definer set search_path = public as $$
declare
  n integer;
begin
  insert into public.contributions (member_id, amount, period, due_date, status)
  select m.id, g.monthly_amount, to_char(p_month, 'Mon YYYY'), (p_month + 4), 'due'
    from public.members m
    join public.plan_grades g on g.plan_id = m.plan_id and g.grade = m.grade
   where m.status = 'active'
  on conflict (member_id, period) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.mark_overdue_contributions()
returns integer language plpgsql security definer set search_path = public as $$
declare
  n integer;
begin
  update public.contributions set status = 'overdue' where status = 'due' and due_date < current_date;
  get diagnostics n = row_count;
  return n;
end $$;

-- Only the database owner / service role / cron may run these.
revoke execute on function public.generate_monthly_contributions(date) from public, anon, authenticated;
revoke execute on function public.mark_overdue_contributions()         from public, anon, authenticated;
