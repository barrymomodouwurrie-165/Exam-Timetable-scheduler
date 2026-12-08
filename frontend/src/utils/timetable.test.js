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

test("a stream's only paper of the day goes in the first exam time", () => {
  const papers = papersFor(3);
  const dates = ["2026-12-07", "2026-12-08", "2026-12-09"];
  const result = build({ papers, dates, sittings: [morning, afternoon] });
  assert.equal(result.ok, true, result.error);

  for (const paper of papers) {
    assert.equal(result.assignments[paper.id].sittingIndex, 0, paper.id);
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
