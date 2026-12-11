ALTER TABLE public.profiles ADD COLUMN avatar_path text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_avatar_path_own_folder
  CHECK (avatar_path IS NULL OR (avatar_path LIKE id::text || '/%' AND avatar_path NOT LIKE '%..%' AND length(avatar_path) <= 200));
GRANT SELECT (avatar_path), UPDATE (avatar_path) ON public.profiles TO authenticated;

CREATE POLICY "Users read own avatar, admin reads all" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))));
CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Users replace own avatar" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Users delete own avatar" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);