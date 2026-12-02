import {
  createDefaultClassesForGrade,
  createDefaultSubjectsForGrade,
  DEFAULT_CLASSES,
  DEFAULT_GRADES,
  DEFAULT_SUBJECTS,
  getGradeBand,
} from "../data/defaultSchool.js";

// 2: grade-specific junior and senior subject catalogs.
// 3: the "Early" flag moved from `core` to `early`, and junior compulsory
//    subjects are scheduled early like the senior core papers.
export const CURRICULUM_VERSION = 3;
const LEGACY_JUNIOR_SUBJECTS = [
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

function isLegacyJuniorSubjectList(gradeId, subjects) {
  if (subjects.length !== LEGACY_JUNIOR_SUBJECTS.length) return false;
  const subjectsById = new Map(subjects.map((subject) => [subject.id, subject]));
  return LEGACY_JUNIOR_SUBJECTS.every(
    (legacySubject, index) =>
      subjectsById.get(`${gradeId}-subject-${index + 1}`)?.name ===
      legacySubject.name,
  );
}

function migrateLegacyJuniorSubjects(grade, subjects, classes) {
  const legacyByName = new Map(subjects.map((subject) => [subject.name, subject]));
  const legacyNameByCurrentName = {
    "Science (General Science)": "General Science",
    "Islamic Religious Studies": "Islamic Studies",
    "Christian Religious Education": "Christian Studies",
  };

  return createDefaultSubjectsForGrade(grade, classes).map((subject) => {
    const legacyName =
      legacyNameByCurrentName[subject.name] || subject.name;
    const legacySubject = legacyByName.get(legacyName);
    if (!legacySubject) return subject;

    return subject.category === "core"
      ? {
          ...subject,
          early: legacySubject.early,
          heavy: legacySubject.heavy,
        }
      : {
          ...subject,
          cls: legacySubject.cls.map(String),
          tog: legacySubject.tog,
          early: legacySubject.early,
          heavy: legacySubject.heavy,
        };
  });
}

export function createDefaultConfiguration() {
  return {
    curriculumVersion: CURRICULUM_VERSION,
    startDate: "2026-11-30",
    endDate: "2026-12-14",
    noExamWeekdays: [6, 0],
    daysOff: ["2026-12-03", "2026-12-04"],
    sittings: [
      { id: "1", name: "Examination", start: "08:30", end: "12:00" },
    ],
    maxPerDay: 1,
    maxParallel: "0",
    earlyFirst: true,
    heavySeparate: true,
    grades: DEFAULT_GRADES.map((grade) => ({ ...grade })),
    selectedGradeId: "g12",
    classes: DEFAULT_CLASSES.map((schoolClass) => ({ ...schoolClass })),
    subjects: DEFAULT_SUBJECTS.map((subject) => ({
      ...subject,
      cls: [...subject.cls],
    })),
    schedules: [],
  };
}

function normalizeAssignments(assignments) {
  if (!Array.isArray(assignments)) return [];

  return assignments
    .map(({ paperId, dayIndex, sittingIndex }) => ({
      paperId: String(paperId),
      dayIndex: Number(dayIndex),
      sittingIndex: Number(sittingIndex),
    }))
    .sort((left, right) => left.paperId.localeCompare(right.paperId));
}

export function assignmentsToMap(assignments = []) {
  return Object.fromEntries(
    normalizeAssignments(assignments).map(
      ({ paperId, dayIndex, sittingIndex }) => [
        paperId,
        { dayIndex, sittingIndex },
      ],
    ),
  );
}

export function assignmentsFromMap(assignments = {}) {
  return normalizeAssignments(
    Object.entries(assignments).map(([paperId, assignment]) => ({
      paperId,
      dayIndex: assignment.dayIndex,
      sittingIndex: assignment.sittingIndex,
    })),
  );
}

export function createTimetablePayload(configuration) {
  return {
    curriculumVersion: configuration.curriculumVersion,
    selectedGradeId: configuration.selectedGradeId,
    settings: {
      startDate: configuration.startDate,
      endDate: configuration.endDate,
      noExamWeekdays: [...configuration.noExamWeekdays],
      daysOff: [...configuration.daysOff],
      sittings: configuration.sittings.map((sitting) => ({
        id: String(sitting.id),
        name: sitting.name,
        start: sitting.start,
        end: sitting.end,
      })),
      maxPerDay: Number(configuration.maxPerDay),
      maxParallel: Number(configuration.maxParallel),
      earlyFirst: configuration.earlyFirst,
      heavySeparate: configuration.heavySeparate,
    },
    grades: configuration.grades.map((grade) => ({
      id: String(grade.id),
      name: grade.name,
    })),
    classes: configuration.classes.map((schoolClass) => ({
      id: String(schoolClass.id),
      gradeId: String(schoolClass.gradeId),
      name: schoolClass.name,
    })),
    subjects: configuration.subjects.map((subject) => ({
      id: String(subject.id),
      gradeId: String(subject.gradeId),
      name: subject.name,
      cls: subject.cls.map(String),
      ...(subject.category ? { category: subject.category } : {}),
      tog: subject.tog,
      early: subject.early,
      heavy: subject.heavy,
    })),
    schedules: configuration.schedules.map((schedule) => ({
      gradeId: String(schedule.gradeId),
      seed: Number(schedule.seed),
      assignments: normalizeAssignments(schedule.assignments),
      fixedAssignments: normalizeAssignments(schedule.fixedAssignments),
      ...(schedule.generatedAt ? { generatedAt: schedule.generatedAt } : {}),
    })),
  };
}

// Mirrors the backend Timetable schema so invalid settings are explained to
// the user instead of failing autosave with a raw validation error.
export function getConfigurationProblem(configuration) {
  const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;
  const timePattern = /^\d{2}:\d{2}$/;

  if (!isoDatePattern.test(configuration.startDate || "")) {
    return "Choose the first day of the exam period.";
  }
  if (!isoDatePattern.test(configuration.endDate || "")) {
    return "Choose the last day of the exam period.";
  }
  if (
    configuration.sittings.some(
      (sitting) =>
        !String(sitting.name || "").trim() ||
        !timePattern.test(sitting.start || "") ||
        !timePattern.test(sitting.end || ""),
    )
  ) {
    return "Enter a start and end time for the exam sitting.";
  }

  const maxPerDay = Number(configuration.maxPerDay);
  if (!Number.isInteger(maxPerDay) || maxPerDay < 1) {
    return "The daily paper limit must be a whole number of at least 1.";
  }
  const maxParallel = Number(configuration.maxParallel);
  if (!Number.isInteger(maxParallel) || maxParallel < 0) {
    return "The simultaneous paper limit must be a whole number of 0 or more.";
  }

  return "";
}

export function configurationFromTimetable(record) {
  const defaults = createDefaultConfiguration();
  if (!record) return defaults;

  const grades = Array.isArray(record.grades)
    ? record.grades.map((grade) => ({ id: String(grade.id), name: grade.name }))
    : defaults.grades;
  const settings = record.settings || {};
  let classes = Array.isArray(record.classes)
    ? record.classes.map((schoolClass) => ({
        ...schoolClass,
        id: String(schoolClass.id),
        gradeId: String(schoolClass.gradeId),
      }))
    : [];
  const curriculumVersion = Number(record.curriculumVersion || 0);
  let subjects = Array.isArray(record.subjects)
    ? record.subjects.map(({ core, ...subject }) => ({
        ...subject,
        id: String(subject.id),
        gradeId: String(subject.gradeId),
        cls: subject.cls.map(String),
        // Before version 3 the Early flag was stored as `core`. The API fills
        // in `early: false` for those records, so it cannot be trusted there.
        early: Boolean(curriculumVersion < 3 ? core : subject.early),
      }))
    : [];

  if (curriculumVersion < 2) {
    for (const grade of grades) {
      const gradeSubjects = subjects.filter(
        (subject) => subject.gradeId === grade.id,
      );
      const isOldJuniorCatalog =
        getGradeBand(grade) === "junior" &&
        isLegacyJuniorSubjectList(grade.id, gradeSubjects);

      const gradeNumber = Number(
        /\d+/.exec(grade.name || "")?.[0] ||
          /\d+/.exec(grade.id || "")?.[0],
      );
      const needsSeniorSetup =
        [10, 11].includes(gradeNumber) && getGradeBand(grade) === "senior";

      if (isOldJuniorCatalog) {
        const migratedSubjects = migrateLegacyJuniorSubjects(
          grade,
          gradeSubjects,
          classes,
        );
        subjects = subjects
          .filter((subject) => subject.gradeId !== grade.id)
          .concat(migratedSubjects);
      } else if (needsSeniorSetup) {
        const seniorClasses = createDefaultClassesForGrade(grade);
        const existingClassIds = new Set(classes.map(({ id }) => id));
        classes = [
          ...classes,
          ...seniorClasses.filter(({ id }) => !existingClassIds.has(id)),
        ];
        const defaultSubjects = createDefaultSubjectsForGrade(grade, classes);
        const subjectsById = new Map(
          gradeSubjects.map((subject) => [subject.id, subject]),
        );
        const isUnassignedDefaultCatalog =
          gradeSubjects.length === defaultSubjects.length &&
          defaultSubjects.every((subject) => {
            const existing = subjectsById.get(subject.id);
            return (
              existing?.name === subject.name &&
              existing.cls.length === 0 &&
              existing.tog === false
            );
          });

        if (gradeSubjects.length === 0) {
          subjects = subjects.concat(defaultSubjects);
        } else if (isUnassignedDefaultCatalog) {
          subjects = subjects
            .filter((subject) => subject.gradeId !== grade.id)
            .concat(
              defaultSubjects.map((subject) => ({
                ...subjectsById.get(subject.id),
                cls: subject.cls,
                tog: subject.tog,
              })),
            );
        }
      }
    }
  }

  if (curriculumVersion < 3) {
    const juniorGradeIds = new Set(
      grades
        .filter((grade) => getGradeBand(grade) === "junior")
        .map(({ id }) => id),
    );
    subjects = subjects.map((subject) =>
      subject.category === "core" && juniorGradeIds.has(subject.gradeId)
        ? { ...subject, early: true }
        : subject,
    );
  }

  return {
    curriculumVersion: CURRICULUM_VERSION,
    startDate: settings.startDate ?? defaults.startDate,
    endDate: settings.endDate ?? defaults.endDate,
    noExamWeekdays: [...(settings.noExamWeekdays ?? defaults.noExamWeekdays)],
    daysOff: [...(settings.daysOff ?? defaults.daysOff)],
    sittings: (settings.sittings ?? defaults.sittings).map((sitting) => ({
      ...sitting,
      id: String(sitting.id),
    })),
    maxPerDay: Number(settings.maxPerDay ?? defaults.maxPerDay),
    maxParallel: String(settings.maxParallel ?? 0),
    earlyFirst: settings.earlyFirst ?? defaults.earlyFirst,
    heavySeparate: settings.heavySeparate ?? defaults.heavySeparate,
    grades,
    selectedGradeId: grades.some(
      (grade) => grade.id === String(record.selectedGradeId),
    )
      ? String(record.selectedGradeId)
      : grades[0]?.id || "",
    classes,
    subjects,
    schedules: Array.isArray(record.schedules)
      ? record.schedules.map((schedule) => ({
          gradeId: String(schedule.gradeId),
          seed: Number(schedule.seed ?? 1),
          assignments: normalizeAssignments(schedule.assignments),
          fixedAssignments: normalizeAssignments(schedule.fixedAssignments),
          ...(schedule.generatedAt
            ? { generatedAt: schedule.generatedAt }
            : {}),
        }))
      : [],
  };
}

export function scheduleMatchesRecord(record, nextSchedule) {
  if (!record || record.seed !== nextSchedule.seed) return false;
  return (
    JSON.stringify(normalizeAssignments(record.assignments)) ===
      JSON.stringify(normalizeAssignments(nextSchedule.assignments)) &&
    JSON.stringify(normalizeAssignments(record.fixedAssignments)) ===
      JSON.stringify(normalizeAssignments(nextSchedule.fixedAssignments))
  );
}
