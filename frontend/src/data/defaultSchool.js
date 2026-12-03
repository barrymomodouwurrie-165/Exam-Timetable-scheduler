export const DEFAULT_GRADES = [
  { id: "g7", name: "Grade 7" },
  { id: "g8", name: "Grade 8" },
  { id: "g9", name: "Grade 9" },
  { id: "g10", name: "Grade 10" },
  { id: "g11", name: "Grade 11" },
  { id: "g12", name: "Grade 12" },
];

// Each stream's name follows the grade number, so "AGRIC" is 10AGRIC in Grade 10.
// Keys and id suffixes must be unique: they become the stream's saved id.
const SENIOR_STREAMS = [
  { key: "agric", name: "AGRIC" },
  { key: "art1", name: "ART 1" },
  { key: "art2", name: "ART 2" },
  { key: "art3", name: "ART 3" },
  { key: "business", name: "BUSINESS CLASSES" },
  { key: "science", name: "SCIENCE 1" },
  { key: "science2", idSuffix: "science-2", name: "SCIENCE 2" },
  { key: "technical", name: " TECHNICAL" },
  { key: "homeEconomics", idSuffix: "home-economics", name: " HOME ECONOMICS" },
];

export function createDefaultClassesForGrade(grade) {
  if (getGradeBand(grade) !== "senior") return [];
  const gradeNumber =
    /\d+/.exec(grade.name || "")?.[0] || /\d+/.exec(grade.id || "")?.[0];
  if (!gradeNumber) return [];

  return SENIOR_STREAMS.map((stream) => ({
    id: `class-${grade.id}-${stream.idSuffix || stream.key}`,
    gradeId: String(grade.id),
    name: `${gradeNumber}${stream.name}`,
  }));
}

