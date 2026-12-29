import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import pg from "pg";
import { localUrl, setup } from "../apps/backend/database/local.js";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

const url = "http://127.0.0.1:8799/api/";
const meetup = {
  title: "Reader's club",
  description: "Talk about books",
  location: "Main Library",
  capacity: 2,
  category_id: 1,
  meetup_date: new Date(Date.now() + 86400000).toISOString(),
};
const post = (body, origin = "http://localhost:5173") =>
  fetch(url + "meetups", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const get = async (path) => (await fetch(url + path)).json();

test("Space Three", async (t) => {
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
    await assert.rejects(
      client.query("UPDATE space_three.meetups SET capacity = 6"),
      { code: "23514" },
    );
  } finally {
    await client.end();
  }
  for (const local of [true, false]) {
    await t.test(
      local ? "local create and validation" : "read-only restart",
      async (t) => {
        const args = [
          "dev",
          "--local",
          "--port",
          "8799",
          "--var",
          "DATABASE_URL:" + database,
        ];
        if (local) args.push("--var", "LOCAL_CREATE:true");
        const worker = spawn(
          process.execPath,
          ["node_modules/wrangler/bin/wrangler.js", ...args],
          { stdio: ["ignore", "inherit", "inherit"] },
        );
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
          assert.equal(
            rows.find((row) => row.title === meetup.title).category,
            "Books",
          );
          return;
        }
        assert.equal(rows.length, 6);
        // Verify pagination and exact final page detection.
        const firstPage = await get("meetups?limit=4&offset=0");
        const lastPage = await get("meetups?limit=4&offset=3");

        assert.equal(firstPage.length, 4);
        assert.equal(lastPage.length, 3);

        const paginatedIds = [...firstPage.slice(0, 3), ...lastPage].map(
          (row) => row.id,
        );

        assert.deepEqual(
          paginatedIds,
          rows.map((row) => row.id),
        );
        assert.equal(new Set(paginatedIds).size, rows.length);

        assert.deepEqual(await get("meetups?limit=3&offset=6"), []);

        assert.deepEqual(await get("meetups?limit=3"), rows.slice(0, 3));
        // Reject invalid pagination parameters.
        const invalidPagination = [
          "limit=0",
          "limit=-1",
          "limit=101",
          "limit=2.5",
          "limit=abc",
          "limit=",
          "limit=3&limit=4",
          "limit=3&offset=-1",
          "limit=3&offset=1.5",
          "limit=3&offset=abc",
          "limit=3&offset=",
          "limit=3&offset=0&offset=1",
          "limit=3&offset=9007199254740992",
          "offset=3",
        ];

        for (const params of invalidPagination) {
          const response = await fetch(url + "meetups?" + params);
          assert.equal(response.status, 400, params);

          const body = await response.json();
          assert.equal(typeof body.message, "string", params);
        }

        // Verify valid pagination boundaries.
        assert.deepEqual(
          await get("meetups?limit=1&offset=0"),
          rows.slice(0, 1),
        );

        assert.deepEqual(await get("meetups?limit=100&offset=0"), rows);

        assert.deepEqual(await get("meetups?limit=3&offset=100"), []);
        assert.equal((await post(meetup, "https://example.com")).status, 403);
        for (const patch of [
          { title: " " },
          { capacity: 1 },
          { capacity: 6 },
          { capacity: 2.5 },
          { meetup_date: "bad" },
          { category_id: 999 },
        ]) {
          assert.equal((await post({ ...meetup, ...patch })).status, 400);
        }
        assert.equal((await post(meetup)).status, 201);
        assert.equal((await get("meetups")).length, 7);
        // Verify search and pagination work together.
        const searchResults = await get("meetups?q=e");
        const expectedSearchResults = (await get("meetups")).filter(
          (row) =>
            row.title.toLowerCase().includes("e") ||
            row.description.toLowerCase().includes("e"),
        );

        assert.ok(searchResults.length > 1);
        assert.deepEqual(
          searchResults.map((row) => row.id),
          expectedSearchResults.map((row) => row.id),
        );

        // Retrieve every matching record one page at a time.
        const paginatedSearchIds = [];

        for (let offset = 0; offset < searchResults.length; offset++) {
          const page = await get(`meetups?q=e&limit=1&offset=${offset}`);

          assert.equal(page.length, 1);
          paginatedSearchIds.push(page[0].id);
        }

        // Verify stable ordering with no repeated or skipped IDs.
        assert.deepEqual(
          paginatedSearchIds,
          searchResults.map((row) => row.id),
        );

        assert.equal(new Set(paginatedSearchIds).size, searchResults.length);

        // Verify the end of the filtered results.
        assert.deepEqual(
          await get(`meetups?q=e&limit=1&offset=${searchResults.length}`),
          [],
        );

        // Verify case-insensitive description search with pagination.
        const booksResults = await get("meetups?q=BoOkS&limit=100");
        assert.ok(
          booksResults.some(
            (row) =>
              row.title === meetup.title &&
              row.description === meetup.description,
          ),
        );

        // Verify pagination excludes unrelated records.
        assert.deepEqual(
          await get("meetups?q=nonexistent-meetup-xyz&limit=1"),
          [],
        );
        // Verify pagination with a partial final page.
        const allRows = await get("meetups");
        const partialFirst = await get("meetups?limit=4&offset=0");
        const partialSecond = await get("meetups?limit=4&offset=3");
        const partialLast = await get("meetups?limit=4&offset=6");

        assert.equal(partialFirst.length, 4);
        assert.equal(partialSecond.length, 4);
        assert.equal(partialLast.length, 1);

        const partialIds = [
          ...partialFirst.slice(0, 3),
          ...partialSecond.slice(0, 3),
          ...partialLast,
        ].map((row) => row.id);

        assert.deepEqual(
          partialIds,
          allRows.map((row) => row.id),
        );
        assert.equal(new Set(partialIds).size, allRows.length);
        // Verify stable pagination when meetup timestamps are identical.
        const tieClient = new pg.Client(database);
        await tieClient.connect();

        try {
          await tieClient.query(
            "UPDATE space_three.meetups SET meetup_date = $1",
            [meetup.meetup_date],
          );

          const tiedRows = await get("meetups");
          const expectedIds = allRows
            .map((row) => row.id)
            .sort((a, b) => a - b);

          assert.equal(tiedRows.length, 7);
          assert.equal(new Set(tiedRows.map((row) => row.meetup_date)).size, 1);
          assert.deepEqual(
            tiedRows.map((row) => row.id),
            expectedIds,
          );

          const tiedFirst = await get("meetups?limit=3&offset=0");
          const tiedSecond = await get("meetups?limit=3&offset=3");
          const tiedLast = await get("meetups?limit=3&offset=6");

          assert.equal(tiedFirst.length, 3);
          assert.equal(tiedSecond.length, 3);
          assert.equal(tiedLast.length, 1);

          const tiedIds = [...tiedFirst, ...tiedSecond, ...tiedLast].map(
            (row) => row.id,
          );

          assert.deepEqual(tiedIds, expectedIds);
          assert.equal(new Set(tiedIds).size, 7);
        } finally {
          // Restore original timestamps for subsequent tests.
          try {
            for (const row of allRows) {
              await tieClient.query(
                "UPDATE space_three.meetups SET meetup_date = $1 WHERE id = $2",
                [row.meetup_date, row.id],
              );
            }
          } finally {
            await tieClient.end();
          }
        }
      },
    );
  }
});
