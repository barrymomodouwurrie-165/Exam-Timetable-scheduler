import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_SITTINGS_PER_DAY,
  generateTimetable,
  getSittingsProblem,
} from "./timetable.js";

const morning = { id: "1", name: "Paper 1", start: "08:30", end: "10:30" };
const afternoon = { id: "2", name: "Paper 2", start: "11:30", end: "13:30" };

const classes = [
  { id: "a", name: "A" },
  { id: "b", name: "B" },
];

function papersFor(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `paper-${index}`,
    name: `Paper ${index}`,
    classIds: index % 3 === 0 ? ["a", "b"] : [index % 3 === 1 ? "a" : "b"],
  }));
}

function build({ papers, dates, sittings, ...rest }) {
  return generateTimetable({
    classes,
    papers,
    dates,
    sittings,
    maxPerDay: sittings.length,
    maxParallel: 0,
    earlyFirst: false,
    heavySeparate: false,
    seed: 7,
    ...rest,
  });
}

test("exam times must be valid, in order and not overlap", () => {
  assert.equal(getSittingsProblem([morning]), "");
  assert.equal(getSittingsProblem([morning, afternoon]), "");

  assert.notEqual(getSittingsProblem([]), "");
  assert.notEqual(getSittingsProblem([{ ...morning, end: "08:00" }]), "");
  assert.notEqual(getSittingsProblem([{ ...morning, start: "" }]), "");
  assert.match(
    getSittingsProblem([morning, { ...afternoon, start: "10:00" }]),
    /Paper 2 must start after Paper 1 ends/,
  );
  assert.notEqual(getSittingsProblem([afternoon, morning]), "");
  assert.notEqual(
    getSittingsProblem(
      Array.from({ length: MAX_SITTINGS_PER_DAY + 1 }, (_, index) => ({
        id: String(index),
        name: `Paper ${index + 1}`,
        start: `${String(8 + index * 2).padStart(2, "0")}:00`,
        end: `${String(9 + index * 2).padStart(2, "0")}:00`,
      })),
    ),
    "",
  );
});

test("two exam times fit two papers a day without clashes", () => {
  const papers = papersFor(12);
  const dates = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"];

  // Each stream has 8 papers: too many for 4 days with one exam time.
  assert.equal(build({ papers, dates, sittings: [morning] }).ok, false);

  const result = build({ papers, dates, sittings: [morning, afternoon] });
  assert.equal(result.ok, true, result.error);

  const taken = new Set();
  for (const paper of papers) {
    const { dayIndex, sittingIndex } = result.assignments[paper.id];
    assert.ok(sittingIndex === 0 || sittingIndex === 1);
    for (const classId of paper.classIds) {
      const key = `${classId}:${dayIndex}:${sittingIndex}`;
      assert.ok(!taken.has(key), `${classId} has two papers at ${key}`);
      taken.add(key);
    }
  }
});

test("days are filled from the start, leaving free slots only at the end", () => {
  // Each stream has 9 papers: 3 shared and 6 of its own.
  const papers = [
    ...Array.from({ length: 3 }, (_, index) => ({
      id: `shared-${index}`,
      name: `Shared ${index}`,
      classIds: ["a", "b"],
    })),
    ...["a", "b"].flatMap((classId) =>
      Array.from({ length: 6 }, (_, index) => ({
        id: `${classId}-${index}`,
        name: `${classId} ${index}`,
        classIds: [classId],
      })),
    ),
  ];
  const dates = [
    "2026-12-07",
    "2026-12-08",
    "2026-12-09",
    "2026-12-10",
    "2026-12-11",
  ];

  for (let seed = 1; seed <= 10; seed += 1) {
    const result = build({
      papers,
      dates,
      sittings: [morning, afternoon],
      seed,
    });
    assert.equal(result.ok, true, result.error);

    for (const classId of ["a", "b"]) {
      const perDay = [0, 0, 0, 0, 0];
      const lastDay = [];
      for (const paper of papers.filter((item) => item.classIds.includes(classId))) {
        const { dayIndex, sittingIndex } = result.assignments[paper.id];
        perDay[dayIndex] += 1;
        if (dayIndex === 4) lastDay.push(sittingIndex);
      }
      // Four full days of two papers, then one paper in the morning.
      assert.deepEqual(perDay, [2, 2, 2, 2, 1], `${classId}, seed ${seed}`);
      assert.deepEqual(lastDay, [0]);
    }
  }
});

test("a paper can be fixed to the second exam time", () => {
  const papers = papersFor(3);
  const dates = ["2026-12-07", "2026-12-08", "2026-12-09"];
  const result = build({
    papers,
    dates,
    sittings: [morning, afternoon],
    fixedAssignments: { "paper-1": { dayIndex: 2, sittingIndex: 1 } },
  });
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(result.assignments["paper-1"], {
    dayIndex: 2,
    sittingIndex: 1,
  });
});

test("overlapping exam times are reported instead of scheduled", () => {
  const result = build({
    papers: papersFor(3),
    dates: ["2026-12-07"],
    sittings: [morning, { ...afternoon, start: "09:00" }],
  });
  assert.equal(result.ok, false);
  assert.match(result.error, /Paper 2/);
});

test("Early and Heavy papers are kept apart when the period allows it", () => {
  const papers = [
    { id: "maths", name: "Maths", classIds: ["a"], early: true, heavy: true },
    { id: "english", name: "English", classIds: ["a"], early: true },
    { id: "civic", name: "Civic", classIds: ["a"], early: true },
    { id: "physics", name: "Physics", classIds: ["a"], heavy: true },
    { id: "chemistry", name: "Chemistry", classIds: ["a"], heavy: true },
    { id: "history", name: "History", classIds: ["a"] },
    { id: "art", name: "Art", classIds: ["a"] },
    { id: "music", name: "Music", classIds: ["a"] },
  ];
  // Eight papers fill four days exactly, with enough ordinary papers to sit
  // beside each Heavy one.
  const dates = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"];

  for (let seed = 1; seed <= 20; seed += 1) {
    const result = build({
      papers,
      dates,
      sittings: [morning, afternoon],
      earlyFirst: true,
      heavySeparate: true,
      seed,
    });
    assert.equal(result.ok, true, result.error);

    const byDay = new Map();
    for (const paper of papers) {
      const { dayIndex } = result.assignments[paper.id];
      byDay.set(dayIndex, [...(byDay.get(dayIndex) || []), paper]);
    }
    for (const dayPapers of byDay.values()) {
      const heavy = dayPapers.filter((paper) => paper.heavy);
      const early = dayPapers.filter((paper) => paper.early);
      assert.ok(heavy.length <= 1, `two Heavy papers: ${dayPapers.map((p) => p.id)}`);
      if (heavy.length) {
        assert.ok(
          early.every((paper) => paper === heavy[0]),
          `Early and Heavy together: ${dayPapers.map((p) => p.id)}`,
        );
      }
    }
  }

  // Without the ordinary papers, keeping them apart would need four days.
  // With three, Early and Heavy papers share a day instead of the timetable
  // asking for more exam days, but two Heavy papers still never share one.
  const shortPeriod = build({
    papers: papers.filter((paper) => !["art", "music"].includes(paper.id)),
    dates: dates.slice(0, 3),
    sittings: [morning, afternoon],
    earlyFirst: true,
    heavySeparate: true,
  });
  assert.equal(shortPeriod.ok, true, shortPeriod.error);
  const heavyDays = papers
    .filter((paper) => paper.heavy)
    .map((paper) => shortPeriod.assignments[paper.id].dayIndex);
  assert.equal(new Set(heavyDays).size, heavyDays.length);
});
