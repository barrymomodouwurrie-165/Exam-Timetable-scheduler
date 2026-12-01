function parseIsoDate(value) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

function timeInMinutes(value) {
  if (!/^\d{2}:\d{2}$/.test(value || "")) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function getExamDates(startDate, endDate, noExamWeekdays, daysOff) {
  const start = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);
  if (!start || !end || end < start || (end - start) / 864e5 > 730) {
    return [];
  }

  const excludedWeekdays = new Set(noExamWeekdays);
  const excludedDates = new Set(daysOff);
  const dates = [];

  for (const date = new Date(start); date <= end; date.setUTCDate(date.getUTCDate() + 1)) {
    const isoDate = date.toISOString().slice(0, 10);
    if (
      !excludedWeekdays.has(date.getUTCDay()) &&
      !excludedDates.has(isoDate)
    ) {
      dates.push(isoDate);
    }
  }

  return dates;
}

export function createExamPapers(subjects, classes) {
  const classIds = new Set(classes.map(({ id }) => id));

  return subjects.flatMap((subject) => {
    if (!subject.name.trim()) return [];

    const assignedClassIds = [
      ...new Set(subject.cls.filter((id) => classIds.has(id))),
    ];
    if (!assignedClassIds.length) return [];

    const classGroups = subject.tog
      ? [assignedClassIds]
      : assignedClassIds.map((id) => [id]);

    return classGroups.map((group) => ({
      id: `${subject.id}:${group.join(",")}`,
      subjectId: subject.id,
      name: subject.name.trim(),
      classIds: group,
      early: subject.core,
      heavy: subject.heavy,
    }));
  });
}

