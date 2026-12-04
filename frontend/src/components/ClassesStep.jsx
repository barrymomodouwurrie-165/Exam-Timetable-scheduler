import { useRef, useMemo, useState } from "react";
import CombinationsPanel from "./CombinationsPanel.jsx";
import PracticalsMenu from "./PracticalsMenu.jsx";
import SubjectList from "./SubjectList.jsx";
import { Icon, Stat, TertiaryButton } from "./UiPrimitives.jsx";
import { getGradeBand } from "../data/defaultSchool.js";
import {
  createPracticalSubject,
  getAvailablePracticals,
} from "../utils/practicals.js";
import { EXAM_TITLES, timetableTitle } from "../utils/examTitle.js";
import { createExamPapers } from "../utils/timetable.js";

const cellInput =
  "min-h-[38px] w-full rounded-md border border-light-outline bg-light-surface px-2.5 font-body text-body-sm text-light-on-surface transition placeholder:text-light-on-surface-variant/60 hover:border-light-on-surface-variant/50 focus:outline-none focus:border-light-primary focus:ring-4 focus:ring-light-primary/15";

function Tick({
  checked,
  onChange,
  label,
  tone = "primary",
  disabled = false,
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className={`h-5 w-5 cursor-pointer rounded-xs ${
        tone === "warning" ? "accent-light-warning" : "accent-light-primary"
      } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:cursor-not-allowed disabled:opacity-35`}
    />
  );
}