export const DEFAULT_CLASSES = [
  { id: "class-g7", gradeId: "g7", name: "Grade 7" },
  { id: "class-g8", gradeId: "g8", name: "Grade 8" },
  { id: "class-g9", gradeId: "g9", name: "Grade 9" },
  ...["g10", "g11", "g12"].flatMap((gradeId) =>
    createDefaultClassesForGrade({
      id: gradeId,
      name: `Grade ${gradeId.slice(1)}`,
    }),
  ),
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

const GRADE_12_CLASSES = Object.fromEntries(
  SENIOR_STREAMS.map((stream) => [
    stream.key,
    `class-g12-${stream.idSuffix || stream.key}`,
  ]),
);
const SCIENCE_STREAMS = [GRADE_12_CLASSES.science, GRADE_12_CLASSES.science2];

const GRADE_12_PAPERS = [
  { name: "Civic Education", classes: Object.values(GRADE_12_CLASSES), early: true },
  { name: "Animal Husbandry", classes: [GRADE_12_CLASSES.agric] },
  {
    name: "Government",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  { name: "Business Management", classes: [GRADE_12_CLASSES.business] },
  {
    name: "Health Science",
    classes: [...SCIENCE_STREAMS, GRADE_12_CLASSES.homeEconomics],
  },
  { name: "Technical Drawing", classes: [GRADE_12_CLASSES.technical] },
  {
    name: "Mathematics",
    classes: Object.values(GRADE_12_CLASSES),
    early: true,
    heavy: true,
  },
  { name: "Horticulture", classes: [GRADE_12_CLASSES.agric] },
  {
    name: "Literature-in-English",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  { name: "Financial Accounting", classes: [GRADE_12_CLASSES.business] },
  { name: "Biology", classes: [...SCIENCE_STREAMS], heavy: true },
  { name: "Wood Work", classes: [GRADE_12_CLASSES.technical] },
  { name: "Clothing & Textiles", classes: [GRADE_12_CLASSES.homeEconomics] },
  {
    name: "English Language",
    classes: Object.values(GRADE_12_CLASSES),
    early: true,
  },
  { name: "Agricultural Science", classes: [GRADE_12_CLASSES.agric] },
  {
    name: "Physical & Health Education",
    classes: [
      GRADE_12_CLASSES.art1,
      GRADE_12_CLASSES.art2,
      GRADE_12_CLASSES.art3,
      ...SCIENCE_STREAMS,
      GRADE_12_CLASSES.homeEconomics,
    ],
  },
  { name: "Economics", classes: [GRADE_12_CLASSES.business], heavy: true },
  { name: "Metal Work", classes: [GRADE_12_CLASSES.technical] },
  {
    name: "Geography",
    classes: [GRADE_12_CLASSES.agric, ...SCIENCE_STREAMS, GRADE_12_CLASSES.art1],
  },
  {
    name: "Visual Arts",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  { name: "Marketing", classes: [GRADE_12_CLASSES.business] },
  { name: "Auto Mechanic", classes: [GRADE_12_CLASSES.technical] },
  { name: "Foods & Nutrition", classes: [GRADE_12_CLASSES.homeEconomics] },
  {
    name: "Information & Communication Technology",
    classes: [GRADE_12_CLASSES.agric, ...SCIENCE_STREAMS],
  },
  {
    name: "Islamic Studies",
    classes: [
      GRADE_12_CLASSES.art1,
      GRADE_12_CLASSES.art2,
      GRADE_12_CLASSES.art3,
      GRADE_12_CLASSES.technical,
    ],
  },
  {
    name: "Christian Studies",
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
      ...SCIENCE_STREAMS,
      GRADE_12_CLASSES.homeEconomics,
    ],
    heavy: true,
  },
  {
    name: "History",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  {
    name: "Creative Design (Paper 3)",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  { name: "Cost Accounting", classes: [GRADE_12_CLASSES.business] },
  { name: "Insurance", classes: [GRADE_12_CLASSES.business] },
  { name: "Applied Electricity", classes: [GRADE_12_CLASSES.technical] },
  { name: "Chemistry", classes: [...SCIENCE_STREAMS], heavy: true },
  { name: "Physics", classes: [...SCIENCE_STREAMS], heavy: true },
  {
    name: "Further Mathematics",
    classes: [...SCIENCE_STREAMS],
    heavy: true,
  },
  {
    name: "Arabic",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  {
    name: "French",
    classes: [GRADE_12_CLASSES.art1, GRADE_12_CLASSES.art2, GRADE_12_CLASSES.art3],
  },
  { name: "Crop Husbandry", classes: [GRADE_12_CLASSES.agric] },
  { name: "Fisheries", classes: [GRADE_12_CLASSES.agric] },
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
        early: compulsory,
        heavy: false,
      };
    });
  }

  if (gradeBand === "senior") {
    const gradeClassIdsByStream = new Map(
      SENIOR_STREAMS.map((stream) => [
        stream.key,
        schoolClasses.find(
          (schoolClass) =>
            schoolClass.id ===
            `class-${gradeId}-${stream.idSuffix || stream.key}`,
        )?.id,
      ]),
    );
    const streamByGrade12ClassId = new Map(
      Object.entries(GRADE_12_CLASSES).map(([stream, classId]) => [
        classId,
        stream,
      ]),
    );

    return GRADE_12_PAPERS.map((paper, index) => ({
      id: `${gradeId}-subject-${index + 1}`,
      gradeId,
      name: paper.name,
      cls: paper.classes
        .map((classId) => {
          const stream = streamByGrade12ClassId.get(classId);
          return stream ? gradeClassIdsByStream.get(stream) : undefined;
        })
        .filter(Boolean),
      tog: paper.classes.length > 1,
      early: Boolean(paper.early),
      heavy: Boolean(paper.heavy),
    }));
  }

  return [];
}

// Islamic and Christian studies are normally written together as one unit.
export function createDefaultCombinationsForGrade(grade, subjects) {
  const gradeId = String(grade.id);
  const gradeSubjects = subjects.filter((subject) => subject.gradeId === gradeId);
  const islamic = gradeSubjects.filter((subject) => /islamic/i.test(subject.name));
  const christian = gradeSubjects.filter((subject) => /christian/i.test(subject.name));
  if (islamic.length !== 1 || christian.length !== 1) return [];

  return [
    {
      id: `${gradeId}-combination-religious-studies`,
      gradeId,
      subjectIds: [islamic[0].id, christian[0].id],
    },
  ];
}

export const DEFAULT_SUBJECTS = [
  ...DEFAULT_GRADES.filter(({ id }) => ["g7", "g8", "g9"].includes(id)).flatMap(
    (grade) => createDefaultSubjectsForGrade(grade, DEFAULT_CLASSES),
  ),
  ...DEFAULT_GRADES.filter(({ id }) => ["g10", "g11", "g12"].includes(id)).flatMap(
    (grade) => createDefaultSubjectsForGrade(grade, DEFAULT_CLASSES),
  ),
];

export const DEFAULT_COMBINATIONS = DEFAULT_GRADES.flatMap((grade) =>
  createDefaultCombinationsForGrade(grade, DEFAULT_SUBJECTS),
);
