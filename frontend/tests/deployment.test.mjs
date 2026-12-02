import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { getInvitationUrl } from "../utils/invitation.ts";

const originalEnv = { ...process.env };
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
let configVersion = 0;

afterEach(() => {
  for (const name of ["NODE_ENV", "NEXT_PUBLIC_API_URL", "NEXT_PUBLIC_APP_URL"]) {
    if (originalEnv[name] === undefined) delete process.env[name];
    else process.env[name] = originalEnv[name];
  }
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else delete globalThis.window;
});

async function loadConfig() {
  return (await import(`../next.config.ts?test=${++configVersion}`)).default;
}

test("production without Vercel URL settings connects to the public deployed backend", async () => {
  process.env.NODE_ENV = "production";
  delete process.env.NEXT_PUBLIC_API_URL;
  delete process.env.NEXT_PUBLIC_APP_URL;

  const { env } = await loadConfig();
  assert.equal(env.NEXT_PUBLIC_API_URL, "https://wedding-invitation-delta-self.vercel.app/api");
  assert.equal(env.NEXT_PUBLIC_APP_URL, "https://wedding-invitation-dto2.vercel.app");
});

test("explicit deployment URLs are respected and normalized", async () => {
  process.env.NODE_ENV = "production";
  process.env.NEXT_PUBLIC_API_URL = " https://api.example.com/api/// ";
  process.env.NEXT_PUBLIC_APP_URL = " https://wedding.example.com/ ";

  const { env } = await loadConfig();
  assert.equal(env.NEXT_PUBLIC_API_URL, "https://api.example.com/api");
  assert.equal(env.NEXT_PUBLIC_APP_URL, "https://wedding.example.com");
});

test("local development keeps using the local backend", async () => {
  process.env.NODE_ENV = "development";
  delete process.env.NEXT_PUBLIC_API_URL;
  delete process.env.NEXT_PUBLIC_APP_URL;

  const { env } = await loadConfig();
  assert.equal(env.NEXT_PUBLIC_API_URL, "http://localhost:5000/api");
  assert.equal(env.NEXT_PUBLIC_APP_URL, "http://localhost:3000");
});

test("shared guest links use the frontend origin even with a stale backend app URL", () => {
  process.env.NEXT_PUBLIC_APP_URL = "https://wedding-invitation-delta-self.vercel.app";
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { location: { origin: "https://wedding-invitation-dto2.vercel.app" } },
  });

  assert.equal(
    getInvitationUrl(" guest/token "),
    "https://wedding-invitation-dto2.vercel.app/?token=guest%2Ftoken",
  );
});

test("server-generated guest links use the configured frontend URL", () => {
  delete globalThis.window;
  process.env.NEXT_PUBLIC_APP_URL = "https://wedding.example.com/";

  assert.equal(getInvitationUrl("guest"), "https://wedding.example.com/?token=guest");
});
