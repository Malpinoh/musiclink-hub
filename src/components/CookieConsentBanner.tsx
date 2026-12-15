import { useState } from "react";
import { Link } from "react-router-dom";
import { useConsent, saveConsent } from "@/lib/consent";
import { Button } from "@/components/ui/button";
import { Settings2, ShieldCheck, X } from "lucide-react";

export default function CookieConsentBanner() {
  const consent = useConsent();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  if (consent) return null;

  const acceptAll = () => saveConsent({ analytics: true, marketing: true });
  const rejectOptional = () => saveConsent({ analytics: false, marketing: false });
  const savePreferences = () => saveConsent({ analytics, marketing });

  return (
    <aside className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-5" aria-label="Cookie and privacy choices">
      <div className="mx-auto max-w-5xl rounded-2xl border border-border bg-background/95 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
        <div className="flex items-start gap-3">
          <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex"><ShieldCheck className="h-5 w-5" /></div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Your privacy choices</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              MDistro Link uses essential storage to operate the service. With your permission, we also use analytics and marketing technologies, including advertising pixels, to understand campaign engagement and measure promotions. You can accept all, reject optional technologies, or choose your preferences. Read our <Link className="text-primary underline underline-offset-4" to="/privacy">Privacy Policy</Link> and <Link className="text-primary underline underline-offset-4" to="/cookies">Cookie Policy</Link>.
            </p>
            {settingsOpen && (
              <div className="mt-4 grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-3">
                <div><p className="text-sm font-medium">Essential storage</p><p className="text-xs text-muted-foreground">Required for security, login, and core features. Always active.</p><span className="mt-1 inline-block text-xs font-semibold text-primary">Always on</span></div>
                <label className="flex cursor-pointer items-start gap-2 text-sm"><input type="checkbox" checked={analytics} onChange={e => setAnalytics(e.target.checked)} className="mt-1 accent-primary" /><span><strong>Analytics</strong><span className="block text-xs text-muted-foreground">Helps us understand visits and product performance.</span></span></label>
                <label className="flex cursor-pointer items-start gap-2 text-sm"><input type="checkbox" checked={marketing} onChange={e => setMarketing(e.target.checked)} className="mt-1 accent-primary" /><span><strong>Marketing</strong><span className="block text-xs text-muted-foreground">Allows advertising and retargeting pixels, including configured third-party tags.</span></span></label>
              </div>
            )}
          </div>
          <button onClick={rejectOptional} aria-label="Reject optional cookies and close" className="rounded-lg p-1 text-muted-foreground hover:bg-secondary"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 sm:justify-end">
          <Button size="sm" variant="outline" onClick={rejectOptional}>Reject optional</Button>
          <Button size="sm" variant="outline" onClick={() => setSettingsOpen(v => !v)}><Settings2 className="mr-1 h-4 w-4" />{settingsOpen ? "Hide preferences" : "Preferences"}</Button>
          {settingsOpen ? <Button size="sm" onClick={savePreferences}>Save choices</Button> : <Button size="sm" onClick={acceptAll}>Accept all</Button>}
        </div>
      </div>
    </aside>
  );
}
