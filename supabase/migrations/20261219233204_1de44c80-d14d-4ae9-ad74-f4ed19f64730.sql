ALTER FUNCTION public.update_ai_conversation_updated_at() SET search_path = '';

DROP POLICY "Anyone can view basic profile info" ON public.profiles;
CREATE OR REPLACE FUNCTION public.get_public_store_profiles(_ids uuid[])
RETURNS TABLE(id uuid, full_name text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT p.id, p.full_name, p.avatar_url FROM public.profiles p WHERE p.id = ANY(_ids) AND EXISTS (SELECT 1 FROM public.store_settings s WHERE s.user_id = p.id) $$;
REVOKE ALL ON FUNCTION public.get_public_store_profiles(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_store_profiles(uuid[]) TO anon, authenticated, service_role;

DROP POLICY "Anyone can increment page views" ON public.page_views;
DROP POLICY "Anyone can update page views" ON public.page_views;
DROP POLICY "Anyone can view page views" ON public.page_views;

ALTER POLICY "Service role can insert sales records" ON public.employee_daily_sales TO service_role;
ALTER POLICY "Service role can delete old records" ON public.employee_daily_sales TO service_role;
ALTER POLICY "Service role can insert AI messages" ON public.customer_ai_messages TO service_role;
ALTER POLICY "Service role can manage all sessions" ON public.whatsapp_sessions TO service_role;
ALTER POLICY "Allow updating OTP attempts and status" ON public.password_reset_otps TO service_role;
ALTER POLICY "Anyone can create OTPs" ON public.password_reset_otps TO service_role;
ALTER POLICY "Enable insert for all users" ON public.password_reset_otps TO service_role;

ALTER POLICY "Category Images are Publicly Accessible id5906_1" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'صور التصنيفات' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Category Images are Publicly Accessible id5906_2" ON storage.objects TO authenticated USING (bucket_id = 'صور التصنيفات' AND owner_id = (SELECT auth.uid()::text)) WITH CHECK (bucket_id = 'صور التصنيفات' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Category Images are Publicly Accessible id5906_3" ON storage.objects TO authenticated USING (bucket_id = 'صور التصنيفات' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can upload to Banners" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'banners' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "السماح بتحميل صور التصنيفات للمست" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'category-images' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can upload to صور التصنيفات" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'صور التصنيفات' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Allow authenticated users to upload images" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'product-images' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Authenticated users can upload category images" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'category-images' AND owner_id = (SELECT auth.uid()::text));
ALTER POLICY "Allow authenticated users to upload files" ON storage.objects TO authenticated WITH CHECK (bucket_id = 'store_assets' AND owner_id = (SELECT auth.uid()::text));