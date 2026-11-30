
const SetUpStep = (
    {
        Card,
        Field,
        SectionLabel,
        Switch,
        TertiaryButton,
        Icon,
        sittings,
        addSitting,
        removeSitting,
        updateSitting,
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
        maxPerDay,
        setMaxPerDay,
        maxParallel,
        setMaxParallel,
        earlyFirst,
        setEarlyFirst,
        heavySeparate,
        setHeavySeparate,
        examDays,
        formatDay,
        formatDuration,
        minutesBetween,
        inputBase,
        setStep,
        operator: Operator,
        stat: Stat,
        WEEKDAYS,
}
) => {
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
                <strong className="font-semibold">Heavy</strong> on different
                days for the same class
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
    </div>
  );
}

export default SetUpStep
