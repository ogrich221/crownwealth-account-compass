import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
/** A picture link stops working after five minutes, so a copied link is of little use. */
const AVATAR_LINK_SECONDS = 5 * 60;
const AVATAR_EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Why a chosen file cannot be a profile picture, or null when it can. */
export function avatarFileError(file: { type: string; size: number }): string | null {
  if (!AVATAR_EXTENSIONS[file.type]) return "Choose a JPEG, PNG or WebP image.";
  if (file.size > AVATAR_MAX_BYTES) return "Choose an image smaller than 2 MB.";
  return null;
}

/** Pictures are private: each one is shown through a short-lived link. */
export function avatarUrlQuery(path: string | null | undefined) {
  return queryOptions({
    queryKey: ["avatar-url", path ?? null],
    enabled: Boolean(path),
    staleTime: (AVATAR_LINK_SECONDS - 60) * 1000,
    refetchInterval: (AVATAR_LINK_SECONDS - 60) * 1000,
    queryFn: async () => {
      if (!path) return null;
      const { data, error } = await supabase.storage.from("avatars").createSignedUrl(path, AVATAR_LINK_SECONDS);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

export async function uploadAvatar(userId: string, file: File, previousPath: string | null): Promise<void> {
  const problem = avatarFileError(file);
  if (problem) throw new Error(problem);
  const path = `${userId}/${crypto.randomUUID()}.${AVATAR_EXTENSIONS[file.type]}`;
  const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
  if (uploadError) throw uploadError;
  const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", userId);
  if (error) {
    await supabase.storage.from("avatars").remove([path]);
    throw error;
  }
  if (previousPath) await supabase.storage.from("avatars").remove([previousPath]);
}

export async function removeAvatar(userId: string, path: string): Promise<void> {
  const { error } = await supabase.from("profiles").update({ avatar_path: null }).eq("id", userId);
  if (error) throw error;
  await supabase.storage.from("avatars").remove([path]);
}
