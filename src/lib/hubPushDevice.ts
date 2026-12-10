import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_SLUG } from "@/lib/hub";
import { autoEnableStep, pushKeyBytes, pushSituation, type PushEnvironment, type PushSituation } from "@/lib/hubPush";

// Browser side of Hub notifications. The worker lives on a scope of its own, so it never handles a page.
const WORKER_URL = "/hub-push-sw.js";
const WORKER_SCOPE = "/hub-push/";
const OFF_FLAG = "hub-push-off";
const ASKED_FLAG = "hub-push-asked";

const flag = (key: string) => { try { return window.localStorage.getItem(key) === "1"; } catch { return false; } };
const setFlag = (key: string, on: boolean) => { try { if (on) window.localStorage.setItem(key, "1"); else window.localStorage.removeItem(key); } catch { /* private mode */ } };

const registration = async () => (await navigator.serviceWorker.getRegistration(WORKER_SCOPE)) ?? null;
const currentSubscription = async () => (await registration())?.pushManager.getSubscription() ?? null;

export async function readPushEnvironment(): Promise<PushEnvironment> {
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  let framed = false;
  try { framed = window.self !== window.top; } catch { framed = true; }
  let subscribed = false;
  if (supported && !framed) { try { subscribed = Boolean(await currentSubscription()); } catch { subscribed = false; } }
  return { supported, ios, standalone, framed, permission: supported ? Notification.permission : "default", subscribed };
}

export const readPushSituation = async (): Promise<PushSituation> => pushSituation(await readPushEnvironment());

async function activeRegistration(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.register(WORKER_URL, { scope: WORKER_SCOPE });
  if (reg.active) return reg;
  const worker = reg.installing ?? reg.waiting;
  if (!worker) return reg;
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Notifications could not start on this device.")), 15000);
    const check = () => { if (worker.state === "activated") { window.clearTimeout(timer); resolve(); } };
    worker.addEventListener("statechange", check);
    check();
  });
  return reg;
}

async function saveSubscription(subscription: PushSubscription) {
  const keys = subscription.toJSON().keys ?? {};
  const { error } = await supabase.rpc("hub_push_subscribe", {
    p_event_slug: HUB_EVENT_SLUG, p_endpoint: subscription.endpoint, p_p256dh: keys.p256dh ?? "", p_auth: keys.auth ?? "", p_user_agent: navigator.userAgent,
  });
  if (error) throw new Error(error.message);
}

/** Asks for permission if needed, connects this device and links it to the signed-in participant. */
export async function enablePush(): Promise<PushSituation> {
  const before = await readPushEnvironment();
  const situation = pushSituation(before);
  if (situation !== "ready" && situation !== "on") return situation;
  setFlag(ASKED_FLAG, true);
  const permission = before.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return pushSituation({ ...before, permission, subscribed: false });
  const reg = await activeRegistration();
  let subscription = await reg.pushManager.getSubscription();
  if (!subscription) {
    const { data, error } = await supabase.functions.invoke("hub-push", { body: { action: "key" } });
    if (error || !data?.publicKey) throw new Error("Notifications are not available right now.");
    subscription = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKeyBytes(data.publicKey) as BufferSource });
  }
  await saveSubscription(subscription);
  setFlag(OFF_FLAG, false);
  return "on";
}

/** Disconnects this device. `remember` keeps it off; signing out passes false so the next person starts fresh. */
export async function disablePush(remember = true): Promise<void> {
  if (remember) setFlag(OFF_FLAG, true);
  if (!("serviceWorker" in navigator)) return;
  const subscription = await currentSubscription().catch(() => null);
  if (!subscription) return;
  await supabase.rpc("hub_push_unsubscribe", { p_endpoint: subscription.endpoint });
  await subscription.unsubscribe().catch(() => undefined);
}

/**
 * On by default: reconnects a device that already allowed notifications, or asks at the person's next tap
 * (browsers only show the question after a tap). Returns a cleanup for the pending tap listener.
 */
export async function startPushByDefault(onChange: () => void): Promise<() => void> {
  const env = await readPushEnvironment();
  if (env.subscribed && env.permission === "granted" && !flag(OFF_FLAG)) {
    // Keeps this device linked to whoever is signed in now.
    void currentSubscription().then((subscription) => subscription && saveSubscription(subscription)).catch(() => undefined);
    return () => undefined;
  }
  const step = autoEnableStep(env, { turnedOff: flag(OFF_FLAG), asked: flag(ASKED_FLAG) });
  if (step === "none") return () => undefined;
  const run = () => { void enablePush().then(onChange).catch(() => undefined); };
  if (step === "now") { run(); return () => undefined; }
  const onTap = () => { document.removeEventListener("pointerup", onTap, true); run(); };
  document.addEventListener("pointerup", onTap, true);
  return () => document.removeEventListener("pointerup", onTap, true);
}

export async function sendTestPush(): Promise<boolean> {
  const { data, error } = await supabase.functions.invoke("hub-push", { body: { action: "test" } });
  return !error && Boolean(data?.success);
}

/** Tells the other person about a meeting request or an agreed meeting. Unawaited by callers: it never blocks the request. */
export const pushMeetStep = (personId: string) => { void supabase.functions.invoke("hub-push", { body: { action: "meet", personId } }).catch(() => undefined); };
