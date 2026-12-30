const { test, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const GalleryPhoto = require("../models/GalleryPhoto");
const Admin = require("../models/Admin");
const galleryRoutes = require("../routes/galleryRoutes");

const photoId = "507f1f77bcf86cd799439011";
function jpeg(size = 16) {
  const bytes = Buffer.alloc(size);
  bytes.set([0xff, 0xd8, 0xff]);
  bytes.set([0xff, 0xd9], size - 2);
  return `data:image/jpeg;base64,${bytes.toString("base64")}`;
}
const validUpload = () => ({ image: jpeg(), thumbnail: jpeg(), caption: "Our day", order: 2, positionX: 25, positionY: 80 });
const document = (values) => ({ ...values, toObject() { const { toObject, ...data } = this; return data; } });

async function withApi(run, count = () => 0) {
  mock.method(GalleryPhoto, "countDocuments", count);
  const app = express();
  app.use("/api/gallery", galleryRoutes);
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  const oldSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "gallery-api-test-secret";
  mock.method(Admin, "findById", () => ({ select: async () => ({ _id: photoId }) }));
  const token = jwt.sign({ id: photoId }, process.env.JWT_SECRET);
  const request = (path = "", method = "GET", body, authorized = true) => fetch(`http://127.0.0.1:${server.address().port}/api/gallery${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(authorized ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  try { await run(request); }
  finally {
    if (oldSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = oldSecret;
    await new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); });
  }
}

afterEach(() => mock.restoreAll());

test("only one upload can take the last gallery slot", async () => {
  let count = 19;
  mock.method(GalleryPhoto, "create", async (values) => {
    await new Promise(resolve => setTimeout(resolve, 25));
    count++;
    return document(values);
  });
  await withApi(async request => {
    const results = await Promise.all([1, 2].map(() => request("", "POST", validUpload())));
    assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
    assert.equal(count, 20);
  }, () => count);
});

test("gallery writes require admin authentication before parsing uploads or changing data", async () => {
  const create = mock.method(GalleryPhoto, "create", async () => assert.fail("Unauthorized write"));
  await withApi(async (request) => {
    for (const [path, method, body] of [["", "POST", validUpload()], [`/${photoId}`, "PUT", { order: 0 }], [`/${photoId}`, "DELETE", undefined]]) {
      assert.equal((await request(path, method, body, false)).status, 401);
    }
    assert.equal((await request("", "POST", { image: "x".repeat(1_100_000) }, false)).status, 401);
  });
  assert.equal(create.mock.callCount(), 0);
});

test("uploaded photos persist; public lists omit image bytes and respect display order", async () => {
  const stored = [];
  mock.method(GalleryPhoto, "create", async (data) => { const photo = document({ ...data, _id: photoId }); stored.push(photo); return photo; });
  mock.method(GalleryPhoto, "find", () => ({ sort: (order) => {
    assert.deepEqual(order, { order: 1, _id: 1 });
    return Promise.resolve(stored);
  } }));
  await withApi(async (request) => {
    const upload = await request("", "POST", { ...validUpload(), unrelatedSetting: "ignored" });
    assert.equal(upload.status, 201);
    const added = (await upload.json()).data;
    assert.equal(added.image, undefined);
    assert.equal(added.thumbnail, undefined);
    assert.equal(stored[0].image, jpeg());
    assert.equal(stored[0].unrelatedSetting, undefined);
    const list = await request("", "GET", undefined, false);
    assert.equal(list.status, 200);
    assert.deepEqual((await list.json()).data, [added]);
  });
});

test("invalid files, captions, and positions are rejected before database writes", async () => {
  const create = mock.method(GalleryPhoto, "create", async () => assert.fail("Invalid upload saved"));
  await withApi(async (request) => {
    for (const changes of [
      { image: "" }, { image: "https://example.com/pic.jpg" }, { image: "data:image/svg+xml;base64,PHN2Zz4=" },
      { image: jpeg(512 * 1024 + 1) }, { thumbnail: jpeg(48 * 1024 + 1) }, { thumbnail: null },
      { order: -1 }, { order: 1.5 }, { order: "3" }, { positionX: 101 }, { positionY: null },
      { caption: "x".repeat(201) }, { caption: {} },
    ]) {
      const result = await request("", "POST", { ...validUpload(), ...changes });
      assert.equal(result.status, 400, JSON.stringify(changes).slice(0, 100));
    }
    assert.equal((await request("", "POST", { image: "x".repeat(1_100_000) })).status, 400);
  });
  assert.equal(create.mock.callCount(), 0);
});

test("admin can change caption, order, and crop without replacing image data", async () => {
  mock.method(GalleryPhoto, "findByIdAndUpdate", async (id, update, options) => {
    assert.equal(id, photoId);
    assert.deepEqual(update, { $set: { caption: "First dance", order: 0, positionX: 0, positionY: 100 } });
    assert.equal(options.runValidators, true);
    return document({ _id: id, ...update.$set });
  });
  await withApi(async (request) => {
    const response = await request(`/${photoId}`, "PUT", { caption: " First dance ", order: 0, positionX: 0, positionY: 100, image: "ignored" });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.order, 0);
  });
});

test("public image endpoints return JPEG bytes, choosing thumbnails separately", async () => {
  const selections = [];
  mock.method(GalleryPhoto, "findById", () => ({ select: async (field) => {
    selections.push(field);
    return { image: jpeg(32), thumbnail: jpeg(16) };
  } }));
  await withApi(async (request) => {
    for (const [suffix, length] of [["", 32], ["?size=thumbnail", 16]]) {
      const response = await request(`/${photoId}/image${suffix}`, "GET", undefined, false);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type"), /image\/jpeg/);
      assert.equal((await response.arrayBuffer()).byteLength, length);
    }
  });
  assert.deepEqual(selections, ["+image", "+thumbnail"]);
});

test("admin can remove photos, and missing or malformed IDs return useful errors", async () => {
  let removed = false;
  mock.method(GalleryPhoto, "findByIdAndDelete", async () => { if (removed) return null; removed = true; return document({ _id: photoId }); });
  mock.method(GalleryPhoto, "findById", () => ({ select: async () => null }));
  await withApi(async (request) => {
    assert.equal((await request(`/${photoId}`, "DELETE")).status, 200);
    assert.equal((await request(`/${photoId}`, "DELETE")).status, 404);
    assert.equal((await request(`/${photoId}/image`, "GET", undefined, false)).status, 404);
    assert.equal((await request("/not-an-id", "DELETE")).status, 400);
  });
});
