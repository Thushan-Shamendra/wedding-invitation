const { test, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const { isValidInvitationImage, MAX_INVITATION_IMAGE_BYTES } = require("../utils/invitationImage");
const Wedding = require("../models/Wedding");
const { updateWeddingDetails } = require("../controllers/weddingController");

function jpegDataUrl(size = 16) {
  const buffer = Buffer.alloc(size);
  buffer.set([0xff, 0xd8, 0xff]);
  buffer.set([0xff, 0xd9], size - 2);
  return `data:image/jpeg;base64,${buffer.toString("base64")}`;
}

function response() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

afterEach(() => mock.restoreAll());

test("existing and new weddings use the bundled photo when no image is set", () => {
  assert.equal(new Wedding().invitationImage, "");
  assert.equal(isValidInvitationImage(""), true);
});

test("accepts a JPEG at the size limit and rejects one byte over", () => {
  assert.equal(isValidInvitationImage(jpegDataUrl(MAX_INVITATION_IMAGE_BYTES)), true);
  assert.equal(isValidInvitationImage(jpegDataUrl(MAX_INVITATION_IMAGE_BYTES + 1)), false);
});

test("rejects invalid types, URLs, SVG, corrupt and non-canonical encodings", () => {
  for (const value of [null, 12, {}, "https://example.com/photo.jpg", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/jpeg;base64,YWJj", jpegDataUrl().slice(0, -1)]) {
    assert.equal(isValidInvitationImage(value), false);
  }
});

test("invalid upload returns 400 before accessing the database", async () => {
  const find = mock.method(Wedding, "findOne", async () => { throw new Error("Unexpected database access"); });
  const res = response();
  await updateWeddingDetails({ body: { invitationImage: "javascript:alert(1)" } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(find.mock.callCount(), 0);
});

test("saves an uploaded photo and preserves unrelated wedding settings", async () => {
  const document = { brideName: "Amanda", invitationImage: "", async save() { return this; } };
  mock.method(Wedding, "findOne", async () => document);
  const photo = jpegDataUrl();
  const res = response();
  await updateWeddingDetails({ body: { invitationImage: photo } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.invitationImage, photo);
  assert.equal(document.brideName, "Amanda");
});

test("partial wording updates keep the photo and reset restores the default", async () => {
  const photo = jpegDataUrl();
  const document = { invitationImage: photo, async save() { return this; } };
  mock.method(Wedding, "findOne", async () => document);
  await updateWeddingDetails({ body: { invitationMessage: "Celebrate with us" } }, response());
  assert.equal(document.invitationImage, photo);
  await updateWeddingDetails({ body: { invitationImage: "" } }, response());
  assert.equal(document.invitationImage, "");
});
