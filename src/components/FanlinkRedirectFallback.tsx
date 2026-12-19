import { Button } from "@/components/ui/button";
import { getPlatformDisplayName } from "@/components/icons/PlatformIcons";
import { RedirectLink } from "@/lib/fanlinkRedirect";
export default function FanlinkRedirectFallback({
  link,
  title,
  attempted,
  onContinue,
  onCancel,
}: {
  link: RedirectLink;
  title: string;
  attempted: boolean;
  onContinue: () => void;
  onCancel: () => void;
}) {
  return (
    <main
      className="min-h-screen bg-background text-foreground flex items-center justify-center px-4"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p role="status" aria-live="polite">
          {attempted
            ? "If your music did not open, choose a platform below."
            : `Opening ${getPlatformDisplayName(link.platform_name)}…`}
        </p>
        <p className="text-sm break-all text-muted-foreground">
          {link.platform_url}
        </p>
        <Button className="w-full min-h-12" onClick={onContinue}>
          Continue to {getPlatformDisplayName(link.platform_name)}
        </Button>
        <Button
          variant="outline"
          className="w-full min-h-12"
          onClick={onCancel}
        >
          Stay and choose a platform
        </Button>
      </section>
    </main>
  );
}
