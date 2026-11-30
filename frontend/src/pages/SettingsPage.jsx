import { useMemo, useState } from "react";
import ClassesStep from "../components/ClassesStep";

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

const ICONS = {
  calendar:
    "M8 2v3M16 2v3M3.5 9h17M5 4.5h14A1.5 1.5 0 0 1 20.5 6v13A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5Z",
  clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  sliders: "M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M7 14v6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6 6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z",
};

function Icon({ name, className = "w-4 h-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={ICONS[name]} />
    </svg>
  );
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

function TertiaryButton({ icon, children, ...props }) {
  return (
    <button
      type="button"
      className="inline-flex min-h-9.5 items-center gap-1.5 rounded-md border border-light-primary/40 bg-light-primary-container/50 px-3 font-label text-label-sm text-light-primary transition hover:border-light-primary hover:bg-light-primary-container focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      {...props}
    >
      {icon && <Icon name={icon} className="h-4 w-4" />}
      {children}
    </button>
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

function Stat({ value, label }) {
  return (
    <div className="flex flex-col items-center rounded-lg bg-white/10 px-4 py-2 ring-1 ring-white/15 backdrop-blur-sm min-w-24">
      <span className="font-headline text-[28px] font-bold leading-none tabular-nums">
        {value}
      </span>
      <span className="mt-1 font-label text-label-xs uppercase tracking-wider text-white/75">
        {label}
      </span>
    </div>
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
      { id: 1, name: "Class 1" },
      { id: 2, name: "Class 2" },
    ]);
    const [subjects, setSubjects] = useState([
      {
        id: 11,
        name: "English",
        cls: [1, 2],
        tog: true,
        core: true,
        heavy: false,
      },
      {
        id: 12,
        name: "Mathematics",
        cls: [1, 2],
        tog: false,
        core: true,
        heavy: true,
      },
      {
        id: 13,
        name: "Civic Education",
        cls: [1, 2],
        tog: false,
        core: true,
        heavy: true,
      },
    ]);
    const [isExample, setIsExample] = useState(true);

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
                  role="tab"
                  id={`tab-${i}`}
                  type="button"
                  aria-selected={active}
                  aria-controls={`panel-${i}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setStep(i)}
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
          <main
            id="panel-0"
            role="tabpanel"
            aria-labelledby="tab-0"
            className="flex flex-col gap-5"
          >
            <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
              <Card
                icon="calendar"
                title="Exam period"
                subtitle="When do the exams start and end?"
              >
                <div className="grid grid-cols-2 gap-3">
                  <Field label="First day" className="min-w-0">
                    <input
                      type="date"
                      className={inputBase}
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </Field>
                  <Field label="Last day" className="min-w-0">
                    <input
                      type="date"
                      className={inputBase}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </Field>
                </div>

                <div>
                  <SectionLabel>Days with no exams</SectionLabel>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map(({ label, day }) => {
                      const off = noExamWeekdays.includes(day);
                      return (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={off}
                          onClick={() => toggleWeekday(day)}
                          className={`min-h-9 min-w-12 rounded-full border px-3 font-label text-label-sm transition focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 active:scale-95 ${
                            off
                              ? "border-light-warning/30 bg-light-warning-container text-light-warning line-through decoration-1"
                              : "border-light-outline bg-light-surface text-light-on-surface hover:border-light-primary/50 hover:bg-light-primary-container/40"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <SectionLabel>Public holidays or other days off</SectionLabel>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {daysOff.length === 0 ? (
                      <span className="rounded-md border border-dashed border-light-outline px-2.5 py-1 font-body text-body-sm text-light-on-surface-variant">
                        None added
                      </span>
                    ) : (
                      daysOff.map((iso) => (
                        <span
                          key={iso}
                          className="inline-flex items-center gap-1 rounded-full border border-light-warning/25 bg-light-warning-container py-1 pl-3 pr-1.5 font-label text-label-sm text-light-warning"
                        >
                          {formatDay(iso)}
                          <button
                            type="button"
                            aria-label={`Remove ${formatDay(iso)}`}
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full transition hover:bg-light-warning/15"
                            onClick={() =>
                              setDaysOff((cur) => cur.filter((d) => d !== iso))
                            }
                          >
                            <Icon name="x" className="h-3 w-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      aria-label="Day off to add"
                      className={`${inputBase} w-auto! flex-1 min-w-35`}
                      value={dayOffInput}
                      onChange={(e) => setDayOffInput(e.target.value)}
                    />
                    <TertiaryButton
                      icon="plus"
                      onClick={addDayOff}
                      disabled={!dayOffInput}
                    >
                      Add day off
                    </TertiaryButton>
                  </div>
                </div>
              </Card>

              <Card
                icon="clock"
                title="Sittings each day"
                subtitle="Each paper takes one sitting. Add a third sitting if you need more room."
              >
                <div className="flex flex-col gap-3">
                  {sittings.map((s, i) => {
                    const mins = minutesBetween(s.start, s.end);
                    const bad = mins !== null && mins <= 0;
                    return (
                      <div
                        key={s.id}
                        className="rounded-lg border border-light-outline bg-light-surface-variant/50 p-3"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 font-label text-label-xs uppercase tracking-[0.08em] text-light-on-surface-variant">
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-light-primary text-[11px] text-white tabular-nums">
                              {i + 1}
                            </span>
                            Sitting
                          </span>
                          <div className="flex items-center gap-1.5">
                            {mins !== null && (
                              <span
                                className={`rounded-full px-2 py-0.5 font-label text-label-xs tabular-nums ${
                                  bad
                                    ? "bg-light-error-container text-light-error"
                                    : "bg-light-primary-container text-light-primary"
                                }`}
                              >
                                {formatDuration(mins)}
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label="Remove sitting"
                              disabled={sittings.length === 1}
                              onClick={() => removeSitting(s.id)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-light-on-surface-variant transition hover:bg-light-error-container hover:text-light-error focus:outline-none focus-visible:ring-4 focus-visible:ring-light-error/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-light-on-surface-variant"
                            >
                              <Icon name="x" className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Field label="Name" className="col-span-2 min-w-0">
                            <input
                              type="text"
                              className={inputBase}
                              value={s.name}
                              onChange={(e) =>
                                updateSitting(s.id, "name", e.target.value)
                              }
                            />
                          </Field>
                          <Field label="Starts" className="min-w-0">
                            <input
                              type="time"
                              className={inputBase}
                              value={s.start}
                              onChange={(e) =>
                                updateSitting(s.id, "start", e.target.value)
                              }
                            />
                          </Field>
                          <Field label="Ends" className="min-w-0">
                            <input
                              type="time"
                              className={`${inputBase} ${
                                bad
                                  ? "border-light-error! focus:ring-light-error/15!"
                                  : ""
                              }`}
                              value={s.end}
                              onChange={(e) =>
                                updateSitting(s.id, "end", e.target.value)
                              }
                            />
                          </Field>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-auto">
                  <TertiaryButton icon="plus" onClick={addSitting}>
                    Add a sitting
                  </TertiaryButton>
                </div>
              </Card>

              <Card
                icon="sliders"
                title="Rules"
                subtitle="Limits the timetable must respect."
              >
                <Field label="Most papers one class can write in a day">
                  <div className="relative">
                    <select
                      className={`${inputBase} appearance-none pr-10`}
                      value={maxPerDay}
                      onChange={(e) => setMaxPerDay(e.target.value)}
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                </Field>

                <Field
                  label="Most papers running at the same time in the school"
                  hint="Use this if you only have enough halls or invigilators for so many. Leave at 0 for no limit."
                >
                  <input
                    type="number"
                    min="0"
                    max="99"
                    className={`${inputBase} w-25!`}
                    value={maxParallel}
                    onChange={(e) => setMaxParallel(e.target.value)}
                  />
                </Field>

                <div className="flex flex-col gap-2.5">
                  <Switch checked={earlyFirst} onChange={setEarlyFirst}>
                    Put subjects marked{" "}
                    <strong className="font-semibold">Early</strong> as near the
                    start as possible
                  </Switch>
                  <Switch checked={heavySeparate} onChange={setHeavySeparate}>
                    Keep subjects marked{" "}
                    <strong className="font-semibold">Heavy</strong> on
                    different days for the same class
                  </Switch>
                </div>
              </Card>
            </div>

            <div className="relative overflow-hidden rounded-lg bg-linear-to-r from-light-primary via-emerald-700 to-teal-600 p-xl text-white shadow-[0_18px_36px_-18px_rgba(14,107,87,0.7)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl"
              />
              <div className="relative flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
                <div className="flex items-center gap-4 tabular-nums">
                  <Stat
                    value={examDays}
                    label={examDays === 1 ? "Exam day" : "Exam days"}
                  />
                  <Operator>×</Operator>
                  <Stat
                    value={sittings.length}
                    label={sittings.length === 1 ? "Sitting" : "Sittings"}
                  />
                  <Operator>=</Operator>
                  <Stat value={examDays * sittings.length} label="In total" />
                </div>

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="group/btn inline-flex min-h-12 items-center gap-2 rounded-lg bg-white px-5 font-label text-label-md text-light-primary shadow-[0_8px_20px_-8px_rgba(0,0,0,0.4)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.45)] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 active:translate-y-0"
                >
                  Next: classes and subjects
                  <Icon
                    name="arrow"
                    className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5"
                  />
                </button>
              </div>
            </div>
          </main>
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
        ) : (
          <main
            id={`panel-${step}`}
            role="tabpanel"
            aria-labelledby={`tab-${step}`}
            className="flex flex-col gap-5"
          >
            <div className="mx-auto w-full max-w-140">
              <Card icon="sparkle" title={STEPS[step]}>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  This step isn’t built yet.
                </p>
                <div>
                  <TertiaryButton icon="back" onClick={() => setStep(step - 1)}>
                    Back
                  </TertiaryButton>
                </div>
              </Card>
            </div>
          </main>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
