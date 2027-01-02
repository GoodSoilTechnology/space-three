import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import pg from "pg";
import { localUrl, setup } from "../apps/backend/database/local.js";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

const url = "http://127.0.0.1:8799/api/";
const meetup = {
  title: "Reader's club", description: "Talk about books", location: "Main Library",
  capacity: 2, category_id: 1, meetup_date: new Date(Date.now() + 86400000).toISOString()
};
const post = (body, origin = "http://localhost:5173") => fetch(url + "meetups", {
  method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(body)
});
const get = async path => (await fetch(url + path)).json();

const put = (id, body, origin = "http://localhost:5173") =>
  fetch(url + "meetups/" + id, {
    method: "PUT",
    headers: {
      origin,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

const updatedMeetup = {
  ...meetup,
  title: "Updated Reader's Club",
  description: "An updated discussion about books.",
  capacity: 4,
  category_id: 2
};

test("Space Three", async t => {
  const admin = new pg.Client(localUrl);
  await admin.connect();
  const name = "test_space_three_" + process.pid;
  const database = new URL("/" + name, localUrl).href;
  await admin.query("CREATE DATABASE " + name);
  t.after(async () => {
    await admin.query("DROP DATABASE " + name);
    await admin.end();
  });
  const client = new pg.Client(database);
  await client.connect();
  try {
    setup(name);
    setup(name); // A second deploy must not duplicate seed rows.
    await assert.rejects(client.query("UPDATE space_three.meetups SET capacity = 6"), {code: "23514"});
  } finally {
    await client.end();
  }

  let createdId;

  for (const local of [true, false]) {
    await t.test(local ? "local create and validation" : "read-only restart", async t => {
      const args = ["dev", "--local", "--port", "8799", "--var", "DATABASE_URL:" + database];
      if (local) args.push("--var", "LOCAL_CREATE:true");
      const worker = spawn(process.execPath, ["node_modules/wrangler/bin/wrangler.js", ...args], { stdio: ["ignore", "inherit", "inherit"] });
      t.after(async () => {
        if (worker.exitCode === null) {
          worker.kill();
          await once(worker, "exit");
        }
      });
      for (let i = 0; i < 80; i++) {
        if (worker.exitCode !== null) throw Error("Worker exited");
        if (await fetch(url + "health").catch(() => false)) break;
        await delay(150);
      }
      assert.deepEqual(await get("health"), { ok: true, canCreate: local });
      assert.equal((await get("categories")).length, 6);
      const rows = await get("meetups");
      if (!local) {
  assert.equal((await post(meetup)).status, 403);

  // Verify the edited meetup persisted after restart.
  const persisted = rows.find(row => row.id === createdId);

  assert.ok(persisted);
  assert.equal(persisted.title, updatedMeetup.title);
  assert.equal(persisted.description, updatedMeetup.description);
  assert.equal(persisted.capacity, 4);
  assert.equal(persisted.category, "Technology");
  assert.equal(persisted.meetup_date, meetup.meetup_date);

  // Public editing must be blocked.
  const blocked = await put(createdId, {
    ...updatedMeetup,
    title: "Unauthorized update"
  });

  assert.equal(blocked.status, 403);

  // Verify the rejected request did not change the record.
  const after = (await get("meetups"))
    .find(row => row.id === createdId);

  assert.deepEqual(after, persisted);

  return;
}
      assert.equal(rows.length, 6);
      assert.equal((await post(meetup, "https://example.com")).status, 403);
      for (const patch of [{title:" "}, {capacity:1}, {capacity:6}, {capacity:2.5},
        {meetup_date:"bad"}, {category_id:999}]) {
        assert.equal((await post({...meetup, ...patch})).status, 400);
      }
      // Create a meetup to use for editing tests.
const createdResponse = await post(meetup);
assert.equal(createdResponse.status, 201);

const created = await createdResponse.json();
createdId = created.id;

assert.equal((await get("meetups")).length, 7);

// CCL-102: Reject malformed meetup IDs.
assert.equal((await put("abc", updatedMeetup)).status, 400);
assert.equal((await put(0, updatedMeetup)).status, 400);

// Reject missing meetup records.
assert.equal((await put(999999, updatedMeetup)).status, 404);

// Reject unauthorized origins.
assert.equal(
  (await put(createdId, updatedMeetup, "https://example.com")).status,
  403
);

// Validate edited meetup fields.
for (const patch of [
  { title: "" },
  { description: "" },
  { location: "" },
  { capacity: 1 },
  { capacity: 6 },
  { capacity: 2.5 },
  { category_id: 999 },
  { category_id: "abc" },
  { meetup_date: "bad" },
  { meetup_date: new Date(Date.now() - 86400000).toISOString() }
]) {
  const response = await put(createdId, {
    ...updatedMeetup,
    ...patch
  });

  assert.equal(response.status, 400);
}

// Verify rejected updates left the original record unchanged.
const unchanged = (await get("meetups"))
  .find(row => row.id === createdId);

assert.equal(unchanged.title, meetup.title);
assert.equal(unchanged.capacity, meetup.capacity);

// Successfully update the meetup.
const updateResponse = await put(createdId, updatedMeetup);

assert.equal(updateResponse.status, 200);

const updated = await updateResponse.json();

assert.equal(updated.id, createdId);
assert.equal(updated.created_at, created.created_at);

for (const [field, value] of Object.entries(updatedMeetup)) {
  assert.equal(updated[field], value);
}

// Editing should not create a duplicate record.
const updatedRows = await get("meetups");

assert.equal(updatedRows.length, 7);

const saved = updatedRows.find(row => row.id === createdId);

assert.equal(saved.title, updatedMeetup.title);
assert.equal(saved.capacity, 4);
assert.equal(saved.category, "Technology");
    });
  }
});