export function generateTimetable({
  classes,
  papers,
  dates,
  sittings,
  maxPerDay,
  maxParallel,
  earlyFirst,
  heavySeparate,
  fixedAssignments = {},
  seed = Date.now(),
}) {
  if (!dates.length) {
    return {
      ok: false,
      error: "No exam days are available. Check the date range, weekdays, and days off.",
    };
  }
  if (!sittings.length) {
    return { ok: false, error: "Add at least one sitting before building the timetable." };
  }
  if (
    sittings.some((sitting) => {
      const start = timeInMinutes(sitting.start);
      const end = timeInMinutes(sitting.end);
      return !sitting.name.trim() || start === null || end === null || end <= start;
    })
  ) {
    return {
      ok: false,
      error: "Check each sitting has a name and a valid end time after its start time.",
    };
  }
  if (!Number.isInteger(maxPerDay) || maxPerDay < 1) {
    return { ok: false, error: "The daily paper limit must be at least one." };
  }
  if (!Number.isInteger(maxParallel) || maxParallel < 0) {
    return { ok: false, error: "The simultaneous paper limit cannot be negative." };
  }
  if (!papers.length) {
    return {
      ok: false,
      error: "Add a named subject and assign it to at least one class before building the timetable.",
    };
  }

  const classPaperCounts = new Map(
    classes.map(({ id }) => [
      id,
      papers.filter((paper) => paper.classIds.includes(id)),
    ]),
  );
  const perDaySlotCapacity = Math.min(maxPerDay, sittings.length);
  for (const schoolClass of classes) {
    const classPapers = classPaperCounts.get(schoolClass.id);
    if (classPapers.length > dates.length * perDaySlotCapacity) {
      return {
        ok: false,
        error: `${schoolClass.name || "A class"} has ${classPapers.length} papers, but the selected dates and rules allow only ${dates.length * perDaySlotCapacity}. Add exam days or increase the available daily slots by adjusting the daily limit and sittings.`,
      };
    }
    if (
      heavySeparate &&
      classPapers.filter((paper) => paper.heavy).length > dates.length
    ) {
      return {
        ok: false,
        error: `${schoolClass.name || "A class"} has more heavy papers than available exam days. Add exam days or turn off the heavy-paper separation rule.`,
      };
    }
  }
  if (
    maxParallel > 0 &&
    papers.length > dates.length * sittings.length * maxParallel
  ) {
    return {
      ok: false,
      error: "The simultaneous paper limit is too low for the number of papers and available sittings.",
    };
  }

  const slots = dates.length * sittings.length;
  const paperById = new Map(papers.map((paper) => [paper.id, paper]));
  const dayCountKey = (classId, dayIndex) => `${classId}:${dayIndex}`;
  const createState = () => ({
    slotPapers: Array.from({ length: slots }, () => []),
    classSlots: new Map(classes.map(({ id }) => [id, new Set()])),
    classDayCounts: new Map(),
    heavyDays: new Map(classes.map(({ id }) => [id, new Set()])),
  });
  const canPlace = (state, paper, slotIndex) => {
    if (maxParallel > 0 && state.slotPapers[slotIndex].length >= maxParallel) {
      return false;
    }

    const dayIndex = Math.floor(slotIndex / sittings.length);
    return paper.classIds.every((classId) => {
      if (state.classSlots.get(classId)?.has(slotIndex)) return false;
      if (
        (state.classDayCounts.get(dayCountKey(classId, dayIndex)) || 0) >=
        maxPerDay
      ) {
        return false;
      }
      if (
        heavySeparate &&
        paper.heavy &&
        state.heavyDays.get(classId)?.has(dayIndex)
      ) {
        return false;
      }
      return true;
    });
  };
  const place = (state, paper, slotIndex) => {
    const dayIndex = Math.floor(slotIndex / sittings.length);
    state.slotPapers[slotIndex].push(paper.id);

    for (const classId of paper.classIds) {
      state.classSlots.get(classId).add(slotIndex);
      const countKey = dayCountKey(classId, dayIndex);
      state.classDayCounts.set(
        countKey,
        (state.classDayCounts.get(countKey) || 0) + 1,
      );
      if (heavySeparate && paper.heavy) {
        state.heavyDays.get(classId).add(dayIndex);
      }
    }
  };

  const fixedPapers = [];
  const fixedIds = new Set();
  for (const [paperId, assignment] of Object.entries(fixedAssignments)) {
    const paper = paperById.get(paperId);
    if (!paper) continue;

    const { dayIndex, sittingIndex } = assignment;
    if (
      !Number.isInteger(dayIndex) ||
      !Number.isInteger(sittingIndex) ||
      dayIndex < 0 ||
      dayIndex >= dates.length ||
      sittingIndex < 0 ||
      sittingIndex >= sittings.length
    ) {
      return {
        ok: false,
        error: "A fixed paper no longer fits the current exam period. Clear fixed moves or adjust the dates and sittings.",
      };
    }
    fixedPapers.push({
      paper,
      slotIndex: dayIndex * sittings.length + sittingIndex,
    });
    fixedIds.add(paperId);
  }

  const randomForSeed = (attempt) => {
    let randomState = (Number(seed) + attempt) >>> 0;
    if (!randomState) randomState = 0x9e3779b9;
    return () => {
      randomState ^= randomState << 13;
      randomState ^= randomState >>> 17;
      randomState ^= randomState << 5;
      return (randomState >>> 0) / 4294967296;
    };
  };

  const pendingPapers = papers.filter((paper) => !fixedIds.has(paper.id));
  const attempts = 100;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const state = createState();
    for (const { paper, slotIndex } of fixedPapers) {
      if (!canPlace(state, paper, slotIndex)) {
        return {
          ok: false,
          error: "Fixed papers now conflict with the current rules. Clear fixed moves or adjust the timetable settings.",
        };
      }
      place(state, paper, slotIndex);
    }

    const random = randomForSeed(attempt);
    const orderedPapers = [...pendingPapers];
    orderedPapers.sort((a, b) => {
      const priority = (paper) =>
        paper.classIds.length * 100 +
        (heavySeparate && paper.heavy ? 500 : 0) +
        (earlyFirst && paper.early ? 1000 : 0);
      return priority(b) - priority(a) || random() - 0.5;
    });

    let failed = false;
    for (const paper of orderedPapers) {
      const candidates = [];
      for (let slotIndex = 0; slotIndex < slots; slotIndex += 1) {
        if (canPlace(state, paper, slotIndex)) candidates.push(slotIndex);
      }
      if (!candidates.length) {
        failed = true;
        break;
      }

      const scores = new Map();
      for (const slotIndex of candidates) {
        const dayIndex = Math.floor(slotIndex / sittings.length);
        const classLoads = paper.classIds.map(
          (classId) =>
            state.classDayCounts.get(dayCountKey(classId, dayIndex)) || 0,
        );
        const totalClassLoad = classLoads.reduce((total, count) => total + count, 0);
        const fullestClassLoad = Math.max(0, ...classLoads);
        const earlyScore = earlyFirst && paper.early ? dayIndex * 100 : 0;
        const slotLoad =
          maxParallel > 0
            ? (state.slotPapers[slotIndex].length / maxParallel) * 4
            : 0;

        scores.set(
          slotIndex,
          earlyScore +
            fullestClassLoad * 10 +
            totalClassLoad * 2 +
            slotLoad +
            random(),
        );
      }
      candidates.sort((a, b) => scores.get(a) - scores.get(b));
      place(state, paper, candidates[0]);
    }

    if (!failed) {
      const assignments = {};
      for (let slotIndex = 0; slotIndex < state.slotPapers.length; slotIndex += 1) {
        for (const paperId of state.slotPapers[slotIndex]) {
          assignments[paperId] = {
            dayIndex: Math.floor(slotIndex / sittings.length),
            sittingIndex: slotIndex % sittings.length,
          };
        }
      }
      return { ok: true, assignments, paperCount: papers.length };
    }
  }

  return {
    ok: false,
    error: "No clash-free arrangement was found. Add exam days or adjust the timetable rules.",
  };
}
