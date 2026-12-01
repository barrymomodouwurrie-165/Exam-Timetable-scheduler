import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createSchool,
  createSchoolScopedApi,
  listSchools,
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

test("school listing and creation use the school API", async () => {
  const school = { _id: "school-123", name: "Example School" };
  const calls = [];

  await withMockFetch(async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return options.method === "POST"
      ? jsonResponse(school, 201)
      : jsonResponse([school]);
  }, async () => {
    assert.deepEqual(await listSchools(), [school]);
    assert.deepEqual(await createSchool(" Example School "), school);
  });

  assert.equal(calls[0].url, "http://localhost:3000/api/schools");
  assert.equal(calls[1].url, "http://localhost:3000/api/schools");
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    name: "Example School",
  });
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
    await assert.rejects(listSchools(), /School not found/);
  });

  assert.throws(() => createSchoolScopedApi(" "), /school ID is required/);
});
