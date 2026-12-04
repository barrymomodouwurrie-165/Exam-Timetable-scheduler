
export const EXAM_TITLES = [
  "Mid-Term",
  "End of First Term",
  "End of Second Term",
  "End of Third Term",
  "Trial",
  "Pre-Mock",
  "Mock",
];

export function normalizeExamTitle(value) {
  return EXAM_TITLES.includes(value) ? value : "";
}

export function timetableTitle(gradeName, examTitle) {
  return [gradeName, normalizeExamTitle(examTitle), "Examination Timetable"]
    .filter(Boolean)
    .join(" ");
}
