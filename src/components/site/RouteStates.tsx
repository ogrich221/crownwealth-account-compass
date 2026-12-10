import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-bold">This didn't load</h1>
      <p className="mt-2 text-sm text-muted-foreground">Please try again in a moment.</p>
      <Button
        className="mt-5 rounded-full"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-bold">Not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">We couldn't find what you were looking for.</p>
      <Button asChild className="mt-5 rounded-full">
        <Link to="/">Go home</Link>
      </Button>
    </div>
  );
}

function BrandLoading({ className }: { className: string }) {
  return (
    <div className={cn("grid place-items-center px-4", className)} role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-5">
        <div className="animate-pulse">
          <Logo className="scale-125" />
        </div>
        <div className="h-1 w-32 overflow-hidden rounded-full bg-border">
          <div className="loading-bar h-full w-1/3 rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}

/** Loading state inside a page that already has its frame. */
export function RoutePending() {
  return <BrandLoading className="min-h-[50vh]" />;
}

/** Loading state when nothing else is on screen yet. */
export function ScreenPending() {
  return <BrandLoading className="min-h-screen bg-background" />;
}
