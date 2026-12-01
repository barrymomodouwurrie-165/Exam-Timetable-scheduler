import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assignmentsFromMap,
  assignmentsToMap,
  configurationFromTimetable,
  createDefaultConfiguration,
  createTimetablePayload,
  scheduleMatchesRecord,
} from "./workspaceTimetable.js";
import {
  createExamPapers,
  generateTimetable,
  getExamDates,
} from "./timetable.js";

test("configuration payload normalizes IDs and numeric settings", () => {
  const configuration = createDefaultConfiguration();
  configuration.maxParallel = "3";
  configuration.classes.push({
    id: 101,
    gradeId: "g12",
    name: "New stream",
  });
  configuration.subjects.push({
    id: 102,
    gradeId: "g12",
    name: "New subject",
    cls: [101],
    tog: false,
    core: false,
    heavy: false,
  });

  const payload = createTimetablePayload(configuration);

  assert.equal(payload.settings.maxParallel, 3);
  assert.equal(payload.classes.at(-1).id, "101");
  assert.deepEqual(payload.subjects.at(-1).cls, ["101"]);
});

test("saved per-grade assignments round-trip for generation", () => {
  const saved = {
    selectedGradeId: "g12",
    settings: {
      startDate: "2026-11-30",
      endDate: "2026-12-14",
      noExamWeekdays: [0, 6],
      daysOff: [],
      sittings: [{ id: "morning", name: "Exam", start: "08:30", end: "12:00" }],
      maxPerDay: 1,
      maxParallel: 2,
      earlyFirst: false,
      heavySeparate: true,
    },
    grades: [{ id: "g12", name: "Grade 12" }],
    classes: [{ id: "class-a", gradeId: "g12", name: "12A" }],
    subjects: [
      {
        id: "math",
        gradeId: "g12",
        name: "Mathematics",
        cls: ["class-a"],
        tog: false,
        core: true,
        heavy: false,
      },
    ],
    schedules: [
      {
        gradeId: "g12",
        seed: 28,
        assignments: [
          { paperId: "math:class-a", dayIndex: 2, sittingIndex: 0 },
        ],
        fixedAssignments: [
          { paperId: "math:class-a", dayIndex: 2, sittingIndex: 0 },
        ],
      },
    ],
  };

  const configuration = configurationFromTimetable(saved);
  const payload = createTimetablePayload(configuration);

  assert.equal(configuration.maxParallel, "2");
  assert.equal(configuration.schedules[0].seed, 28);
  assert.deepEqual(
    assignmentsToMap(configuration.schedules[0].fixedAssignments),
    { "math:class-a": { dayIndex: 2, sittingIndex: 0 } },
  );
  assert.deepEqual(payload.schedules, saved.schedules);
});

test("assignment comparison ignores stored ordering", () => {
  const first = [
    { paperId: "paper-b", dayIndex: 1, sittingIndex: 0 },
    { paperId: "paper-a", dayIndex: 0, sittingIndex: 0 },
  ];
  const second = {
    "paper-a": { dayIndex: 0, sittingIndex: 0 },
    "paper-b": { dayIndex: 1, sittingIndex: 0 },
  };

  assert.deepEqual(assignmentsFromMap(second), [
    { paperId: "paper-a", dayIndex: 0, sittingIndex: 0 },
    { paperId: "paper-b", dayIndex: 1, sittingIndex: 0 },
  ]);
  assert.equal(
    scheduleMatchesRecord(
      { seed: 3, assignments: first, fixedAssignments: [] },
      {
        seed: 3,
        assignments: assignmentsFromMap(second),
        fixedAssignments: [],
      },
    ),
    true,
  );
});

test("saved grade schedules regenerate with their seed and fixed moves", () => {
  const configuration = createDefaultConfiguration();
  configuration.startDate = "2026-12-01";
  configuration.endDate = "2026-12-04";
  configuration.noExamWeekdays = [];
  configuration.daysOff = [];
  configuration.grades = [{ id: "g7", name: "Grade 7" }];
  configuration.selectedGradeId = "g7";
  configuration.classes = [{ id: "class-a", gradeId: "g7", name: "7A" }];
  configuration.subjects = ["math", "english", "science"].map(
    (id, index) => ({
      id,
      gradeId: "g7",
      name: id,
      cls: ["class-a"],
      tog: false,
      core: index === 0,
      heavy: false,
    }),
  );

  const papers = createExamPapers(configuration.subjects, configuration.classes);
  const dates = getExamDates(
    configuration.startDate,
    configuration.endDate,
    configuration.noExamWeekdays,
    configuration.daysOff,
  );
  const initial = generateTimetable({
    classes: configuration.classes,
    papers,
    dates,
    sittings: configuration.sittings,
    maxPerDay: configuration.maxPerDay,
    maxParallel: 0,
    earlyFirst: configuration.earlyFirst,
    heavySeparate: configuration.heavySeparate,
    seed: 19,
  });
  assert.equal(initial.ok, true);

  const fixedAssignments = {
    [papers[0].id]: initial.assignments[papers[0].id],
  };
  const withFixedMove = generateTimetable({
    classes: configuration.classes,
    papers,
    dates,
    sittings: configuration.sittings,
    maxPerDay: configuration.maxPerDay,
    maxParallel: 0,
    earlyFirst: configuration.earlyFirst,
    heavySeparate: configuration.heavySeparate,
    fixedAssignments,
    seed: 19,
  });
  assert.equal(withFixedMove.ok, true);

  configuration.schedules = [
    {
      gradeId: "g7",
      seed: 19,
      assignments: assignmentsFromMap(withFixedMove.assignments),
      fixedAssignments: assignmentsFromMap(fixedAssignments),
    },
  ];
  const restored = configurationFromTimetable(
    createTimetablePayload(configuration),
  );
  const restoredSchedule = restored.schedules[0];
  const regenerated = generateTimetable({
    classes: restored.classes,
    papers: createExamPapers(restored.subjects, restored.classes),
    dates: getExamDates(
      restored.startDate,
      restored.endDate,
      restored.noExamWeekdays,
      restored.daysOff,
    ),
    sittings: restored.sittings,
    maxPerDay: restored.maxPerDay,
    maxParallel: Number(restored.maxParallel),
    earlyFirst: restored.earlyFirst,
    heavySeparate: restored.heavySeparate,
    fixedAssignments: assignmentsToMap(restoredSchedule.fixedAssignments),
    seed: restoredSchedule.seed,
  });

  assert.equal(regenerated.ok, true);
  assert.deepEqual(
    assignmentsFromMap(regenerated.assignments),
    restoredSchedule.assignments,
  );
});
