import { useMemo, useRef, useState } from "react";
import ClassesStep from "../components/ClassesStep";
import SchoolWorkspaceSelector from "../components/SchoolWorkspaceSelector.jsx";
import SetUpStep from "../components/SetUpStep";
import TimetableStep from "../components/TimetableStep.jsx";
import WizardNavigation from "../components/WizardNavigation.jsx";
import { Icon } from "../components/UiPrimitives.jsx";
import {
  DEFAULT_CLASSES,
  DEFAULT_GRADES,
  DEFAULT_SUBJECTS,
} from "../data/defaultSchool.js";
import { countExamDays } from "../utils/examSetup.js";

const SettingsPage = () => {
  const [step, setStep] = useState(0);

  const [startDate, setStartDate] = useState("2026-11-30");
  const [endDate, setEndDate] = useState("2026-12-14");
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [noExamWeekdays, setNoExamWeekdays] = useState([6, 0]);
  const [daysOff, setDaysOff] = useState(["2026-12-03", "2026-12-04"]);
  const [dayOffInput, setDayOffInput] = useState("");

  const [sittings, setSittings] = useState([
    { id: 1, name: "Examination", start: "08:30", end: "12:00" },
  ]);

  const maxPerDay = 1;
  const [maxParallel, setMaxParallel] = useState("0");
  const [earlyFirst, setEarlyFirst] = useState(true);
  const [heavySeparate, setHeavySeparate] = useState(true);

  const [grades, setGrades] = useState(DEFAULT_GRADES);
  const [selectedGradeId, setSelectedGradeId] = useState("g12");
  const nextGradeId = useRef(1);
  const [classes, setClasses] = useState(DEFAULT_CLASSES);

  const [subjects, setSubjects] = useState(DEFAULT_SUBJECTS);
  const [isExample, setIsExample] = useState(true);

  const selectedGrade = grades.find((grade) => grade.id === selectedGradeId);
  const gradeClasses = useMemo(
    () => classes.filter((schoolClass) => schoolClass.gradeId === selectedGradeId),
    [classes, selectedGradeId],
  );
  const gradeSubjects = useMemo(
    () => subjects.filter((subject) => subject.gradeId === selectedGradeId),
    [subjects, selectedGradeId],
  );

  const examDays = useMemo(
    () => countExamDays(startDate, endDate, noExamWeekdays, daysOff),
    [startDate, endDate, noExamWeekdays, daysOff],
  );

  const toggleWeekday = (day) =>
    setNoExamWeekdays((cur) =>
      cur.includes(day) ? cur.filter((d) => d !== day) : [...cur, day],
    );

  const addDayOff = () => {
    if (!dayOffInput || daysOff.includes(dayOffInput)) return;
    setDaysOff((cur) => [...cur, dayOffInput].sort());
    setDayOffInput("");
  };

  const updateSitting = (id, field, value) =>
    setSittings((cur) =>
      cur.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    );

  const addGrade = (name) => {
    const normalizedName = name.trim().toLocaleLowerCase();
    if (
      grades.some(
        (grade) => grade.name.trim().toLocaleLowerCase() === normalizedName,
      )
    ) {
      return false;
    }

    const id = `grade-${nextGradeId.current++}`;
    setGrades((current) => [...current, { id, name: name.trim() }]);
    setSelectedGradeId(id);
    setIsExample(false);
    return true;
  };

  const clearSelectedGrade = () => {
    setClasses((current) =>
      current.filter((schoolClass) => schoolClass.gradeId !== selectedGradeId),
    );
    setSubjects((current) =>
      current.filter((subject) => subject.gradeId !== selectedGradeId),
    );
    setIsExample(false);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-light-background px-8 pb-16 pt-4 font-body text-light-on-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-85 bg-linear-to-b from-light-primary-container/70 via-light-primary-container/20 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-295">
        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="inline-flex h-14 w-14 flex-none items-center justify-center rounded-lg bg-linear-to-br from-light-primary to-teal-500 text-white shadow-[0_10px_24px_-8px_rgba(14,107,87,0.6)]">
            <Icon name="calendar" className="h-7 w-7" />
          </span>
          <div>
            <h1 className="font-headline text-headline-lg-mobile text-light-on-background text-balance sm:text-headline-lg text-xl font-bold">
              Exam Timetable Maker
            </h1>
            <p className="mt-1 max-w-[62ch] font-body text-body-md text-light-on-surface-variant text-pretty">
              Enter your classes and subjects once. The timetable is built for
              you with no clashes, and you can move any paper by hand
              afterwards.
            </p>
          </div>
        </header>

        <SchoolWorkspaceSelector onSelect={setSelectedSchool} />

        {selectedSchool ? (
          <>
            <WizardNavigation activeStep={step} onStepChange={setStep} />

            {step === 0 ? (
              <SetUpStep
                startDate={startDate}
                endDate={endDate}
                noExamWeekdays={noExamWeekdays}
                daysOff={daysOff}
                dayOffInput={dayOffInput}
                setStartDate={setStartDate}
                setEndDate={setEndDate}
                setNoExamWeekdays={setNoExamWeekdays}
                setDaysOff={setDaysOff}
                setDayOffInput={setDayOffInput}
                updateSitting={updateSitting}
                addDayOff={addDayOff}
                examDays={examDays}
                toggleWeekday={toggleWeekday}
                sittings={sittings}
                maxParallel={maxParallel}
                setMaxParallel={setMaxParallel}
                earlyFirst={earlyFirst}
                setEarlyFirst={setEarlyFirst}
                heavySeparate={heavySeparate}
                setHeavySeparate={setHeavySeparate}
                setStep={setStep}
              />
            ) : step === 1 ? (
              <ClassesStep
                classes={gradeClasses}
                setClasses={setClasses}
                subjects={gradeSubjects}
                setSubjects={setSubjects}
                isExample={isExample}
                grades={grades}
                selectedGradeId={selectedGradeId}
                setSelectedGradeId={setSelectedGradeId}
                onAddGrade={addGrade}
                onEdited={() => setIsExample(false)}
                onClear={clearSelectedGrade}
                onBack={() => setStep(0)}
                onNext={() => setStep(2)}
              />
            ) : null}

            <TimetableStep
              active={step === 2}
              classes={gradeClasses}
              subjects={gradeSubjects}
              grades={grades}
              selectedGradeId={selectedGradeId}
              setSelectedGradeId={setSelectedGradeId}
              gradeName={selectedGrade?.name || "Selected grade"}
              schoolName={selectedSchool.name}
              startDate={startDate}
              endDate={endDate}
              noExamWeekdays={noExamWeekdays}
              daysOff={daysOff}
              sittings={sittings}
              maxPerDay={maxPerDay}
              maxParallel={maxParallel}
              earlyFirst={earlyFirst}
              heavySeparate={heavySeparate}
              onBack={() => setStep(1)}
            />
          </>
        ) : (
          <div
            className="rounded-lg border border-dashed border-light-outline bg-light-surface/70 px-5 py-8 text-center"
            role="status"
          >
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Select a school workspace to continue
            </h2>
            <p className="mt-2 font-body text-body-sm text-light-on-surface-variant">
              Your timetable setup will appear here after you select or create a
              school above.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
