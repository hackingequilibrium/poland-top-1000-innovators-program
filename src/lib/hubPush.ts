// Rules for Hub notifications on one device: what the Profile switch can do here, and when the Hub asks by itself.
export type PushSituation = "on" | "ready" | "blocked" | "ios-install" | "framed" | "unsupported";

export type PushEnvironment = {
  /** The browser has service workers, push and notifications. */
  supported: boolean;
  ios: boolean;
  /** Opened from the home-screen icon. */
  standalone: boolean;
  /** Shown inside another page, where browsers refuse the permission question. */
  framed: boolean;
  permission: "default" | "granted" | "denied";
  subscribed: boolean;
};

export function pushSituation(env: PushEnvironment): PushSituation {
  if (env.framed) return "framed";
  // iPhone and iPad only allow notifications for a site added to the Home Screen.
  if (env.ios && !env.standalone) return "ios-install";
  if (!env.supported) return "unsupported";
  if (env.permission === "denied") return "blocked";
  return env.subscribed && env.permission === "granted" ? "on" : "ready";
}

export const PUSH_LABEL = "Notifications on this device";
export const PUSH_HINTS: Record<PushSituation, string> = {
  on: "Important updates and meeting requests reach you even when the Hub is closed.",
  ready: "Important updates and meeting requests, even when the Hub is closed.",
  blocked: "Notifications are blocked for this site. Allow them in your browser or phone settings, then switch this on.",
  "ios-install": "On iPhone or iPad: tap Share, then “Add to Home Screen”. Open the Hub from the new icon and sign in; notifications turn on there.",
  framed: "Open the Hub in its own browser tab to turn notifications on.",
  unsupported: "This browser can’t show notifications. Try Chrome, Edge, Firefox or Safari.",
};

/**
 * Notifications are on by default: the Hub asks by itself, once per device, unless the person switched them off here.
 * "now" = permission is already given, so just reconnect; "ask" = show the browser's question at the next tap.
 */
export function autoEnableStep(env: PushEnvironment, device: { turnedOff: boolean; asked: boolean }): "now" | "ask" | "none" {
  if (device.turnedOff || pushSituation(env) !== "ready") return "none";
  if (env.permission === "granted") return "now";
  return device.asked ? "none" : "ask";
}

/** The public key arrives as URL-safe base64; the browser wants raw bytes. */
export function pushKeyBytes(key: string): Uint8Array {
  const base64 = key.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(key.length / 4) * 4, "=");
  const raw = atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}
