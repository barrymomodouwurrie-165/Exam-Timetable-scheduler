const API_BASE_URL = (
  import.meta.env?.VITE_API_URL || "http://localhost:3000/api"
).replace(/\/+$/, "");

let unauthorizedHandler = null;


export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

let accessDeniedHandler = null;

export function setAccessDeniedHandler(handler) {
  accessDeniedHandler = handler;
}

let refreshInFlight = null;


function refreshAccessToken() {
  refreshInFlight ??= fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

async function request(
  path,
  {
    method = "GET",
    body,
    reportUnauthorized = true,
    refreshOnUnauthorized = true,
  } = {},
) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
    
      credentials: "include",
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

  if (
    response.status === 401 &&
    refreshOnUnauthorized &&
    (await refreshAccessToken())
  ) {
    return request(path, {
      method,
      body,
      reportUnauthorized,
      refreshOnUnauthorized: false,
    });
  }

  if (!response.ok) {
    if (response.status === 401 && reportUnauthorized) {
      unauthorizedHandler?.();
    }
    if (response.status === 402 && payload?.accessState) {
      accessDeniedHandler?.({
        accessState: payload.accessState,
        message: payload.error || "",
      });
    }
    const error = new Error(
      payload?.error || `API request failed (${response.status}).`,
    );
    error.status = response.status;
    throw error;
  }

  return payload;
}

export function apiRequest(path, { method, body } = {}) {
  return request(path, {
    method,
    body,
    reportUnauthorized: false,
    refreshOnUnauthorized: false,
  });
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

export async function registerSchool({ name, email, password, confirmPassword }) {
  return requireSchool(
    await request("/auth/register", {
      method: "POST",
      body: { name: name.trim(), email: email.trim(), password, confirmPassword },
      reportUnauthorized: false,
      refreshOnUnauthorized: false,
    }),
  );
}

export async function signIn({ email, password }) {
  return requireSchool(
    await request("/auth/login", {
      method: "POST",
      body: { email: email.trim(), password },
      reportUnauthorized: false,
      refreshOnUnauthorized: false,
    }),
  );
}

export async function signOut() {
  await request("/auth/logout", {
    method: "POST",
    reportUnauthorized: false,
    refreshOnUnauthorized: false,
  });
}


export async function getCurrentSchool() {
  try {
    return requireSchool(
      await request("/auth/me", { reportUnauthorized: false }),
    );
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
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
