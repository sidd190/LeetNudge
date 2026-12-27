// Optional LeetNudge server: shared content and journal sync. Off until an address is saved.
export function serverOrigin(value) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
    throw new Error("Use an https:// server, or http://localhost.");
  return url.origin;
}

export async function serverRequest(path, body) {
  let { server, token } = await chrome.storage.local.get(["server", "token"]);
  if (!server) return null;
  if (!token) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
    await chrome.storage.local.set({ token });
  }
  const response = await fetch(server + "/" + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90_000),
    redirect: "error",
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || "The LeetNudge server failed.");
  return value;
}
