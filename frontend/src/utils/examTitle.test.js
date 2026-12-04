import assert from "node:assert/strict";
import { test } from "node:test";
import { timetableTitle } from "./examTitle.js";
import {
  configurationFromTimetable,
  createDefaultConfiguration,
  createTimetablePayload,
} from "./workspaceTimetable.js";
import { timetablePdfFileName } from "./timetablePdf.js";

test("the timetable title joins the grade and the examination title", () => {
  assert.equal(
    timetableTitle("Grade 10", "End of First Term"),
    "Grade 10 End of First Term Examination Timetable",
  );
  assert.equal(timetableTitle("Grade 12", "Mock"), "Grade 12 Mock Examination Timetable");
  assert.equal(timetableTitle("Grade 9", ""), "Grade 9 Examination Timetable");
  assert.equal(timetableTitle("Grade 9", "Unknown"), "Grade 9 Examination Timetable");
  assert.equal(
    timetablePdfFileName("Kotu School", timetableTitle("Grade 10", "Pre-Mock")),
    "kotu-school-grade-10-pre-mock-examination-timetable.pdf",
  );
});

test("the examination title is saved with the settings", () => {
  const configuration = createDefaultConfiguration();
  assert.equal(configuration.examTitle, "");
  configuration.examTitle = "End of Second Term";

  const payload = createTimetablePayload(configuration);
  assert.equal(payload.settings.examTitle, "End of Second Term");
  assert.equal(configurationFromTimetable(payload).examTitle, "End of Second Term");

  // Workspaces saved before titles existed have none.
  const { examTitle, ...olderSettings } = payload.settings;
  assert.equal(examTitle, "End of Second Term");
  assert.equal(
    configurationFromTimetable({ ...payload, settings: olderSettings }).examTitle,
    "",
  );
});
