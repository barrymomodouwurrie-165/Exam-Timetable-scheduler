import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createPracticalSubject,
  getAvailablePracticals,
  PRACTICALS,
} from "./practicals.js";
import { DEFAULT_SUBJECTS } from "../data/defaultSchool.js";

test("practicals are not in any grade's default subjects", () => {
  const names = new Set(PRACTICALS.map(({ name }) => name));
  assert.ok(DEFAULT_SUBJECTS.every((subject) => !names.has(subject.name)));
});

test("a grade is offered only the practicals it does not have", () => {
  const available = getAvailablePracticals([
    { name: "Biology" },
    { name: "Woodwork Practical" },
    { name: " physics practicals " },
  ]).map(({ name }) => name);
  assert.equal(available.length, PRACTICALS.length - 2);
  assert.ok(available.includes("Biology Practicals"));
  assert.ok(!available.includes("Wood Work Practicals"));
  assert.ok(!available.includes("Physics Practicals"));
});

test("a practical is ticked for the streams that write its theory paper", () => {
  const g12 = DEFAULT_SUBJECTS.filter((subject) => subject.gradeId === "g12");
  const practical = (name) => PRACTICALS.find((item) => item.name === name);

  const biology = createPracticalSubject(
    practical("Biology Practicals"),
    "g12",
    g12,
    "new-id",
  );
  assert.deepEqual(biology, {
    id: "new-id",
    gradeId: "g12",
    name: "Biology Practicals",
    cls: ["class-g12-science", "class-g12-science-2"],
    tog: true,
    early: false,
    heavy: false,
  });

  assert.deepEqual(
    createPracticalSubject(practical("Auto Mechanic Practicals"), "g12", g12, "x")
      .cls,
    ["class-g12-technical"],
  );
  assert.deepEqual(
    createPracticalSubject(practical("Electronics Practicals"), "g12", g12, "y")
      .cls,
    ["class-g12-technical"],
  );
});
