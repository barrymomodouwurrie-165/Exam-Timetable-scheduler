import mongoose from "mongoose";

const { Schema } = mongoose;
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^\d{2}:\d{2}$/;
const isInteger = Number.isInteger;
// Keep in step with EXAM_TITLES in frontend/src/utils/examTitle.js.
const EXAM_TITLES = [
  "Mid-Term",
  "End of First Term",
  "End of Second Term",
  "End of Third Term",
  "Trial",
  "Pre-Mock",
  "Mock",
];

const gradeSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
  },
  { _id: false, id: false },
);

const classSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    gradeId: { type: String, required: true, trim: true },
    name: { type: String, default: "", trim: true },
  },
  { _id: false, id: false },
);

const subjectSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    gradeId: { type: String, required: true, trim: true },
    name: { type: String, default: "", trim: true },
    cls: { type: [String], default: [] },
    category: { type: String, enum: ["core", "elective"] },
    tog: { type: Boolean, default: false },
    // Scheduled as near the start of the exam period as possible.
    early: { type: Boolean, default: false },
    // Legacy name for `early`, kept so records saved before curriculum
    // version 3 can still be read and migrated by the frontend.
    core: { type: Boolean },
    heavy: { type: Boolean, default: false },
  },
  { _id: false, id: false },
);

const sittingSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    start: { type: String, required: true, match: timePattern },
    end: { type: String, required: true, match: timePattern },
  },
  { _id: false, id: false },
);

const settingsSchema = new Schema(
  {
    startDate: { type: String, required: true, match: isoDatePattern },
    endDate: { type: String, required: true, match: isoDatePattern },
    noExamWeekdays: {
      type: [{ type: Number, min: 0, max: 6, validate: isInteger }],
      default: [6, 0],
    },
    daysOff: {
      type: [{ type: String, match: isoDatePattern }],
      default: [],
    },
    // One exam time per paper a stream can write in a day.
    // Keep the limit in step with MAX_SITTINGS_PER_DAY in
    // frontend/src/utils/timetable.js.
    sittings: {
      type: [sittingSchema],
      default: () => [
        { id: "default", name: "Examination", start: "08:30", end: "12:00" },
      ],
      validate: {
        validator: (sittings) => sittings.length >= 1 && sittings.length <= 4,
        message: "Use between 1 and 4 exam times per day.",
      },
    },
    maxPerDay: {
      type: Number,
      default: 1,
      min: 1,
      validate: isInteger,
    },
    maxParallel: {
      type: Number,
      default: 0,
      min: 0,
      validate: isInteger,
    },
    earlyFirst: { type: Boolean, default: true },
    heavySeparate: { type: Boolean, default: true },
    // Printed in the timetable title; empty when no title is chosen.
    examTitle: { type: String, enum: ["", ...EXAM_TITLES], default: "" },
  },
  { _id: false, id: false },
);

const assignmentSchema = new Schema(
  {
    paperId: { type: String, required: true, trim: true },
    dayIndex: { type: Number, required: true, min: 0, validate: isInteger },
    sittingIndex: {
      type: Number,
      required: true,
      min: 0,
      validate: isInteger,
    },
  },
  { _id: false, id: false },
);

// Subjects a stream writes together in one exam slot.
const combinationSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    gradeId: { type: String, required: true, trim: true },
    subjectIds: { type: [String], default: [] },
  },
  { _id: false, id: false },
);

const scheduleSchema = new Schema(
  {
    gradeId: { type: String, required: true, trim: true },
    seed: { type: Number, default: 0 },
    assignments: { type: [assignmentSchema], default: [] },
    fixedAssignments: { type: [assignmentSchema], default: [] },
    generatedAt: { type: Date, default: Date.now },
  },
  { _id: false, id: false },
);

function hasUniqueIds(items) {
  return new Set(items.map(({ id }) => id)).size === items.length;
}

