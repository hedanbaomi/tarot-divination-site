import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.js";

const web = "https://hedanbaomi.github.io";
const android = "https://appassets.androidplatform.net";
const geo = { city: "São Paulo", timezone: "America/Sao_Paulo", latitude: "-23.551", longitude: "-46.633" };

async function call({ origin, cf = geo, method = "GET", query = "" } = {}) {
  const request = new Request("https://worker.example/v1/sky-location" + query, {
    method, headers: origin === undefined ? {} : { Origin: origin }
  });
  request.cf = cf;
  const response = await worker.fetch(request, new Proxy({}, { get: () => assert.fail("unexpected binding") }));
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.equal(response.headers.get("Vary"), "Origin");
  assert.equal(response.headers.get("Access-Control-Allow-Credentials"), null);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), [web, android].includes(origin) ? origin : null);
  return response;
}

test("sky location returns only rounded edge data to permitted callers", async () => {
  for (const origin of [web, android, undefined]) {
    const response = await call({ origin, cf: { ...geo, postalCode: "00000" } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { city: "São Paulo", zone: geo.timezone, lat: -23.6, lon: -46.6 });
  }
  const boundary = await call({ cf: { ...geo, latitude: 0, longitude: 180 } });
  assert.deepEqual(await boundary.json(), { city: geo.city, zone: geo.timezone, lat: 0, lon: 180 });
});

test("sky location fails closed on incomplete or invalid edge data", async () => {
  for (const override of [null, { city: " " }, { city: "Unknown" }, { timezone: undefined },
    { timezone: "Invalid/Zone" }, { latitude: "" }, { latitude: "90.01" }, { longitude: -181 },
    { longitude: null }, { latitude: NaN }, { longitude: "1.2x" }, { latitude: false }]) {
    const response = await call({ origin: web, cf: override && { ...geo, ...override } });
    assert.equal(response.status, 204);
    assert.equal(response.body, null);
  }
});

test("sky location rejects other origins, methods and query parameters", async () => {
  for (const origin of ["null", "", "https://hedanbaomi.github.io.example", "http://appassets.androidplatform.net"]) {
    assert.equal((await call({ origin })).status, 403);
  }
  for (const method of ["POST", "OPTIONS", "HEAD", "PUT"]) {
    const response = await call({ origin: web, method });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("Allow"), "GET");
  }
  for (const query of ["?lat=10&lon=20", "?install_hash=abc", "?"]) {
    assert.equal((await call({ origin: android, query })).status, 400);
  }
});
