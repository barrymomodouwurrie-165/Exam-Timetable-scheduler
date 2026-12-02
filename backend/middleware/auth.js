import jwt from "jsonwebtoken";
import School from "../models/School.js";

const ACCESS_COOKIE = "ets_access";
const REFRESH_COOKIE = "ets_refresh";
const ACCESS_LIFETIME_SECONDS = 15 * 60;
const REFRESH_LIFETIME_SECONDS = 7 * 24 * 60 * 60;
// The refresh cookie is only sent to the auth routes, not with every request.
const REFRESH_COOKIE_PATH = "/api/auth";

function cookieOptions(path) {
  const sameSite = (process.env.COOKIE_SAME_SITE || "lax").toLowerCase();
  return {
    httpOnly: true,
    sameSite,
    secure: sameSite === "none" || process.env.NODE_ENV === "production",
    path,
  };
}

function getSecret(name) {
  const secret = process.env[name];
  if (!secret || secret.length < 32) {
    throw new Error(`${name} must be set to at least 32 characters.`);
  }
  return secret;
}

export function assertAuthConfigured() {
  getSecret("ACCESS_TOKEN");
  getSecret("REFRESH_TOKEN");
  if (process.env.ACCESS_TOKEN === process.env.REFRESH_TOKEN) {
    throw new Error("ACCESS_TOKEN and REFRESH_TOKEN must be different.");
  }
}

function readCookie(req, cookieName) {
  for (const part of (req.headers.cookie || "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === cookieName) return decodeURIComponent(value.join("="));
  }
  return null;
}

async function findSchoolFromToken(token, secretName) {
  if (!token) return null;
  let schoolId;
  try {
    ({ sub: schoolId } = jwt.verify(token, getSecret(secretName), {
      algorithms: ["HS256"],
    }));
  } catch {
    return null;
  }
  return /^[a-f\d]{24}$/i.test(schoolId || "")
    ? School.findById(schoolId)
    : null;
}

export function startSession(res, schoolId) {
  const sign = (secretName, lifetime) =>
    jwt.sign({ sub: String(schoolId) }, getSecret(secretName), {
      algorithm: "HS256",
      expiresIn: lifetime,
    });

  res.cookie(ACCESS_COOKIE, sign("ACCESS_TOKEN", ACCESS_LIFETIME_SECONDS), {
    ...cookieOptions("/api"),
    maxAge: ACCESS_LIFETIME_SECONDS * 1000,
  });
  res.cookie(REFRESH_COOKIE, sign("REFRESH_TOKEN", REFRESH_LIFETIME_SECONDS), {
    ...cookieOptions(REFRESH_COOKIE_PATH),
    maxAge: REFRESH_LIFETIME_SECONDS * 1000,
  });
}

export function endSession(_req, res) {
  res.clearCookie(ACCESS_COOKIE, cookieOptions("/api"));
  res.clearCookie(REFRESH_COOKIE, cookieOptions(REFRESH_COOKIE_PATH));
}

export async function requireSchool(req, res, next) {
  const school = await findSchoolFromToken(
    readCookie(req, ACCESS_COOKIE),
    "ACCESS_TOKEN",
  );
  if (!school) {
    res.clearCookie(ACCESS_COOKIE, cookieOptions("/api"));
    return res.status(401).json({ error: "Please sign in to continue." });
  }

  req.school = school;
  next();
}

// Issues a fresh access token (and rotates the refresh token) when the
// refresh token is still valid.
export async function refreshSession(req, res) {
  const school = await findSchoolFromToken(
    readCookie(req, REFRESH_COOKIE),
    "REFRESH_TOKEN",
  );
  if (!school) {
    endSession(req, res);
    return null;
  }
  startSession(res, school._id);
  return school;
}

const MAX_FAILED_SIGN_INS = 10;
const FAILED_SIGN_IN_WINDOW_MS = 15 * 60 * 1000;
const failedSignIns = new Map();

function signInKey(req, email) {
  return `${req.ip}|${email}`;
}

export function isSignInBlocked(req, email) {
  const entry = failedSignIns.get(signInKey(req, email));
  if (!entry) return false;
  if (Date.now() - entry.firstFailureAt > FAILED_SIGN_IN_WINDOW_MS) {
    failedSignIns.delete(signInKey(req, email));
    return false;
  }
  return entry.count >= MAX_FAILED_SIGN_INS;
}

export function recordFailedSignIn(req, email) {
  const key = signInKey(req, email);
  const entry = failedSignIns.get(key);
  if (!entry || Date.now() - entry.firstFailureAt > FAILED_SIGN_IN_WINDOW_MS) {
    failedSignIns.set(key, { count: 1, firstFailureAt: Date.now() });
  } else {
    entry.count += 1;
  }
}

export function clearFailedSignIns(req, email) {
  failedSignIns.delete(signInKey(req, email));
}
