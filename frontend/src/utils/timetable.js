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

// Most papers a stream can write in one day, one per exam time.
export const MAX_SITTINGS_PER_DAY = 4;

// Returns a message when the exam times cannot be used, or "" when they can.
// Times must be valid, end after they start, and follow each other in order
// without overlapping, so Paper 1 is always the earliest paper of the day.
export function getSittingsProblem(sittings) {
  if (!Array.isArray(sittings) || !sittings.length) {
    return "Add at least one exam time.";
  }
  if (sittings.length > MAX_SITTINGS_PER_DAY) {
    return `Use at most ${MAX_SITTINGS_PER_DAY} exam times per day.`;
  }
  let previousEnd = null;
  for (const [index, sitting] of sittings.entries()) {
    const start = timeInMinutes(sitting.start);
    const end = timeInMinutes(sitting.end);
    if (start === null || end === null) {
      return `Enter a start and end time for Paper ${index + 1}.`;
    }
    if (end <= start) {
      return `Paper ${index + 1} must end after it starts.`;
    }
    if (previousEnd !== null && start < previousEnd) {
      return `Paper ${index + 1} must start after Paper ${index} ends.`;
    }
    previousEnd = end;
  }
  return "";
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


export function createExamPapers(subjects, classes, combinations = []) {
  const classIds = new Set(classes.map(({ id }) => id));
  const schedulable = subjects
    .filter((subject) => subject.name.trim())
    .map((subject) => ({
      ...subject,
      name: subject.name.trim(),
      cls: [...new Set(subject.cls.filter((id) => classIds.has(id)))],
    }))
    .filter((subject) => subject.cls.length);
  const subjectById = new Map(schedulable.map((subject) => [subject.id, subject]));

  const combinationBySubjectId = new Map();
  for (const combination of combinations) {
    const members = combination.subjectIds
      .map((id) => subjectById.get(id))
      .filter((subject) => subject && !combinationBySubjectId.has(subject.id));
    if (members.length < 2) continue;
    for (const member of members) {
      combinationBySubjectId.set(member.id, { id: combination.id, members });
    }
  }

  const emitted = new Set();
  return schedulable.flatMap((subject) => {
    const combination = combinationBySubjectId.get(subject.id);
    if (!combination) {
      return [
        {
          id: `${subject.id}:${subject.cls.join(",")}`,
          subjectId: subject.id,
          subjectIds: [subject.id],
          name: subject.name,
          classIds: subject.cls,
          early: subject.early,
          heavy: subject.heavy,
        },
      ];
    }

    if (emitted.has(combination.id)) return [];
    emitted.add(combination.id);
    const { members } = combination;
    const group = [...new Set(members.flatMap((member) => member.cls))];
    return [
      {
        id: `combination:${combination.id}:${group.join(",")}`,
        subjectIds: members.map((member) => member.id),
        name: members.map((member) => member.name).join(" / "),
       
    
        labelByClass: Object.fromEntries(
          group.map((classId) => [
            classId,
            members
              .filter((member) => member.cls.includes(classId))
              .map((member) => member.name)
              .join(" / "),
          ]),
        ),
        classIds: group,
        early: members.some((member) => member.early),
        heavy: members.some((member) => member.heavy),
      },
    ];
  });
}

export function paperLabelForClass(paper, classId) {
  return paper.labelByClass?.[classId] ?? paper.name;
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
  preferredAssignments = {},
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
  const sittingsProblem = getSittingsProblem(sittings);
  if (sittingsProblem) {
    return { ok: false, error: sittingsProblem };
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
        error: `${schoolClass.name || "A class"} has ${classPapers.length} papers, but the selected dates and rules allow only ${dates.length * perDaySlotCapacity}. Add exam days or remove/reassign papers.`,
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
    // How many Early papers each class has on each day.
    earlyDayCounts: new Map(),
    paperSlots: new Map(),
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
    state.paperSlots.set(paper.id, slotIndex);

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
      if (heavySeparate && paper.early) {
        state.earlyDayCounts.set(
          countKey,
          (state.earlyDayCounts.get(countKey) || 0) + 1,
        );
      }
    }
  };
 
  const unplace = (state, paper) => {
    const slotIndex = state.paperSlots.get(paper.id);
    const dayIndex = Math.floor(slotIndex / sittings.length);
    const slotPaperIds = state.slotPapers[slotIndex];
    slotPaperIds.splice(slotPaperIds.indexOf(paper.id), 1);
    state.paperSlots.delete(paper.id);

    for (const classId of paper.classIds) {
      state.classSlots.get(classId).delete(slotIndex);
      const countKey = dayCountKey(classId, dayIndex);
      state.classDayCounts.set(countKey, state.classDayCounts.get(countKey) - 1);
      if (heavySeparate && paper.heavy) {
        state.heavyDays.get(classId).delete(dayIndex);
      }
      if (heavySeparate && paper.early) {
        state.earlyDayCounts.set(
          countKey,
          state.earlyDayCounts.get(countKey) - 1,
        );
      }
    }
  };
  const pickSlot = (state, paper, random, earlyHeavyWeight) => {
    let bestSlot;
    let bestScore = Infinity;
    for (let slotIndex = 0; slotIndex < slots; slotIndex += 1) {
      if (!canPlace(state, paper, slotIndex)) continue;

      const dayIndex = Math.floor(slotIndex / sittings.length);
      // Fill the earliest free slot: every exam time of the first day, then
      // the next day, so any empty slots are left at the end of the period.
      const slotOrderScore = slotIndex * 10;
      // Keep Early and Heavy papers on different days for a stream where
      // possible. This is a preference, not a rule: when no other slot is
      // free they may share a day, so no extra exam days are needed.
      const earlyHeavyClashes = heavySeparate
        ? paper.classIds.filter((classId) => {
            const hasHeavy = state.heavyDays.get(classId)?.has(dayIndex);
            const hasEarly =
              (state.earlyDayCounts.get(dayCountKey(classId, dayIndex)) || 0) >
              0;
            return (paper.heavy && hasEarly) || (paper.early && hasHeavy);
          }).length
        : 0;
      const earlyScore = earlyFirst && paper.early ? dayIndex * 100 : 0;
      const slotLoad =
        maxParallel > 0
          ? (state.slotPapers[slotIndex].length / maxParallel) * 4
          : 0;
      const score =
        earlyScore +
        slotOrderScore +
        slotLoad +
        earlyHeavyClashes * earlyHeavyWeight +
        random();

      if (score < bestScore) {
        bestScore = score;
        bestSlot = slotIndex;
      }
    }
    return bestSlot;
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

   
  const preferredSlots = new Map();
  for (const [paperId, assignment] of Object.entries(preferredAssignments)) {
    const { dayIndex, sittingIndex } = assignment || {};
    if (
      paperById.has(paperId) &&
      Number.isInteger(dayIndex) &&
      Number.isInteger(sittingIndex) &&
      dayIndex >= 0 &&
      dayIndex < dates.length &&
      sittingIndex >= 0 &&
      sittingIndex < sittings.length
    ) {
      preferredSlots.set(paperId, dayIndex * sittings.length + sittingIndex);
    }
  }

  // Empty slots a stream has before its last paper. Zero means every stream
  // fills its days from the start, with any free slots only at the end.
  const countGaps = (state) => {
    let gaps = 0;
    for (const takenSlots of state.classSlots.values()) {
      if (!takenSlots.size) continue;
      gaps += Math.max(...takenSlots) + 1 - takenSlots.size;
    }
    return gaps;
  };

  const createsEarlyHeavyClash = (state, paper, slotIndex) => {
    if (!heavySeparate) return false;
    const dayIndex = Math.floor(slotIndex / sittings.length);
    return paper.classIds.some((classId) => {
      const hasHeavy = state.heavyDays.get(classId)?.has(dayIndex);
      const hasEarly =
        (state.earlyDayCounts.get(dayCountKey(classId, dayIndex)) || 0) > 0;
      return (paper.heavy && hasEarly) || (paper.early && hasHeavy);
    });
  };

  // Move papers into earlier empty slots while that closes gaps. Each move
  // must lower the total number of gaps, so the loop always ends.
  const closeGaps = (state, keepEarlyHeavyApart) => {
    let gaps = countGaps(state);
    let moved = true;
    while (moved && gaps > 0) {
      moved = false;
      const movable = pendingPapers
        .filter((paper) => state.paperSlots.has(paper.id))
        .sort(
          (a, b) => state.paperSlots.get(b.id) - state.paperSlots.get(a.id),
        );
      for (const paper of movable) {
        const from = state.paperSlots.get(paper.id);
        unplace(state, paper);
        let placedAt = from;
        for (let to = 0; to < from; to += 1) {
          if (!canPlace(state, paper, to)) continue;
          if (keepEarlyHeavyApart && createsEarlyHeavyClash(state, paper, to)) {
            continue;
          }
          place(state, paper, to);
          const nextGaps = countGaps(state);
          if (nextGaps < gaps) {
            gaps = nextGaps;
            placedAt = to;
            break;
          }
          unplace(state, paper);
        }
        if (placedAt === from) {
          place(state, paper, from);
        } else {
          moved = true;
        }
      }
    }
    return gaps;
  };

  const pendingPapers = papers.filter((paper) => !fixedIds.has(paper.id));
  let best = null;
  const attempts = 100;
  const maxRepairSteps = papers.length * 20;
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
    // Try hard to keep Early and Heavy papers apart first. If that fails or
    // leaves empty slots before the end, ease off and then drop the
    // preference, so it never costs an exam day or a gap.
    const earlyHeavyWeight =
      attempt < attempts * 0.4 ? 1000 : attempt < attempts * 0.7 ? 30 : 0;
    const orderedPapers = [...pendingPapers];
    orderedPapers.sort((a, b) => {
      const priority = (paper) =>
        paper.classIds.length * 100 +
        (heavySeparate && paper.heavy ? 500 : 0) +
        (earlyFirst && paper.early ? 1000 : 0);
      return priority(b) - priority(a) || random() - 0.5;
    });

    let failed = false;
    const keepingSavedLayout = preferredSlots.size && attempt < attempts / 2;

    if (keepingSavedLayout) {
      const queue = [];
      for (const paper of orderedPapers) {
        const slotIndex = preferredSlots.get(paper.id);
        if (slotIndex !== undefined && canPlace(state, paper, slotIndex)) {
          place(state, paper, slotIndex);
        } else {
          queue.push(paper);
        }
      }

     
      const pushCounts = new Map();
      let steps = 0;
      while (queue.length) {
        if (steps++ > maxRepairSteps) {
          failed = true;
          break;
        }
        const paper = queue.shift();
        const freeSlot = pickSlot(state, paper, random, earlyHeavyWeight);
        if (freeSlot !== undefined) {
          place(state, paper, freeSlot);
          continue;
        }

        const options = [];
        for (let slotIndex = 0; slotIndex < slots; slotIndex += 1) {
          const firstSlotOfDay =
            Math.floor(slotIndex / sittings.length) * sittings.length;
          const blockers = new Set();
          for (let sitting = 0; sitting < sittings.length; sitting += 1) {
            for (const paperId of state.slotPapers[firstSlotOfDay + sitting]) {
              const other = paperById.get(paperId);
              if (other.classIds.some((classId) => paper.classIds.includes(classId))) {
                blockers.add(other);
              }
            }
          }
          if ([...blockers].some((other) => fixedIds.has(other.id))) continue;

          const cost = [...blockers].reduce(
            (total, other) => total + 1 + 2 * (pushCounts.get(other.id) || 0),
            random(),
          );
          options.push({ slotIndex, blockers: [...blockers], cost });
        }
        options.sort((a, b) => a.cost - b.cost);

        let placed = false;
        for (const { slotIndex, blockers } of options) {
          const previousSlots = blockers.map((other) => state.paperSlots.get(other.id));
          blockers.forEach((other) => unplace(state, other));
          if (canPlace(state, paper, slotIndex)) {
            place(state, paper, slotIndex);
            for (const other of blockers) {
              pushCounts.set(other.id, (pushCounts.get(other.id) || 0) + 1);
              queue.push(other);
            }
            placed = true;
            break;
          }
          blockers.forEach((other, index) =>
            place(state, other, previousSlots[index]),
          );
        }
        if (!placed) {
          failed = true;
          break;
        }
      }
    } else {
      for (const paper of orderedPapers) {
        const slotIndex = pickSlot(state, paper, random, earlyHeavyWeight);
        if (slotIndex === undefined) {
          failed = true;
          break;
        }
        place(state, paper, slotIndex);
      }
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
      const result = { ok: true, assignments, paperCount: papers.length };
      // A saved layout is kept as it is, so papers do not jump around.
      if (keepingSavedLayout) return result;

      // Otherwise prefer a layout with no empty slots before the end. Later
      // attempts relax the Early and Heavy preference, so a gap it caused
      // can be closed by letting them share a day.
      const gaps = closeGaps(state, earlyHeavyWeight > 0);
      for (const paperId of Object.keys(assignments)) {
        const slotIndex = state.paperSlots.get(paperId);
        assignments[paperId] = {
          dayIndex: Math.floor(slotIndex / sittings.length),
          sittingIndex: slotIndex % sittings.length,
        };
      }
      if (gaps === 0) return result;
      if (!best || gaps < best.gaps) best = { gaps, result };
    }
  }

  if (best) return best.result;

  return {
    ok: false,
    error: "No clash-free arrangement was found. Add exam days or adjust the timetable rules.",
  };
}
