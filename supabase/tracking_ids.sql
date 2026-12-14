-- Amazon Associates tracking IDs (from "Amazon Tracking IDs.xlsx", 102 rows) and their
-- assignment to signed-in Yearnit users. Run once in the Supabase SQL editor; safe to re-run.
--
-- How it works:
--  * Every signed-in user gets one tracking ID, the first free one by serial number.
--  * The assignment is permanent: the same Firebase account always gets the same ID back.
--  * dk29112306-21 is the site default for visitors who are not signed in, so it is
--    reserved and never handed to a user.
--  * Only the server (service role key, /api/tracking-id) can read or assign; the public
--    and signed-in browser keys have no access at all.

create table if not exists public.tracking_ids (
  serial_no      integer      primary key,
  unique_no      text         not null unique,           -- YN-001 ...
  tracking_id    text         not null unique,           -- Amazon store/tracking ID, e.g. l0r9q5v8xy-21
  reserved       boolean      not null default false,    -- true = never auto-assigned
  assigned_uid   text         unique,                    -- Firebase user id
  assigned_email text,
  assigned_at    timestamptz,
  created_at     timestamptz  not null default now(),
  constraint tracking_id_format check (tracking_id ~ '^[a-z0-9][a-z0-9_-]{1,60}-[0-9]{2}$'),
  constraint assignment_complete check ((assigned_uid is null) = (assigned_at is null))
);

create index if not exists tracking_ids_free_idx
  on public.tracking_ids (serial_no) where assigned_uid is null and not reserved;
create index if not exists tracking_ids_email_idx on public.tracking_ids (lower(assigned_email));

insert into public.tracking_ids (serial_no, unique_no, tracking_id) values
  (1, 'YN-001', 'l0r9q5v8xy-21'),
  (2, 'YN-002', 'y6v9k3b1xr-21'),
  (3, 'YN-003', 'm8y3p4v0fl-21'),
  (4, 'YN-004', 'w1z9qt6p2k-21'),
  (5, 'YN-005', 'x2g7v5t0y9-21'),
  (6, 'YN-006', 'p9tq6n4m1y-21'),
  (7, 'YN-007', 'r2k0y5f9bw-21'),
  (8, 'YN-008', 'z6qx9b0tv3-21'),
  (9, 'YN-009', 'j5ry3w0z8f-21'),
  (10, 'YN-010', 'b1y4j9p8xq-21'),
  (11, 'YN-011', 'mk2w9f7t3y-21'),
  (12, 'YN-012', 'l5y7q0b9jv-21'),
  (13, 'YN-013', 't8q3b4w9vz-21'),
  (14, 'YN-014', 'x2k1r7n5_f-21'),
  (15, 'YN-015', 'p5x4v3q0yz-21'),
  (16, 'YN-016', 'h1t9q0b8w7-21'),
  (17, 'YN-017', 'z7y2v3kj9_-21'),
  (18, 'YN-018', 'v4r_1p9t2y-21'),
  (19, 'YN-019', 't2f5w0n9zq-21'),
  (20, 'YN-020', 'm3b0x7yq_5-21'),
  (21, 'YN-021', 'y8j0w4k7x1-21'),
  (22, 'YN-022', 'z9r5yt_2n7-21'),
  (23, 'YN-023', 'b8x0v2m7qr-21'),
  (24, 'YN-024', 'w6f7p1l3qq-21'),
  (25, 'YN-025', 't2gx9b0vw7-21'),
  (26, 'YN-026', 'n5p3b7x_y9-21'),
  (27, 'YN-027', 'vm6j0qy9_1-21'),
  (28, 'YN-028', 'l4k2y7f8jp-21'),
  (29, 'YN-029', 'y3ab7r9xwl-21'),
  (30, 'YN-030', 'qf6n0y2lz4-21'),
  (31, 'YN-031', 'w3k1f9r_0p-21'),
  (32, 'YN-032', 'j2a4b7_nx8-21'),
  (33, 'YN-033', 't0x9fw1q5y-21'),
  (34, 'YN-034', 'm3v7y4g_9l-21'),
  (35, 'YN-035', 'n1fx4y9z2q-21'),
  (36, 'YN-036', 'b0x2_y3wl7-21'),
  (37, 'YN-037', 'j4f1m2p9y_-21'),
  (38, 'YN-038', 'k5x6_w8y7j-21'),
  (39, 'YN-039', 'v3a7l9_yb5-21'),
  (40, 'YN-040', 'h0r4z9q2f1-21'),
  (41, 'YN-041', 'p1k2y6b9qw-21'),
  (42, 'YN-042', 't7r2b_x9af-21'),
  (43, 'YN-043', 'm4f2j0zpl9-21'),
  (44, 'YN-044', 'w3y7gqk4x9-21'),
  (45, 'YN-045', 'zx2b0r7_v5-21'),
  (46, 'YN-046', 'py9_tw6n3f-21'),
  (47, 'YN-047', 'df1jx8qy6_-21'),
  (48, 'YN-048', 'k2z0n8v_w1-21'),
  (49, 'YN-049', 's9g8f1jqz2-21'),
  (50, 'YN-050', 'ql3m7v1xy5-21'),
  (51, 'YN-051', 'p2w5l7zfr8-21'),
  (52, 'YN-052', 'bx1a_5t7vq-21'),
  (53, 'YN-053', 'yf3w6v8m9k-21'),
  (54, 'YN-054', 'kg5az2q_6y-21'),
  (55, 'YN-055', 'wb0pq3yn1z-21'),
  (56, 'YN-056', 'v1yj9_b4t2-21'),
  (57, 'YN-057', 'l7p9mg3q_y-21'),
  (58, 'YN-058', 'j0v_9kt8z2-21'),
  (59, 'YN-059', 'f4gj7x5n_1-21'),
  (60, 'YN-060', 'w7y1_m8kfa-21'),
  (61, 'YN-061', 'b4hx_y3n9q-21'),
  (62, 'YN-062', 'tz0f2m8j1p-21'),
  (63, 'YN-063', 'rq5_wx9kn2-21'),
  (64, 'YN-064', 'p8gz6t_2b0-21'),
  (65, 'YN-065', 'y7qf8_xj1l-21'),
  (66, 'YN-066', 'f5rb2w_x9a-21'),
  (67, 'YN-067', 'vk8zq2d_4j-21'),
  (68, 'YN-068', 'p1xyq7w_6b-21'),
  (69, 'YN-069', 'nv0j7zf5yl-21'),
  (70, 'YN-070', 'd8l7k9xqt1-21'),
  (71, 'YN-071', 'p4sm2n9_wj-21'),
  (72, 'YN-072', '0jfqz8yx5v-21'),
  (73, 'YN-073', 'y8x2b0_k7d-21'),
  (74, 'YN-074', 'al0t4w9pg7-21'),
  (75, 'YN-075', 'wf9_z7y8jb-21'),
  (76, 'YN-076', 'n3y6_xzp1f-21'),
  (77, 'YN-077', 'm2j7hb9zxr-21'),
  (78, 'YN-078', 'q5w8jx_n0z-21'),
  (79, 'YN-079', 'rt7g1m9qg0-21'),
  (80, 'YN-080', 'j6y3qxb1zs-21'),
  (81, 'YN-081', 'b9f6_zv5h1-21'),
  (82, 'YN-082', 'x3_yw7p8jk-21'),
  (83, 'YN-083', 'r7z5qv1qbk-21'),
  (84, 'YN-084', 'vf9_k3qg2a-21'),
  (85, 'YN-085', 'tq4m5x_w0z-21'),
  (86, 'YN-086', 's9_d8k2zlw-21'),
  (87, 'YN-087', 'm6y2_3tf5z-21'),
  (88, 'YN-088', 'h7y_w3v9pn-21'),
  (89, 'YN-089', 'e8mx4n7fw_-21'),
  (90, 'YN-090', 'pv9fw6_xzr-21'),
  (91, 'YN-091', 'tr8g0o_nvq-21'),
  (92, 'YN-092', 'qu_4vl8d2n-21'),
  (93, 'YN-093', 'xc1n_7ma8y-21'),
  (94, 'YN-094', 'b7a9x_vp0z-21'),
  (95, 'YN-095', 'w_1fqd8rej-21'),
  (96, 'YN-096', 'k6y0f_xtn5-21'),
  (97, 'YN-097', 'ja9_7wncqp-21'),
  (98, 'YN-098', 'd4bx2_y7ks-21'),
  (99, 'YN-099', 'gl3qxp9_wa-21'),
  (100, 'YN-100', 'z8pqz_l1jv-21'),
  (101, 'YN-101', 'rohit-11-3-21'),
  (102, 'YN-102', 'dk29112306-21')
