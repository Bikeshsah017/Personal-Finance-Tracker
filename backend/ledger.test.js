const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const mongoose = require("mongoose");
const xlsx = require("xlsx");
const app = require("./server");
const connect = require("./connection");
const { initialize, status } = require("../database");

test("two sessions share changes in real time and a different account stays isolated", { timeout: 20000 }, async t => {
  const dbName = "finora_test_" + randomUUID().replaceAll("-", "");
  const { db } = await connect("mongodb://127.0.0.1:27017/" + dbName, { setup: true });
  const server = app.listen(0, "127.0.0.1");
  const abort = new AbortController();
  t.after(async () => {
    abort.abort();
    server.closeAllConnections();
    server.close();
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/api/v1";
  function request(path, cookie = "", method = "GET", body) {
    return fetch(base + path, {
      method, headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(body), signal: abort.signal
    });
  }
  async function signIn(path, email) {
    const res = await request("/auth/" + path, "", "POST", { email, fullName: "Test", password: "test-password" });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).password, undefined);
    return res.headers.get("set-cookie").split(";")[0];
  }
  const a = await signIn("register", "a@example.com");
  const b = await signIn("register", "b@example.com");
  const viewer = await signIn("login", "a@example.com");
  assert.equal((await request("/dashboard")).status, 401);
  assert.equal((await request("/auth/register", "", "POST", { fullName: "A", email: "bad", password: "test" })).status, 400);
  const stream = await request("/dashboard/events", viewer);
  const reader = stream.body.pipeThrough(new TextDecoderStream()).getReader();
  assert.match((await reader.read()).value, /data: ready/);
  const body = { date: "2026-02-28", amount: "12.34", category: "Food & Dining", description: "Lunch" };
  for (const invalid of [{ date: "2026-02-30" }, { amount: -1 }, { amount: "1.222" }, { category: "" }]) {
    assert.equal((await request("/expense/add", a, "POST", { ...body, ...invalid })).status, 400);
  }
  const added = await request("/expense/add", a, "POST", body);
  assert.equal(added.status, 201);
  const id = (await added.json())._id;
  assert.match((await reader.read()).value, /data: changed/);
  const ledger = async cookie => (await (await request("/dashboard", cookie)).json()).transactions;
  assert.equal((await ledger(viewer))[0].paisa, 1234);
  await t.test("setup preserves data and MongoDB enforces validation and indexes", async () => {
    await initialize(db);
    const state = await status(db);
    assert.ok(state.every(row => row.validation && row.indexed));
    assert.equal(state.find(row => row.collection === "expenses").records, 1);
    const expense = await db.collection("expenses").findOne();
    assert.equal(expense.amount, 12.34);
    assert.equal(expense.currency, "NPR");
    assert.equal(expense.expiresAt, undefined);
    for (const amount of [-2, 0, 1.001, "5"]) {
      await assert.rejects(db.collection("expenses").updateOne({ _id: expense._id }, { $set: { amount } }), { code: 121 });
    }
    await assert.rejects(db.collection("incomes").insertOne({ amount: 5, source: "Test", date: new Date() }), { code: 121 });
    const account = await db.collection("users").findOne({ email: "a@example.com" });
    assert.notEqual(account.password, "test-password");
    await assert.rejects(db.collection("users").insertOne({ ...account, _id: new mongoose.Types.ObjectId() }), { code: 11000 });
  });
  assert.deepEqual(await ledger(b), []);
  const path = "/expense/" + id;
  assert.equal((await request(path, b, "PUT", body)).status, 404);
  assert.equal((await request(path, b, "DELETE")).status, 404);
  assert.equal((await request(path, a, "PUT", { ...body, amount: 1.01 })).status, 200);
  assert.match((await reader.read()).value, /data: changed/);
  assert.equal((await ledger(viewer))[0].paisa, 101);
  const file = await request("/expense/downloads", a);
  const sheet = xlsx.read(await file.arrayBuffer(), { cellNF: true }).Sheets.Expense;
  assert.equal(sheet.C2.z, '"रू" #,##0.00');
  assert.equal(xlsx.utils.sheet_to_json(sheet)[0]["Amount (NPR)"], 1.01);
  assert.equal((await request(path, a, "DELETE")).status, 200);
  assert.match((await reader.read()).value, /data: changed/);
  assert.deepEqual(await ledger(viewer), []);
  assert.equal((await request("/income/add", a, "POST", { source: "Salary", amount: "500", date: body.date })).status, 201);
  assert.match((await reader.read()).value, /data: changed/);
  const fresh = await signIn("login", "a@example.com");
  assert.equal((await ledger(fresh))[0].paisa, 50000);
  await t.test("legacy USD amounts convert once on read and edits persist in NPR", async () => {
    const original = await db.collection("incomes").findOne();
    await db.collection("incomes").updateOne({ _id: original._id }, { $unset: { currency: "" }, $set: { amount: 10.55 } });
    const old = (await ledger(viewer))[0];
    assert.equal(old.paisa, 157638);
    const download = await request("/income/downloads", a);
    const exportSheet = xlsx.read(await download.arrayBuffer()).Sheets.Income;
    assert.equal(exportSheet.C2.v, 1576.38);
    const edit = await request("/income/" + old.id, a, "PUT", { source: "Salary", amount: "1576.38", date: body.date });
    assert.equal(edit.status, 200);
    assert.equal((await ledger(viewer))[0].paisa, 157638);
    assert.equal((await db.collection("incomes").findOne()).currency, "NPR");
  });
  const demo = await signIn("demo", "demo@example.com");
  const demoRows = await ledger(demo);
  assert.ok(demoRows.length > 20);
  assert.equal(demoRows.find(row => row.description === "Spotify Premium").paisa, 194097);
  assert.deepEqual(await ledger(b), []);
});

test("Nepali rupee labels preserve paisa and use lakh and crore grouping", async () => {
  const { money, axisMoney } = await import("../frontend/src/utils/ledger.js");
  assert.equal(money(1234567890), "रू\u00a01,23,45,678.90");
  assert.equal(money(-1), "−रू\u00a00.01");
  assert.equal(axisMoney(12500000), "1.25L");
  assert.equal(axisMoney(2000000000), "2Cr");
});

test("balance rolls forward and excludes later months", async () => {
  const { summarize } = await import("../frontend/src/utils/ledger.js");
  const { series, groups } = summarize([
    { type: "income", date: "2024-12-31", paisa: 2000 },
    { type: "expense", date: "2025-12-01", paisa: 100 },
    { type: "income", date: "2026-01-01", paisa: 503 },
    { type: "expense", date: "2026-01-21", paisa: 202, category: "Food" },
    { type: "income", date: "2026-02-01", paisa: 400 }
  ], "2026-01");
  assert.equal(series.at(-2).balance, 1900);
  assert.equal(series.at(-1).balance, 2201);
  assert.deepEqual(groups, [["Food", 202]]);
});
