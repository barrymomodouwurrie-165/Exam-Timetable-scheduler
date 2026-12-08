import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assignmentsFromMap,
  assignmentsToMap,
  configurationFromTimetable,
  CURRICULUM_VERSION,
  createDefaultConfiguration,
  createTimetablePayload,
  getConfigurationProblem,
  pruneCombinations,
  scheduleMatchesRecord,
} from "./workspaceTimetable.js";
import {
  DEFAULT_CLASSES,
  DEFAULT_SUBJECTS,
} from "../data/defaultSchool.js";
import {
  createExamPapers,
  generateTimetable,
  getExamDates,
  paperLabelForClass,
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
    category: "elective",
    tog: false,
    early: false,
    heavy: false,
  });

  const payload = createTimetablePayload(configuration);

  assert.equal(payload.settings.maxParallel, 3);
  assert.equal(payload.curriculumVersion, CURRICULUM_VERSION);
  assert.equal(payload.classes.at(-1).id, "101");
  assert.deepEqual(payload.subjects.at(-1).cls, ["101"]);
  assert.equal(payload.subjects.at(-1).category, "elective");
});

test("junior and senior grades receive their separate subject catalogs", () => {
  const juniorNames = [
    "English Language",
    "Mathematics",
    "Science (General Science)",
    "Social and Environmental Studies",
    "Arabic",
    "French",
    "Islamic Religious Studies",
    "Christian Religious Education",
    "Agricultural Science",
    "Physical and Health Education",
    "Literature-in-English",
    "Home Economics",
    "Wood Work",
    "Metal Work",
    "Technical Drawing",
  ];
  const seniorNames = DEFAULT_SUBJECTS.filter(
    (subject) => subject.gradeId === "g12",
  ).map((subject) => subject.name);

  for (const gradeId of ["g7", "g8", "g9"]) {
    const subjects = DEFAULT_SUBJECTS.filter(
      (subject) => subject.gradeId === gradeId,
    );
    assert.deepEqual(subjects.map((subject) => subject.name), juniorNames);
    assert.equal(
      subjects.filter((subject) => subject.category === "core").length,
      4,
    );
    assert.ok(
      subjects
        .filter((subject) => subject.category === "core")
        .every((subject) =>
          DEFAULT_CLASSES.filter((item) => item.gradeId === gradeId).every(
            (schoolClass) => subject.cls.includes(schoolClass.id),
          ),
        ),
    );
  }

  for (const gradeId of ["g10", "g11", "g12"]) {
    assert.deepEqual(
      DEFAULT_SUBJECTS.filter((subject) => subject.gradeId === gradeId).map(
        (subject) => subject.name,
      ),
      seniorNames,
    );
  }

  const grade12StreamNames = DEFAULT_CLASSES.filter(
    (schoolClass) => schoolClass.gradeId === "g12",
  ).map((schoolClass) => schoolClass.name);
  for (const gradeId of ["g10", "g11"]) {
    const gradeClasses = DEFAULT_CLASSES.filter(
      (schoolClass) => schoolClass.gradeId === gradeId,
    );
    assert.deepEqual(
      gradeClasses.map((schoolClass) => schoolClass.name),
      grade12StreamNames.map((name) => name.replace(/^12/, gradeId.slice(1))),
    );
    assert.equal(gradeClasses.length, 9);

    const gradeSubjects = DEFAULT_SUBJECTS.filter(
      (subject) => subject.gradeId === gradeId,
    );
    assert.deepEqual(
      gradeSubjects.find((subject) => subject.name === "Animal Husbandry").cls,
      [`class-${gradeId}-agric`],
    );
    assert.equal(
      gradeSubjects.find((subject) => subject.name === "Civic Education").cls
        .length,
      9,
    );
  }
});

