export const DEFAULT_GRADES = [
  { id: "g7", name: "Grade 7" },
  { id: "g8", name: "Grade 8" },
  { id: "g9", name: "Grade 9" },
  { id: "g10", name: "Grade 10" },
  { id: "g11", name: "Grade 11" },
  { id: "g12", name: "Grade 12" },
];

export const DEFAULT_CLASSES = [
  { id: "class-g7", gradeId: "g7", name: "Grade 7" },
  { id: "class-g8", gradeId: "g8", name: "Grade 8" },
  { id: "class-g9", gradeId: "g9", name: "Grade 9" },
  { id: "class-g12-agric", gradeId: "g12", name: "12AGRIC" },
  { id: "class-g12-art1", gradeId: "g12", name: "12ART 1" },
  { id: "class-g12-art2", gradeId: "g12", name: "12ART 2" },
  { id: "class-g12-art3", gradeId: "g12", name: "12ART 3" },
  { id: "class-g12-business", gradeId: "g12", name: "12BUSINESS CLASSES" },
  { id: "class-g12-science", gradeId: "g12", name: "12SCIENCE" },
  { id: "class-g12-technical", gradeId: "g12", name: "12 TECHNICAL" },
  {
    id: "class-g12-home-economics",
    gradeId: "g12",
    name: "12 HOME ECONOMICS",
  },
];

const JUNIOR_SUBJECTS = [
  { name: "English Language", category: "core" },
  { name: "Mathematics", category: "core" },
  { name: "Science (General Science)", category: "core" },
  { name: "Social and Environmental Studies", category: "core" },
  { name: "Arabic", category: "elective" },
  { name: "French", category: "elective" },
  { name: "Islamic Religious Studies", category: "elective" },
  { name: "Christian Religious Education", category: "elective" },
  { name: "Agricultural Science", category: "elective" },
  { name: "Physical and Health Education", category: "elective" },
  { name: "Literature-in-English", category: "elective" },
  { name: "Home Economics", category: "elective" },
  { name: "Wood Work", category: "elective" },
  { name: "Metal Work", category: "elective" },
  { name: "Technical Drawing", category: "elective" },
];

const GRADE_12_CLASSES = {
  agric: "class-g12-agric",
  art1: "class-g12-art1",
  art2: "class-g12-art2",
  art3: "class-g12-art3",
  business: "class-g12-business",
  science: "class-g12-science",
  technical: "class-g12-technical",
  homeEconomics: "class-g12-home-economics",
};

