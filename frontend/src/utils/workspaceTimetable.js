import {
  DEFAULT_CLASSES,
  DEFAULT_GRADES,
  DEFAULT_SUBJECTS,
} from "../data/defaultSchool.js";

export function createDefaultConfiguration() {
  return {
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
      tog: subject.tog,
      core: subject.core,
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

export function configurationFromTimetable(record) {
  const defaults = createDefaultConfiguration();
  if (!record) return defaults;

  const grades = Array.isArray(record.grades)
    ? record.grades.map((grade) => ({ id: String(grade.id), name: grade.name }))
    : defaults.grades;
  const settings = record.settings || {};

  return {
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
    classes: Array.isArray(record.classes)
      ? record.classes.map((schoolClass) => ({
          ...schoolClass,
          id: String(schoolClass.id),
          gradeId: String(schoolClass.gradeId),
        }))
      : defaults.classes,
    subjects: Array.isArray(record.subjects)
      ? record.subjects.map((subject) => ({
          ...subject,
          id: String(subject.id),
          gradeId: String(subject.gradeId),
          cls: subject.cls.map(String),
        }))
      : defaults.subjects,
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
