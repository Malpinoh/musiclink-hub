import { useSyncExternalStore } from "react";

export type ConsentChoice = {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
};

const KEY = "mdistro_cookie_consent_v1";
const EVENT = "mdistro:consent-change";

function getConsentRaw(): string | null {
  if (typeof window === "undefined") return null;
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export function getConsent(): ConsentChoice | null {
  const raw = getConsentRaw();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentChoice>;
    if (parsed.necessary !== true || typeof parsed.analytics !== "boolean" || typeof parsed.marketing !== "boolean") return null;
    return parsed as ConsentChoice;
  } catch { return null; }
}

export function saveConsent(choice: Pick<ConsentChoice, "analytics" | "marketing">) {
  const value: ConsentChoice = { necessary: true, analytics: choice.analytics, marketing: choice.marketing, updatedAt: new Date().toISOString() };
  try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* storage may be unavailable */ }
  window.dispatchEvent(new Event(EVENT));
  return value;
}

export function clearConsent() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useConsent() {
  const raw = useSyncExternalStore(subscribe, getConsentRaw, () => null);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentChoice>;
    if (parsed.necessary !== true || typeof parsed.analytics !== "boolean" || typeof parsed.marketing !== "boolean") return null;
    return parsed as ConsentChoice;
  } catch { return null; }
}

export function hasConsent(category: "analytics" | "marketing") {
  return getConsent()?.[category] === true;
}
