const API_BASE_URL = (
  import.meta.env?.VITE_API_URL || "http://localhost:3000/api"
).replace(/\/+$/, "");

async function request(path, { method = "GET", body } = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new Error(
      `Could not connect to the API at ${API_BASE_URL}. Check that the backend is running.`,
      { cause: error },
    );
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  let payload;
  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else if (response.ok) {
    throw new Error("The API returned an unexpected non-JSON response.");
  }

  if (!response.ok) {
    throw new Error(payload?.error || `API request failed (${response.status}).`);
  }

  return payload;
}

function requireSchool(school) {
  if (
    !school ||
    typeof school !== "object" ||
    typeof school._id !== "string" ||
    typeof school.name !== "string"
  ) {
    throw new Error("The API returned an invalid school record.");
  }
  return school;
}

function requireSchoolId(schoolId) {
  if (typeof schoolId !== "string" || !schoolId.trim()) {
    throw new TypeError("A school ID is required for timetable requests.");
  }
  return encodeURIComponent(schoolId);
}

function requireTimetableId(timetableId) {
  if (typeof timetableId !== "string" || !timetableId.trim()) {
    throw new TypeError("A timetable ID is required.");
  }
  return encodeURIComponent(timetableId);
}

export async function listSchools() {
  const schools = await request("/schools");
  if (!Array.isArray(schools)) {
    throw new Error("The API returned an invalid school list.");
  }
  return schools.map(requireSchool);
}

export async function createSchool(name) {
  if (typeof name !== "string" || !name.trim()) {
    throw new TypeError("A school name is required.");
  }
  return requireSchool(
    await request("/schools", {
      method: "POST",
      body: { name: name.trim() },
    }),
  );
}

export function createSchoolScopedApi(schoolId) {
  const basePath = `/schools/${requireSchoolId(schoolId)}/timetables`;

  return {
    listTimetables: () => request(basePath),
    getTimetable: (timetableId) =>
      request(`${basePath}/${requireTimetableId(timetableId)}`),
    createTimetable: (timetable) =>
      request(basePath, { method: "POST", body: timetable }),
    updateTimetable: (timetableId, timetable) =>
      request(`${basePath}/${requireTimetableId(timetableId)}`, {
        method: "PUT",
        body: timetable,
      }),
    deleteTimetable: (timetableId) =>
      request(`${basePath}/${requireTimetableId(timetableId)}`, {
        method: "DELETE",
      }),
  };
}
