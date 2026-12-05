# AlumSync – Supabase Account Migration & Database Recovery Guide

This document describes the complete database schema, Row Level Security (RLS) policies, Storage buckets, Realtime configuration, environment variables, data migration procedure, and verification checklist for migrating **AlumSync** to a new Supabase project.

---

## 1. SQL Migration Files

Run the four migration files **in exact order** inside the new Supabase project's **SQL Editor** (or via `supabase db push` / `psql`):

1. [001_initial_schema.sql](../database/migrations/001_initial_schema.sql) — Extensions, `set_updated_at()` trigger helper, all 20 tables, foreign keys, unique constraints, indexes, `updated_at` triggers, and post counter triggers.
2. [002_rls_policies.sql](../database/migrations/002_rls_policies.sql) — `get_user_role(uid)` and `handle_new_user()` (`SECURITY DEFINER SET search_path = public`), `on_auth_user_created` trigger on `auth.users`, RLS enablement across all 20 tables, and role-scoped policies.
3. [003_storage_and_realtime.sql](../database/migrations/003_storage_and_realtime.sql) — `resumes` and `avatars` storage buckets, `storage.objects` RLS policies, `supabase_realtime` publication membership, and core `skills` seed data (37 skills).
4. [004_grants.sql](../database/migrations/004_grants.sql) — Schema/table/sequence/function `GRANT` statements for `anon`, `authenticated`, and `service_role`, default privileges, and `SECURITY DEFINER` upgrades on `sync_post_likes_count()` and `sync_post_comments_count()`.

After running `001`–`004`, run [verify_setup.sql](../database/verify_setup.sql) in the SQL Editor to confirm all 20 tables, RLS flags, triggers, functions, buckets, realtime tables, and seeded skills.

---

## 2. Database Schema Summary (20 Tables)

| # | Table | Primary Key | Key Relationships & Constraints |
|---|---|---|---|
| 1 | `profiles` | `id UUID` | FK `auth.users(id)` `ON DELETE CASCADE`; `email` `UNIQUE NOT NULL`; `role IN ('student','alumni','admin')`; `trg_profiles_updated_at` |
| 2 | `student_profiles` | `id UUID` | `user_id UUID UNIQUE` FK `profiles(id)` `ON DELETE CASCADE`; academic & target career arrays/JSONB; `trg_student_profiles_updated_at` |
| 3 | `alumni_profiles` | `id UUID` | `user_id UUID UNIQUE` FK `profiles(id)` `ON DELETE SET NULL` (supports CSV-imported records before signup); `email UNIQUE`; `verification_status IN ('pending','verified','rejected')`; `verified_by` FK `profiles(id)` `ON DELETE SET NULL`; `trg_alumni_profiles_updated_at` |
| 4 | `admin_profiles` | `id UUID` | `user_id UUID UNIQUE` FK `profiles(id)` `ON DELETE CASCADE`; JSONB permissions; `trg_admin_profiles_updated_at` |
| 5 | `skills` | `id UUID` | `name UNIQUE`; `normalized_name UNIQUE`; `category IN ('technical','soft','domain','tool')` |
| 6 | `user_skills` | `id UUID` | `profile_id` FK `profiles(id)` `ON DELETE CASCADE`; `alumni_profile_id` FK `alumni_profiles(id)` `ON DELETE CASCADE`; `skill_id` FK `skills(id)` `ON DELETE CASCADE`; partial unique indexes per owner |
| 7 | `resumes` | `id UUID` | `student_id` FK `profiles(id)` `ON DELETE CASCADE`; stores `file_path`, `file_url`, `raw_text`, `extraction_method`, `parse_status`; `trg_resumes_updated_at` |
| 8 | `resume_analysis` | `id UUID` | `resume_id UNIQUE` FK `resumes(id)` `ON DELETE CASCADE`; `student_id` FK `profiles(id)` `ON DELETE CASCADE`; extracted skills, gaps, recommendations, `completeness_score`; `trg_resume_analysis_updated_at` |
| 9 | `mentorship_requests` | `id UUID` | `student_id` FK `profiles(id)`; `alumni_id` FK `alumni_profiles(id)`; `alumni_user_id` FK `profiles(id)` `ON DELETE SET NULL`; `status IN ('pending','accepted','rejected','cancelled')` |
| 10 | `mentorship_connections` | `id UUID` | `request_id UNIQUE` FK `mentorship_requests(id)`; `student_id`, `alumni_id`, `alumni_user_id`; `status IN ('active','completed','paused')` |
| 11 | `conversations` | `id UUID` | `participant_one`, `participant_two` FK `profiles(id)`; `chk_distinct_participants`; unique pair index `LEAST(p1,p2), GREATEST(p1,p2)` |
| 12 | `messages` | `id UUID` | `conversation_id` FK `conversations(id)` `ON DELETE CASCADE`; `sender_id`, `receiver_id` FK `profiles(id)` |
| 13 | `community_posts` | `id UUID` | `author_id` FK `profiles(id)` `ON DELETE CASCADE`; `post_type`, `is_pinned`, `is_approved`, `likes_count`, `comments_count` |
| 14 | `post_comments` | `id UUID` | `post_id` FK `community_posts(id)` `ON DELETE CASCADE`; `author_id` FK `profiles(id)`; `trg_post_comments_count` |
| 15 | `post_likes` | `id UUID` | `post_id` FK `community_posts(id)` `ON DELETE CASCADE`; `user_id` FK `profiles(id)`; `UNIQUE(post_id, user_id)`; `trg_post_likes_count` |
| 16 | `events` | `id UUID` | `organizer_id` FK `profiles(id)` `ON DELETE CASCADE`; `event_type`, `is_virtual`, `event_date`, `status` |
| 17 | `event_registrations` | `id UUID` | `event_id` FK `events(id)` `ON DELETE CASCADE`; `user_id` FK `profiles(id)`; `UNIQUE(event_id, user_id)` |
| 18 | `job_opportunities` | `id UUID` | `posted_by` FK `profiles(id)` `ON DELETE CASCADE`; `job_type`, `work_mode`, `required_skills TEXT[]`, `is_active` |
| 19 | `notifications` | `id UUID` | `user_id` FK `profiles(id)` `ON DELETE CASCADE`; `type`, `title`, `message`, `link`, `metadata`, `is_read` |
| 20 | `alumni_import_history` | `id UUID` | `admin_id` FK `profiles(id)` `ON DELETE CASCADE`; row counts & JSONB error/duplicate summaries |

