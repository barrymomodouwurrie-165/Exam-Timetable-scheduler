import { useMemo, useRef, useState } from "react";
import ClassesStep from "../components/ClassesStep";
import SetUpStep from "../components/SetUpStep";
import TimetableStep from "../components/TimetableStep.jsx";
import { Icon, Stat, TertiaryButton } from "../components/UiPrimitives.jsx";

const STEPS = ["Setup", "Classes and subjects", "Timetable"];

const WEEKDAYS = [
  { label: "Mon", day: 1 },
  { label: "Tue", day: 2 },
  { label: "Wed", day: 3 },
  { label: "Thu", day: 4 },
  { label: "Fri", day: 5 },
  { label: "Sat", day: 6 },
  { label: "Sun", day: 0 },
];

function formatDay(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function countExamDays(start, end, noExamWeekdays, daysOff) {
  if (!start || !end) return 0;
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
  if ((e - s) / 864e5 > 730) return 0;
  let n = 0;
  for (const d = new Date(s); d <= e; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    if (noExamWeekdays.includes(d.getUTCDay()) || daysOff.includes(iso))
      continue;
    n++;
  }
  return n;
}

function minutesBetween(start, end) {
  if (!start || !end) return null;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

function formatDuration(mins) {
  if (mins === null) return "";
  if (mins <= 0) return "Check times";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return `${h}h ${m}m`;
  return h ? `${h}h` : `${m}m`;
}

const inputBase =
  "w-full rounded-md border border-light-outline bg-light-surface px-3 min-h-[42px] " +
  "font-body text-body-md text-light-on-surface tabular-nums shadow-[inset_0_1px_0_rgba(19,33,43,0.03)] " +
  "transition placeholder:text-light-on-surface-variant/60 " +
  "hover:border-light-on-surface-variant/50 " +
  "focus:outline-none focus:border-light-primary focus:ring-4 focus:ring-light-primary/15";

function Card({ icon, title, subtitle, children }) {
  return (
    <section className="group relative flex h-full min-w-0 flex-col gap-5 overflow-hidden rounded-lg border border-light-outline bg-light-surface p-xl shadow-[0_1px_2px_rgba(19,33,43,0.04),0_8px_24px_-12px_rgba(19,33,43,0.12)] transition-shadow hover:shadow-[0_1px_2px_rgba(19,33,43,0.05),0_14px_32px_-14px_rgba(14,107,87,0.28)]">
      <span className="pointer-events-none absolute inset-x-0 top-0 h-0.75 bg-linear-to-r from-light-primary via-emerald-400 to-teal-300 opacity-90" />
      <header className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-light-primary-container text-light-primary ring-1 ring-light-primary/10">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 font-body text-body-sm text-light-on-surface-variant text-pretty">
              {subtitle}
            </p>
          )}
        </div>
      </header>
      {children}
    </section>
  );
}

function Field({ label, hint, className = "", children }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="font-label text-label-sm text-light-on-surface">
        {label}
      </span>
      {hint && (
        <span className="-mt-1 font-body text-body-sm text-light-on-surface-variant text-pretty">
          {hint}
        </span>
      )}
      {children}
    </label>
  );
}

function SectionLabel({ children }) {
  return (
    <div className="mb-2 font-label text-label-xs uppercase tracking-[0.08em] text-light-on-surface-variant">
      {children}
    </div>
  );
}

function Switch({ checked, onChange, children }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 ${
        checked
          ? "border-light-primary/30 bg-light-primary-container/40"
          : "border-light-outline bg-light-surface hover:bg-light-surface-variant/50"
      }`}
    >
      <span
        className={`relative mt-0.5 inline-flex h-6 w-11 flex-none items-center rounded-full transition-colors ${
          checked ? "bg-light-primary" : "bg-light-outline"
        }`}
      >
        <span
          className={`absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </span>
      <span className="font-body text-body-sm text-light-on-surface text-pretty">
        {children}
      </span>
    </button>
  );
}

