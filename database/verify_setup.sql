-- AlumSync Supabase Migration Verification Script (Read-Only)
-- Run in the NEW Supabase Project -> SQL Editor after executing 001 through 004.

-- 1. Verify all 20 public tables exist and have RLS enabled
SELECT
  t.tablename AS table_name,
  c.relrowsecurity AS rls_enabled,
  (SELECT COUNT(*) FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = t.tablename) AS policy_count
FROM pg_tables t
JOIN pg_class c ON c.relname = t.tablename
JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = t.schemaname
WHERE t.schemaname = 'public'
ORDER BY t.tablename;

-- 2. Verify required functions and SECURITY DEFINER + search_path settings
SELECT
  p.proname AS function_name,
  p.prosecdef AS security_definer,
  p.proconfig AS function_config
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('set_updated_at', 'get_user_role', 'handle_new_user', 'sync_post_likes_count', 'sync_post_comments_count')
ORDER BY p.proname;

-- 3. Verify auth.users trigger on_auth_user_created
SELECT
  tgname AS trigger_name,
  tgrelid::regclass AS table_name,
  tgenabled AS enabled
FROM pg_trigger
WHERE tgname = 'on_auth_user_created';

-- 4. Verify Storage buckets ('resumes' private 10MB PDF, 'avatars' public 5MB PNG/JPEG/WebP)
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('resumes', 'avatars')
ORDER BY id;

-- 5. Verify Storage RLS policies
SELECT policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'storage' AND tablename = 'objects'
ORDER BY policyname;

-- 6. Verify Realtime publication tables (messages, conversations, notifications)
SELECT pubname, schemaname, tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
  AND schemaname = 'public'
ORDER BY tablename;

-- 7. Verify seeded core skills taxonomy (expect >= 37)
SELECT category, COUNT(*) AS skill_count
FROM public.skills
GROUP BY category
ORDER BY category;