test("older saved workspaces migrate subject catalogs only once", () => {
  const legacySubjects = [
    { name: "Civic Education", core: true, heavy: false },
    { name: "Mathematics", core: true, heavy: true },
    { name: "English Language", core: true, heavy: false },
    { name: "French", core: false, heavy: false },
    { name: "Agricultural Science", core: false, heavy: false },
    { name: "ICT", core: false, heavy: false },
    { name: "Islamic Studies", core: false, heavy: false },
    { name: "Christian Studies", core: false, heavy: false },
    { name: "General Science", core: false, heavy: true },
  ];
  const legacyRecord = {
    grades: [
      { id: "g7", name: "Grade 7" },
      { id: "g10", name: "Grade 10" },
      { id: "g11", name: "Grade 11" },
      { id: "g12", name: "Grade 12" },
    ],
    classes: [{ id: "class-g7", gradeId: "g7", name: "Grade 7" }],
    subjects: legacySubjects.map((subject, index) => ({
      id: `g7-subject-${index + 1}`,
      gradeId: "g7",
      ...subject,
      cls: ["class-g7"],
      tog: true,
    })),
    settings: {},
  };
  const migrated = configurationFromTimetable(legacyRecord);
  const seniorNames = DEFAULT_SUBJECTS.filter(
    (subject) => subject.gradeId === "g12",
  ).map((subject) => subject.name);

  assert.equal(migrated.curriculumVersion, CURRICULUM_VERSION);
  assert.equal(
    migrated.subjects.filter((subject) => subject.gradeId === "g7").length,
    15,
  );
  for (const gradeId of ["g10", "g11"]) {
    assert.deepEqual(
      migrated.subjects
        .filter((subject) => subject.gradeId === gradeId)
        .map((subject) => subject.name),
      seniorNames,
    );
    assert.deepEqual(
      migrated.classes
        .filter((schoolClass) => schoolClass.gradeId === gradeId)
        .map((schoolClass) => schoolClass.name),
      DEFAULT_CLASSES.filter((schoolClass) => schoolClass.gradeId === gradeId)
        .map((schoolClass) => schoolClass.name),
    );
  }

  const savedEmptyCatalog = configurationFromTimetable({
    ...legacyRecord,
    curriculumVersion: CURRICULUM_VERSION,
    subjects: [],
  });
  assert.equal(savedEmptyCatalog.subjects.length, 0);

  const customizedJuniorRecord = {
    ...legacyRecord,
    subjects: legacyRecord.subjects.map((subject, index) =>
      index === 3 ? { ...subject, cls: [], tog: false } : subject,
    ),
  };
  const customizedJunior = configurationFromTimetable(customizedJuniorRecord);
  assert.equal(
    customizedJunior.subjects.find((subject) => subject.id === "g7-subject-6")
      .name,
    "French",
  );
  assert.deepEqual(
    customizedJunior.subjects.find((subject) => subject.id === "g7-subject-6")
      .cls,
    [],
  );

  const previousSeniorSubjects = DEFAULT_SUBJECTS.filter((subject) =>
    ["g10", "g11"].includes(subject.gradeId),
  ).map((subject) => ({ ...subject, cls: [], tog: false }));
  const upgradedVersionOne = configurationFromTimetable({
    ...legacyRecord,
    curriculumVersion: 1,
    subjects: previousSeniorSubjects,
  });
  assert.equal(upgradedVersionOne.curriculumVersion, CURRICULUM_VERSION);
  for (const gradeId of ["g10", "g11"]) {
    assert.equal(
      upgradedVersionOne.classes.filter(
        (schoolClass) => schoolClass.gradeId === gradeId,
      ).length,
      9,
    );
    assert.equal(
      upgradedVersionOne.subjects.find(
        (subject) =>
          subject.gradeId === gradeId &&
          subject.name === "Animal Husbandry",
      ).cls[0],
      `class-${gradeId}-agric`,
    );
  }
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
      early: index === 0,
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

test("settings the API would reject are reported instead of saved", () => {
  const valid = createDefaultConfiguration();
  assert.equal(getConfigurationProblem(valid), "");

  const invalidCases = [
    { startDate: "" },
    { endDate: "" },
    { sittings: [{ ...valid.sittings[0], start: "" }] },
    { maxParallel: "-1" },
    { maxParallel: "1.5" },
    { maxPerDay: 0 },
    {
      sittings: [
        { id: "1", name: "Paper 1", start: "08:30", end: "10:30" },
        { id: "2", name: "Paper 2", start: "10:00", end: "12:00" },
      ],
    },
  ];
  for (const change of invalidCases) {
    assert.notEqual(
      getConfigurationProblem({ ...valid, ...change }),
      "",
      JSON.stringify(change),
    );
  }

  assert.equal(getConfigurationProblem({ ...valid, maxParallel: "" }), "");
});

test("moving a paper keeps the other papers where they were", () => {
  const configuration = createDefaultConfiguration();
  const classes = configuration.classes.filter(({ gradeId }) => gradeId === "g12");
  const papers = createExamPapers(
    configuration.subjects.filter(({ gradeId }) => gradeId === "g12"),
    classes,
    configuration.combinations.filter(({ gradeId }) => gradeId === "g12"),
  );
  const options = {
    classes,
    papers,
    dates: getExamDates(
      configuration.startDate,
      configuration.endDate,
      configuration.noExamWeekdays,
      configuration.daysOff,
    ),
    sittings: configuration.sittings,
    maxPerDay: 1,
    maxParallel: 0,
    earlyFirst: configuration.earlyFirst,
    heavySeparate: configuration.heavySeparate,
    seed: 1,
  };
  const initial = generateTimetable(options);
  assert.equal(initial.ok, true);

  // Regenerating from a finished layout must return it unchanged, otherwise
  // the timetable screen would keep rewriting the saved schedule.
  const regenerated = generateTimetable({
    ...options,
    preferredAssignments: initial.assignments,
  });
  assert.deepEqual(regenerated.assignments, initial.assignments);

  // Grade 12 fills every exam day for most streams, so a move often needs a
  // short chain of swaps. Before preferred slots, a move changed about 25 of
  // the other 31 papers; it should now change only a handful.
  let checkedMoves = 0;
  let otherPapersChanged = 0;
  for (const paper of papers) {
    const from = initial.assignments[paper.id].dayIndex;
    for (let dayIndex = 0; dayIndex < options.dates.length; dayIndex += 1) {
      if (dayIndex === from) continue;
      const moved = generateTimetable({
        ...options,
        fixedAssignments: { [paper.id]: { dayIndex, sittingIndex: 0 } },
        preferredAssignments: initial.assignments,
      });
      if (!moved.ok) continue;
      checkedMoves += 1;

      assert.equal(moved.assignments[paper.id].dayIndex, dayIndex);
      for (const schoolClass of classes) {
        const days = papers
          .filter((item) => item.classIds.includes(schoolClass.id))
          .map((item) => moved.assignments[item.id].dayIndex);
        assert.equal(new Set(days).size, days.length, "a stream has two papers on one day");
      }
      otherPapersChanged += papers.filter(
        (other) =>
          other.id !== paper.id &&
          moved.assignments[other.id].dayIndex !==
            initial.assignments[other.id].dayIndex,
      ).length;
    }
  }
  assert.ok(checkedMoves > 0);
  assert.ok(
    otherPapersChanged / checkedMoves < papers.length / 4,
    `moves changed ${(otherPapersChanged / checkedMoves).toFixed(1)} other papers on average`,
  );
});

test("the Early flag migrates from core and covers junior compulsory subjects", () => {
  const subject = (id, gradeId, fields) => ({
    id,
    gradeId,
    name: id,
    cls: [],
    tog: false,
    heavy: false,
    ...fields,
  });
  const record = {
    curriculumVersion: 2,
    grades: [
      { id: "g7", name: "Grade 7" },
      { id: "g12", name: "Grade 12" },
    ],
    classes: [],
    // The API fills in `early: false` for records saved before version 3.
    subjects: [
      subject("junior-core", "g7", { category: "core", core: false, early: false }),
      subject("junior-elective", "g7", { category: "elective", core: false, early: false }),
      subject("senior-early", "g12", { core: true, early: false }),
      subject("senior-other", "g12", { core: false, early: false }),
    ],
    settings: {},
  };

  const migrated = configurationFromTimetable(record);
  const savedIds = new Set(record.subjects.map(({ id }) => id));
  const earlyById = Object.fromEntries(
    migrated.subjects
      .filter(({ id }) => savedIds.has(id))
      .map(({ id, early }) => [id, early]),
  );
  assert.deepEqual(earlyById, {
    "junior-core": true,
    "junior-elective": false,
    "senior-early": true,
    "senior-other": false,
  });
  assert.ok(migrated.subjects.every((item) => !("core" in item)));
  assert.ok(
    createTimetablePayload(migrated).subjects.every((item) => !("core" in item)),
  );

  // Once saved as version 3, unticking Early on a compulsory subject sticks.
  const current = configurationFromTimetable({
    ...record,
    curriculumVersion: CURRICULUM_VERSION,
    subjects: [subject("junior-core", "g7", { category: "core", early: false })],
  });
  assert.equal(current.subjects[0].early, false);

  assert.ok(
    DEFAULT_SUBJECTS.filter((item) => item.category === "core").every(
      (item) => item.early,
    ),
  );
});

test("senior subjects joined with AND are separate subjects", () => {
  const g12 = DEFAULT_SUBJECTS.filter((subject) => subject.gradeId === "g12");
  assert.ok(g12.every((subject) => !/\sAND\s/.test(subject.name)));

  const classesOf = (name) => g12.find((subject) => subject.name === name).cls;
  assert.ok(classesOf("Geography").includes("class-g12-art1"));
  assert.ok(classesOf("Visual Arts").includes("class-g12-art1"));
  for (const name of [
    "Islamic Studies",
    "Christian Studies",
    "History",
    "Creative Design (Paper 3)",
    "Cost Accounting",
    "Insurance",
  ]) {
    assert.ok(classesOf(name).length > 0, name);
  }
});

test("every subject and combination is one paper for all its streams", () => {
  const classes = ["a", "b", "c"].map((id) => ({ id, gradeId: "g", name: id }));
  const subject = (id, cls) => ({
    id,
    gradeId: "g",
    name: id,
    cls,
    tog: false,
    early: false,
    heavy: id === "geo",
  });
  const subjects = [subject("geo", ["a", "b"]), subject("art", ["b", "c"])];
  assert.deepEqual(
    createExamPapers(subjects, classes).map((item) => item.classIds),
    [["a", "b"], ["b", "c"]],
  );
  const combination = { id: "geo-art", gradeId: "g", subjectIds: ["geo", "art"] };

  const [paper, ...rest] = createExamPapers(subjects, classes, [combination]);
  assert.equal(rest.length, 0);
  assert.deepEqual(paper.classIds.sort(), ["a", "b", "c"]);
  assert.equal(paper.heavy, true);
  assert.equal(paperLabelForClass(paper, "a"), "geo");
  assert.equal(paperLabelForClass(paper, "b"), "geo / art");
  assert.equal(paperLabelForClass(paper, "c"), "art");

  // A combination with one schedulable subject left is just that subject.
  const single = createExamPapers(
    [subject("geo", ["a"]), subject("art", [])],
    classes,
    [combination],
  );
  assert.deepEqual(single.map((item) => item.id), ["geo:a"]);
});

test("removed subjects drop out of combinations", () => {
  const subjects = [
    { id: "isl", gradeId: "g12" },
    { id: "chr", gradeId: "g12" },
    { id: "geo", gradeId: "g12" },
  ];
  const combinations = [
    { id: "religious", gradeId: "g12", subjectIds: ["isl", "chr"] },
    { id: "other", gradeId: "g12", subjectIds: ["geo", "isl"] },
  ];
  assert.deepEqual(pruneCombinations(combinations, subjects), [combinations[0]]);
  assert.deepEqual(
    pruneCombinations(combinations, subjects.filter(({ id }) => id !== "chr")),
    [{ id: "other", gradeId: "g12", subjectIds: ["geo", "isl"] }],
  );
});

test("saved AND subjects are split once and religious studies combined", () => {
  const streams = ["agric", "art1", "art2"];
  const subject = (id, name, cls, tog = cls.length > 1) => ({
    id,
    gradeId: "g12",
    name,
    cls: cls.map((stream) => `class-g12-${stream}`),
    tog,
    early: false,
    heavy: false,
  });
  const record = {
    curriculumVersion: 3,
    grades: [{ id: "g12", name: "Grade 12" }],
    classes: streams.map((stream) => ({
      id: `class-g12-${stream}`,
      gradeId: "g12",
      name: stream,
    })),
    subjects: [
      subject("geo", "Geography", ["agric"]),
      subject("geo-va", "Geography AND Visual Arts", ["art1"]),
      subject("va", "Visual Arts", ["art2"]),
      subject("rel", "Islamic Studies AND Christian Studies", ["art1", "art2"]),
      subject("hist", "History AND Creative Design (Paper 3)", ["art1", "art2"]),
    ],
    settings: {},
  };

  const migrated = configurationFromTimetable(record);
  const byName = Object.fromEntries(
    migrated.subjects.map((item) => [item.name, item]),
  );
  assert.deepEqual(Object.keys(byName).sort(), [
    "Arabic",
    "Chemistry",
    "Christian Studies",
    "Creative Design (Paper 3)",
    "Crop Husbandry",
    "Electronics",
    "Fisheries",
    "French",
    "Further Mathematics",
    "Geography",
    "History",
    "Islamic Studies",
    "Physics",
    "Visual Arts",
  ]);
  assert.equal(byName.Geography.id, "geo");
  assert.deepEqual(byName.Geography.cls, ["class-g12-agric", "class-g12-art1"]);
  assert.deepEqual(byName["Visual Arts"].cls, ["class-g12-art2", "class-g12-art1"]);
  assert.deepEqual(byName.History.cls, ["class-g12-art1", "class-g12-art2"]);
  assert.deepEqual(migrated.combinations, [
    {
      id: "g12-combination-religious-studies",
      gradeId: "g12",
      subjectIds: [byName["Islamic Studies"].id, byName["Christian Studies"].id],
    },
  ]);

  // Saved again at the current version, the user's choices are kept as they are.
  const saved = createTimetablePayload(migrated);
  const separated = configurationFromTimetable({ ...saved, combinations: [] });
  assert.deepEqual(separated.combinations, []);
  assert.deepEqual(separated.subjects, migrated.subjects);
});

test("saved senior grades gain only the subjects they are missing", () => {
  const streams = ["agric", "art1", "science"];
  const record = {
    curriculumVersion: 4,
    grades: [
      { id: "g9", name: "Grade 9" },
      { id: "g12", name: "Grade 12" },
    ],
    classes: streams.map((stream) => ({
      id: `class-g12-${stream}`,
      gradeId: "g12",
      name: stream,
    })),
    subjects: [
      {
        id: "g12-subject-35",
        gradeId: "g12",
        name: "Further Maths",
        cls: ["class-g12-science"],
        tog: false,
        early: false,
        heavy: false,
      },
      {
        id: "my-physics",
        gradeId: "g12",
        name: " physics ",
        cls: [],
        tog: false,
        early: false,
        heavy: false,
      },
    ],
    settings: {},
  };

  const migrated = configurationFromTimetable(record);
  assert.ok(migrated.subjects.every((subject) => subject.gradeId === "g12"));
  const added = migrated.subjects.slice(2);
  assert.deepEqual(
    added.map((subject) => [subject.name, subject.cls]),
    [
      ["Chemistry", ["class-g12-science"]],
      ["Arabic", ["class-g12-art1"]],
      ["French", ["class-g12-art1"]],
      ["Crop Husbandry", ["class-g12-agric"]],
      ["Fisheries", ["class-g12-agric"]],
      ["Electronics", []],
    ],
  );
  assert.equal(
    new Set(migrated.subjects.map((subject) => subject.id)).size,
    migrated.subjects.length,
  );

  // Deleting an added subject later does not bring it back.
  const saved = createTimetablePayload({
    ...migrated,
    subjects: migrated.subjects.filter((subject) => subject.name !== "Arabic"),
  });
  const reloaded = configurationFromTimetable(saved);
  assert.ok(!reloaded.subjects.some((subject) => subject.name === "Arabic"));
});

test("saved senior grades gain Electronics for the technical stream", () => {
  const record = {
    curriculumVersion: 5,
    grades: [
      { id: "g9", name: "Grade 9" },
      { id: "g11", name: "Grade 11" },
      { id: "g12", name: "Grade 12" },
    ],
    classes: ["g11", "g12"].map((gradeId) => ({
      id: `class-${gradeId}-technical`,
      gradeId,
      name: "Technical",
    })),
    subjects: [
      {
        id: "my-electronics",
        gradeId: "g12",
        name: "electronics",
        cls: [],
        tog: false,
        early: false,
        heavy: false,
      },
    ],
    settings: {},
  };

  const migrated = configurationFromTimetable(record);
  assert.deepEqual(
    migrated.subjects.map((subject) => [subject.gradeId, subject.name, subject.cls]),
    [
      ["g12", "electronics", []],
      ["g11", "Electronics", ["class-g11-technical"]],
    ],
  );
});

test("the daily paper limit follows the number of saved exam times", () => {
  const sittings = [
    { id: "1", name: "Paper 1", start: "08:30", end: "10:30" },
    { id: "2", name: "Paper 2", start: "11:30", end: "13:30" },
  ];
  const twoPapers = configurationFromTimetable({
    settings: { sittings, maxPerDay: 1 },
  });
  assert.equal(twoPapers.sittings.length, 2);
  assert.equal(twoPapers.maxPerDay, 2);
  assert.equal(getConfigurationProblem(twoPapers), "");

  // Timetables saved before this change have one exam time.
  const older = configurationFromTimetable({
    settings: {
      sittings: [
        { id: "default", name: "Examination", start: "08:30", end: "12:00" },
      ],
      maxPerDay: 1,
    },
  });
  assert.equal(older.sittings.length, 1);
  assert.equal(older.maxPerDay, 1);
  assert.equal(getConfigurationProblem(older), "");
});

test("the default Grade 12 timetable builds with two papers a day", () => {
  const configuration = createDefaultConfiguration();
  const classes = configuration.classes.filter(({ gradeId }) => gradeId === "g12");
  const papers = createExamPapers(
    configuration.subjects.filter(({ gradeId }) => gradeId === "g12"),
    classes,
    configuration.combinations.filter(({ gradeId }) => gradeId === "g12"),
  );
  const sittings = [
    { id: "1", name: "Paper 1", start: "08:30", end: "10:30" },
    { id: "2", name: "Paper 2", start: "11:30", end: "13:30" },
  ];
  const result = generateTimetable({
    classes,
    papers,
    dates: getExamDates(
      configuration.startDate,
      configuration.endDate,
      configuration.noExamWeekdays,
      configuration.daysOff,
    ),
    sittings,
    maxPerDay: sittings.length,
    maxParallel: 0,
    earlyFirst: true,
    heavySeparate: true,
    seed: 1,
  });
  assert.equal(result.ok, true, result.error);

  for (const schoolClass of classes) {
    const days = new Map();
    for (const paper of papers.filter((item) => item.classIds.includes(schoolClass.id))) {
      const { dayIndex } = result.assignments[paper.id];
      days.set(dayIndex, [...(days.get(dayIndex) || []), paper]);
    }
    for (const dayPapers of days.values()) {
      assert.ok(dayPapers.length <= 2);
      const heavy = dayPapers.filter((paper) => paper.heavy);
      assert.ok(heavy.length <= 1);
      if (heavy.length) {
        assert.ok(dayPapers.every((paper) => paper === heavy[0] || !paper.early));
      }
    }
  }
});
