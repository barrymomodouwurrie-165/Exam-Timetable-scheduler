// Practicals are written on a different day from the theory and objectives
// papers. They are optional: a senior grade adds only the ones it sits.
// `theory` lists the names the theory subject may have in the catalog.
export const PRACTICALS = [
  { name: "Biology Practicals", theory: ["Biology"] },
  { name: "Chemistry Practicals", theory: ["Chemistry"] },
  { name: "Physics Practicals", theory: ["Physics"] },
  { name: "Agricultural Science Practicals", theory: ["Agricultural Science"] },
  { name: "Wood Work Practicals", theory: ["Wood Work"] },
  { name: "Metal Work Practicals", theory: ["Metal Work"] },
  { name: "Technical Drawing Practicals", theory: ["Technical Drawing"] },
  { name: "Applied Electricity Practicals", theory: ["Applied Electricity"] },
  { name: "Electronics Practicals", theory: ["Electronics"] },
  {
    name: "Auto Mechanic Practicals",
    theory: ["Auto Mechanic", "Auto Mechanics"],
  },
];

// "Woodwork" matches "Wood Work", and "Practical" matches "Practicals".
const nameKey = (name) =>
  name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "")
    .replace(/practicals?$/, "practicals");

// The practicals a grade does not have yet, in catalog order.
export function getAvailablePracticals(gradeSubjects) {
  const existing = new Set(gradeSubjects.map((subject) => nameKey(subject.name)));
  return PRACTICALS.filter((practical) => !existing.has(nameKey(practical.name)));
}

// A new practical subject, ticked for the streams that write its theory paper.
export function createPracticalSubject(practical, gradeId, gradeSubjects, id) {
  const theoryKeys = new Set(practical.theory.map(nameKey));
  const cls = [
    ...new Set(
      gradeSubjects
        .filter((subject) => theoryKeys.has(nameKey(subject.name)))
        .flatMap((subject) => subject.cls),
    ),
  ];
  return {
    id,
    gradeId,
    name: practical.name,
    cls,
    tog: cls.length > 1,
    early: false,
    heavy: false,
  };
}
