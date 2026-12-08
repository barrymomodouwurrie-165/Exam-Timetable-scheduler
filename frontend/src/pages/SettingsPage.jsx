import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createSchoolScopedApi } from "../api/client.js";
import ClassesStep from "../components/ClassesStep";
import SetUpStep from "../components/SetUpStep";
import TimetableStep from "../components/TimetableStep.jsx";
import WizardNavigation from "../components/WizardNavigation.jsx";
import { Icon } from "../components/UiPrimitives.jsx";
import { countExamDays } from "../utils/examSetup.js";
import { MAX_SITTINGS_PER_DAY } from "../utils/timetable.js";
import {
  createDefaultClassesForGrade,
  createDefaultCombinationsForGrade,
  createDefaultSubjectsForGrade,
} from "../data/defaultSchool.js";
import {
  CURRICULUM_VERSION,
  configurationFromTimetable,
  createDefaultConfiguration,
  createTimetablePayload,
  getConfigurationProblem,
  pruneCombinations,
  scheduleMatchesRecord,
} from "../utils/workspaceTimetable.js";

const AUTOSAVE_DELAY_MS = 700;

function getNextGradeNumber(grades) {
  return (
    grades.reduce((nextNumber, grade) => {
      const match = /^grade-(\d+)$/.exec(grade.id);
      return match ? Math.max(nextNumber, Number(match[1]) + 1) : nextNumber;
    }, 1)
  );
}

