import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createSchoolScopedApi,
  getCurrentSchool,
  registerSchool,
  setAccessDeniedHandler,
  setUnauthorizedHandler,
  signIn,
  signOut,
} from "./client.js";

async function withMockFetch(handler, run) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = handler;
  try {
    await run();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("account requests use the auth API and send the sign-in cookie", async () => {
  const school = { _id: "school-123", name: "Example School", email: "a@b.org" };
  const calls = [];

  await withMockFetch(async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/logout")) return new Response(null, { status: 204 });
    return jsonResponse(school, String(url).endsWith("/register") ? 201 : 200);
  }, async () => {
    assert.deepEqual(
      await registerSchool({
        name: " Example School ",
        email: " a@b.org ",
        password: "Secret-123",
        confirmPassword: "Secret-123",
      }),
      school,
    );
    assert.deepEqual(await signIn({ email: "a@b.org", password: "Secret-123" }), school);
    assert.deepEqual(await getCurrentSchool(), school);
    await signOut();
  });

  assert.deepEqual(
    calls.map(({ url, options }) => [options.method || "GET", url]),
    [
      ["POST", "http://localhost:3000/api/auth/register"],
      ["POST", "http://localhost:3000/api/auth/login"],
      ["GET", "http://localhost:3000/api/auth/me"],
      ["POST", "http://localhost:3000/api/auth/logout"],
    ],
  );
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    name: "Example School",
    email: "a@b.org",
    password: "Secret-123",
    confirmPassword: "Secret-123",
  });
  assert.ok(calls.every(({ options }) => options.credentials === "include"));
});

test("an expired session is reported, but a wrong password is not", async () => {
  let sessionEnded = 0;
  setUnauthorizedHandler(() => {
    sessionEnded += 1;
  });
  const unauthorized = async () => jsonResponse({ error: "Please sign in to continue." }, 401);

  try {
    await withMockFetch(unauthorized, async () => {
      assert.equal(await getCurrentSchool(), null);
      await assert.rejects(signIn({ email: "a@b.org", password: "x" }), /sign in/);
      assert.equal(sessionEnded, 0);

      await assert.rejects(createSchoolScopedApi("school-123").listTimetables());
      assert.equal(sessionEnded, 1);
    });
  } finally {
    setUnauthorizedHandler(null);
  }
});

test("timetable methods remain nested under their school", async () => {
  const calls = [];
  const client = createSchoolScopedApi("school-123");

  await withMockFetch(async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || "GET" });
    return options.method === "DELETE"
      ? new Response(null, { status: 204 })
      : jsonResponse(options.method === "GET" ? [] : { ok: true });
  }, async () => {
    await client.listTimetables();
    await client.getTimetable("timetable-1");
    await client.createTimetable({ selectedGradeId: "g12" });
    await client.updateTimetable("timetable-1", { selectedGradeId: "g11" });
    await client.deleteTimetable("timetable-1");
  });

  assert.deepEqual(
    calls.map(({ url, method }) => [method, url]),
    [
      ["GET", "http://localhost:3000/api/schools/school-123/timetables"],
      [
        "GET",
        "http://localhost:3000/api/schools/school-123/timetables/timetable-1",
      ],
      ["POST", "http://localhost:3000/api/schools/school-123/timetables"],
      [
        "PUT",
        "http://localhost:3000/api/schools/school-123/timetables/timetable-1",
      ],
      [
        "DELETE",
        "http://localhost:3000/api/schools/school-123/timetables/timetable-1",
      ],
    ],
  );
});

test("API errors and missing school IDs are reported", async () => {
  await withMockFetch(async () => jsonResponse({ error: "School not found." }, 404), async () => {
    await assert.rejects(createSchoolScopedApi("school-123").listTimetables(), /School not found/);
  });

  assert.throws(() => createSchoolScopedApi(" "), /school ID is required/);
});

test("an expired access token is refreshed once and the request retried", async () => {
  const calls = [];
  let accessValid = false;

  await withMockFetch(async (url) => {
    const path = String(url).replace("http://localhost:3000/api", "");
    calls.push(path);
    if (path === "/auth/refresh") {
      accessValid = true;
      return jsonResponse({ _id: "school-123", name: "A", email: "a@b.org" });
    }
    return accessValid
      ? jsonResponse([])
      : jsonResponse({ error: "Please sign in to continue." }, 401);
  }, async () => {
    const api = createSchoolScopedApi("school-123");
    assert.deepEqual(
      await Promise.all([api.listTimetables(), api.listTimetables()]),
      [[], []],
    );
  });

  assert.equal(calls.filter((path) => path === "/auth/refresh").length, 1);
  assert.equal(calls.filter((path) => path.endsWith("/timetables")).length, 4);
});

test("a request refused for an inactive account reports the access state", async () => {
  const reports = [];
  setAccessDeniedHandler((report) => reports.push(report));

  try {
    await withMockFetch(
      async () =>
        jsonResponse(
          { error: "Your subscription has ended.", accessState: "expired" },
          402,
        ),
      async () => {
        const api = createSchoolScopedApi("school-123");
        await assert.rejects(
          api.updateTimetable("t-1", {}),
          (error) => error.status === 402 && /subscription has ended/.test(error.message),
        );
      },
    );
  } finally {
    setAccessDeniedHandler(null);
  }

  assert.deepEqual(reports, [
    { accessState: "expired", message: "Your subscription has ended." },
  ]);
});
