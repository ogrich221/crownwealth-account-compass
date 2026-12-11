import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { avatarUrlQuery, removeAvatar, uploadAvatar } from "@/lib/avatar";
import { showError } from "@/lib/notify";
import { cn } from "@/lib/utils";

function initials(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase() || "?";
}

interface PictureProps {
  path: string | null | undefined;
  name: string | null | undefined;
  className?: string;
}

export function ProfilePicture({ path, name, className }: PictureProps) {
  const { data: url } = useQuery(avatarUrlQuery(path));
  return (
    <Avatar className={cn("border border-border", className)}>
      {url ? <AvatarImage src={url} alt="" className="object-cover" /> : null}
      <AvatarFallback className="bg-accent text-sm font-bold text-accent-foreground">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

export function ProfilePictureEditor({ userId, path, name }: { userId: string; path: string | null; name: string | null }) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["profile"] });

  const upload = useMutation({
    mutationFn: (file: File) => uploadAvatar(userId, file, path),
    onSuccess: async () => { toast.success("Profile picture updated."); await refresh(); },
    onError: showError,
  });
  const remove = useMutation({
    mutationFn: async () => { if (path) await removeAvatar(userId, path); },
    onSuccess: async () => { toast.success("Profile picture removed."); await refresh(); },
    onError: showError,
  });
  const busy = upload.isPending || remove.isPending;

  return (
    <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
      <ProfilePicture path={path} name={name} className="size-20 text-xl" />
      <div className="min-w-0 space-y-2">
        <p className="text-sm font-semibold">Profile picture</p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Choose a profile picture"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) upload.mutate(file);
            }}
          />
          <Button type="button" variant="outline" size="sm" className="rounded-full" disabled={busy} onClick={() => input.current?.click()}>
            <Camera /> {path ? "Change picture" : "Upload picture"}
          </Button>
          {path ? (
            <Button type="button" variant="ghost" size="sm" className="rounded-full text-destructive" disabled={busy} onClick={() => remove.mutate()}>
              <Trash2 /> Remove
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 2 MB.</p>
      </div>
    </div>
  );
}
