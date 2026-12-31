import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/index.js";
import { Storage } from "../server/storage.js";
import { quoteForDate } from "../shared/schema.js";
const pass = "correct horse battery staple";
async function fixture(
  t: { after: (f: () => void | Promise<void>) => void },
  path = ":memory:",
) {
  const store = new Storage(path),
    server = createApp(store, false).listen(0, "127.0.0.1");
  await once(server, "listening");
  const base =
    "http://127.0.0.1:" + (server.address() as { port: number }).port + "/api";
  t.after(async () => {
    await new Promise<void>((r) => server.close(() => r()));
    store.close();
  });
  const request = async (
    url: string,
    method = "GET",
    body?: unknown,
    cookie = "",
    extra: Record<string, string> = {},
  ) => {
    const res = await fetch(base + url, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(cookie ? { Cookie: cookie } : {}),
        ...extra,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: res.status,
      data: await res.json(),
      cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "",
      headers: res.headers,
    };
  };
  const register = async (username: string) => {
    const a = await request("/auth/register", "POST", {
      username,
      password: pass,
    });
    assert.equal(a.status, 201);
    return a.cookie;
  };
  return { request, register, store };
}
test("quotes deterministic by calendar date", () => {
  assert.equal(quoteForDate("2026-12-31").id, quoteForDate("2026-12-31").id);
  assert.notEqual(quoteForDate("2026-12-31").id, quoteForDate("2027-01-01").id);
});
test("private endpoints require authenticated session", async (t) => {
  const { request } = await fixture(t);
  assert.equal((await request("/dashboard")).status, 401);
  assert.equal(
    (await request("/goals", "POST", { date: "2026-12-31", text: "test" }))
      .status,
    401,
  );
});
test("register, duplicate rejection, logout and login", async (t) => {
  const { request } = await fixture(t);
  let a = await request("/auth/register", "POST", {
    username: "Alice",
    password: pass,
  });
  assert.equal(a.status, 201);
  assert.equal(a.data.user.username, "alice");
  assert.ok(a.headers.get("set-cookie")?.includes("HttpOnly"));
  assert.ok(a.headers.get("set-cookie")?.includes("SameSite=Strict"));
  assert.equal(
    (
      await request("/auth/register", "POST", {
        username: "alice",
        password: pass,
      })
    ).status,
    409,
  );
  assert.equal(
    (await request("/auth/logout", "POST", {}, a.cookie)).status,
    200,
  );
  assert.equal(
    (await request("/dashboard", "GET", undefined, a.cookie)).status,
    401,
  );
  assert.equal(
    (
      await request("/auth/login", "POST", {
        username: "alice",
        password: "bad password value",
      })
    ).status,
    401,
  );
  const b = await request("/auth/login", "POST", {
    username: "alice",
    password: pass,
  });
  assert.equal(b.status, 200);
  assert.notEqual(a.cookie, b.cookie);
});
test("goals create edit toggle delete; separate users cannot read or modify", async (t) => {
  const { request, register } = await fixture(t),
    a = await register("alice"),
    b = await register("bob");
  const goal = await request(
    "/goals",
    "POST",
    { date: "2026-12-31", text: "Read" },
    a,
  );
  assert.equal(goal.status, 201);
  const id = goal.data.id;
  assert.equal(
    (await request("/dashboard", "GET", undefined, b)).data.goals.length,
    0,
  );
  assert.equal(
    (await request("/goals/" + id, "PATCH", { completed: true }, b)).status,
    404,
  );
  assert.equal(
    (await request("/goals/" + id, "DELETE", undefined, b)).status,
    404,
  );
  const updated = await request(
    "/goals/" + id,
    "PATCH",
    { text: "Read a page", completed: true },
    a,
  );
  assert.equal(updated.data.text, "Read a page");
  assert.equal(updated.data.completed, true);
  assert.equal(
    (await request("/goals/" + id, "DELETE", undefined, a)).status,
    200,
  );
  assert.equal(
    (await request("/dashboard", "GET", undefined, a)).data.goals.length,
    0,
  );
});
test("invalid dates, arbitrary owner fields, empty text rejected", async (t) => {
  const { request, register } = await fixture(t),
    a = await register("alice");
  for (const body of [
    { date: "2026-02-30", text: "test" },
    { date: "2026-12-31", text: "  " },
    { date: "2026-12-31", text: "test", userId: "other" },
  ])
    assert.equal((await request("/goals", "POST", body, a)).status, 400);
  assert.equal(
    (await request("/goals/NaN", "PATCH", { completed: true }, a)).status,
    400,
  );
});
test("journal upsert scoped to owner and delete", async (t) => {
  const { request, register } = await fixture(t),
    a = await register("alice"),
    b = await register("bob");
  assert.equal(
    (
      await request(
        "/journal/2026-12-31",
        "PUT",
        { mood: 9, text: "invalid" },
        a,
      )
    ).status,
    400,
  );
  await request("/journal/2026-12-31", "PUT", { mood: 3, text: "private" }, a);
  await request("/journal/2026-12-31", "PUT", { mood: 4, text: "updated" }, a);
  assert.equal(
    (await request("/dashboard", "GET", undefined, a)).data.journal[0].text,
    "updated",
  );
  assert.equal(
    (await request("/dashboard", "GET", undefined, b)).data.journal.length,
    0,
  );
  await request("/journal/2026-12-31", "DELETE", undefined, b);
  assert.equal(
    (await request("/dashboard", "GET", undefined, a)).data.journal.length,
    1,
  );
  await request("/journal/2026-12-31", "DELETE", undefined, a);
  assert.equal(
    (await request("/dashboard", "GET", undefined, a)).data.journal.length,
    0,
  );
});
test("favorites and preferences are isolated, idempotent and validated", async (t) => {
  const { request, register } = await fixture(t),
    a = await register("alice"),
    b = await register("bob");
  await request("/favorites/1", "PUT", { saved: true }, a);
  await request("/favorites/1", "PUT", { saved: true }, a);
  await request("/preferences", "PUT", { reminderTime: "09:00" }, a);
  assert.deepEqual(
    (await request("/dashboard", "GET", undefined, a)).data.favorites,
    [1],
  );
  assert.deepEqual(
    (await request("/dashboard", "GET", undefined, b)).data.favorites,
    [],
  );
  assert.equal(
    (await request("/dashboard", "GET", undefined, b)).data.preferences
      .reminderTime,
    null,
  );
  assert.equal(
    (await request("/preferences", "PUT", { reminderTime: "99:00" }, a)).status,
    400,
  );
  assert.equal(
    (await request("/favorites/999", "PUT", { saved: true }, a)).status,
    404,
  );
});
test("cross-site mutations rejected and private responses not cached", async (t) => {
  const { request, register } = await fixture(t),
    a = await register("alice");
  assert.equal(
    (
      await request("/goals", "POST", { date: "2026-12-31", text: "test" }, a, {
        Origin: "https://evil.example",
      })
    ).status,
    403,
  );
  assert.equal(
    (await request("/dashboard", "GET", undefined, a)).headers.get(
      "cache-control",
    ),
    "no-store",
  );
});
test("account export and deletion with password", async (t) => {
  const { request, register } = await fixture(t),
    a = await register("alice");
  await request("/goals", "POST", { date: "2026-12-31", text: "My goal" }, a);
  assert.equal(
    (await request("/export", "GET", undefined, a)).data.goals.length,
    1,
  );
  assert.equal(
    (
      await request(
        "/account",
        "DELETE",
        { password: "wrong password value" },
        a,
      )
    ).status,
    403,
  );
  assert.equal(
    (await request("/account", "DELETE", { password: pass }, a)).status,
    200,
  );
  assert.equal((await request("/dashboard", "GET", undefined, a)).status, 401);
  const b = await register("alice");
  assert.equal(
    (await request("/dashboard", "GET", undefined, b)).data.goals.length,
    0,
  );
});
test("records and sessions survive database close and reopen", () => {
  const dir = mkdtempSync(join(tmpdir(), "motivame-"));
  try {
    const file = join(dir, "test.sqlite");
    let db = new Storage(file);
    const u = db.register("alice", pass)!;
    const token = db.createSession(u.id);
    db.addGoal(u.id, "2026-12-31", "Persistent");
    db.close();
    db = new Storage(file);
    assert.equal(db.session(token)?.id, u.id);
    assert.equal(db.dashboard(u.id).goals[0].text, "Persistent");
    db.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("authentication attempts rate limited", async (t) => {
  const { request } = await fixture(t);
  for (let i = 0; i < 12; i++)
    assert.equal(
      (
        await request("/auth/login", "POST", {
          username: "alice",
          password: pass,
        })
      ).status,
      401,
    );
  assert.equal(
    (
      await request("/auth/login", "POST", {
        username: "alice",
        password: pass,
      })
    ).status,
    429,
  );
});
