import { useEffect, useMemo, useState } from "react";
import {
  createExamPapers,
  generateTimetable,
  getExamDates,
  paperLabelForClass,
} from "../utils/timetable.js";
import {
  assignmentsFromMap,
  assignmentsToMap,
  scheduleMatchesRecord,
} from "../utils/workspaceTimetable.js";
import { timetableTitle } from "../utils/examTitle.js";
import {
  downloadTimetablePdf,
  formatPdfDay,
} from "../utils/timetablePdf.js";

const CLASS_COLORS = [
  "#168aad",
  "#2a9d66",
  "#d17a22",
  "#9853ad",
  "#ca4f78",
  "#6a9c2f",
  "#5277b8",
  "#b3533e",
];

function formatDay(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function formatFullDay(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatClockTime(value) {
  const [hours, minutes] = value.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = String(hours % 12 || 12).padStart(2, "0");
  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

function getTimeLabel(sitting) {
  const [startHour, startMinute] = sitting.start.split(":").map(Number);
  const [endHour, endMinute] = sitting.end.split(":").map(Number);
  const duration = endHour * 60 + endMinute - (startHour * 60 + startMinute);
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;
  const durationLabel = [
    hours ? `${hours} hr${hours === 1 ? "" : "s"}` : "",
    minutes ? `${minutes} min` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `${formatClockTime(sitting.start)} - ${formatClockTime(sitting.end)} (${durationLabel})`;
}

const slotKey = (dayIndex, sittingIndex) => `${dayIndex}:${sittingIndex}`;

function TimetableStep({
  active,
  classes,
  subjects,
  combinations,
  grades,
  selectedGradeId,
  setSelectedGradeId,
  gradeName,
  schoolName,
  examTitle,
  startDate,
  endDate,
  noExamWeekdays,
  daysOff,
  sittings,
  maxPerDay,
  maxParallel,
  earlyFirst,
  heavySeparate,
  schedules,
  onScheduleUpdate,
  onBack,
}) {
  const [selectedPaperId, setSelectedPaperId] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  const savedSchedule = schedules.find(
    (scheduleForGrade) => scheduleForGrade.gradeId === selectedGradeId,
  );
  const fixedAssignments = useMemo(
    () => assignmentsToMap(savedSchedule?.fixedAssignments),
    [savedSchedule],
  );
  const preferredAssignments = useMemo(
    () => assignmentsToMap(savedSchedule?.assignments),
    [savedSchedule],
  );
  const seed = savedSchedule?.seed ?? 1;
  const papers = useMemo(
    () => createExamPapers(subjects, classes, combinations),
    [subjects, classes, combinations],
  );
  const dates = useMemo(
    () => getExamDates(startDate, endDate, noExamWeekdays, daysOff),
    [startDate, endDate, noExamWeekdays, daysOff],
  );
  const activeFixedAssignments = useMemo(() => {
    const paperIds = new Set(papers.map((paper) => paper.id));
    // A move into an exam time that has since been removed is dropped.
    return Object.fromEntries(
      Object.entries(fixedAssignments).filter(
        ([paperId, { sittingIndex }]) =>
          paperIds.has(paperId) && sittingIndex < sittings.length,
      ),
    );
  }, [fixedAssignments, papers, sittings.length]);
  const schedule = useMemo(
    () =>
      active
        ? generateTimetable({
            classes,
            papers,
            dates,
            sittings,
            maxPerDay: Number(maxPerDay),
            maxParallel: Number(maxParallel),
            earlyFirst,
            heavySeparate,
            fixedAssignments: activeFixedAssignments,
            preferredAssignments,
            seed,
          })
        : null,
    [
      active,
      classes,
      papers,
      dates,
      sittings,
      maxPerDay,
      maxParallel,
      earlyFirst,
      heavySeparate,
      activeFixedAssignments,
      preferredAssignments,
      seed,
    ],
  );

  useEffect(() => {
    if (!active || !schedule?.ok) return;

    const nextSchedule = {
      gradeId: selectedGradeId,
      seed,
      assignments: assignmentsFromMap(schedule.assignments),
      fixedAssignments: assignmentsFromMap(activeFixedAssignments),
    };
    if (!scheduleMatchesRecord(savedSchedule, nextSchedule)) {
      onScheduleUpdate(nextSchedule);
    }
  }, [
    active,
    activeFixedAssignments,
    onScheduleUpdate,
    savedSchedule,
    schedule,
    seed,
    selectedGradeId,
  ]);

  const assignedPapers = useMemo(() => {
    if (!schedule?.ok) return [];
    return dates.map((_, dayIndex) =>
      sittings.map((_, sittingIndex) =>
        papers.filter((paper) => {
          const assignment = schedule.assignments[paper.id];
          return (
            assignment?.dayIndex === dayIndex &&
            assignment.sittingIndex === sittingIndex
          );
        }),
      ),
    );
  }, [dates, papers, schedule, sittings]);
  const selectedPaper = papers.find((paper) => paper.id === selectedPaperId);
  const fixedCount = Object.keys(activeFixedAssignments).length;
  const timeLabels = sittings.map((sitting) => getTimeLabel(sitting));
  const paperFor = (dayIndex, sittingIndex, classId) =>
    assignedPapers[dayIndex][sittingIndex].find((item) =>
      item.classIds.includes(classId),
    );

  // Checking a move runs the scheduler, so work out every valid target slot
  // once per selection instead of once per slot on every render.
  const movableSlots = useMemo(() => {
    const paper = papers.find((item) => item.id === selectedPaperId);
    if (!paper || !schedule?.ok) return new Set();

    const current = schedule.assignments[paper.id];
    const slots = dates.flatMap((_, dayIndex) =>
      sittings.map((_, sittingIndex) => ({ dayIndex, sittingIndex })),
    );
    return new Set(
      slots
        .filter(
          ({ dayIndex, sittingIndex }) =>
            !(
              dayIndex === current?.dayIndex &&
              sittingIndex === current?.sittingIndex
            ) &&
            generateTimetable({
              classes,
              papers,
              dates,
              sittings,
              maxPerDay: Number(maxPerDay),
              maxParallel: Number(maxParallel),
              earlyFirst,
              heavySeparate,
              fixedAssignments: {
                ...activeFixedAssignments,
                [paper.id]: { dayIndex, sittingIndex },
              },
              preferredAssignments,
              seed,
            }).ok,
        )
        .map(({ dayIndex, sittingIndex }) => slotKey(dayIndex, sittingIndex)),
    );
  }, [
    activeFixedAssignments,
    classes,
    dates,
    earlyFirst,
    heavySeparate,
    maxParallel,
    maxPerDay,
    papers,
    preferredAssignments,
    schedule,
    seed,
    selectedPaperId,
    sittings,
  ]);

  const moveSelectedPaper = (dayIndex, sittingIndex) => {
    if (!selectedPaper) return;
    onScheduleUpdate({
      gradeId: selectedGradeId,
      seed,
      fixedAssignments: assignmentsFromMap({
        ...activeFixedAssignments,
        [selectedPaper.id]: { dayIndex, sittingIndex },
      }),
    });
    setSelectedPaperId(null);
  };

  const clearFixedAssignments = () => {
    onScheduleUpdate({
      gradeId: selectedGradeId,
      seed,
      fixedAssignments: [],
    });
  };

  const tryAnotherArrangement = () => {
    onScheduleUpdate({
      gradeId: selectedGradeId,
      seed: seed + 1,
      // Drop the current layout so the new seed produces a fresh arrangement.
      assignments: [],
      fixedAssignments: assignmentsFromMap(activeFixedAssignments),
    });
  };

  const downloadPdf = async () => {
    if (!schedule?.ok || downloading) return;
    setDownloading(true);
    setDownloadError("");
    try {
      // Spare days at the end of the period have no papers, so leave them
      // off the printed timetable.
      const lastUsedDay = assignedPapers.findLastIndex((day) =>
        day.some((papersInSlot) => papersInSlot.length),
      );
      const printedDates = dates.slice(0, lastUsedDay + 1);
      await downloadTimetablePdf({
        schoolName,
        title: timetableTitle(gradeName, examTitle),
        periodLabel: printedDates.length
          ? `${formatFullDay(printedDates[0])} to ${formatFullDay(printedDates.at(-1))}  ·  ${printedDates.length} exam ${printedDates.length === 1 ? "day" : "days"}`
          : "",
        head: [
          "Date",
          ...classes.map((schoolClass) => schoolClass.name || "Unnamed stream"),
          "Time / Duration",
        ],
        body: printedDates.flatMap((date, dayIndex) =>
          sittings.map((_, sittingIndex) => [
            formatPdfDay(date),
            ...classes.map((schoolClass) => {
              const paper = paperFor(dayIndex, sittingIndex, schoolClass.id);
              return paper ? paperLabelForClass(paper, schoolClass.id) : "—";
            }),
            timeLabels[sittingIndex].replace(" (", "\n("),
          ]),
        ),
        rowsPerDay: sittings.length,
      });
    } catch (error) {
      console.error("Could not create the timetable PDF.", error);
      setDownloadError("Could not create the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const renderPaper = (paper, classIndex, classId) => {
    const selected = selectedPaperId === paper.id;
    const isFixed = Boolean(activeFixedAssignments[paper.id]);
    const label = paperLabelForClass(paper, classId);

    return (
      <button
        key={paper.id}
        type="button"
        aria-pressed={selected}
        aria-label={`${label}${isFixed ? ", Fixed" : ""}`}
        onClick={() =>
          setSelectedPaperId((current) =>
            current === paper.id ? null : paper.id,
          )
        }
        className={`block w-full rounded-md border px-2.5 py-2 text-left transition ${
          selected
            ? "border-light-primary bg-light-primary-container/60 ring-2 ring-light-primary/20"
            : "border-light-outline bg-light-surface hover:border-light-primary"
        }`}
      >
        <span className="flex items-start gap-2 font-label text-label-sm text-light-on-surface">
          <span
            aria-hidden="true"
            className="mt-1 inline-block h-2.5 w-2.5 flex-none rounded-full"
            style={{
              backgroundColor: CLASS_COLORS[classIndex % CLASS_COLORS.length],
            }}
          />
          <span>
            {label}
            {isFixed && (
              <span className="ml-1.5 rounded-xs bg-light-warning-container px-1.5 py-0.5 font-label text-label-xs text-light-warning">
                Fixed
              </span>
            )}
          </span>
        </span>
      </button>
    );
  };

  return (
    <main
      id="panel-2"
      role="tabpanel"
      aria-labelledby="tab-2"
      tabIndex={0}
      className={`${active ? "" : "hidden "}flex flex-col gap-5`}
      aria-hidden={!active}
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {schoolName && (
            <p className="font-label text-label-sm uppercase tracking-wide text-light-on-surface-variant">
              {schoolName}
            </p>
          )}
          <h2 className="font-headline text-headline-lg text-light-on-surface">
            {timetableTitle(gradeName, examTitle)}
          </h2>
        </div>
        <label className="flex min-w-52 flex-col gap-1 font-label text-label-sm text-light-on-surface">
          Grade
          <select
            className="min-h-10 rounded-md border border-light-outline bg-light-surface px-3 font-body text-body-md"
            value={selectedGradeId}
            onChange={(event) => {
              setSelectedGradeId(event.target.value);
              setSelectedPaperId(null);
              setDownloadError("");
            }}
          >
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>
                {grade.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div
        role="status"
        aria-live="polite"
        className={`rounded border px-3.5 py-2.5 ${
          schedule?.ok
            ? "border-light-success bg-light-success-container text-light-on-success-container"
            : schedule?.error
              ? "border-light-error bg-light-error-container text-light-on-error-container"
              : "border-light-outline bg-light-surface text-light-on-surface-variant"
        }`}
      >
        {schedule?.ok ? (
          <span className="font-body text-body-md">
            <strong className="font-semibold">No clashes.</strong>{" "}
            {schedule.paperCount}{" "}
            {schedule.paperCount === 1 ? "paper is" : "papers are"} assigned
            across {dates.length} exam days for {gradeName}.
          </span>
        ) : (
          <span className="font-body text-body-md">
            {schedule?.error || "Building the timetable…"}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Select a paper, then use “Move here” on a date and time to
          reschedule it.
          Shared papers move together across their streams.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!schedule?.ok}
            onClick={tryAnotherArrangement}
            className="inline-flex min-h-9 items-center rounded-md border border-light-outline px-3 font-label text-label-sm text-light-on-surface transition hover:bg-light-surface-variant disabled:cursor-not-allowed disabled:opacity-50"
          >
            Try another arrangement
          </button>
          <button
            type="button"
            disabled={!schedule?.ok || downloading}
            onClick={downloadPdf}
            className="inline-flex min-h-9 items-center rounded-md border border-light-primary bg-light-primary px-3 font-label text-label-sm text-white transition hover:bg-light-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {downloading ? "Preparing PDF…" : "Download timetable (PDF)"}
          </button>
        </div>
      </div>

      {selectedPaper && (
        <p className="rounded-md border border-light-primary/30 bg-light-primary-container/40 px-3 py-2 font-body text-body-sm text-light-on-surface">
          Selected: <strong>{selectedPaper.name}</strong>. The move applies to
          every stream assigned to this paper.
          <button
            type="button"
            onClick={() => setSelectedPaperId(null)}
            className="ml-2 font-label text-label-sm text-light-primary underline"
          >
            Cancel
          </button>
        </p>
      )}

      {fixedCount > 0 && (
        <button
          type="button"
          onClick={clearFixedAssignments}
          className="self-start font-label text-label-sm text-light-primary underline"
        >
          Clear {fixedCount === 1 ? "fixed move" : `${fixedCount} fixed moves`}
        </button>
      )}

      {downloadError && (
        <p role="alert" className="font-body text-body-sm text-light-error">
          {downloadError}
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-light-outline bg-light-surface shadow-sm">
        <table className="w-full min-w-max border-collapse">
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 min-w-32 border-b border-r border-light-outline bg-light-surface-variant px-3 py-3 text-left font-label text-label-sm text-light-on-surface"
              >
                Date
              </th>
              {classes.map((schoolClass, index) => (
                <th
                  key={schoolClass.id}
                  scope="col"
                  className="min-w-44 border-b border-light-outline bg-light-surface-variant px-3 py-3 text-left font-label text-label-sm text-light-on-surface"
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          CLASS_COLORS[index % CLASS_COLORS.length],
                      }}
                    />
                    {schoolClass.name || "Unnamed stream"}
                  </span>
                </th>
              ))}
              <th
                scope="col"
                className="min-w-48 border-b border-light-outline bg-light-surface-variant px-3 py-3 text-left font-label text-label-sm text-light-on-surface"
              >
                TIME / DURATION
              </th>
            </tr>
          </thead>
          <tbody>
            {schedule?.ok ? (
              dates.flatMap((date, dayIndex) =>
                sittings.map((sitting, sittingIndex) => {
                  const lastOfDay = sittingIndex === sittings.length - 1;
                  // A solid line between days, a dashed one between papers.
                  const rowBorder = lastOfDay
                    ? "border-b border-light-outline"
                    : "border-b border-dashed border-light-outline/70";
                  return (
                    <tr key={`${date}:${sitting.id}`}>
                      {sittingIndex === 0 && (
                        <th
                          scope="rowgroup"
                          rowSpan={sittings.length}
                          className="sticky left-0 border-b border-r border-light-outline bg-light-surface-variant px-3 py-3 text-left align-top font-label text-label-sm text-light-on-surface"
                        >
                          {formatDay(date)}
                        </th>
                      )}
                      {classes.map((schoolClass, classIndex) => {
                        const paper = paperFor(
                          dayIndex,
                          sittingIndex,
                          schoolClass.id,
                        );
                        return (
                          <td
                            key={schoolClass.id}
                            className={`min-w-44 px-2 py-2 align-top ${rowBorder}`}
                          >
                            {paper ? (
                              renderPaper(paper, classIndex, schoolClass.id)
                            ) : (
                              <span className="font-body text-body-sm text-light-on-surface-variant">
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td
                        className={`whitespace-nowrap px-3 py-3 align-top font-body text-body-sm text-light-on-surface ${rowBorder}`}
                      >
                        {sittings.length > 1 && (
                          <span className="block font-label text-label-xs text-light-on-surface-variant">
                            Paper {sittingIndex + 1}
                          </span>
                        )}
                        {timeLabels[sittingIndex]}
                        {selectedPaper && (
                          <button
                            type="button"
                            disabled={
                              !movableSlots.has(slotKey(dayIndex, sittingIndex))
                            }
                            onClick={() =>
                              moveSelectedPaper(dayIndex, sittingIndex)
                            }
                            className="mt-2 block min-h-8 rounded-md border border-light-primary/40 px-2 font-label text-label-xs text-light-primary hover:bg-light-primary-container/50 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label={`Move ${selectedPaper.name} to ${formatDay(date)}, Paper ${sittingIndex + 1}`}
                          >
                            Move here
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                }),
              )
            ) : (
              <tr>
                <td
                  colSpan={classes.length + 2}
                  className="px-4 py-10 text-center font-body text-body-md text-light-on-surface-variant"
                >
                  {schedule?.error || "Building the timetable…"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex justify-start">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center justify-center rounded-md border border-light-outline px-4 py-2 font-label text-label-md text-light-on-surface transition hover:bg-light-surface-variant"
        >
          Back to classes and subjects
        </button>
      </div>
    </main>
  );
}

export default TimetableStep;
