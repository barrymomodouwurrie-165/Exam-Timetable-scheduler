import { Router } from "express";
import mongoose from "mongoose";
import {
  requireActiveSubscription,
  requireSchool,
} from "../middleware/auth.js";
import Timetable from "../models/Timetable.js";

const router = Router({ mergeParams: true });
const writableFields = [
  "curriculumVersion",
  "selectedGradeId",
  "settings",
  "grades",
  "classes",
  "subjects",
  "combinations",
  "schedules",
];

function getWritableFields(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    const error = new Error("The request body must be a JSON object.");
    error.status = 400;
    throw error;
  }

  return Object.fromEntries(
    writableFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]]),
  );
}

function validateTimetableId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.timetableId)) {
    return res.status(400).json({ error: "Invalid timetable ID." });
  }
  next();
}

router.use(requireSchool, (req, res, next) => {
  // A school can only reach its own timetables. Other schools' IDs get the
  // same response as IDs that do not exist, so nothing about them leaks.
  if (req.params.schoolId !== String(req.school._id)) {
    return res.status(404).json({ error: "School not found." });
  }

  req.schoolId = req.school._id;
  next();
}, requireActiveSubscription);

router.get("/", async (req, res) => {
  const timetables = await Timetable.find({ schoolId: req.schoolId })
    .sort({ updatedAt: -1 })
    .limit(100);
  res.json(timetables);
});

router.post("/", async (req, res) => {
  const timetable = await Timetable.create({
    ...getWritableFields(req.body),
    schoolId: req.schoolId,
  });
  res.status(201).json(timetable);
});

router.get("/:timetableId", validateTimetableId, async (req, res) => {
  const timetable = await Timetable.findOne({
    _id: req.params.timetableId,
    schoolId: req.schoolId,
  });
  if (!timetable) {
    return res.status(404).json({ error: "Timetable not found." });
  }
  res.json(timetable);
});

router.put("/:timetableId", validateTimetableId, async (req, res) => {
  const timetable = await Timetable.findOne({
    _id: req.params.timetableId,
    schoolId: req.schoolId,
  });
  if (!timetable) {
    return res.status(404).json({ error: "Timetable not found." });
  }

  timetable.set(getWritableFields(req.body));
  await timetable.save();
  res.json(timetable);
});

router.delete("/:timetableId", validateTimetableId, async (req, res) => {
  const timetable = await Timetable.findOneAndDelete({
    _id: req.params.timetableId,
    schoolId: req.schoolId,
  });
  if (!timetable) {
    return res.status(404).json({ error: "Timetable not found." });
  }
  res.status(204).end();
});

export default router;