on conflict (serial_no) do nothing;

-- Site default tag: keep it for signed-out visitors.
update public.tracking_ids set reserved = true where tracking_id = 'dk29112306-21';

alter table public.tracking_ids enable row level security;  -- no policies: closed to anon/authenticated
revoke all on public.tracking_ids from anon, authenticated;

-- Returns the user's tracking ID, assigning the next free one on first call.
-- Returns null only when every ID is taken (the site then falls back to the default tag).
create or replace function public.assign_tracking_id(p_uid text, p_email text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tag text;
begin
  if p_uid is null or length(trim(p_uid)) = 0 then
    raise exception 'uid required';
  end if;

  select tracking_id into v_tag from tracking_ids where assigned_uid = p_uid;
  if v_tag is not null then
    -- Keep the email current (users can change it in Firebase).
    update tracking_ids set assigned_email = lower(trim(p_email))
      where assigned_uid = p_uid and p_email is not null
        and assigned_email is distinct from lower(trim(p_email));
    return v_tag;
  end if;

  -- skip locked: two users signing up at the same moment never get the same ID.
  begin
    update tracking_ids t
       set assigned_uid = p_uid, assigned_email = lower(trim(p_email)), assigned_at = now()
     where t.serial_no = (
       select serial_no from tracking_ids
        where assigned_uid is null and not reserved
        order by serial_no
        limit 1
        for update skip locked
     )
    returning t.tracking_id into v_tag;
  exception when unique_violation then
    -- A concurrent call for the same user won the race (assigned_uid is unique): use its ID.
    v_tag := null;
  end;

  if v_tag is null then
    select tracking_id into v_tag from tracking_ids where assigned_uid = p_uid;
  end if;
  return v_tag;  -- null only when the pool is empty
end;
$$;

revoke all on function public.assign_tracking_id(text, text) from public, anon, authenticated;
grant execute on function public.assign_tracking_id(text, text) to service_role;

-- Handy checks:
--   select count(*) filter (where assigned_uid is null and not reserved) as free,
--          count(*) filter (where assigned_uid is not null) as assigned
--     from public.tracking_ids;
--   select unique_no, tracking_id, assigned_email, assigned_at
--     from public.tracking_ids where assigned_uid is not null order by assigned_at;