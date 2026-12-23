import { Router } from "express";
import mongoose from "mongoose";
import Admin from "../models/Admin.js";
import AuditLog from "../models/AuditLog.js";
import School from "../models/School.js";
import Timetable from "../models/Timetable.js";
import {
  clearFailedSignIns,
  endAdminSession,
  isSignInBlocked,
  recordFailedSignIn,
  requireAdmin,
  startAdminSession,
} from "../middleware/auth.js";
import { getAccessState, SCHOOL_STATUSES } from "../utils/access.js";
import { hashPassword, verifyPassword } from "../utils/passwords.js";

const router = Router();
const unusedPasswordHash = await hashPassword("unused-Password-1!");
const DAY_MS = 24 * 60 * 60 * 1000;
const ACCESS_FILTERS = ["pending", "active", "expired", "suspended"];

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

function publicAdmin(admin) {
  return { _id: String(admin._id), name: admin.name, email: admin.email };
}

function adminSchool(school, timetableCount = 0) {
  return {
    _id: String(school._id),
    name: school.name,
    email: school.email,
    status: school.status,
    accessState: getAccessState(school),
    subscriptionEndsAt: school.subscriptionEndsAt || null,
    approvedAt: school.approvedAt || null,
    adminNotes: school.adminNotes || "",
    createdAt: school.createdAt,
    timetableCount,
  };
}

function accessFilter(accessState, now) {
  switch (accessState) {
    case "pending":
    case "suspended":
      return { status: accessState };
    case "active":
      return {
        status: "active",
        $or: [{ subscriptionEndsAt: null }, { subscriptionEndsAt: { $gt: now } }],
      };
    case "expired":
      return { status: "active", subscriptionEndsAt: { $lte: now } };
    default:
      return {};
  }
}

async function countTimetables(schoolIds) {
  const counts = await Timetable.aggregate([
    { $match: { schoolId: { $in: schoolIds } } },
    { $group: { _id: "$schoolId", count: { $sum: 1 } } },
  ]);
  return new Map(counts.map(({ _id, count }) => [String(_id), count]));
}

