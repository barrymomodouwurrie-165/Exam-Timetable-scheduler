import { Router } from "express";
import mongoose from "mongoose";
import School from "../models/School.js";

const router = Router();

function isObjectBody(body) {
  return Boolean(body) && typeof body === "object" && !Array.isArray(body);
}

function getSchoolName(body) {
  if (!isObjectBody(body)) {
    const error = new Error("The request body must be a JSON object.");
    error.status = 400;
    throw error;
  }

  if (typeof body.name !== "string" || !body.name.trim()) {
    const error = new Error("School name is required.");
    error.status = 400;
    throw error;
  }

  return body.name.trim();
}

function validateId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.schoolId)) {
    return res.status(400).json({ error: "Invalid school ID." });
  }
  next();
}

router.get("/", async (_req, res) => {
  const schools = await School.find()
    .select("name createdAt updatedAt")
    .sort({ updatedAt: -1 })
    .limit(100);
  res.json(schools);
});

router.post("/", async (req, res) => {
  const school = await School.create({ name: getSchoolName(req.body) });
  res.status(201).json(school);
});

router.get("/:schoolId", validateId, async (req, res) => {
  const school = await School.findById(req.params.schoolId);
  if (!school) {
    return res.status(404).json({ error: "School not found." });
  }
  res.json(school);
});

router.put("/:schoolId", validateId, async (req, res) => {
  const school = await School.findById(req.params.schoolId);
  if (!school) {
    return res.status(404).json({ error: "School not found." });
  }

  school.name = getSchoolName(req.body);
  await school.save();
  res.json(school);
});

export default router;