function FlagHead({ title, caption, dot }) {
  return (
    <th
      scope="col"
      className="sticky top-0 z-20 min-w-24 whitespace-nowrap border-b border-light-outline bg-light-surface-variant px-2.5 py-2.5 text-center align-bottom"
    >
      <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        {title}
      </span>
      <span className="block font-body text-body-sm font-normal text-light-on-surface-variant">
        {caption}
      </span>
    </th>
  );
}
const ClassesStep = ({
  classes,
  setClasses,
  subjects,
  setSubjects,
  combinations,
  setCombinations,
  isExample,
  examTitle,
  setExamTitle,
  grades,
  selectedGradeId,
  setSelectedGradeId,
  onAddGrade,
  onEdited,
  onClear,
  onBack,
  onNext,
}) => {
  const scrollRef = useRef(null);
  const [newGradeName, setNewGradeName] = useState("");
  const [gradeError, setGradeError] = useState("");
  const papers = useMemo(
    () => createExamPapers(subjects, classes, combinations).length,
    [subjects, classes, combinations],
  );
  const combinedWithById = useMemo(() => {
    const nameById = new Map(
      subjects.map((subject) => [subject.id, subject.name.trim()]),
    );
    return new Map(
      combinations.flatMap((combination) =>
        combination.subjectIds.map((subjectId) => [
          subjectId,
          combination.subjectIds
            .filter((id) => id !== subjectId)
            .map((id) => nameById.get(id) || "Unnamed subject")
            .join(", "),
        ]),
      ),
    );
  }, [subjects, combinations]);
  const namedSubjects = subjects.filter((s) => s.name.trim()).length;
  // Juniors do not sit practicals.
  const isSeniorGrade =
    getGradeBand(grades.find((grade) => grade.id === selectedGradeId)) ===
    "senior";
  const availablePracticals = useMemo(
    () => getAvailablePracticals(subjects),
    [subjects],
  );

  const scrollTable = (opts) =>
    requestAnimationFrame(() =>
      scrollRef.current?.scrollTo({ behavior: "smooth", ...opts }),
    );

  const renameClass = (id, name) => {
    onEdited();
    setClasses((cur) => cur.map((c) => (c.id === id ? { ...c, name } : c)));
  };

  const removeClass = (id) => {
    onEdited();
    setClasses((cur) => cur.filter((c) => c.id !== id));
    setSubjects((cur) =>
      cur.map((subject) => {
        const cls = subject.cls.filter((classId) => classId !== id);
        return { ...subject, cls };
      }),
    );
  };

  const fallbackId = useRef(0);
  const uid = () =>
    globalThis.crypto?.randomUUID?.() ||
    `generated-${Date.now()}-${fallbackId.current++}`;

  const addClass = () => {
    onEdited();
    const id = uid();
    setClasses((cur) => {
      const gradeClassCount = cur.filter(
        (schoolClass) => schoolClass.gradeId === selectedGradeId,
      ).length;
      return [
        ...cur,
        {
          id,
          gradeId: selectedGradeId,
          name: `Stream ${gradeClassCount + 1}`,
        },
      ];
    });
    setSubjects((cur) =>
      cur.map((subject) => {
        if (
          subject.gradeId !== selectedGradeId ||
          subject.category !== "core"
        ) {
          return subject;
        }
        const cls = [...new Set([...subject.cls, String(id)])];
        return { ...subject, cls };
      }),
    );
    scrollTable({ left: 99999 });
  };

  const addGrade = (event) => {
    event.preventDefault();
    const name = newGradeName.trim();
    if (!name) {
      setGradeError("Enter a grade name.");
      return;
    }
    if (!onAddGrade(name)) {
      setGradeError("That grade already exists.");
      return;
    }
    setNewGradeName("");
    setGradeError("");
  };

  const updateSubject = (id, patch) => {
    onEdited();
    setSubjects((cur) =>
      cur.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    );
  };

  const toggleClass = (sid, cid, on) => {
    onEdited();
    setSubjects((cur) =>
      cur.map((subject) => {
        if (subject.id !== sid) return subject;
        if (subject.category === "core" && !on) return subject;
        const cls = on
          ? [...new Set([...subject.cls, String(cid)])]
          : subject.cls.filter((classId) => classId !== cid);
        return { ...subject, cls };
      }),
    );
  };

  const removeSubject = (id) => {
    onEdited();
    setSubjects((cur) =>
      cur.filter((subject) => subject.id !== id || subject.category === "core"),
    );
  };

  const addSubject = () => {
    onEdited();
    const id = uid();
    const category =
      getGradeBand(grades.find((grade) => grade.id === selectedGradeId)) ===
      "junior"
        ? "elective"
        : undefined;
    setSubjects((cur) => [
      ...cur,
      {
        id,
        gradeId: selectedGradeId,
        name: "",
        cls: [],
        category,
        early: false,
        heavy: false,
      },
    ]);
    scrollTable({ top: 99999 });
  };

  const addPractical = (practical) => {
    onEdited();
    const practicalSubject = createPracticalSubject(
      practical,
      selectedGradeId,
      subjects,
      uid(),
    );
    setSubjects((cur) => [...cur, practicalSubject]);
    scrollTable({ top: 99999 });
  };

  return (
    <main
      id="panel-1"
      role="tabpanel"
      aria-labelledby="tab-1"
      tabIndex={0}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-light-outline bg-light-surface p-4">
        <label className="flex min-w-52 flex-col gap-1 font-label text-label-sm text-light-on-surface">
          Examination title
          <select
            className={cellInput}
            value={examTitle}
            onChange={(event) => setExamTitle(event.target.value)}
            aria-describedby="exam-title-help"
          >
            <option value="">No title</option>
            {EXAM_TITLES.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <p
          id="exam-title-help"
          className="min-w-0 flex-1 basis-60 pb-2 font-body text-body-sm text-light-on-surface-variant text-pretty"
        >
          Shown on every grade&rsquo;s timetable, for example &ldquo;
          {timetableTitle(
            grades.find((grade) => grade.id === selectedGradeId)?.name ||
              "Grade 10",
            examTitle,
          )}
          &rdquo;.
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-light-outline bg-light-surface p-4">
        <label className="flex min-w-52 flex-col gap-1 font-label text-label-sm text-light-on-surface">
          Grade to edit
          <select
            className={cellInput}
            value={selectedGradeId}
            onChange={(event) => {
              setSelectedGradeId(event.target.value);
              setGradeError("");
            }}
          >
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>
                {grade.name}
              </option>
            ))}
          </select>
        </label>
        <form
          onSubmit={addGrade}
          className="flex min-w-65 flex-1 items-end gap-2"
        >
          <label className="flex min-w-0 flex-1 flex-col gap-1 font-label text-label-sm text-light-on-surface">
            Add a grade
            <input
              type="text"
              className={cellInput}
              value={newGradeName}
              onChange={(event) => setNewGradeName(event.target.value)}
              placeholder="For example, Grade 13"
              aria-describedby={gradeError ? "grade-error" : undefined}
            />
          </label>
          <TertiaryButton type="submit" icon="plus">
            Add grade
          </TertiaryButton>
        </form>
        {gradeError && (
          <p
            id="grade-error"
            role="alert"
            className="w-full font-body text-body-sm text-light-error"
          >
            {gradeError}
          </p>
        )}
      </div>

      {isExample && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-light-warning/30 bg-light-warning-container p-3.5 text-light-on-warning-container shadow-sm">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-full bg-light-warning/15 text-light-warning">
            <Icon name="info" className="h-5 w-5" />
          </span>
          <p className="min-w-0 flex-1 basis-65 font-body text-body-md text-pretty">
            <strong className="font-semibold">Example school loaded.</strong>{" "}
            The example classes and subjects are only a starting point. Edit
            this grade, or clear its data and start fresh.
          </p>
          <TertiaryButton icon="trash" onClick={onClear}>
            Clear this grade and start fresh
          </TertiaryButton>
        </div>
      )}

      <p className="max-w-[72ch] font-body text-body-md text-light-on-surface-variant text-pretty">
        Add every class or stream in this grade, then tick each one that writes
        a subject. All the streams taking a subject write it on the same date.
      </p>

      <div
        ref={scrollRef}
        className="max-h-[68vh] overflow-auto rounded-lg border border-light-outline bg-light-surface shadow-[0_1px_2px_rgba(19,33,43,0.04),0_8px_24px_-12px_rgba(19,33,43,0.12)]"
      >
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 top-0 z-30 min-w-60 border-b border-r border-light-outline bg-light-surface-variant px-3 py-2.5 text-left align-bottom font-label text-label-sm text-light-on-surface"
              >
                Subject
                <span className="block font-body text-body-sm font-normal text-light-on-surface-variant tabular-nums">
                  {subjects.length} in total
                </span>
              </th>

              {classes.map((c) => {
                const count = subjects.filter((s) =>
                  s.cls.includes(c.id),
                ).length;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    className="sticky top-0 z-20 min-w-44 border-b border-light-outline bg-light-surface-variant px-2.5 py-2.5 text-left align-bottom"
                  >
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        aria-label="Class or stream name"
                        className={`${cellInput} w-34.5 font-label text-label-sm! font-semibold`}
                        value={c.name}
                        onChange={(e) => renameClass(c.id, e.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={`Remove ${c.name || "class"}`}
                        onClick={() => removeClass(c.id)}
                        className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-md text-light-on-surface-variant transition hover:bg-light-error-container hover:text-light-error focus:outline-none focus-visible:ring-4 focus-visible:ring-light-error/20"
                      >
                        <Icon name="x" className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="mt-1.5 inline-flex rounded-full bg-light-primary-container px-2 py-0.5 font-label text-label-xs text-light-primary tabular-nums">
                      {count} {count === 1 ? "subject" : "subjects"}
                    </span>
                  </th>
                );
              })}

              <FlagHead
                title="Early"
                caption="schedule first"
                dot="bg-light-primary"
              />
              <FlagHead
                title="Heavy"
                caption="hard paper"
                dot="bg-light-warning"
              />
              <th
                scope="col"
                aria-label="Remove subject"
                className="sticky top-0 z-20 w-14 border-b border-light-outline bg-light-surface-variant"
              />
            </tr>
          </thead>

          <tbody>
              {subjects.length === 0 ? (
              <tr>
                <td
                  colSpan={classes.length + 4}
                  className="px-4 py-12 text-center font-body text-body-md text-light-on-surface-variant"
                >
                  No subjects yet. Use “Add a subject” below to start.
                </td>
              </tr>
            ) : (
              subjects.map((s, idx) => {
                const b =
                  idx === subjects.length - 1
                    ? ""
                    : "border-b border-light-outline";
                return (
                  <SubjectList
                    key={s.id}
                    s={s}
                    classes={classes}
                    b={b}
                    cellInput={cellInput}
                    updateSubject={updateSubject}
                    toggleClass={toggleClass}
                    removeSubject={removeSubject}
                    combinedWith={combinedWithById.get(s.id)}
                    Tick={Tick}
                    Icon={Icon}
                  />
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <TertiaryButton icon="plus" onClick={addSubject}>
          Add a subject
        </TertiaryButton>
        {isSeniorGrade && (
          <PracticalsMenu
            available={availablePracticals}
            onAdd={addPractical}
          />
        )}
        <TertiaryButton icon="plus" onClick={addClass}>
          Add a class or stream
        </TertiaryButton>
        <span className="rounded-full bg-light-surface-variant px-3 py-1 font-label text-label-sm text-light-on-surface-variant tabular-nums">
          {papers} {papers === 1 ? "paper" : "papers"} will be scheduled
        </span>
      </div>

      <CombinationsPanel
        subjects={subjects}
        combinations={combinations}
        setCombinations={setCombinations}
        selectedGradeId={selectedGradeId}
        onEdited={onEdited}
        newId={uid}
        selectClassName={cellInput}
      />

      <div className="relative overflow-hidden rounded-lg bg-linear-to-r from-light-primary via-emerald-700 to-teal-600 p-xl text-white shadow-[0_18px_36px_-18px_rgba(14,107,87,0.7)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <Stat
                value={classes.length}
                label={classes.length === 1 ? "Class / stream" : "Streams"}
              />
              <Stat
                value={namedSubjects}
                label={namedSubjects === 1 ? "Subject" : "Subjects"}
              />
              <Stat value={papers} label={papers === 1 ? "Paper" : "Papers"} />
            </div>
            {papers === 0 && (
              <p className="font-body text-body-sm text-white/80">
                Name a subject and tick at least one class to continue.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 font-label text-label-md text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
            >
              <Icon name="back" className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              disabled={papers === 0}
              onClick={onNext}
              className="group/btn inline-flex min-h-12 items-center gap-2 rounded-lg bg-white px-5 font-label text-label-md text-light-primary shadow-[0_8px_20px_-8px_rgba(0,0,0,0.4)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.45)] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              Make the timetable
              <Icon
                name="arrow"
                className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5"
              />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};

export default ClassesStep;