const timetableSchema = new Schema(
  {
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: "School",
      required: true,
    },
    curriculumVersion: {
      type: Number,
      min: 1,
      validate: isInteger,
    },
    selectedGradeId: { type: String, trim: true },
    settings: { type: settingsSchema, required: true, default: () => ({}) },
    grades: {
      type: [gradeSchema],
      default: [],
      validate: {
        validator: hasUniqueIds,
        message: "Grade IDs must be unique.",
      },
    },
    classes: {
      type: [classSchema],
      default: [],
      validate: {
        validator: hasUniqueIds,
        message: "Class IDs must be unique.",
      },
    },
    subjects: {
      type: [subjectSchema],
      default: [],
      validate: {
        validator: hasUniqueIds,
        message: "Subject IDs must be unique.",
      },
    },
    combinations: {
      type: [combinationSchema],
      default: [],
      validate: {
        validator: hasUniqueIds,
        message: "Combination IDs must be unique.",
      },
    },
    schedules: {
      type: [scheduleSchema],
      default: [],
      validate: {
        validator: (schedules) =>
          new Set(schedules.map(({ gradeId }) => gradeId)).size ===
          schedules.length,
        message: "Only one saved schedule is allowed per grade.",
      },
    },
  },
  { timestamps: true },
);

timetableSchema.index({ schoolId: 1, updatedAt: -1 });

timetableSchema.pre("validate", function validateGradeReferences() {
  const gradeIds = new Set(this.grades.map(({ id }) => id));
  const classIdsByGrade = new Map(
    this.grades.map(({ id }) => [
      id,
      new Set(
        this.classes
          .filter((schoolClass) => schoolClass.gradeId === id)
          .map(({ id: classId }) => classId),
      ),
    ]),
  );

  if (this.selectedGradeId && !gradeIds.has(this.selectedGradeId)) {
    this.invalidate("selectedGradeId", "The selected grade does not exist.");
  }

  for (const schoolClass of this.classes) {
    if (!gradeIds.has(schoolClass.gradeId)) {
      this.invalidate(
        "classes",
        `Class "${schoolClass.id}" references an unknown grade.`,
      );
    }
  }

  for (const subject of this.subjects) {
    const classIds = classIdsByGrade.get(subject.gradeId);
    if (!classIds) {
      this.invalidate(
        "subjects",
        `Subject "${subject.id}" references an unknown grade.`,
      );
      continue;
    }
    if (subject.cls.some((classId) => !classIds.has(classId))) {
      this.invalidate(
        "subjects",
        `Subject "${subject.id}" references a class outside its grade.`,
      );
    }
    if (
      subject.category === "core" &&
      [...classIds].some((classId) => !subject.cls.includes(classId))
    ) {
      this.invalidate(
        "subjects",
        `Core subject "${subject.id}" must be assigned to every class in its grade.`,
      );
    }
  }

  const gradeBySubjectId = new Map(
    this.subjects.map((subject) => [subject.id, subject.gradeId]),
  );
  const combinedSubjectIds = new Set();
  for (const combination of this.combinations) {
    const subjectIds = new Set(combination.subjectIds);
    if (subjectIds.size < 2) {
      this.invalidate(
        "combinations",
        `Combination "${combination.id}" needs at least two subjects.`,
      );
    }
    for (const subjectId of subjectIds) {
      if (gradeBySubjectId.get(subjectId) !== combination.gradeId) {
        this.invalidate(
          "combinations",
          `Combination "${combination.id}" references a subject outside its grade.`,
        );
      } else if (combinedSubjectIds.has(subjectId)) {
        this.invalidate(
          "combinations",
          `Subject "${subjectId}" is in more than one combination.`,
        );
      }
      combinedSubjectIds.add(subjectId);
    }
  }

  for (const schedule of this.schedules) {
    if (!gradeIds.has(schedule.gradeId)) {
      this.invalidate(
        "schedules",
        `Schedule references unknown grade "${schedule.gradeId}".`,
      );
    }
  }
});

const Timetable =
  mongoose.models.Timetable || mongoose.model("Timetable", timetableSchema);

export default Timetable;
