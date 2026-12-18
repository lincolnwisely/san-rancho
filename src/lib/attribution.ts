// Where a visitor came from: saved in the browser when they land, sent with
// checkout, stored on the Stripe session's metadata, then on the order row.

export const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "referrer",
  "landing_page",
] as const;

export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>>;

const STORAGE_KEY = "san-rancho-attribution";

// Call on every page load. A link with UTMs always replaces what's saved (the
// latest campaign gets credit); otherwise only the first outside visit is kept.
export function captureAttribution() {
  try {
    const url = new URL(window.location.href);
    const hasUtm = ATTRIBUTION_KEYS.some(
      (k) => k.startsWith("utm_") && url.searchParams.get(k)
    );
    const referrer = document.referrer;
    const external = referrer && new URL(referrer).origin !== url.origin;
    if (!hasUtm && (!external || localStorage.getItem(STORAGE_KEY))) return;

    const data: Attribution = {
      landing_page: url.pathname + url.search,
      ...(external ? { referrer } : {}),
    };
    for (const k of ATTRIBUTION_KEYS) {
      const v = url.searchParams.get(k);
      if (k.startsWith("utm_") && v) data[k] = v;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage unavailable or bad referrer, ignore
  }
}

export function getAttribution(): Attribution {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

// Keep only known keys and fit Stripe's 500-character metadata limit.
export function cleanAttribution(input: unknown): Attribution {
  const out: Attribution = {};
  if (!input || typeof input !== "object") return out;
  for (const k of ATTRIBUTION_KEYS) {
    const v = (input as Record<string, unknown>)[k];
    if (typeof v === "string" && v) out[k] = v.slice(0, 500);
  }
  return out;
}
