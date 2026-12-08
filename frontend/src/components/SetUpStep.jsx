
import {
  Card,
  Field,
  Operator,
  SectionLabel,
  Switch,
  inputBase,
} from "./SetupUi.jsx";
import { Icon, Stat, TertiaryButton } from "./UiPrimitives.jsx";
import {
  WEEKDAYS,
  formatDay,
  formatDuration,
  minutesBetween,
} from "../utils/examSetup.js";
import {
  MAX_SITTINGS_PER_DAY,
  getSittingsProblem,
} from "../utils/timetable.js";

const SetUpStep = ({
  sittings,
  updateSitting,
  addSitting,
  removeSitting,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  noExamWeekdays,
  toggleWeekday,
  daysOff,
  dayOffInput,
  setDayOffInput,
  addDayOff,
  setDaysOff,
  maxParallel,
  setMaxParallel,
  earlyFirst,
  setEarlyFirst,
  heavySeparate,
  setHeavySeparate,
  examDays,
  setStep,
}) => {
  const sittingsProblem = getSittingsProblem(sittings);
  return (
    <div>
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
            title="Exam times"
            subtitle="Add one time for each paper a stream writes in a day. All streams in the selected grade share these times."
          >
            <ol className="flex flex-col gap-3">
              {sittings.map((sitting, index) => (
                <li key={sitting.id} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Paper {index + 1}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="rounded-full bg-light-primary-container px-2 py-0.5 font-label text-label-xs text-light-primary tabular-nums">
                        {formatDuration(
                          minutesBetween(sitting.start, sitting.end),
                        )}
                      </span>
                      {sittings.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove Paper ${index + 1} time`}
                          onClick={() => removeSitting(sitting.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-light-on-surface-variant transition hover:bg-light-error-container hover:text-light-error focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20"
                        >
                          <Icon name="x" className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Starts" className="min-w-0">
                      <input
                        type="time"
                        className={inputBase}
                        value={sitting.start}
                        onChange={(e) =>
                          updateSitting(sitting.id, "start", e.target.value)
                        }
                      />
                    </Field>
                    <Field label="Ends" className="min-w-0">
                      <input
                        type="time"
                        className={inputBase}
                        value={sitting.end}
                        onChange={(e) =>
                          updateSitting(sitting.id, "end", e.target.value)
                        }
                      />
                    </Field>
                  </div>
                </li>
              ))}
            </ol>

            {sittingsProblem && (
              <p
                role="alert"
                className="rounded-md border border-light-error/30 bg-light-error-container px-3 py-2 font-body text-body-sm text-light-on-error-container"
              >
                {sittingsProblem}
              </p>
            )}

            {sittings.length < MAX_SITTINGS_PER_DAY ? (
              <div>
                <TertiaryButton icon="plus" onClick={addSitting}>
                  Add another paper
                </TertiaryButton>
              </div>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Up to {MAX_SITTINGS_PER_DAY} papers per day.
              </p>
            )}
          </Card>

          <Card
            icon="sliders"
            title="Rules"
            subtitle="Limits the timetable must respect."
          >
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Each stream writes at most{" "}
              {sittings.length === 1
                ? "one paper"
                : `${sittings.length} papers`}{" "}
              per exam date, one at each exam time. Subjects shared by
              selected streams are scheduled together.
            </p>

            <Field
              label="Most papers running at the same time for this grade"
              hint="Use this if halls or invigilators limit the number of papers. Leave at 0 for no limit."
            >
              <input
                type="number"
                min="0"
                max="99"
                className={`${inputBase} w-25!`}
                value={maxParallel}
                step="1"
                onChange={(e) => {
                  const value = e.target.value;
                  setMaxParallel(
                    value === ""
                      ? ""
                      : String(Math.min(99, Math.max(0, Math.trunc(Number(value) || 0)))),
                  );
                }}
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
                <strong className="font-semibold">Heavy</strong> on different
                days for the same class
                {sittings.length > 1 && (
                  <>
                    , and where possible away from days with an{" "}
                    <strong className="font-semibold">Early</strong> subject
                  </>
                )}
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
                label={sittings.length === 1 ? "Paper a day" : "Papers a day"}
              />
              <Operator>=</Operator>
              <Stat value={examDays * sittings.length} label="Paper slots" />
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
    </div>
  );
}

export default SetUpStep
