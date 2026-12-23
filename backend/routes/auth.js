import { Router } from "express";
import School from "../models/School.js";
import {
  clearFailedSignIns,
  endSession,
  isSignInBlocked,
  recordFailedSignIn,
  refreshSession,
  requireSchool,
  startSession,
} from "../middleware/auth.js";
import {
  getPasswordProblem,
  hashPassword,
  verifyPassword,
} from "../utils/passwords.js";
import { ACCESS_MESSAGES, getAccessState } from "../utils/access.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const unusedPasswordHash = await hashPassword("unused-Password-1!");

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function readBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw badRequest("The request body must be a JSON object.");
  }
  return body;
}

function readEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !emailPattern.test(email)) {
    throw badRequest("Enter a valid school email address.");
  }
  return email;
}

function publicSchool(school) {
  const accessState = getAccessState(school);
  return {
    _id: String(school._id),
    name: school.name,
    email: school.email,
    accessState,
    accessMessage: ACCESS_MESSAGES[accessState] || "",
    subscriptionEndsAt: school.subscriptionEndsAt || null,
  };
}

router.post("/register", async (req, res) => {
  const body = readBody(req.body);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120) {
    throw badRequest("Enter the school name (up to 120 characters).");
  }
  const email = readEmail(body.email);
  const passwordProblem = getPasswordProblem(body.password);
  if (passwordProblem) throw badRequest(passwordProblem);
  if (body.password !== body.confirmPassword) {
    throw badRequest("Passwords do not match.");
  }

  let school;
  try {
    school = await School.create({
      name,
      email,
      passwordHash: await hashPassword(body.password),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ error: "An account with this email already exists. Sign in instead." });
    }
    throw error;
  }

  startSession(res, school._id);
  res.status(201).json(publicSchool(school));
});

router.post("/login", async (req, res) => {
  const body = readBody(req.body);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (isSignInBlocked(req, email)) {
    return res.status(429).json({
      error: "Too many failed sign-in attempts. Wait 15 minutes and try again.",
    });
  }

  const school = email
    ? await School.findOne({ email }).select("+passwordHash")
    : null;
  const passwordMatches = await verifyPassword(
    password,
    school?.passwordHash || unusedPasswordHash,
  );

  if (!school || !passwordMatches) {
    recordFailedSignIn(req, email);
    return res.status(401).json({ error: "Incorrect email or password." });
  }

  clearFailedSignIns(req, email);
  startSession(res, school._id);
  res.json(publicSchool(school));
});

router.post("/logout", async (req, res) => {
  endSession(req, res);
  res.status(204).end();
});

router.post("/refresh", async (req, res) => {
  const school = await refreshSession(req, res);
  if (!school) {
    return res.status(401).json({ error: "Please sign in to continue." });
  }
  res.json(publicSchool(school));
});

router.get("/me", requireSchool, (req, res) => {
  res.json(publicSchool(req.school));
});

export default router;
