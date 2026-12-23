import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

function reader() {
  const handlers = {};
  const entries = new Map();
  const origin = "https://example.invalid";
  let online = true;
  runInNewContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), {
    URL,
    self: { location: { origin }, addEventListener(name, callback) { handlers[name] = callback; } },
    caches: {
      async open() { return { async put(request, response) { entries.set(request.url, response); } }; },
      async match(request) { return entries.get(request.url)?.clone(); },
    },
    async fetch(request) {
      if (!online) throw new Error("offline");
      return new Response("reader", { status: request.url.endsWith("/missing") ? 404 : 200 });
    },
  });
  return {
    entries,
    offline() { online = false; },
    request(path, method = "GET") {
      let response;
      handlers.fetch({
        request: new Request(new URL(path, origin), { method }),
        respondWith(result) { response = result; },
      });
      return response;
    },
  };
}

test("PDF3 previously fetched reader bytes remain available offline", async () => {
  const worker = reader();
  assert.equal(await (await worker.request("/app.js")).text(), "reader");
  worker.offline();
  assert.equal(await (await worker.request("/app.js")).text(), "reader");
  await assert.rejects(worker.request("/unknown"), /offline/);
});

test("PDF3 bypasses writes and never caches failures or other origins", async () => {
  const worker = reader();
  assert.equal(worker.request("/upload", "POST"), undefined);
  assert.equal((await worker.request("/missing")).status, 404);
  await worker.request("https://external.invalid/asset");
  assert.equal(worker.entries.size, 0);
});

// Simulate an update on an origin shared with other apps. The cache store is disposable.
test("PDF3 activation removes only this app's obsolete caches", async () => {
  const handlers = {};
  const source = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  const current = source.match(/^const CACHE = "(.+)";$/m)?.[1];
  assert.ok(current);
  const stores = new Map([
    ["pdf-book-reader-v0", "obsolete responses"],
    [current, "current responses"],
    ["sibling-app-v9", "sibling pages"],
    ["pdf-book-reader-viewer-v2", "similarly named sibling"],
  ]);
  let claimed = false;
  runInNewContext(source, {
    self: {
      addEventListener(name, callback) { handlers[name] = callback; },
      clients: { async claim() { claimed = true; } },
    },
    caches: {
      async keys() { return [...stores.keys()]; },
      async delete(name) { return stores.delete(name); },
    },
  });
  let task;
  handlers.activate({ waitUntil(promise) { task = promise; } });
  assert.ok(task, "activate must wait for its cache work");
  await task;
  assert.deepEqual([...stores.values()], ["current responses", "sibling pages", "similarly named sibling"]);
  assert.ok(claimed, "The updated worker must take over open pages");
});
