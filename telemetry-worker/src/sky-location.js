import { json } from "./http.js";

const ORIGINS = new Set(["https://hedanbaomi.github.io", "https://appassets.androidplatform.net"]);

function coordinate(value, limit) {
  if (typeof value === "string" && /^-?\d+(?:\.\d+)?$/.test(value)) value = Number(value);
  if (!Number.isFinite(value) || Math.abs(value) > limit) return null;
  return Math.round(value * 10) / 10;
}

export function handleSkyLocation(request, url) {
  const headers = { "Cache-Control": "private, no-store", "Vary": "Origin" };
  const empty = (status) => new Response(null, { status, headers });
  const origin = request.headers.get("Origin");
  if (origin !== null) {
    if (!ORIGINS.has(origin)) return empty(403);
    headers["Access-Control-Allow-Origin"] = origin;
  }
  if (request.method !== "GET") {
    headers.Allow = "GET";
    return empty(405);
  }
  if (url.href.includes("?")) return empty(400);

  const { city, timezone: zone, latitude, longitude } = request.cf ?? {};
  const lat = coordinate(latitude, 90);
  const lon = coordinate(longitude, 180);
  if (lat === null || lon === null || typeof city !== "string" || !city.trim() ||
      /^(unknown|null|n\/a)$/i.test(city.trim()) || /[\x00-\x1f\x7f]/.test(city) ||
      typeof zone !== "string" || !/^[A-Za-z]/.test(zone)) return empty(204);
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
  } catch {
    return empty(204);
  }
  return json({ city: city.trim(), zone, lat, lon }, 200, headers);
}
