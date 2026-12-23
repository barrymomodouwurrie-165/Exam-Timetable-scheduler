import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import School from "../models/School.js";
import {
  ACCESS_MESSAGES,
  canUseTimetables,
  getAccessState,
} from "../utils/access.js";

const ACCESS_COOKIE = "ets_access";
const REFRESH_COOKIE = "ets_refresh";
const ACCESS_LIFETIME_SECONDS = 15 * 60;
const REFRESH_LIFETIME_SECONDS = 7 * 24 * 60 * 60;
// The refresh cookie is only sent to the auth routes, not with every request.
const REFRESH_COOKIE_PATH = "/api/auth";
const ADMIN_COOKIE = "ets_admin";
const ADMIN_COOKIE_PATH = "/api/admin";
const ADMIN_LIFETIME_SECONDS = 8 * 60 * 60;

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
  const secrets = ["ACCESS_TOKEN", "REFRESH_TOKEN", "ADMIN_TOKEN"].map(getSecret);
  if (new Set(secrets).size !== secrets.length) {
    throw new Error(
      "ACCESS_TOKEN, REFRESH_TOKEN and ADMIN_TOKEN must all be different.",
    );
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

export function requireActiveSubscription(req, res, next) {
  const accessState = getAccessState(req.school);
  if (!canUseTimetables(accessState, req.method)) {
    return res.status(402).json({
      error: ACCESS_MESSAGES[accessState],
      accessState,
    });
  }
  next();
}

function verifyToken(token, secretName) {
  if (!token) return null;
  try {
    return jwt.verify(token, getSecret(secretName), { algorithms: ["HS256"] });
  } catch {
    return null;
  }
}

export function startAdminSession(res, adminId) {
  const token = jwt.sign({ sub: String(adminId) }, getSecret("ADMIN_TOKEN"), {
    algorithm: "HS256",
    expiresIn: ADMIN_LIFETIME_SECONDS,
  });
  res.cookie(ADMIN_COOKIE, token, {
    ...cookieOptions(ADMIN_COOKIE_PATH),
    maxAge: ADMIN_LIFETIME_SECONDS * 1000,
  });
}

export function endAdminSession(_req, res) {
  res.clearCookie(ADMIN_COOKIE, cookieOptions(ADMIN_COOKIE_PATH));
}

export async function requireAdmin(req, res, next) {
  const adminId = verifyToken(readCookie(req, ADMIN_COOKIE), "ADMIN_TOKEN")?.sub;
  const admin = /^[a-f\d]{24}$/i.test(adminId || "")
    ? await Admin.findById(adminId)
    : null;
  if (!admin) {
    endAdminSession(req, res);
    return res.status(401).json({ error: "Please sign in as an admin." });
  }
  req.admin = admin;
  next();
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
