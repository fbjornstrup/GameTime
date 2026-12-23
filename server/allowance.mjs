import { accountConfig } from "../src/account.mjs";

// Writing a game costs money at the AI provider, and anyone can ask for one. So every request takes its share of
// an allowance before the AI is asked: one for the visitor, and one for the whole site each day. The counting is
// done in the site's own database (the `ai_allowance` migration), which sees every copy of the server; the limits
// themselves are in the function there. What is counted is AI calls, not requests: see `requestCost` in generate.mjs.

// Who is asking, as an address on the internet. Vercel writes this header itself, so a visitor cannot make one up.
// A home or a phone has a whole block of the newer, longer addresses and changes between them, so only the part
// that names the block counts.
export function visitorAddress(headers) {
  const address = (headers.get("x-forwarded-for") ?? "").split(",")[0].trim().toLowerCase();
  if (!address || address.length > 64) return null;
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  if (!address.includes(":")) return address;
  const [head, tail] = address.split("::");
  const groups = (text) => text ? text.split(":") : [];
  const start = groups(head);
  const end = groups(tail);
  const whole = tail === undefined ? start : [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill("0"), ...end];
  return `${whole.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

// Takes `cost` AI calls from the visitor's allowance. False only when the database says there are none left: a
// database that is slow or away never stops a game, since the provider's own spending limit still stands behind it.
export async function takeAllowance(request, cost, { fetcher = fetch, timeoutMs = 1_500 } = {}) {
  const address = visitorAddress(request.headers);
  if (!address) return true;
  try {
    const response = await fetcher(`${accountConfig.url}/rest/v1/rpc/take_ai_turn`, {
      method: "POST",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { apikey: accountConfig.key, authorization: `Bearer ${accountConfig.key}`, "content-type": "application/json" },
      body: JSON.stringify({ address, cost }),
    });
    return !response.ok || (await response.json()) !== false;
  } catch {
    return true;
  }
}
