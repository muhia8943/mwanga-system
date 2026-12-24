-- =====================================================================
-- 04 — Storage bucket + seed plans
-- =====================================================================

-- ---------- Private bucket for member documents / claim attachments ----------
-- File path convention:  <member_id>/<random>-<filename>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('member-documents', 'member-documents', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "member docs: read own folder" on storage.objects for select to authenticated
  using (bucket_id = 'member-documents'
         and ((storage.foldername(name))[1] = public.my_member_id()::text or public.is_admin()));

create policy "member docs: upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'member-documents'
              and ((storage.foldername(name))[1] = public.my_member_id()::text or public.is_admin()));

create policy "member docs: admin manage" on storage.objects for all to authenticated
  using (bucket_id = 'member-documents' and public.is_admin())
  with check (bucket_id = 'member-documents' and public.is_admin());

-- ---------- Seed plans (same figures as the demo data) ----------
with p as (
  insert into public.plans (name, type, description, max_compensation) values
    ('Mwanga Afya Cover',     'afya',     'Health & maternity support — inpatient and maternal care costs.', 200000),
    ('Mwanga Farewell Cover', 'farewell', 'Bereavement support — funeral & burial expenses.',                112000),
    ('Mwanga Hybrid Cover',   'hybrid',   'Combined Afya + Farewell protection in one membership.',          200000),
    ('Masomo Cover',          'masomo',   'Education support for school-related costs.',                      50000)
  returning id, type
)
insert into public.plan_grades (plan_id, grade, label, monthly_amount)
select p.id, g.grade, g.label, g.amt
from p
join (values
  ('afya',     'G1', 'Grade 1 — Singles',                              200),
  ('afya',     'G2', 'Grade 2 — Couples',                              300),
  ('afya',     'G3', 'Grade 3 — Nuclear Family',                       400),
  ('afya',     'G4', 'Grade 4 — Nuclear + Parents (Principal)',        600),
  ('afya',     'G5', 'Grade 5 — Nuclear + Both Spouse Parents',        800),
  ('farewell', 'G1', 'Grade 1 — Singles',                              200),
  ('farewell', 'G2', 'Grade 2 — Couples',                              250),
  ('farewell', 'G3', 'Grade 3 — Nuclear Family',                       300),
  ('hybrid',   'G1', 'Grade 1 — Singles',                              400),
  ('hybrid',   'G2', 'Grade 2 — Couples',                              550),
  ('masomo',   'G1', 'Per Child',                                      150)
) as g(type, grade, label, amt) on g.type::public.plan_type = p.type;

-- =====================================================================
-- AFTER you sign up your first account in the app, make yourself admin:
--   update public.profiles set role = 'admin' where email = 'you@example.com';
-- To activate a member and give them a plan (until the admin portal exists):
--   update public.members
--      set status = 'active',
--          plan_id = (select id from public.plans where type = 'afya'),
--          grade = 'G3'
--    where email = 'member@example.com';
--   select public.generate_monthly_contributions();   -- creates this month's contribution
--
-- Optional automation (Database > Extensions > enable pg_cron), then:
--   select cron.schedule('mwanga-monthly-contribs', '0 0 1 * *', $$select public.generate_monthly_contributions()$$);
--   select cron.schedule('mwanga-mark-overdue',     '0 1 * * *', $$select public.mark_overdue_contributions()$$);
-- =====================================================================
