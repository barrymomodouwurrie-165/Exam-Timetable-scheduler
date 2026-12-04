// Keep in step with EXAM_TITLES in backend/models/Timetable.js.
export const EXAM_TITLES = [
  "Mid-Term",
  "End of First Term",
  "End of Second Term",
  "End of Third Term",
  "Trial",
  "Pre-Mock",
  "Mock",
];

// An unknown or missing title is treated as no title.
export function normalizeExamTitle(value) {
  return EXAM_TITLES.includes(value) ? value : "";
}

// "Grade 10 End of First Term Examination Timetable"
export function timetableTitle(gradeName, examTitle) {
  return [gradeName, normalizeExamTitle(examTitle), "Examination Timetable"]
    .filter(Boolean)
    .join(" ");
}
