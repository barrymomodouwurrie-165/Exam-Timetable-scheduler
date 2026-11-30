import { useRef, useMemo } from "react";
import SubjectList from "./SubjectList.jsx";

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
  info: "M12 8h.01M11 12h1v5h1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  trash:
    "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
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
function countPapers(subjects, classes) {
  const valid = new Set(classes.map((c) => c.id));
  let n = 0;
  for (const s of subjects) {
    if (!s.name.trim()) continue;
    const k = s.cls.filter((id) => valid.has(id)).length;
    if (!k) continue;
    n += s.tog ? 1 : k;
  }
  return n;
}

const ClassesStep = ({
  classes,
  setClasses,
  subjects,
  setSubjects,
  isExample,
  onEdited,
  onClear,
  onBack,
  onNext,
}) => {
  const scrollRef = useRef(null);
  const papers = useMemo(
    () => countPapers(subjects, classes),
    [subjects, classes],
  );
  const namedSubjects = subjects.filter((s) => s.name.trim()).length;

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
      cur.map((s) => ({ ...s, cls: s.cls.filter((c) => c !== id) })),
    );
  };
 
  const nextId = useRef(100);
  const uid = () => ++nextId.current;

  const addClass = () => {
    onEdited();
    setClasses((cur) => [
      ...cur,
      { id: uid(), name: `Class ${cur.length + 1}` },
    ]);
    scrollTable({ left: 99999 });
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
      cur.map((s) =>
        s.id !== sid
          ? s
          : {
              ...s,
              cls: on ? [...s.cls, cid] : s.cls.filter((x) => x !== cid),
            },
      ),
    );
  };

  const removeSubject = (id) => {
    onEdited();
    setSubjects((cur) => cur.filter((s) => s.id !== id));
  };

  const addSubject = () => {
    onEdited();
    setSubjects((cur) => [
      ...cur,
      { id: uid(), name: "", cls: [], tog: false, core: false, heavy: false },
    ]);
    scrollTable({ top: 99999 });
  };

  return (
    <>
      {isExample && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-light-warning/30 bg-light-warning-container p-3.5 text-light-on-warning-container shadow-sm">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-full bg-light-warning/15 text-light-warning">
            <Icon name="info" className="h-5 w-5" />
          </span>
          <p className="min-w-0 flex-1 basis-65 font-body text-body-md text-pretty">
            <strong className="font-semibold">Example school loaded.</strong>{" "}
            These classes and subjects are only an example. Edit them to match
            your school, or clear them and start fresh.
          </p>
          <TertiaryButton icon="trash" onClick={onClear}>
            Clear everything and start fresh
          </TertiaryButton>
        </div>
      )}

      <p className="max-w-[72ch] font-body text-body-md text-light-on-surface-variant text-pretty">
        Tick every class that writes each subject. Tick{" "}
        <strong className="font-semibold text-light-on-surface">
          Same time
        </strong>{" "}
        when all the ticked classes sit one paper together, for example English
        in every senior stream. Leave it unticked when each class has its own
        paper, as in the junior grades.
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
                        aria-label="Class name"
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
                title="Same time"
                caption="one paper"
                dot="bg-light-on-surface-variant"
              />
              <FlagHead
                title="Early"
                caption="core subject"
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
                  colSpan={classes.length + 5}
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
        <TertiaryButton icon="plus" onClick={addClass}>
          Add a class
        </TertiaryButton>
        <span className="rounded-full bg-light-surface-variant px-3 py-1 font-label text-label-sm text-light-on-surface-variant tabular-nums">
          {papers} {papers === 1 ? "paper" : "papers"} will be scheduled
        </span>
      </div>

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
                label={classes.length === 1 ? "Class" : "Classes"}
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
    </>
  );
};

export default ClassesStep;
