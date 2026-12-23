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

      // CCL-105: Category filtering
const filtered = await fetch(url + "meetups?category_id=1");

assert.equal(filtered.status, 200);
assert.deepEqual(
  await filtered.json(),
  rows.filter(row => row.category_id === 1)
);

// Invalid category ID
const invalid = await fetch(url + "meetups?category_id=abc");

assert.equal(invalid.status, 400);

// Valid category ID with no matching meetups
const empty = await fetch(url + "meetups?category_id=999999");

assert.equal(empty.status, 200);
assert.deepEqual(await empty.json(), []);

// Removing the filter restores all meetups
assert.deepEqual(await get("meetups"), rows);

      if (!local) {
        assert.equal((await post(meetup)).status, 403);
        assert.equal(rows.find(row => row.title === meetup.title).category, "Books");
        return;
      }
      assert.equal(rows.length, 6);
      assert.equal((await post(meetup, "https://example.com")).status, 403);
      for (const patch of [{title:" "}, {capacity:1}, {capacity:6}, {capacity:2.5},
        {meetup_date:"bad"}, {category_id:999}]) {
        assert.equal((await post({...meetup, ...patch})).status, 400);
      }
      assert.equal((await post(meetup)).status, 201);
      assert.equal((await get("meetups")).length, 7);
    });
  }
});