function Operator({ children }) {
  return (
    <span
      className="font-headline text-headline-md text-white/60"
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

const SettingsPage = () => {
  const [step, setStep] = useState(0);
  const stepTabRefs = useRef([]);

  const [startDate, setStartDate] = useState("2026-12-07");
  const [endDate, setEndDate] = useState("2026-12-18");
  const [noExamWeekdays, setNoExamWeekdays] = useState([6, 0]);
  const [daysOff, setDaysOff] = useState([]);
  const [dayOffInput, setDayOffInput] = useState("");

  const [sittings, setSittings] = useState([
    { id: 1, name: "Morning", start: "08:30", end: "10:30" },
    { id: 2, name: "Midday", start: "11:00", end: "13:00" },
  ]);

  const [maxPerDay, setMaxPerDay] = useState("2");
  const [maxParallel, setMaxParallel] = useState("0");
  const [earlyFirst, setEarlyFirst] = useState(true);
  const [heavySeparate, setHeavySeparate] = useState(true);

  const [classes, setClasses] = useState([
    { id: 1, name: "Grade 7" },
    { id: 2, name: "Grade 8" },
    { id: 3, name: "Grade 9" },

    { id: 4, name: "Science" },
    { id: 5, name: "Arts" },
    { id: 6, name: "Commerce" },
    { id: 7, name: "Agric" },
    { id: 8, name: "Technical" },
    { id: 9, name: "Home Science" },
  ]);

  const JUNIOR = [1, 2, 3];
  const SENIOR = [4, 5, 6];
  const ALL = [1, 2, 3, 4, 5, 6];
  const [subjects, setSubjects] = useState([
    
    { id: 11, name: "English", cls: ALL, tog: true, core: true, heavy: false },
    {
      id: 12,
      name: "Mathematics",
      cls: ALL,
      tog: false,
      core: true,
      heavy: true,
    },
    {
      id: 13,
      name: "Civic Education",
      cls: ALL,
      tog: false,
      core: true,
      heavy: true,
    },
    { id: 14, name: "French", cls: ALL, tog: false, core: false, heavy: false },

    {
      id: 16,
      name: "Agricultural Science",
      cls: ALL,
      tog: false,
      core: false,
      heavy: false,
    },
    { id: 17, name: "ICT", cls: ALL, tog: false, core: false, heavy: false },
    {
      id: 18,
      name: "Islamic Studies",
      cls: ALL,
      tog: false,
      core: false,
      heavy: false,
    },
    {
      id: 19,
      name: "Christian Religious Studies",
      cls: ALL,
      tog: false,
      core: false,
      heavy: false,
    },

    {
      id: 22,
      name: "Social and Environmental Studies",
      cls: JUNIOR,
      tog: false,
      core: false,
      heavy: false,
    },
    {
      id: 23,
      name: "Home Economics",
      cls: JUNIOR,
      tog: false,
      core: false,
      heavy: false,
    },
    {
      id: 24,
      name: "Business Studies",
      cls: JUNIOR,
      tog: false,
      core: false,
      heavy: false,
    },
    {
      id: 25,
      name: "Creative Arts",
      cls: JUNIOR,
      tog: false,
      core: false,
      heavy: false,
    },
    {
      id: 26,
      name: "Physical and Health Education",
      cls: JUNIOR,
      tog: false,
      core: false,
      heavy: false,
    },

    {
      id: 31,
      name: "Biology",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: true,
    },
    {
      id: 32,
      name: "Chemistry",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: true,
    },
    {
      id: 33,
      name: "Physics",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: true,
    },
    {
      id: 34,
      name: "Further Mathematics",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: true,
    },
    {
      id: 35,
      name: "Economics",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: true,
    },
    {
      id: 36,
      name: "Accounting",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: true,
    },
    {
      id: 37,
      name: "Commerce",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: false,
    },
    {
      id: 38,
      name: "Geography",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: false,
    },
    {
      id: 39,
      name: "History",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: false,
    },
    {
      id: 40,
      name: "Government",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: false,
    },
    {
      id: 41,
      name: "Literature in English",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: true,
    },
    {
      id: 42,
      name: "Food and Nutrition",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: false,
    },
    {
      id: 43,
      name: "Technical Drawing",
      cls: SENIOR,
      tog: true,
      core: false,
      heavy: false,
    },
  ]);
  const [isExample, setIsExample] = useState(true);

  const examDays = useMemo(
    () => countExamDays(startDate, endDate, noExamWeekdays, daysOff),
    [startDate, endDate, noExamWeekdays, daysOff],
  );

  const handleStepKeyDown = (event, currentIndex) => {
    let nextIndex;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % STEPS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + STEPS.length) % STEPS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = STEPS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    stepTabRefs.current[nextIndex]?.focus();
    setStep(nextIndex);
  };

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

  const addSitting = () =>
    setSittings((cur) => [
      ...cur,
      {
        id: Date.now(),
        name: `Sitting ${cur.length + 1}`,
        start: "14:00",
        end: "16:00",
      },
    ]);

  const removeSitting = (id) =>
    setSittings((cur) => cur.filter((s) => s.id !== id));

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

        <nav className="mb-7" aria-label="Steps">
          <div
            role="tablist"
            aria-label="Steps"
            className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-light-outline bg-light-surface p-1 shadow-sm"
          >
            {STEPS.map((label, i) => {
              const active = step === i;
              const done = i < step;
              return (
                <button
                  key={label}
                  ref={(element) => {
                    stepTabRefs.current[i] = element;
                  }}
                  role="tab"
                  id={`tab-${i}`}
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${i}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setStep(i)}
                  onKeyDown={(event) => handleStepKeyDown(event, i)}
                  className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-4 font-label text-label-md transition focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 ${
                    active
                      ? "bg-light-primary text-light-on-primary shadow-[0_6px_14px_-6px_rgba(14,107,87,0.7)]"
                      : "text-light-on-surface-variant hover:bg-light-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-label-sm tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : done
                          ? "bg-light-primary text-white"
                          : "bg-light-surface-variant text-light-on-surface-variant"
                    }`}
                  >
                    {done ? (
                      <Icon name="check" className="h-3.5 w-3.5" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </nav>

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
            removeSitting={removeSitting}
            updateSitting={updateSitting}
            addSitting={addSitting}
            addDayOff={addDayOff}
            examDays={examDays}
            toggleWeekday={toggleWeekday}
            sittings={sittings}
            maxPerDay={maxPerDay}
            setMaxPerDay={setMaxPerDay}
            maxParallel={maxParallel}
            setMaxParallel={setMaxParallel}
            earlyFirst={earlyFirst}
            setEarlyFirst={setEarlyFirst}
            heavySeparate={heavySeparate}
            setHeavySeparate={setHeavySeparate}
            WEEKDAYS={WEEKDAYS}
            inputBase={inputBase}
            formatDuration={formatDuration}
            minutesBetween={minutesBetween}
            formatDay={formatDay}
            setStep={setStep}
            Card={Card}
            Field={Field}
            SectionLabel={SectionLabel}
            Switch={Switch}
            TertiaryButton={TertiaryButton}
            Icon={Icon}
            operator={Operator}
            stat={Stat}
          />
        ) : step === 1 ? (
          <ClassesStep
            classes={classes}
            setClasses={setClasses}
            subjects={subjects}
            setSubjects={setSubjects}
            isExample={isExample}
            onEdited={() => setIsExample(false)}
            onClear={() => {
              setClasses([]);
              setSubjects([]);
              setIsExample(false);
            }}
            onBack={() => setStep(0)}
            onNext={() => setStep(2)}
          />
        ) : null}

        <TimetableStep
          active={step === 2}
          classes={classes}
          subjects={subjects}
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
      </div>
    </div>
  );
};

export default SettingsPage;