function readEndDate(value) {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw badRequest("The subscription end date must be a date (YYYY-MM-DD).");
  }
  const date = new Date(`${value}T23:59:59.999Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw badRequest("The subscription end date is not a real date.");
  }
  return date;
}

function sameTime(a, b) {
  return (a ? new Date(a).getTime() : null) === (b ? new Date(b).getTime() : null);
}

function statusAction(from, to) {
  if (to === "active") return from === "suspended" ? "reactivated" : "approved";
  if (to === "suspended") return "suspended";
  return "marked_pending";
}

router.post("/auth/login", async (req, res) => {
  const body = readBody(req.body);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const limitKey = `admin:${email}`;

  if (isSignInBlocked(req, limitKey)) {
    return res.status(429).json({
      error: "Too many failed sign-in attempts. Wait 15 minutes and try again.",
    });
  }

  const admin = email
    ? await Admin.findOne({ email }).select("+passwordHash")
    : null;
  const passwordMatches = await verifyPassword(
    password,
    admin?.passwordHash || unusedPasswordHash,
  );
  if (!admin || !passwordMatches) {
    recordFailedSignIn(req, limitKey);
    return res.status(401).json({ error: "Incorrect email or password." });
  }

  clearFailedSignIns(req, limitKey);
  admin.lastSignInAt = new Date();
  await admin.save();
  startAdminSession(res, admin._id);
  res.json(publicAdmin(admin));
});

router.post("/auth/logout", (req, res) => {
  endAdminSession(req, res);
  res.status(204).end();
});

router.get("/auth/me", requireAdmin, (req, res) => {
  res.json(publicAdmin(req.admin));
});

router.use(requireAdmin);

router.get("/stats", async (_req, res) => {
  const now = new Date();
  const counts = Object.fromEntries(
    await Promise.all(
      ACCESS_FILTERS.map(async (state) => [
        state,
        await School.countDocuments(accessFilter(state, now)),
      ]),
    ),
  );
  const [newThisWeek, expiringSoon] = await Promise.all([
    School.countDocuments({ createdAt: { $gte: new Date(now - 7 * DAY_MS) } }),
    School.countDocuments({
      status: "active",
      subscriptionEndsAt: { $gt: now, $lte: new Date(now.getTime() + 14 * DAY_MS) },
    }),
  ]);
  res.json({
    total: Object.values(counts).reduce((sum, count) => sum + count, 0),
    ...counts,
    newThisWeek,
    expiringSoon,
  });
});

router.get("/schools", async (req, res) => {
  const now = new Date();
  const filter = ACCESS_FILTERS.includes(req.query.status)
    ? accessFilter(req.query.status, now)
    : {};
  const search = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$and = [{ $or: [{ name: pattern }, { email: pattern }] }];
  }

  const schools = await School.find(filter).sort({ createdAt: -1 }).limit(500);
  schools.sort((a, b) => (b.status === "pending") - (a.status === "pending"));
  const counts = await countTimetables(schools.map((school) => school._id));
  res.json(schools.map((school) => adminSchool(school, counts.get(String(school._id)))));
});

function validateSchoolId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.schoolId)) {
    return res.status(400).json({ error: "Invalid school ID." });
  }
  next();
}

router.get("/schools/:schoolId", validateSchoolId, async (req, res) => {
  const school = await School.findById(req.params.schoolId);
  if (!school) return res.status(404).json({ error: "School not found." });

  const [timetableCount, history] = await Promise.all([
    Timetable.countDocuments({ schoolId: school._id }),
    AuditLog.find({ schoolId: school._id }).sort({ createdAt: -1 }).limit(50),
  ]);
  res.json({ ...adminSchool(school, timetableCount), history });
});

router.patch("/schools/:schoolId", validateSchoolId, async (req, res) => {
  const body = readBody(req.body);
  const school = await School.findById(req.params.schoolId);
  if (!school) return res.status(404).json({ error: "School not found." });

  const entries = [];
  const log = (action, details) => entries.push({ action, details });

  if (Object.hasOwn(body, "status")) {
    if (!SCHOOL_STATUSES.includes(body.status)) {
      throw badRequest(`Status must be one of: ${SCHOOL_STATUSES.join(", ")}.`);
    }
    if (body.status !== school.status) {
      log(statusAction(school.status, body.status), {
        from: school.status,
        to: body.status,
      });
      if (body.status === "active" && !school.approvedAt) {
        school.approvedAt = new Date();
      }
      school.status = body.status;
    }
  }

  if (Object.hasOwn(body, "subscriptionEndsAt")) {
    const endsAt = readEndDate(body.subscriptionEndsAt);
    if (!sameTime(endsAt, school.subscriptionEndsAt)) {
      log("subscription_changed", {
        from: school.subscriptionEndsAt || null,
        to: endsAt,
      });
      school.subscriptionEndsAt = endsAt;
    }
  }

  if (Object.hasOwn(body, "adminNotes")) {
    if (typeof body.adminNotes !== "string" || body.adminNotes.length > 2000) {
      throw badRequest("Notes must be text of at most 2000 characters.");
    }
    if (body.adminNotes !== school.adminNotes) {
      log("notes_changed", {});
      school.adminNotes = body.adminNotes;
    }
  }

  if (entries.length) {
    await school.save();
    await AuditLog.insertMany(
      entries.map((entry) => ({
        ...entry,
        adminId: req.admin._id,
        adminEmail: req.admin.email,
        schoolId: school._id,
        schoolName: school.name,
      })),
    );
  }

  const [timetableCount, history] = await Promise.all([
    Timetable.countDocuments({ schoolId: school._id }),
    AuditLog.find({ schoolId: school._id }).sort({ createdAt: -1 }).limit(50),
  ]);
  res.json({ ...adminSchool(school, timetableCount), history });
});

router.get("/audit-log", async (req, res) => {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 100, 1), 500);
  res.json(await AuditLog.find().sort({ createdAt: -1 }).limit(limit));
});

export default router;
