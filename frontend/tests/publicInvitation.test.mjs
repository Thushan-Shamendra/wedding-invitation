import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const API_URL = "https://wedding-invitation-delta-self.vercel.app/api";

function createServices(token) {
  const requests = [];
  const modules = new Map();
  const wedding = { weddingTitle: "Our Wedding", websiteStatus: "published" };
  const location = { pathname: "/", href: "https://wedding-invitation-dto2.vercel.app/" };
  const auth = {
    getToken() { assert.fail("Viewing the public invitation must not read the admin token"); },
    clearAuth() { assert.fail("Viewing the public invitation must not change the admin session"); },
  };

  function loadService(name) {
    if (name === "./authService") return { authService: auth };
    if (modules.has(name)) return modules.get(name);

    const exports = {};
    modules.set(name, exports);
    const source = readFileSync(new URL(`../services/${name.slice(2)}.ts`, import.meta.url), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    });
    runInNewContext(outputText, {
      exports,
      require: loadService,
      process: { env: { NEXT_PUBLIC_API_URL: API_URL } },
      window: { location },
      localStorage: { getItem: () => token },
      sessionStorage: { getItem: () => token },
      fetch: async (url, options) => {
        requests.push({ url, options });
        return new Response(JSON.stringify({ success: true, data: url.endsWith("/wedding") ? wedding : [] }));
      },
    });
    return exports;
  }

  return {
    weddingService: loadService("./weddingService").weddingService,
    scheduleService: loadService("./scheduleService").scheduleService,
    galleryService: loadService("./galleryService").galleryService,
    requests,
    wedding,
    location,
  };
}

for (const [session, token] of [["without admin login", null], ["with admin login", "admin-token"], ["with an expired admin login", "expired-token"]]) {
  test(`public invitation, schedule, and gallery load ${session}`, async () => {
    const services = createServices(token);
    const wedding = await services.weddingService.getWeddingDetails();
    const events = await services.scheduleService.getScheduleEvents();
    const photos = await services.galleryService.getPhotos();

    assert.deepEqual(wedding, services.wedding);
    assert.equal(events.length, 0);
    assert.equal(photos.length, 0);
    assert.deepEqual(services.requests.map(({ url }) => url), [`${API_URL}/wedding`, `${API_URL}/schedule`, `${API_URL}/gallery`]);
    for (const { options } of services.requests) assert.equal(options.headers.Authorization, undefined);
    assert.equal(services.location.href, "https://wedding-invitation-dto2.vercel.app/");
  });
}
