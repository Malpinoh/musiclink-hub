import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { getPlatformDisplayName } from "@/components/icons/PlatformIcons";
import {
  RedirectConfig,
  RedirectLink,
  standardConfig,
  validDestination,
  configError,
  ruleSchema,
  resolveRedirect,
  forwardAttribution,
} from "@/lib/fanlinkRedirect";
export default function FanlinkRedirectSettings({
  value,
  onChange,
  onConfirm,
  links,
  contentType = "track",
  requireContact = false,
  optionalContact = false,
  url,
}: {
  value: RedirectConfig;
  onChange: (c: RedirectConfig) => void;
  onConfirm: (c: RedirectConfig) => void;
  links: RedirectLink[];
  contentType?: string;
  requireContact?: boolean;
  optionalContact?: boolean;
  url: string;
}) {
  const [dialog, setDialog] = useState<"confirm" | "reset" | null>(null),
    [testQuery, setTestQuery] = useState(""),
    [preview, setPreview] = useState(false);
  const valid = links.filter((l) => validDestination(l, contentType));
  const error = configError(value, links, contentType, requireContact);
  const destination = (id?: string) => valid.find((l) => l.id === id);
  const select = (
    id: string | undefined,
    change: (id: string) => void,
    label: string,
  ) => (
    <Select
      value={id || "none"}
      onValueChange={(id) => change(id === "none" ? "" : id)}
    >
      <SelectTrigger className="min-h-12" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Choose an active platform link</SelectItem>
        {valid.map((l) => (
          <SelectItem value={l.id} key={l.id}>
            {getPlatformDisplayName(l.platform_name)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  const delay = (v: number, change: (n: number) => void, label: string) => (
    <Select value={String(v)} onValueChange={(v) => change(Number(v))}>
      <SelectTrigger className="min-h-12" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {[0, 1000, 2000, 3000, 4000, 5000].map((n) => (
          <SelectItem key={n} value={String(n)}>
            {n === 0 ? "Immediate" : `${n / 1000} seconds`}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  const resolved = resolveRedirect(
    value,
    links,
    testQuery,
    contentType,
    requireContact,
  );
  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-4">
      <h2 className="font-display text-lg font-semibold">
        Visitor destination
      </h2>
      <p className="text-sm text-muted-foreground">
        Standard shows your existing platform choices. Smart Redirect opens one
        saved destination for everyone. Campaign Override redirects only
        matching promotion links.
      </p>
      <Select
        value={value.mode}
        onValueChange={(mode) =>
          onChange({ ...value, mode: mode as RedirectConfig["mode"] })
        }
      >
        <SelectTrigger className="min-h-12" aria-label="Redirect mode">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="standard">Standard</SelectItem>
          <SelectItem value="smart">Smart Redirect</SelectItem>
          <SelectItem value="campaign">Campaign Override</SelectItem>
        </SelectContent>
      </Select>
      {value.mode === "smart" && (
        <div className="space-y-3">
          {select(
            value.target_link_id,
            (id) => onChange({ ...value, target_link_id: id }),
            "Destination platform",
          )}
          <p className="break-all text-sm">
            {destination(value.target_link_id)?.platform_url ||
              "Add a valid destination in Platform Links first."}
          </p>
          {delay(
            value.delay_ms,
            (n) => onChange({ ...value, delay_ms: n }),
            "Redirect delay",
          )}
          {destination(value.target_link_id) && (
            <Button asChild variant="outline">
              <a
                href={destination(value.target_link_id)!.platform_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Test destination
              </a>
            </Button>
          )}
        </div>
      )}
      {value.mode === "campaign" && (
        <div className="space-y-4">
          {value.rules.map((r, i) => {
            const update = (p: Partial<typeof r>) =>
              onChange({
                ...value,
                rules: value.rules.map((x, j) =>
                  j === i ? { ...x, ...p } : x,
                ),
              });
            return (
              <div
                key={i}
                className="border border-border rounded-xl p-3 space-y-3"
              >
                <Label htmlFor={`rule-key-${i}`}>Campaign key</Label>
                <Input
                  id={`rule-key-${i}`}
                  value={r.key}
                  onChange={(e) => update({ key: e.target.value })}
                  placeholder="spotify-promo"
                />
                <Label htmlFor={`rule-utm-${i}`}>
                  Exact UTM campaign name (optional)
                </Label>
                <Input
                  id={`rule-utm-${i}`}
                  value={r.utm_campaign || ""}
                  onChange={(e) => update({ utm_campaign: e.target.value })}
                />
                {select(
                  r.target_link_id,
                  (id) => update({ target_link_id: id }),
                  `Campaign ${i + 1} destination`,
                )}
                <p className="break-all text-sm">
                  {destination(r.target_link_id)?.platform_url}
                </p>
                {delay(
                  r.delay_ms,
                  (n) => update({ delay_ms: n }),
                  `Campaign ${i + 1} delay`,
                )}
                <div className="flex items-center gap-2">
                  <Switch
                    aria-label={`Enable campaign ${i + 1}`}
                    checked={r.enabled}
                    onCheckedChange={(enabled) => update({ enabled })}
                  />
                  <span>Enable this rule</span>
                </div>
                <p className="text-xs break-all">
                  {url}?md_campaign={encodeURIComponent(r.key)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      void navigator.clipboard.writeText(
                        `${url}?md_campaign=${encodeURIComponent(r.key)}`,
                      )
                    }
                  >
                    Copy campaign link
                  </Button>
                  {destination(r.target_link_id) && (
                    <Button asChild variant="outline">
                      <a
                        href={destination(r.target_link_id)!.platform_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Test destination
                      </a>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      onChange({
                        ...value,
                        rules: value.rules.filter((_, j) => j !== i),
                      })
                    }
                  >
                    Remove rule
                  </Button>
                </div>
              </div>
            );
          })}
          <Button
            type="button"
            disabled={value.rules.length >= 20}
            variant="outline"
            onClick={() =>
              onChange({
                ...value,
                rules: [
                  ...value.rules,
                  {
                    key: `campaign-${value.rules.length + 1}`,
                    target_link_id: "",
                    delay_ms: 1000,
                    enabled: true,
                  },
                ],
              })
            }
          >
            Add campaign rule
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {optionalContact && value.mode !== "standard" && (
        <p className="text-sm">
          Automatic routing skips your optional contact form. Fans can cancel
          and stay on the page.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={!!error || value.mode === "standard"}
          onClick={() => setDialog("confirm")}
        >
          Confirm destination settings
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onChange({
              ...value,
              mode: "standard",
              rules: value.rules.filter((r) => ruleSchema.safeParse(r).success),
            })
          }
        >
          Disable redirects
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setDialog("reset")}
        >
          Reset settings
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Confirm changes, then save or publish your fanlink. Tests do not count
        as fan clicks.
      </p>
      <Label htmlFor="redirect-preview-query">Preview query parameters</Label>
      <Input
        id="redirect-preview-query"
        value={testQuery}
        onChange={(e) => {
          setTestQuery(e.target.value);
          setPreview(false);
        }}
        placeholder="?md_campaign=spotify-promo&utm_source=tiktok"
      />
      <Button type="button" variant="outline" onClick={() => setPreview(true)}>
        Preview redirect
      </Button>
      {preview && (
        <div
          role="status"
          className="text-sm break-all border border-border rounded-xl p-3"
        >
          {resolved ? (
            <>
              Opening {getPlatformDisplayName(resolved.link.platform_name)}{" "}
              after {resolved.delay_ms / 1000} seconds.
              <p>
                {forwardAttribution(
                  resolved.link.platform_url,
                  testQuery,
                  true,
                )}
              </p>
              <p>
                Continue and stay/cancel controls will be available. No
                navigation or tracking occurs in this preview.
              </p>
            </>
          ) : (
            "Standard: visitors will see platform choices."
          )}
        </div>
      )}
      <AlertDialog
        open={!!dialog}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <AlertDialogContent>
          <AlertDialogTitle>
            {dialog === "reset"
              ? "Reset destination settings?"
              : "Confirm visitor destination?"}
          </AlertDialogTitle>
          <AlertDialogDescription className="break-all">
            {dialog === "reset" ? (
              "This clears all saved destination choices and campaign rules when you save."
            ) : (
              <>
                {value.mode === "smart"
                  ? "All visitors"
                  : "Only matching campaign visitors"}{" "}
                will open the selected destination.{" "}
                {value.mode === "smart"
                  ? `${destination(value.target_link_id)?.platform_url} after ${value.delay_ms / 1000} seconds.`
                  : value.rules
                      .filter((r) => r.enabled)
                      .map(
                        (r) =>
                          `${r.key}: ${destination(r.target_link_id)?.platform_url}, ${r.delay_ms / 1000} seconds`,
                      )
                      .join("; ")}{" "}
                {optionalContact
                  ? "Optional contact collection will be skipped."
                  : ""}
              </>
            )}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (dialog === "reset") onChange(standardConfig());
                else onConfirm(value);
                setDialog(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
