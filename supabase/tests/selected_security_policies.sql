-- Read-only regression checks; every row must report passed=true.
SELECT 'conversation lookup scope' AS rule,
  EXISTS (SELECT 1 FROM pg_proc WHERE oid = 'public.update_ai_conversation_updated_at()'::regprocedure
    AND proconfig @> ARRAY['search_path=""']) AS passed
UNION ALL
SELECT 'private profiles have no public read policy',
  NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles'
    AND cmd IN ('SELECT','ALL') AND qual='true')
UNION ALL
SELECT 'public profile response excludes private fields',
  pg_get_function_result('public.get_public_store_profiles(uuid[])'::regprocedure)
    = 'TABLE(id uuid, full_name text, avatar_url text)'
UNION ALL
SELECT 'direct visit count mutations are not public',
  NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='page_views'
    AND (qual='true' OR with_check='true') AND roles && ARRAY['public','anon','authenticated']::name[])
UNION ALL
SELECT 'service operations are service-only',
  (SELECT count(*)=7 AND bool_and(roles=ARRAY['service_role']::name[]) FROM pg_policies
    WHERE schemaname='public' AND (tablename,policyname) IN (
      ('employee_daily_sales','Service role can insert sales records'),
      ('employee_daily_sales','Service role can delete old records'),
      ('customer_ai_messages','Service role can insert AI messages'),
      ('whatsapp_sessions','Service role can manage all sessions'),
      ('password_reset_otps','Allow updating OTP attempts and status'),
      ('password_reset_otps','Anyone can create OTPs'),
      ('password_reset_otps','Enable insert for all users')))
UNION ALL
SELECT 'selected file writes require ownership',
  (SELECT count(*)=9 AND bool_and(roles=ARRAY['authenticated']::name[]
    AND CASE WHEN cmd='DELETE' THEN qual LIKE '%owner_id%auth.uid()%'
             WHEN cmd='UPDATE' THEN qual LIKE '%owner_id%auth.uid()%'
               AND with_check LIKE '%owner_id%auth.uid()%'
             ELSE with_check LIKE '%owner_id%auth.uid()%' END)
   FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname IN (
    'Category Images are Publicly Accessible id5906_1',
    'Category Images are Publicly Accessible id5906_2',
    'Category Images are Publicly Accessible id5906_3',
    'Authenticated users can upload to Banners',
    'السماح بتحميل صور التصنيفات للمست',
    'Authenticated users can upload to صور التصنيفات',
    'Allow authenticated users to upload images',
    'Authenticated users can upload category images',
    'Allow authenticated users to upload files'))
UNION ALL
SELECT 'shared image picker requires sign-in',
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='shared_images'
    AND policyname='Anyone can view shared images' AND roles=ARRAY['authenticated']::name[]
    AND qual LIKE '%auth.uid()%IS NOT NULL%');