---

## 3. Row Level Security (RLS) Policy Matrix

All 20 tables have RLS enabled (`ENABLE ROW LEVEL SECURITY`).

- **Role & Signup Security**:
  - `public.get_user_role(uid UUID)` runs as `SECURITY DEFINER SET search_path = public`.
  - `public.handle_new_user()` (`on_auth_user_created`) runs as `SECURITY DEFINER SET search_path = public`, restricts self-signup roles to `student` or `alumni` (never `admin`), and automatically links CSV-imported `alumni_profiles` by lowercase email when `user_id IS NULL`.
- **Table Access Rules**:
  - `profiles`: Authenticated users read active profiles (admins read all); users update only their own non-role fields (`role` cannot be self-escalated).
  - `student_profiles`: Students read/manage their own row; `alumni` and `admin` can read student profiles; only owner or `admin` can write.
  - `alumni_profiles`: Verified profiles visible to authenticated users; unverified visible only to owner or `admin`. Alumni cannot self-verify (`is_verified` and `verification_status` locked on update/insert for non-admins). Only `admin` can delete.
  - `admin_profiles` & `alumni_import_history`: Restricted strictly to `admin`.
  - `skills` & `user_skills`: Authenticated users read taxonomy/skills; users manage only their own `profile_id` / `alumni_profile_id` skills (admins manage all).
  - `resumes` & `resume_analysis`: Strictly private to `student_id = auth.uid()` and `admin`.
  - `mentorship_requests` & `mentorship_connections`: Visible/editable only to the participating `student_id`, `alumni_user_id` / `alumni_id` owner, and `admin`; only students can insert requests as themselves.
  - `conversations` & `messages`: Visible only to participants (`participant_one` / `participant_two`, `sender_id` / `receiver_id`). Message inserts require `sender_id = auth.uid()` AND membership of both `sender_id` and `receiver_id` in the target `conversation_id`. Receivers can mark messages read.
  - `community_posts`, `post_comments`, `post_likes`: Approved posts (plus own unapproved posts and all posts for `admin`) are readable; authors/admins can update or delete; users manage only their own likes. Counter triggers run as `SECURITY DEFINER`.
  - `events`, `event_registrations`, `job_opportunities`: Authenticated users read events and active jobs; only `alumni` or `admin` can create events/jobs; organizers/posters or `admin` can edit/delete. Registrations are scoped to `user_id = auth.uid()` or `admin`.
  - `notifications`: Users can read and mark their own notifications as read (`user_id = auth.uid()`).

---

## 4. Storage & Realtime Configuration

### Storage Buckets (`003_storage_and_realtime.sql`)
1. **`resumes`**
   - Visibility: **Private** (`public = false`)
   - Max file size: **10 MB** (`10485760` bytes)
   - Allowed MIME types: `application/pdf`
   - Folder path convention: `<user_id>/<timestamp>-<sanitized_filename>.pdf`
   - Policies: Authenticated students can upload/read/delete inside their own `<auth.uid()>` top-level folder; `admin` can read all.
