import { BASE } from "./api";

/* Tells our own server that a screen broke: the error type, the page and the
   line of our code. Never the message, which could quote what someone typed. */
const OURS = /\/assets\/([\w.-]+\.js:\d+:\d+)/;
const sent = new Set();

export function describeError(error, path) {
  const kind = /^[A-Za-z]{1,40}$/.test(error?.name || "") ? error.name : "Error";
  const at = OURS.exec(error?.stack || "")?.[1] || "";
  return { kind, page: path, at };
}

export function reportError(error, { always = false } = {}) {
  // failed requests are already handled on screen; cancelled ones are normal
  if (!import.meta.env.PROD || !error || error.name === "AbortError" || "status" in Object(error)) return;
  const body = describeError(error, window.location.pathname);
  // without a line of ours it is most likely a browser extension
  if (!body.at && !always) return;
  const key = JSON.stringify(body);
  if (sent.has(key) || sent.size >= 5) return;
  sent.add(key);
  fetch(`${BASE}/api/client-errors`, { method: "POST", headers: { "Content-Type": "application/json" }, body: key, keepalive: true }).catch(() => {});
}

export function watchErrors() {
  window.addEventListener("error", (e) => reportError(e.error));
  window.addEventListener("unhandledrejection", (e) => reportError(e.reason));
}