const SettingsPage = ({ school, onSignOut }) => {
  const [step, setStep] = useState(0);
  const [configuration, setConfiguration] = useState(
    createDefaultConfiguration,
  );
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [dayOffInput, setDayOffInput] = useState("");
  const [isExample, setIsExample] = useState(true);
  const [workspaceLoad, setWorkspaceLoad] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveState, setSaveState] = useState(null);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const nextGradeId = useRef(1);
  const recordIdBySchool = useRef(new Map());
  const saveQueue = useRef(Promise.resolve());
  const saveTimers = useRef(new Map());

  const {
    startDate,
    endDate,
    noExamWeekdays,
    daysOff,
    sittings,
    maxPerDay,
    maxParallel,
    earlyFirst,
    heavySeparate,
    examTitle,
    grades,
    selectedGradeId,
    classes,
    subjects,
    combinations,
    schedules,
  } = configuration;
  const schoolId = school._id;
  const currentWorkspaceLoad =
    workspaceLoad?.schoolId === schoolId ? workspaceLoad : null;
  const workspaceLoadError =
    currentWorkspaceLoad?.status === "error"
      ? currentWorkspaceLoad.error
      : "";
  const workspaceReady = currentWorkspaceLoad?.status === "ready";
  const currentSaveState =
    saveState?.schoolId === schoolId ? saveState : null;
  const timetablePayload = useMemo(
    () => createTimetablePayload(configuration),
    [configuration],
  );
  const payloadSnapshot = useMemo(
    () => JSON.stringify(timetablePayload),
    [timetablePayload],
  );
  const configurationProblem = useMemo(
    () => getConfigurationProblem(configuration),
    [configuration],
  );

  const updateConfigurationField = (field, valueOrUpdater) => {
    setConfiguration((current) => ({
      ...current,
      [field]:
        typeof valueOrUpdater === "function"
          ? valueOrUpdater(current[field])
          : valueOrUpdater,
    }));
  };

  const setStartDate = (value) => updateConfigurationField("startDate", value);
  const setEndDate = (value) => updateConfigurationField("endDate", value);
  const setNoExamWeekdays = (value) =>
    updateConfigurationField("noExamWeekdays", value);
  const setDaysOff = (value) => updateConfigurationField("daysOff", value);
  // Each exam time is one paper slot, named by its order, and the daily
  // paper limit follows the number of exam times.
  const setSittings = (updater) =>
    setConfiguration((current) => {
      const nextSittings = updater(current.sittings).map((sitting, index) => ({
        ...sitting,
        name: `Paper ${index + 1}`,
      }));
      return {
        ...current,
        sittings: nextSittings,
        maxPerDay: nextSittings.length,
      };
    });
  const setMaxParallel = (value) =>
    updateConfigurationField("maxParallel", value);
  const setEarlyFirst = (value) =>
    updateConfigurationField("earlyFirst", value);
  const setHeavySeparate = (value) =>
    updateConfigurationField("heavySeparate", value);
  const setExamTitle = (value) => updateConfigurationField("examTitle", value);
  const setSelectedGradeId = (value) =>
    updateConfigurationField("selectedGradeId", value);
  const setClasses = (value) => updateConfigurationField("classes", value);
  // Removing a subject also removes it from any combination.
  const setSubjects = (valueOrUpdater) =>
    setConfiguration((current) => {
      const nextSubjects =
        typeof valueOrUpdater === "function"
          ? valueOrUpdater(current.subjects)
          : valueOrUpdater;
      return {
        ...current,
        subjects: nextSubjects,
        combinations: pruneCombinations(current.combinations, nextSubjects),
      };
    });
  const setCombinations = (valueOrUpdater) =>
    setConfiguration((current) => {
      const nextCombinations =
        typeof valueOrUpdater === "function"
          ? valueOrUpdater(current.combinations)
          : valueOrUpdater;
      return {
        ...current,
        combinations: pruneCombinations(nextCombinations, current.subjects),
      };
    });

  const updateSitting = (id, field, value) =>
    setSittings((current) =>
      current.map((sitting) =>
        sitting.id === id ? { ...sitting, [field]: value } : sitting,
      ),
    );

  const addSitting = () =>
    setSittings((current) => {
      if (current.length >= MAX_SITTINGS_PER_DAY) return current;
      const last = current.at(-1);
      const id = String(
        Math.max(0, ...current.map((sitting) => Number(sitting.id) || 0)) + 1,
      );
      // Start the new paper an hour after the last one ends, for the same length.
      const toMinutes = (value) => {
        const [hours, minutes] = value.split(":").map(Number);
        return hours * 60 + minutes;
      };
      const toTime = (minutes) =>
        `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
      const lastStart = toMinutes(last?.start || "08:30");
      const lastEnd = toMinutes(last?.end || "10:30");
      const start = Math.min(lastEnd + 60, 22 * 60);
      const end = Math.min(start + Math.max(lastEnd - lastStart, 30), 23 * 60 + 59);
      return [...current, { id, name: "", start: toTime(start), end: toTime(end) }];
    });

  const removeSitting = (id) =>
    setSittings((current) =>
      current.length > 1
        ? current.filter((sitting) => sitting.id !== id)
        : current,
    );

  const toggleWeekday = (day) =>
    setNoExamWeekdays((current) =>
      current.includes(day)
        ? current.filter((weekday) => weekday !== day)
        : [...current, day],
    );

  const addDayOff = () => {
    if (!dayOffInput) return;
    setDaysOff((current) =>
      current.includes(dayOffInput)
        ? current
        : [...current, dayOffInput].sort(),
    );
    setDayOffInput("");
  };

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
    const grade = { id, name: name.trim() };
    const defaultClasses = createDefaultClassesForGrade(grade);
    const defaultSubjects = createDefaultSubjectsForGrade(grade, defaultClasses);
    const defaultCombinations = createDefaultCombinationsForGrade(
      grade,
      defaultSubjects,
    );
    setConfiguration((current) => ({
      ...current,
      grades: [...current.grades, grade],
      classes: [...current.classes, ...defaultClasses],
      subjects: [...current.subjects, ...defaultSubjects],
      combinations: [...current.combinations, ...defaultCombinations],
      selectedGradeId: id,
    }));
    setIsExample(false);
    return true;
  };

  const clearSelectedGrade = () => {
    setConfiguration((current) => ({
      ...current,
      classes: current.classes.filter(
        (schoolClass) => schoolClass.gradeId !== selectedGradeId,
      ),
      subjects: current.subjects.flatMap((subject) => {
        if (subject.gradeId !== selectedGradeId) return [subject];
        return subject.category === "core"
          ? [{ ...subject, cls: [], tog: false }]
          : [];
      }),
      combinations: current.combinations.filter(
        (combination) => combination.gradeId !== selectedGradeId,
      ),
      schedules: current.schedules.filter(
        (schedule) => schedule.gradeId !== selectedGradeId,
      ),
    }));
    setIsExample(false);
  };

  const updateSchedule = useCallback((scheduleUpdate) => {
    setConfiguration((current) => {
      const existing = current.schedules.find(
        (schedule) => schedule.gradeId === scheduleUpdate.gradeId,
      );
      const next = {
        gradeId: scheduleUpdate.gradeId,
        seed: scheduleUpdate.seed ?? existing?.seed ?? 1,
        assignments:
          scheduleUpdate.assignments ?? existing?.assignments ?? [],
        fixedAssignments:
          scheduleUpdate.fixedAssignments ?? existing?.fixedAssignments ?? [],
      };

      if (scheduleMatchesRecord(existing, next)) return current;

      const nextSchedule = {
        ...next,
        generatedAt: new Date().toISOString(),
      };
      return {
        ...current,
        schedules: existing
          ? current.schedules.map((schedule) =>
              schedule.gradeId === next.gradeId ? nextSchedule : schedule,
            )
          : [...current.schedules, nextSchedule],
      };
    });
  }, []);

  const persistTimetable = useCallback(
    async (targetSchoolId, payload, snapshot) => {
      setSaveState({ schoolId: targetSchoolId, status: "saving" });

      const save = async () => {
        const api = createSchoolScopedApi(targetSchoolId);
        const recordId = recordIdBySchool.current.get(targetSchoolId);
        const saved = recordId
          ? await api.updateTimetable(recordId, payload)
          : await api.createTimetable(payload);
        if (!saved || typeof saved._id !== "string") {
          throw new Error("The API did not return the saved timetable ID.");
        }
        recordIdBySchool.current.set(targetSchoolId, saved._id);
        return saved;
      };

      const savePromise = saveQueue.current.then(save, save);
      saveQueue.current = savePromise.then(
        () => undefined,
        () => undefined,
      );

      try {
        const saved = await savePromise;
        setWorkspaceLoad((current) =>
          current?.schoolId === targetSchoolId && current.status === "ready"
            ? { ...current, recordId: saved._id, snapshot }
            : current,
        );
        setSaveState({ schoolId: targetSchoolId, status: "saved" });
        return { ok: true };
      } catch (error) {
        setSaveState({
          schoolId: targetSchoolId,
          status: "error",
          error: error.message,
        });
        return { ok: false, error };
      }
    },
    [],
  );

  const handleSignOut = async () => {
    setSignOutError("");
    if (
      workspaceReady &&
      currentWorkspaceLoad &&
      payloadSnapshot !== currentWorkspaceLoad.snapshot
    ) {
      if (configurationProblem) {
        setSignOutError(
          `${configurationProblem} Fix this so your changes can be saved before signing out.`,
        );
        return;
      }
      const pendingTimer = saveTimers.current.get(schoolId);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        saveTimers.current.delete(schoolId);
      }
      setIsSigningOut(true);
      const result = await persistTimetable(
        schoolId,
        timetablePayload,
        payloadSnapshot,
      );
      if (!result.ok) {
        setSignOutError(
          `Your changes could not be saved, so you are still signed in: ${result.error.message}`,
        );
        setIsSigningOut(false);
        return;
      }
    }

    setIsSigningOut(true);
    try {
      await onSignOut();
    } catch (error) {
      setSignOutError(`Could not sign out: ${error.message}`);
      setIsSigningOut(false);
    }
  };

  useEffect(() => {
    if (!schoolId) return undefined;
    let active = true;

    createSchoolScopedApi(schoolId)
      .listTimetables()
      .then((records) => {
        if (!Array.isArray(records)) {
          throw new Error("The API returned an invalid timetable list.");
        }
        const record = records[0] || null;
        if (record && typeof record._id !== "string") {
          throw new Error("The API returned a timetable without an ID.");
        }
        if (!active) return;

        const loadedConfiguration = configurationFromTimetable(record);
        const loadedPayload = createTimetablePayload(loadedConfiguration);
        const needsCurriculumMigration =
          record &&
          Number(record.curriculumVersion || 0) < CURRICULUM_VERSION;
        recordIdBySchool.current.set(schoolId, record?._id || null);
        nextGradeId.current = getNextGradeNumber(loadedConfiguration.grades);
        setConfiguration(loadedConfiguration);
        setDayOffInput("");
        setIsExample(!record);
        setWorkspaceLoad({
          schoolId,
          status: "ready",
          recordId: record?._id || null,
          snapshot: needsCurriculumMigration
            ? ""
            : JSON.stringify(loadedPayload),
          warning: [
            needsCurriculumMigration
              ? "Updated grade subject lists are being saved to this workspace."
              : "",
            records.length > 1
              ? "More than one timetable is saved for this school. The most recently updated one is loaded."
              : "",
          ]
            .filter(Boolean)
            .join(" "),
        });
        setSaveState({
          schoolId,
          status: record ? "saved" : "ready",
        });
      })
      .catch((error) => {
        if (active) {
          setWorkspaceLoad({
            schoolId,
            status: "error",
            error: error.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [schoolId, loadAttempt]);

  useEffect(() => {
    if (!schoolId || !workspaceReady || !currentWorkspaceLoad) return;

    const previousTimer = saveTimers.current.get(schoolId);
    if (previousTimer) {
      clearTimeout(previousTimer);
      saveTimers.current.delete(schoolId);
    }
    if (payloadSnapshot === currentWorkspaceLoad.snapshot) return;
    if (configurationProblem) return;

    const timer = setTimeout(() => {
      saveTimers.current.delete(schoolId);
      persistTimetable(schoolId, timetablePayload, payloadSnapshot);
    }, AUTOSAVE_DELAY_MS);

    saveTimers.current.set(schoolId, timer);
  }, [
    configurationProblem,
    currentWorkspaceLoad,
    payloadSnapshot,
    persistTimetable,
    schoolId,
    saveAttempt,
    timetablePayload,
    workspaceReady,
  ]);

  const selectedGrade = grades.find((grade) => grade.id === selectedGradeId);
  const gradeClasses = useMemo(
    () => classes.filter((schoolClass) => schoolClass.gradeId === selectedGradeId),
    [classes, selectedGradeId],
  );
  const gradeSubjects = useMemo(
    () => subjects.filter((subject) => subject.gradeId === selectedGradeId),
    [subjects, selectedGradeId],
  );
  const gradeCombinations = useMemo(
    () =>
      combinations.filter(
        (combination) => combination.gradeId === selectedGradeId,
      ),
    [combinations, selectedGradeId],
  );
  const examDays = useMemo(
    () => countExamDays(startDate, endDate, noExamWeekdays, daysOff),
    [startDate, endDate, noExamWeekdays, daysOff],
  );

  const persistenceMessage =
    currentSaveState?.status === "saving"
      ? "Saving changes…"
      : currentSaveState?.status === "error"
        ? `Could not save changes: ${currentSaveState.error}`
        : payloadSnapshot !== currentWorkspaceLoad?.snapshot
          ? configurationProblem
            ? `Changes not saved yet: ${configurationProblem}`
            : "Unsaved changes. Saving automatically…"
          : currentWorkspaceLoad?.recordId
            ? "All timetable settings are saved."
            : "Ready. Changes will be saved automatically.";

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

        <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-light-outline bg-light-surface px-4 py-3 shadow-[0_1px_2px_rgba(19,33,43,0.04),0_8px_24px_-12px_rgba(19,33,43,0.12)]">
          <div className="min-w-0">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {school.name}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Signed in as {school.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-light-outline px-4 font-label text-label-sm text-light-on-surface transition hover:bg-light-surface-variant focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSigningOut ? "Signing out…" : "Sign out"}
          </button>
          {signOutError && (
            <p className="w-full font-body text-body-sm text-light-error" role="alert">
              {signOutError}
            </p>
          )}
        </section>

        {!workspaceReady && !workspaceLoadError && (
          <p
            className="mb-5 rounded-md border border-light-outline bg-light-surface px-4 py-3 font-body text-body-sm text-light-on-surface-variant"
            role="status"
          >
            Loading saved timetable settings for {school.name}…
          </p>
        )}

        {workspaceLoadError && (
          <div
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-light-error/20 bg-light-error-container px-4 py-3"
            role="alert"
          >
            <p className="font-body text-body-sm text-light-error">
              Could not load this school’s timetable: {workspaceLoadError}
            </p>
            <button
              type="button"
              className="rounded-md px-2 py-1 font-label text-label-sm text-light-error underline underline-offset-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-error/20"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}
            >
              Retry
            </button>
          </div>
        )}

        {workspaceReady && (
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 ${
              currentSaveState?.status === "error"
                ? "border-light-error/20 bg-light-error-container"
                : "border-light-outline bg-light-surface"
            }`}
            role={currentSaveState?.status === "error" ? "alert" : "status"}
          >
            <div>
              <p
                className={`font-body text-body-sm ${
                  currentSaveState?.status === "error"
                    ? "text-light-error"
                    : "text-light-on-surface-variant"
                }`}
              >
                {persistenceMessage}
              </p>
              {currentWorkspaceLoad.warning && (
                <p className="mt-1 font-body text-body-sm text-light-warning">
                  {currentWorkspaceLoad.warning}
                </p>
              )}
            </div>
            {currentSaveState?.status === "error" && (
              <button
                type="button"
                className="rounded-md px-2 py-1 font-label text-label-sm text-light-error underline underline-offset-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-error/20"
                onClick={() => setSaveAttempt((attempt) => attempt + 1)}
              >
                Retry save
              </button>
            )}
          </div>
        )}

        {workspaceReady ? (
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
                addSitting={addSitting}
                removeSitting={removeSitting}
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
                combinations={gradeCombinations}
                setCombinations={setCombinations}
                isExample={isExample}
                examTitle={examTitle}
                setExamTitle={setExamTitle}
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
              combinations={gradeCombinations}
              grades={grades}
              selectedGradeId={selectedGradeId}
              setSelectedGradeId={setSelectedGradeId}
              gradeName={selectedGrade?.name || "Selected grade"}
              schoolName={school.name}
              examTitle={examTitle}
              startDate={startDate}
              endDate={endDate}
              noExamWeekdays={noExamWeekdays}
              daysOff={daysOff}
              sittings={sittings}
              maxPerDay={maxPerDay}
              maxParallel={maxParallel}
              earlyFirst={earlyFirst}
              heavySeparate={heavySeparate}
              schedules={schedules}
              onScheduleUpdate={updateSchedule}
              onBack={() => setStep(1)}
            />
          </>
        ) : (
          <div
            className="rounded-lg border border-dashed border-light-outline bg-light-surface/70 px-5 py-8 text-center"
            role="status"
          >
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {workspaceLoadError
                ? "Timetable data could not be loaded"
                : "Loading this school workspace"}
            </h2>
            <p className="mt-2 font-body text-body-sm text-light-on-surface-variant">
              {workspaceLoadError
                ? "Retry loading before editing so unsaved workspace data is not replaced."
                : "Your setup and saved grade schedules will appear here shortly."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