const GRADE_12_PAPERS = [
  { name: "Civic Education", classes: Object.values(GRADE_12_CLASSES), core: true },
  { name: "Animal Husbandry", classes: [GRADE_12_CLASSES.agric] },
  {
    name: "Government",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  { name: "Business Management", classes: [GRADE_12_CLASSES.business] },
  {
    name: "Health Science",
    classes: [GRADE_12_CLASSES.science, GRADE_12_CLASSES.homeEconomics],
  },
  { name: "Technical Drawing", classes: [GRADE_12_CLASSES.technical] },
  {
    name: "Mathematics",
    classes: Object.values(GRADE_12_CLASSES),
    core: true,
    heavy: true,
  },
  { name: "Horticulture", classes: [GRADE_12_CLASSES.agric] },
  {
    name: "Literature-in-English",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  { name: "Financial Accounting", classes: [GRADE_12_CLASSES.business] },
  { name: "Biology", classes: [GRADE_12_CLASSES.science], heavy: true },
  { name: "Wood Work", classes: [GRADE_12_CLASSES.technical] },
  { name: "Clothing & Textiles", classes: [GRADE_12_CLASSES.homeEconomics] },
  {
    name: "English Language",
    classes: Object.values(GRADE_12_CLASSES),
    core: true,
  },
  { name: "Agricultural Science", classes: [GRADE_12_CLASSES.agric] },
  {
    name: "Physical & Health Education",
    classes: [
      GRADE_12_CLASSES.art1,
      GRADE_12_CLASSES.art2,
      GRADE_12_CLASSES.art3,
      GRADE_12_CLASSES.science,
      GRADE_12_CLASSES.homeEconomics,
    ],
  },
  { name: "Economics", classes: [GRADE_12_CLASSES.business], heavy: true },
  { name: "Metal Work", classes: [GRADE_12_CLASSES.technical] },
  {
    name: "Geography",
    classes: [GRADE_12_CLASSES.agric, GRADE_12_CLASSES.science],
  },
  {
    name: "Geography AND Visual Arts",
    classes: [GRADE_12_CLASSES.art1],
  },
  {
    name: "Visual Arts",
    classes: [GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  { name: "Marketing", classes: [GRADE_12_CLASSES.business] },
  { name: "Auto Mechanic", classes: [GRADE_12_CLASSES.technical] },
  { name: "Foods & Nutrition", classes: [GRADE_12_CLASSES.homeEconomics] },
  {
    name: "Information & Communication Technology",
    classes: [GRADE_12_CLASSES.agric, GRADE_12_CLASSES.science],
  },
  {
    name: "Islamic Studies AND Christian Studies",
    classes: [
      GRADE_12_CLASSES.art1,
      GRADE_12_CLASSES.art2,
      GRADE_12_CLASSES.art3,
      GRADE_12_CLASSES.technical,
    ],
  },
  { name: "Commerce", classes: [GRADE_12_CLASSES.business] },
  { name: "Home Management", classes: [GRADE_12_CLASSES.homeEconomics] },
  {
    name: "General Science",
    classes: [
      GRADE_12_CLASSES.agric,
      GRADE_12_CLASSES.science,
      GRADE_12_CLASSES.homeEconomics,
    ],
    heavy: true,
  },
  {
    name: "History AND Creative Design (Paper 3)",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  {
    name: "Cost Accounting AND Insurance",
    classes: [GRADE_12_CLASSES.business],
  },
  { name: "Applied Electricity", classes: [GRADE_12_CLASSES.technical] },
];

export function getGradeBand(grade) {
  for (const value of [grade?.name, grade?.id]) {
    const labelMatch = /(?:grade|g)\s*[-:]?\s*(\d+)/i.exec(value || "");
    const numberMatch = labelMatch || /\b(\d+)\b/.exec(value || "");
    if (!numberMatch) continue;

    const gradeNumber = Number(numberMatch[1]);
    if (gradeNumber >= 7 && gradeNumber <= 9) return "junior";
    if (gradeNumber >= 10) return "senior";
  }
  return null;
}

export function createDefaultSubjectsForGrade(grade, schoolClasses = []) {
  const gradeId = String(grade.id);
  const gradeBand = getGradeBand(grade);

  if (gradeBand === "junior") {
    const classIds = schoolClasses
      .filter((schoolClass) => schoolClass.gradeId === gradeId)
      .map((schoolClass) => String(schoolClass.id));

    return JUNIOR_SUBJECTS.map((subject, index) => {
      const compulsory = subject.category === "core";
      const assignedClasses = compulsory ? classIds : [];
      return {
        id: `${gradeId}-subject-${index + 1}`,
        gradeId,
        name: subject.name,
        category: subject.category,
        cls: assignedClasses,
        tog: compulsory && assignedClasses.length > 1,
        core: false,
        heavy: false,
      };
    });
  }

  if (gradeBand === "senior") {
    return GRADE_12_PAPERS.map((paper, index) => ({
      id: `${gradeId}-subject-${index + 1}`,
      gradeId,
      name: paper.name,
      cls: [],
      tog: false,
      core: Boolean(paper.core),
      heavy: Boolean(paper.heavy),
    }));
  }

  return [];
}

export const DEFAULT_SUBJECTS = [
  ...DEFAULT_GRADES.filter(({ id }) => ["g7", "g8", "g9"].includes(id)).flatMap(
    (grade) => createDefaultSubjectsForGrade(grade, DEFAULT_CLASSES),
  ),
  ...DEFAULT_GRADES.filter(({ id }) => ["g10", "g11"].includes(id)).flatMap(
    (grade) => createDefaultSubjectsForGrade(grade),
  ),
  ...GRADE_12_PAPERS.map((paper, index) => ({
    id: `g12-subject-${index + 1}`,
    gradeId: "g12",
    name: paper.name,
    cls: paper.classes,
    tog: paper.classes.length > 1,
    core: Boolean(paper.core),
    heavy: Boolean(paper.heavy),
  })),
];