2. **`avatars`**
   - Visibility: **Public** (`public = true`)
   - Max file size: **5 MB** (`5242880` bytes)
   - Allowed MIME types: `image/png`, `image/jpeg`, `image/webp`
   - Folder path convention: `<user_id>/avatar-<timestamp>.<ext>`
   - Policies: Public read; authenticated users can upload, update, and delete inside their own `<auth.uid()>` top-level folder.

### Realtime Publication (`003_storage_and_realtime.sql`)
Added to `supabase_realtime`:
- `public.messages` (subscribed in `src/pages/shared/MessagesPage.jsx`)
- `public.conversations`
- `public.notifications` (subscribed in `src/layouts/DashboardLayout.jsx`)

*(In Supabase Dashboard → Database → Publications → `supabase_realtime`, confirm these three tables are toggled ON after running `003_storage_and_realtime.sql`.)*

---

## 5. Connecting the New Supabase Project

### Step A: Obtain Credentials from New Supabase Dashboard
1. Open your **new** Supabase project → **Project Settings → API** (or **Data API / API Keys**):
   - **Project URL** (`https://<new-project-ref>.supabase.co`)
   - **Anon / Publishable Key** (`VITE_SUPABASE_ANON_KEY` and `SUPABASE_ANON_KEY`)
   - **Service Role / Secret Key** (`SUPABASE_SERVICE_ROLE_KEY` — **backend only, never put in `VITE_*`!**)

### Step B: Configure Authentication & OAuth Redirect URLs
In the new Supabase Dashboard → **Authentication → URL Configuration**:
- **Site URL**:
  - Production: `https://<your-vercel-domain>`
  - Local dev: `http://localhost:5173`
- **Additional Redirect URLs** (add all that apply):
  - `http://localhost:5173/auth/callback`
  - `http://localhost:5173/reset-password`
  - `https://<your-vercel-domain>/auth/callback`
  - `https://<your-vercel-domain>/reset-password`
  - `https://*.vercel.app/auth/callback` (if using Vercel preview deployments)
  - `https://*.vercel.app/reset-password`
- If using Google or GitHub OAuth (**Authentication → Providers**):
  - Enable Google and/or GitHub, enter the OAuth Client ID & Secret, and update the provider's authorized callback URL to the **new** Supabase callback URL:
    `https://<new-project-ref>.supabase.co/auth/v1/callback`

### Step C: Environment Variables

#### Local Development — Root `.env` (Frontend)
```env
VITE_SUPABASE_URL=https://<new-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<new-anon-or-publishable-key>
VITE_API_BASE_URL=/api
```

#### Local Development — `server/.env` (Backend)
```env
PORT=5001
CLIENT_URL=http://localhost:5173
SUPABASE_URL=https://<new-project-ref>.supabase.co
SUPABASE_ANON_KEY=<new-anon-or-publishable-key>
SUPABASE_SERVICE_ROLE_KEY=<new-service-role-or-secret-key>
ADMIN_INVITE_CODE=<your-admin-invite-code>
```

#### Vercel Project Environment Variables (Production & Preview)
Set these in **Vercel Dashboard → Project → Settings → Environment Variables**:
- `VITE_SUPABASE_URL` = `https://<new-project-ref>.supabase.co`
- `VITE_SUPABASE_ANON_KEY` = `<new-anon-or-publishable-key>`
- `VITE_API_BASE_URL` = `/api`
- `SUPABASE_URL` = `https://<new-project-ref>.supabase.co`
- `SUPABASE_ANON_KEY` = `<new-anon-or-publishable-key>`
- `SUPABASE_SERVICE_ROLE_KEY` = `<new-service-role-or-secret-key>`
- `CLIENT_URL` = `https://<your-vercel-domain>`
- `ADMIN_INVITE_CODE` = `<your-admin-invite-code>`

> **Security Rule**: Never place `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable or frontend file. It is used strictly by `server/config/supabase.js`.

---

## 6. Old-to-New Data & Storage Migration Assessment

### Current Old Project Assessment (`ftxqcttmqiyjqxravxrx.supabase.co`)
During inspection of the currently configured old project (`https://ftxqcttmqiyjqxravxrx.supabase.co`), read-only queries against `auth.users` and `storage` returned `Unregistered API key` / `Invalid Compact JWS`, indicating the old project's configured API key is rotated/revoked or inaccessible from the existing `.env` secret. **No changes were made to the old project.**

