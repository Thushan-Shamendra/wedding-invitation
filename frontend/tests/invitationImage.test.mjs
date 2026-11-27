import { test, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  DEFAULT_INVITATION_IMAGE,
  getInvitationImageSource,
  loadInvitationImageFile,
  prepareInvitationImage,
} from "../utils/invitationImage.ts";

afterEach(() => {
  mock.restoreAll();
});

test("missing, empty, and older wedding settings use the supplied default photo", () => {
  for (const value of [undefined, null, "", "  "]) assert.equal(getInvitationImageSource(value), DEFAULT_INVITATION_IMAGE);
});

test("the default photo download preserves the supplied PNG exactly", async () => {
  const bytes = await readFile(new URL("../public/wedding/default-invitation.png", import.meta.url));
  mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, DEFAULT_INVITATION_IMAGE);
    return new Response(bytes, { headers: { "Content-Type": "image/png" } });
  });
  const file = await loadInvitationImageFile();
  assert.equal(file.name, "wedding-invitation.png");
  assert.equal(file.type, "image/png");
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), bytes);
});

test("saved custom photos can be downloaded with the correct filename", async () => {
  const url = "data:image/jpeg;base64,/9j/AAH/2Q==";
  const file = await loadInvitationImageFile(url);
  assert.equal(file.type, "image/jpeg");
  assert.equal(file.name, "wedding-invitation.jpg");
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), Buffer.from("/9j/AAH/2Q==", "base64"));
});

test("failed image requests and non-image responses fail visibly", async () => {
  mock.method(globalThis, "fetch", async () => new Response("Missing", { status: 404 }));
  await assert.rejects(loadInvitationImageFile(), /could not be loaded/);
  mock.restoreAll();
  mock.method(globalThis, "fetch", async () => new Response("<svg/>", { headers: { "Content-Type": "image/svg+xml" } }));
  await assert.rejects(loadInvitationImageFile(), /could not be opened/);
});

test("closing the dialog aborts photo preparation", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(loadInvitationImageFile("data:image/jpeg;base64,/9j/AAH/2Q==", controller.signal), { name: "AbortError" });
});

test("image uploads reject unsupported formats before opening them", async () => {
  await assert.rejects(prepareInvitationImage(new File(["<svg/>"], "image.svg", { type: "image/svg+xml" })), /Choose a JPG, PNG, or WebP/);
});
