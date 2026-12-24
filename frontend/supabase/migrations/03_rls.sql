-- =====================================================================
-- 03 — Row Level Security + protected-column triggers (member section)
-- A member can only ever see/modify their OWN rows, and only the
-- columns they are meant to edit. Admins can do everything.
-- (SQL editor / service role calls have auth.uid() = null and bypass the column guards.)
-- =====================================================================

alter table public.profiles              enable row level security;
alter table public.plans                 enable row level security;
alter table public.plan_grades           enable row level security;
alter table public.members               enable row level security;
alter table public.family_members        enable row level security;
alter table public.contributions         enable row level security;
alter table public.payments              enable row level security;
alter table public.claims                enable row level security;
alter table public.documents             enable row level security;
alter table public.notifications         enable row level security;
alter table public.plan_change_requests  enable row level security;

-- ---------- Protected-column guards ----------
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.id is distinct from old.id or new.role is distinct from old.role
       or new.is_active is distinct from old.is_active or new.email is distinct from old.email
       or new.created_at is distinct from old.created_at then
      raise exception 'You can only change your name, phone or avatar.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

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
       or new.joined_date is distinct from old.joined_date or new.balance is distinct from old.balance then
      raise exception 'You can only change your name, phone, marital status or village/town.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger members_guard before update on public.members
  for each row execute function public.guard_member_update();

create or replace function public.guard_notification_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.user_id is distinct from old.user_id or new.title is distinct from old.title
       or new.message is distinct from old.message or new.type is distinct from old.type
       or new.created_at is distinct from old.created_at then
      raise exception 'You can only mark notifications as read.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger notifications_guard before update on public.notifications
  for each row execute function public.guard_notification_update();

-- ---------- Admin: full access (used by the admin portal later) ----------
create policy admin_all_profiles   on public.profiles             for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_plans      on public.plans                for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_grades     on public.plan_grades          for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_members    on public.members              for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_family     on public.family_members       for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_contribs   on public.contributions        for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_payments   on public.payments             for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_claims     on public.claims               for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_documents  on public.documents            for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_notifs     on public.notifications        for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_planreqs   on public.plan_change_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Member policies ----------
-- profiles
create policy profiles_select_own on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- plans (read-only for anyone signed in)
create policy plans_read  on public.plans       for select to authenticated using (is_active);
create policy grades_read on public.plan_grades for select to authenticated using (true);

-- members
create policy members_select_own on public.members for select to authenticated using (user_id = auth.uid());
create policy members_update_own on public.members for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- family members (full CRUD on own dependants)
create policy family_select_own on public.family_members for select to authenticated using (member_id = public.my_member_id());
create policy family_insert_own on public.family_members for insert to authenticated with check (member_id = public.my_member_id());
create policy family_update_own on public.family_members for update to authenticated using (member_id = public.my_member_id()) with check (member_id = public.my_member_id());
create policy family_delete_own on public.family_members for delete to authenticated using (member_id = public.my_member_id());

-- contributions (read-only for members)
create policy contribs_select_own on public.contributions for select to authenticated using (member_id = public.my_member_id());

-- payments (read own; may only submit a PENDING M-Pesa payment for themselves)
create policy payments_select_own on public.payments for select to authenticated using (member_id = public.my_member_id());
create policy payments_insert_own on public.payments for insert to authenticated
  with check (member_id = public.my_member_id() and status = 'pending' and method = 'mpesa' and recorded_by = auth.uid());

-- claims (read own; submit own — status forced to 'submitted' by trigger)
create policy claims_select_own on public.claims for select to authenticated using (member_id = public.my_member_id());
create policy claims_insert_own on public.claims for insert to authenticated with check (member_id = public.my_member_id());

-- documents (read own; upload own)
create policy docs_select_own on public.documents for select to authenticated using (member_id = public.my_member_id());
create policy docs_insert_own on public.documents for insert to authenticated
  with check (member_id = public.my_member_id() and uploaded_by = auth.uid());

-- notifications (read own; may only flip is_read — enforced by trigger above)
create policy notifs_select_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifs_update_own on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- plan change requests (read own; submit own)
create policy planreq_select_own on public.plan_change_requests for select to authenticated using (member_id = public.my_member_id());
create policy planreq_insert_own on public.plan_change_requests for insert to authenticated
  with check (member_id = public.my_member_id() and status = 'pending');

-- ---------- Safety net: signed-out visitors get nothing ----------
revoke all on all tables in schema public from anon;