### If Your Old Project Contains Existing Data, Transfer It Safely Without Deleting the Old Project:
1. **Export `auth.users` & `public` Data (Preserving UUIDs)**
   - From the **old** Supabase Dashboard → **Settings → Database** (Connection string) or using `pg_dump` with a fresh read-only dump:
     ```bash
     # Export auth.users + auth.identities + public schema data only (after 001-004 are applied to new DB)
     pg_dump "$OLD_DB_URL" --data-only --schema=auth --table=auth.users --table=auth.identities -f auth_data.sql
     pg_dump "$OLD_DB_URL" --data-only --schema=public -f public_data.sql
     ```
   - Disable `on_auth_user_created` temporarily on the **new** DB before restoring `auth_data.sql` + `public_data.sql` so `handle_new_user()` does not collide with imported `profiles` rows, then re-enable it afterward:
     ```sql
     ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_created;
     -- Restore auth_data.sql then public_data.sql (in FK order, or with session_replication_role = replica)
     ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;
     ```
2. **Transfer Storage Files (`resumes` and `avatars`)**
   - Using an active service-role key for both old and new projects, download every object `<user_id>/<filename>` from `resumes` and `avatars` in the old project and upload it to the exact same bucket and `<user_id>/<filename>` path in the new project.
   - Update `resumes.file_url` (regenerate signed URLs or let backend regenerate on fetch) and replace the old `<old-ref>.supabase.co` domain in `profiles.avatar_url` and `alumni_profiles.avatar_url` with `<new-ref>.supabase.co`:
     ```sql
     UPDATE public.profiles
     SET avatar_url = REPLACE(avatar_url, '<old-ref>.supabase.co', '<new-ref>.supabase.co')
     WHERE avatar_url LIKE '%<old-ref>.supabase.co%';

     UPDATE public.alumni_profiles
     SET avatar_url = REPLACE(avatar_url, '<old-ref>.supabase.co', '<new-ref>.supabase.co')
     WHERE avatar_url LIKE '%<old-ref>.supabase.co%';
     ```

---

## 7. New Account Migration & Verification Checklist

### Migration Checklist
- [ ] Create new Supabase project and note `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] Run `001_initial_schema.sql` → `002_rls_policies.sql` → `003_storage_and_realtime.sql` → `004_grants.sql` in SQL Editor.
- [ ] Run `database/verify_setup.sql` and confirm 20 tables with RLS `true`, 2 buckets (`resumes`, `avatars`), 3 realtime tables, and 37+ skills.
- [ ] Configure Auth **Site URL**, **Redirect URLs** (`/auth/callback`, `/reset-password`), and OAuth providers (Google/GitHub) if enabled.
- [ ] Update local `.env` and `server/.env` with new Supabase credentials.
- [ ] Update Vercel Environment Variables and redeploy without cache.
- [ ] (If migrating old records) Run data + storage transfer preserving UUIDs and update `avatar_url` domains.

### End-to-End Verification Checklist (16 Flows)
1. **Registration & Login**: Sign up as Student and Alumni; verify `profiles` + role sub-profile row created automatically; verify login returns session.
2. **Password Reset**: Request `/forgot-password`, follow email link to `/reset-password`, update password, and log in.
3. **Student Dashboard**: Confirm `/api/student/dashboard` loads stats, resume insights, and recommendations.
4. **Alumni Dashboard**: Confirm `/api/alumni/me/dashboard` loads mentorship availability, stats, and recent requests.
5. **Admin Dashboard**: Provision/sign in as Admin (via `ADMIN_INVITE_CODE` or SQL role promotion), confirm `/api/admin/overview`, CSV import, verification, and post moderation.
6. **Profile Management**: Update student/alumni profiles and upload an avatar to the public `avatars` bucket (`<user_id>/...`).
7. **Resume Upload & Analysis**: Upload a PDF (< 10 MB) to private `resumes` bucket, confirm `resumes` & `resume_analysis` rows and skill gap output.
8. **Skills Management**: Add/remove skills in profile and confirm `skills` + `user_skills` sync.
9. **Mentorship Requests**: Student sends request → Alumni accepts → `mentorship_connections` and `conversations` created.
10. **Messaging & Conversations**: Send messages and verify persistence + read receipts.
11. **Community Posts & Comments**: Create post, like (`trg_post_likes_count`), comment (`trg_post_comments_count`), and moderate as Admin.
12. **Events & Registrations**: Create event (Alumni/Admin), register/unregister, confirm counts.
13. **Job Opportunities**: Post job (Alumni/Admin), filter/search, delete own job.
14. **Notifications**: Confirm notifications created on mentorship/messages/verification and mark-as-read works.
15. **Storage Permissions**: Confirm unauthenticated/other-student access to `resumes/<other_uid>/...` is denied while `avatars` is publicly readable.
16. **Realtime Functionality**: Open two sessions and confirm live inserts in `messages` and `notifications` appear without refresh.
