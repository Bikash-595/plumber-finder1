// Abuse guards found by attacking the API: floods, email bombing, account probing, cross-site writes, stolen
// tokens, the login lockout, and plain-http pictures. (Other test files run with RATE_LIMITS=off.)
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./helpers/testServer.js";

process.env.RATE_LIMITS = "on";
const { resetLoginRateLimit } = await import("../src/auth/shared/middleware/loginRateLimit.js");

// Each test acts as a different visitor (the address a proxy reports), so their limits don't mix.
let visitor = 0;
const from = () => ({ "X-Forwarded-For": `203.0.113.${++visitor}` });
const statuses = async (count, call) => { const seen = []; for (let i = 0; i < count; i++) seen.push((await call(i)).status); return seen; };

describe("abuse guards", () => {
  let api, stop;
  before(async () => { ({ api, stop } = await startTestServer()); });
  after(async () => { process.env.RATE_LIMITS = "off"; await stop(); });

  const company = async (name, headers = from()) => (await api("POST", "/api/auth/companies/signup", { headers, body: { companyName: name, email: `${name.toLowerCase().replace(/\W/g, "")}@gmail.com`, password: "password123" } })).body;
  const customer = async (name, headers = from()) => (await api("POST", "/api/auth/users/signup", { headers, body: { zipCode: "78701", name, email: `${name.toLowerCase().replace(/\W/g, "")}@gmail.com`, password: "password123" } })).body;

  test("one visitor can't open accounts without end", async () => {
    const headers = from();
    const seen = await statuses(12, (i) => api("POST", "/api/auth/companies/signup", { headers, body: { companyName: `Flood ${i}`, email: `floodcompany${i}@gmail.com`, password: "password123" } }));
    assert.deepEqual(seen.slice(0, 10), Array(10).fill(201));
    assert.deepEqual(seen.slice(10), [429, 429], "the 11th account in an hour is refused");
  });

  test("password-reset emails can't be sprayed at strangers, and don't reveal who has an account", async () => {
    await company("Reset Probe Co");
    const headers = from();
    const known = await statuses(3, () => api("POST", "/api/auth/password/forgot", { headers, body: { email: "resetprobeco@gmail.com", accountType: "company" } }));
    const unknown = await statuses(3, () => api("POST", "/api/auth/password/forgot", { headers, body: { email: "nobodyhere99@gmail.com", accountType: "company" } }));
    assert.deepEqual(known, unknown, "a registered and an unregistered email answer identically");
    assert.deepEqual(known, [200, 200, 200]);
    const spray = await statuses(6, (i) => api("POST", "/api/auth/password/forgot", { headers, body: { email: `stranger${i}mail@gmail.com`, accountType: "company" } }));
    assert.deepEqual(spray, [200, 200, 429, 429, 429, 429], "8 requests per visitor per 15 minutes");
  });

  test("reset codes can't be guessed in bulk", async () => {
    const headers = from();
    const seen = await statuses(32, (i) => api("POST", "/api/auth/password/reset", { headers, body: { email: "resetprobeco@gmail.com", accountType: "company", code: String(100000 + i), password: "newpassword123" } }));
    assert.equal(seen.filter((s) => s === 429).length, 2, "stopped after 30 tries");
    assert.ok(!seen.includes(200));
  });

  test("a write from another website is refused, even with a valid session cookie", async () => {
    const owner = await company("Origin Guard Co");
    const login = await api("POST", "/api/auth/login", { headers: from(), body: { email: "originguardco@gmail.com", password: "password123" } });
    const cookie = login.headers.get("set-cookie").split(";")[0];
    const post = { title: "Hello", excerpt: "e", content: "c" };
    assert.equal((await api("POST", "/api/companies/blogs", { headers: { ...from(), Cookie: cookie, Origin: "https://evil.example" }, body: post })).status, 403);
    assert.equal((await api("POST", "/api/companies/blogs", { headers: { ...from(), Cookie: cookie, Origin: "null" }, body: post })).status, 403, "sandboxed pages too");
    assert.equal((await api("POST", "/api/companies/blogs", { headers: { ...from(), Cookie: cookie, Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" }, body: post })).status, 403);
    assert.equal((await api("POST", "/api/companies/blogs", { headers: { ...from(), Cookie: cookie, Origin: "https://www.unlisted-own-domain.com", "Sec-Fetch-Site": "same-origin" }, body: post })).status, 201, "a call the browser marks same-origin (our own /api proxy) works even if that address was left off the list");
    assert.equal((await api("POST", "/api/companies/blogs", { headers: { ...from(), Cookie: cookie, Origin: "http://localhost:3000" }, body: post })).status, 201, "our own site still works");
    assert.equal((await api("POST", "/api/companies/blogs", { headers: from(), token: owner.token, body: post })).status, 201, "non-browser clients (no Origin) still work");
    assert.equal((await api("GET", "/api/blogs", { headers: { ...from(), Origin: "https://evil.example" } })).status, 200, "public reads are unaffected");
  });

  test("signing out or changing the password ends a customer's other sessions", async () => {
    const victim = await customer("Token Victim");
    const stolen = victim.token;
    assert.equal((await api("GET", "/api/users/bookings", { headers: from(), token: stolen })).status, 200);
    await api("POST", "/api/auth/logout", { headers: from(), token: stolen });
    assert.equal((await api("GET", "/api/users/bookings", { headers: from(), token: stolen })).status, 401, "the copied token died at sign-out");

    const again = await api("POST", "/api/auth/login", { headers: from(), body: { email: "tokenvictim@gmail.com", password: "password123" } });
    const changed = await api("POST", "/api/users/security/password", { headers: from(), token: again.body.token, body: { currentPassword: "password123", newPassword: "another-pass-456", confirmPassword: "another-pass-456" } });
    assert.equal(changed.status, 200, JSON.stringify(changed.body));
    assert.equal((await api("GET", "/api/users/bookings", { headers: from(), token: again.body.token })).status, 401, "the old token died at password change");
    assert.equal((await api("GET", "/api/users/bookings", { headers: from(), token: changed.body.token })).status, 200, "this browser stays signed in");
  });

  test("booking requests and activity pings are capped", async () => {
    const mallory = await customer("Booking Spammer");
    const bookings = await statuses(17, () => api("POST", "/api/users/bookings", { headers: from(), token: mallory.token, body: { providerType: "company", providerId: "1", providerName: "Demo", service: "Leak repair" } }));
    assert.deepEqual(bookings.slice(15), [429, 429], "15 booking requests an hour per customer");
    const headers = { ...from(), "User-Agent": "Mozilla/5.0 Chrome/120" };
    const pings = await statuses(95, (i) => api("POST", "/api/activity", { headers, body: { providerType: "company", providerId: "1", event: "profile_view", visitorId: `v${i}` } }));
    assert.equal(pings.filter((s) => s === 429).length, 5, "90 pings a minute per visitor");
  });

  test("the login lockout can't be dodged by rotating addresses, and forged headers don't lift the wider cap", async () => {
    resetLoginRateLimit();
    await company("Lockout Co");
    const seen = await statuses(52, () => api("POST", "/api/auth/login", { headers: from(), body: { email: "lockoutco@gmail.com", password: "wrong-password" } }));
    assert.deepEqual(seen.slice(0, 50), Array(50).fill(401));
    assert.deepEqual(seen.slice(50), [429, 429], "50 wrong passwords for one email from any addresses");
    resetLoginRateLimit();
  });

  test("the flood guard stops a burst of writes from one visitor", async () => {
    process.env.RATE_LIMIT_WRITES = "20";
    const headers = from();
    const seen = await statuses(23, () => api("POST", "/api/auth/logout", { headers }));
    delete process.env.RATE_LIMIT_WRITES;
    assert.deepEqual(seen.slice(20), [429, 429, 429]);
  });

  test("linked pictures must be https", async () => {
    const owner = await company("Https Only Co");
    const add = (coverImage) => api("POST", "/api/companies/blogs", { headers: from(), token: owner.token, body: { title: "T", excerpt: "e", content: "c", coverImage } });
    assert.equal((await add("http://example.com/a.jpg")).status, 400);
    assert.equal((await add("https://example.com/a.jpg")).status, 201);
  });
});
