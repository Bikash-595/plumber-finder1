// Closing an account: temporary (deactivate, restored by signing in, deleted after 30 unused days) and permanent.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { startTestServer } from "./helpers/testServer.js";

const { deleteExpiredAccounts } = await import("../src/auth/account/services/accountClosure.js");
const { AccountDeletion } = await import("../src/auth/account/models/AccountDeletion.js");
const { Company } = await import("../src/auth/company/models/Company.js");
const { User } = await import("../src/auth/user/models/User.js");

let api, stop;
before(async () => ({ api, stop } = await startTestServer()));
after(() => stop());

let seq = 0;
const password = "password123";
const signup = async (type, body) => (await api("POST", `/api/auth/${type}/signup`, { body: { password, zipCode: "78701", ...body } })).body;
async function newCompany() {
  const n = ++seq;
  const email = `close-co${n}@example.com`;
  const { token, account } = await signup("companies", { companyName: `Close Co ${n}`, email });
  const listing = (await api("POST", "/api/companies/onboarding", { token, body: { formData: { companyName: `Close Co ${n}` } } })).body.data;
  return { token, id: account._id, listingId: listing._id, email };
}
async function newCustomer() {
  const email = `close-user${++seq}@example.com`;
  const { token, account } = await signup("users", { name: "Casey Close", email });
  return { token, id: account._id, email };
}
const publicIds = async () => (await api("GET", "/api/companies/public")).body.data.map((item) => item._id);

describe("temporary account closing", () => {
  test("deactivating hides the listing, ends sessions, and signing in again restores everything", async () => {
    const company = await newCompany();
    assert.ok((await publicIds()).includes(company.listingId));
    const options = await api("GET", "/api/auth/account/closure", { token: company.token });
    assert.equal(options.status, 200);
    assert.equal(options.body.data.deactivationDays, 30);
    assert.equal(options.body.data.hasPassword, true);

    const closed = await api("POST", "/api/auth/account/deactivate", { token: company.token, body: {} });
    assert.equal(closed.status, 200);
    const stored = await Company.findById(company.id).lean();
    assert.ok(stored.deactivatedAt);
    assert.ok(Math.abs(new Date(stored.deleteAfter) - Date.now() - 30 * 24 * 3600_000) < 60_000);
    assert.equal((await publicIds()).includes(company.listingId), false, "listing is hidden while closed");
    assert.equal((await api("GET", "/api/companies/settings", { token: company.token })).status, 401, "old sessions end");

    const login = await api("POST", "/api/auth/companies/login", { body: { email: company.email, password } });
    assert.equal(login.status, 200);
    const reopened = await Company.findById(company.id).lean();
    assert.equal(reopened.deactivatedAt, undefined);
    assert.equal(reopened.deleteAfter, undefined);
    assert.ok((await publicIds()).includes(company.listingId), "listing is back");
  });

  test("an account still closed after 30 days is deleted automatically; a reopened one is not", async () => {
    const stays = await newCustomer();
    const returns = await newCustomer();
    for (const who of [stays, returns]) await api("POST", "/api/auth/account/deactivate", { token: who.token, body: {} });
    await api("POST", "/api/auth/users/login", { body: { email: returns.email, password } });
    const later = new Date(Date.now() + 31 * 24 * 3600_000);
    assert.ok(await deleteExpiredAccounts(later) >= 1);
    assert.equal(await User.findById(stays.id), null);
    assert.ok(await User.findById(returns.id));
    const log = await AccountDeletion.findOne({ account: stays.id }).lean();
    assert.equal(log.kind, "inactive");
  });
});

describe("permanent account deletion", () => {
  test("needs a reason, the typed confirmation and the password", async () => {
    const customer = await newCustomer();
    const noReason = await api("POST", "/api/auth/account/delete", { token: customer.token, body: { confirm: "DELETE", password } });
    assert.equal(noReason.status, 400);
    assert.ok(noReason.body.errors.reason);
    const otherWithoutDetails = await api("POST", "/api/auth/account/delete", { token: customer.token, body: { reason: "other", confirm: "DELETE", password } });
    assert.ok(otherWithoutDetails.body.errors.details);
    const wrongPassword = await api("POST", "/api/auth/account/delete", { token: customer.token, body: { reason: "privacy", confirm: "DELETE", password: "wrong-password" } });
    assert.ok(wrongPassword.body.errors.password);
    const notTyped = await api("POST", "/api/auth/account/delete", { token: customer.token, body: { reason: "privacy", confirm: "delete it", password } });
    assert.ok(notTyped.body.errors.confirm);
    assert.ok(await User.findById(customer.id), "nothing deleted yet");
  });

  test("a company's account, listing and sections are deleted and the reason is kept", async () => {
    const company = await newCompany();
    await api("POST", "/api/companies/services", { token: company.token, body: { name: "Drain cleaning" } });
    const customer = await newCustomer();
    const booking = (await api("POST", "/api/users/bookings", { token: customer.token, body: { providerType: "company", providerId: company.listingId, providerName: "Close Co", service: "Drain cleaning" } })).body.data;

    const deleted = await api("POST", "/api/auth/account/delete", { token: company.token, body: { reason: "closing_business", details: "Retiring", confirm: "DELETE", password } });
    assert.equal(deleted.status, 200);
    assert.equal(await Company.findById(company.id), null);
    assert.equal(await mongoose.model("CompanyListing").countDocuments({ company: company.id }), 0);
    assert.equal(await mongoose.model("CompanyServiceOffering").countDocuments({ company: company.id }), 0);
    assert.equal((await publicIds()).includes(company.listingId), false);
    // The customer keeps their booking; the open request is cancelled.
    const kept = await mongoose.model("UserBooking").findById(booking._id).lean();
    assert.equal(kept.status, "cancelled");
    const log = await AccountDeletion.findOne({ account: company.id }).lean();
    assert.equal(log.kind, "permanent");
    assert.equal(log.reason, "closing_business");
    assert.equal(log.details, "Retiring");
    assert.equal((await api("POST", "/api/auth/companies/login", { body: { email: company.email, password } })).status, 401);
  });

  test("a deleted customer disappears from the plumber's bookings but the job stays", async () => {
    const company = await newCompany();
    const customer = await newCustomer();
    const booking = (await api("POST", "/api/users/bookings", { token: customer.token, body: { providerType: "company", providerId: company.listingId, providerName: "Close Co", service: "Leak repair" } })).body.data;
    const deleted = await api("POST", "/api/auth/account/delete", { token: customer.token, body: { reason: "privacy", confirm: "DELETE", password } });
    assert.equal(deleted.status, 200);
    assert.equal(await User.findById(customer.id), null);
    const kept = await mongoose.model("UserBooking").findById(booking._id).lean();
    assert.equal(kept.customerName, "Deleted customer");
    assert.equal(kept.customerEmail, undefined);
  });
});
