import { useMemo, useState } from "react";
import { createExamPapers, generateTimetable, getExamDates } from "../utils/timetable.js";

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

function formatTimeRange(sitting) {
  return `${sitting.start || "—"} to ${sitting.end || "—"}`;
}

function TimetableStep({
  active,
  classes,
  subjects,
  startDate,
  endDate,
  noExamWeekdays,
  daysOff,
  sittings,
  maxPerDay,
  maxParallel,
  earlyFirst,
  heavySeparate,
  onBack,
}) {
  const [view, setView] = useState("school");
  const [fixedAssignments, setFixedAssignments] = useState({});
  const [selectedPaperId, setSelectedPaperId] = useState(null);
  const [generationVersion, setGenerationVersion] = useState(0);
  const [copyMessage, setCopyMessage] = useState("");

  const papers = useMemo(
    () => createExamPapers(subjects, classes),
    [subjects, classes],
  );
  const dates = useMemo(
    () => getExamDates(startDate, endDate, noExamWeekdays, daysOff),
    [startDate, endDate, noExamWeekdays, daysOff],
  );
  const activeFixedAssignments = useMemo(() => {
    const paperIds = new Set(papers.map((paper) => paper.id));
    return Object.fromEntries(
      Object.entries(fixedAssignments).filter(([paperId]) =>
        paperIds.has(paperId),
      ),
    );
  }, [fixedAssignments, papers]);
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
            seed: generationVersion + 1,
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
      generationVersion,
    ],
  );

  const assignedPapers = useMemo(() => {
    if (!schedule?.ok) return new Map();
    const bySlot = new Map();
    for (const paper of papers) {
      const assignment = schedule.assignments[paper.id];
      if (!assignment) continue;
      const slotKey = `${assignment.dayIndex}:${assignment.sittingIndex}`;
      const slotPapers = bySlot.get(slotKey) || [];
      slotPapers.push(paper);
      bySlot.set(slotKey, slotPapers);
    }
    return bySlot;
  }, [papers, schedule]);

  const selectedPaper = papers.find((paper) => paper.id === selectedPaperId);
  const fixedCount = Object.keys(activeFixedAssignments).length;

  const canMoveToSlot = (paper, dayIndex, sittingIndex) => {
    if (!schedule?.ok) return false;
    const current = schedule.assignments[paper.id];
    if (
      current?.dayIndex === dayIndex &&
      current?.sittingIndex === sittingIndex
    ) {
      return false;
    }

    const otherAssignments = papers.flatMap((otherPaper) => {
      if (otherPaper.id === paper.id) return [];
      const assignment = schedule.assignments[otherPaper.id];
      return assignment ? [{ paper: otherPaper, assignment }] : [];
    });
    const papersInSlot = otherAssignments.filter(
      ({ assignment }) =>
        assignment.dayIndex === dayIndex &&
        assignment.sittingIndex === sittingIndex,
    );
    if (maxParallel > 0 && papersInSlot.length >= Number(maxParallel)) {
      return false;
    }

    for (const classId of paper.classIds) {
      const sameClassOnDay = otherAssignments.filter(
        ({ paper: otherPaper, assignment }) =>
          assignment.dayIndex === dayIndex &&
          otherPaper.classIds.includes(classId),
      );
      if (sameClassOnDay.length >= Number(maxPerDay)) return false;
      if (
        heavySeparate &&
        paper.heavy &&
        sameClassOnDay.some(({ paper: otherPaper }) => otherPaper.heavy)
      ) {
        return false;
      }
      if (
        papersInSlot.some(({ paper: otherPaper }) =>
          otherPaper.classIds.includes(classId),
        )
      ) {
        return false;
      }
    }

    return true;
  };

  const moveSelectedPaper = (dayIndex, sittingIndex) => {
    if (!selectedPaper) return;
    setFixedAssignments((current) => ({
      ...current,
      [selectedPaper.id]: { dayIndex, sittingIndex },
    }));
    setSelectedPaperId(null);
  };

  const copyTimetable = async () => {
    if (!schedule?.ok) return;
    if (!navigator.clipboard?.writeText) {
      setCopyMessage("Clipboard access is not available in this browser.");
      return;
    }

    const rows = [
      ["Day", ...sittings.map((sitting) => `${sitting.name} (${formatTimeRange(sitting)})`)],
      ...dates.map((date, dayIndex) => [
        formatDay(date),
        ...sittings.map((_, sittingIndex) =>
          (assignedPapers.get(`${dayIndex}:${sittingIndex}`) || [])
            .map((paper) => {
              const paperClasses = paper.classIds
                .map((id) => classes.find((schoolClass) => schoolClass.id === id)?.name)
                .filter(Boolean)
                .join(", ");
              return `${paper.name} (${paperClasses})`;
            })
            .join("; ") || "Free",
        ),
      ]),
    ];

    try {
      await navigator.clipboard.writeText(
        rows.map((row) => row.join("\t")).join("\n"),
      );
      setCopyMessage("Timetable copied.");
    } catch {
      setCopyMessage("Could not copy the timetable. Check browser clipboard permissions.");
    }
  };

  const renderPaper = (paper, compact = false) => {
    const selected = selectedPaperId === paper.id;
    const isFixed = Boolean(fixedAssignments[paper.id]);

    return (
      <button
        key={paper.id}
        type="button"
        aria-pressed={selected}
        aria-label={`${paper.name}${paper.early ? ", Early" : ""}${isFixed ? ", Fixed" : ""}. Classes: ${paper.classIds
          .map((id) => classes.find((schoolClass) => schoolClass.id === id)?.name)
          .filter(Boolean)
          .join(", ")}`}
        onClick={() =>
          setSelectedPaperId((current) =>
            current === paper.id ? null : paper.id,
          )
        }
        className={`mb-1.5 block w-full rounded-sm border px-2 py-1.5 text-left transition last:mb-0 ${
          selected
            ? "border-light-primary bg-light-primary-container/60 ring-2 ring-light-primary/20"
            : "border-light-outline bg-light-surface-variant text-light-on-surface hover:border-light-primary"
        }`}
      >
        <span className="flex flex-wrap items-center gap-1.5 font-label text-label-md text-light-on-surface">
          {paper.name}
          {!compact && paper.early && (
            <span className="rounded-xs bg-light-primary-container px-1.5 py-0.5 font-label text-label-xs text-light-on-primary-container">
              Early
            </span>
          )}
          {isFixed && (
            <span className="rounded-xs bg-light-warning-container px-1.5 py-0.5 font-label text-label-xs text-light-warning">
              Fixed
            </span>
          )}
        </span>
        {!compact && (
          <span className="mt-0.5 block font-body text-body-sm text-light-on-surface-variant">
            {paper.classIds.map((id) => {
              const classIndex = classes.findIndex(
                (schoolClass) => schoolClass.id === id,
              );
              const schoolClass = classes[classIndex];
              if (!schoolClass) return null;
              return (
                <span
                  key={id}
                  className="mr-2 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        CLASS_COLORS[classIndex % CLASS_COLORS.length],
                    }}
                  />
                  {schoolClass.name || "Unnamed class"}
                </span>
              );
            })}
          </span>
        )}
      </button>
    );
  };

  const renderTable = (schoolClass) => (
    <div
      key={schoolClass?.id ?? "school"}
      className="overflow-x-auto rounded-lg border border-light-outline bg-light-surface"
    >
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th
              scope="col"
              className="border-b border-light-outline bg-light-surface-variant px-2.5 py-2 text-left font-label text-label-sm text-light-on-surface"
            >
              Day
            </th>
            {sittings.map((sitting) => (
              <th
                key={sitting.id}
                scope="col"
                className="border-b border-light-outline bg-light-surface-variant px-2.5 py-2 text-left font-label text-label-sm text-light-on-surface"
              >
                {sitting.name}
                <span className="block font-body text-body-sm font-normal text-light-on-surface-variant tabular-nums">
                  {formatTimeRange(sitting)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {schedule?.ok ? (
            dates.map((date, dayIndex) => (
              <tr key={date}>
                <th
                  scope="row"
                  className={`w-[1%] whitespace-nowrap bg-light-surface-variant px-2.5 py-2 text-left align-middle font-label text-label-sm text-light-on-surface ${
                    dayIndex < dates.length - 1
                      ? "border-b border-light-outline"
                      : ""
                  }`}
                >
                  {formatDay(date)}
                </th>
                {sittings.map((sitting, sittingIndex) => {
                  const papersForSlot =
                    assignedPapers.get(`${dayIndex}:${sittingIndex}`) || [];
                  const visiblePapers = schoolClass
                    ? papersForSlot.filter((paper) =>
                        paper.classIds.includes(schoolClass.id),
                      )
                    : papersForSlot;

                  return (
                    <td
                      key={sitting.id}
                      className={`min-w-[200px] px-2 py-2 align-top ${
                        dayIndex < dates.length - 1
                          ? "border-b border-light-outline"
                          : ""
                      }`}
                    >
                      {visiblePapers.length ? (
                        visiblePapers.map((paper) => (
                          <span key={paper.id}>
                            {schoolClass
                              ? renderPaper(paper, true)
                              : renderPaper(paper)}
                          </span>
                        ))
                      ) : (
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          Free
                        </span>
                      )}
                      {!schoolClass && selectedPaper && (
                        <button
                          type="button"
                          disabled={
                            !canMoveToSlot(
                              selectedPaper,
                              dayIndex,
                              sittingIndex,
                            )
                          }
                          onClick={() =>
                            moveSelectedPaper(dayIndex, sittingIndex)
                          }
                          className="mt-2 min-h-8 rounded-md border border-light-primary/40 px-2.5 font-label text-label-xs text-light-primary hover:bg-light-primary-container/50 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Move ${selectedPaper.name} to ${formatDay(dates[dayIndex])}, ${sittings[sittingIndex].name}`}
                        >
                          Move here
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={sittings.length + 1}
                className="px-4 py-10 text-center font-body text-body-md text-light-on-surface-variant"
              >
                {schedule?.error || "Building the timetable…"}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <main
      id="panel-2"
      role="tabpanel"
      aria-labelledby="tab-2"
      tabIndex={0}
      className={`${active ? "" : "hidden "}flex flex-col gap-5`}
      aria-hidden={!active}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          disabled={!schedule?.ok}
          onClick={() => setGenerationVersion((version) => version + 1)}
          className="inline-flex min-h-10 items-center justify-center rounded-md border border-light-primary px-4 py-2 font-label text-label-md text-light-primary transition hover:bg-light-primary-container/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Try another arrangement
        </button>

        <div
          className="inline-flex overflow-hidden rounded-md border border-light-outline"
          role="group"
          aria-label="View"
        >
          <button
            id="btn-view-master"
            type="button"
            aria-pressed={view === "school"}
            onClick={() => setView("school")}
            className={`min-h-10 px-3.5 py-2 font-label text-label-sm transition ${
              view === "school"
                ? "bg-light-primary text-light-on-primary"
                : "bg-light-surface text-light-on-surface hover:bg-light-surface-variant"
            }`}
          >
            Whole school
          </button>
          <button
            id="btn-view-class"
            type="button"
            aria-pressed={view === "class"}
            onClick={() => setView("class")}
            className={`min-h-10 px-3.5 py-2 font-label text-label-sm transition ${
              view === "class"
                ? "bg-light-primary text-light-on-primary"
                : "bg-light-surface text-light-on-surface hover:bg-light-surface-variant"
            }`}
          >
            By class
          </button>
        </div>
      </div>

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
            All {schedule.paperCount} papers have a slot, and no class writes
            two papers at once.
          </span>
        ) : (
          <span className="font-body text-body-md">
            {schedule?.error || "Building the timetable…"}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2
          id="view-title"
          className="font-headline text-headline-md text-light-on-surface"
        >
          {view === "school" ? "Whole school" : "By class"}
        </h2>
        <button
          type="button"
          disabled={!schedule?.ok}
          onClick={copyTimetable}
          className="inline-flex min-h-8 items-center justify-center rounded-md border border-light-primary px-2.5 py-1 font-label text-label-sm text-light-primary transition hover:bg-light-primary-container/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Copy for Excel or Word
        </button>
      </div>

      <p className="font-body text-body-sm text-light-on-surface-variant">
        To move a paper, click it, then click a new slot. Moved papers are
        marked Fixed and stay there when you try another arrangement.
      </p>

      {selectedPaper && view === "class" && (
        <p className="rounded-md border border-light-primary/30 bg-light-primary-container/40 px-3 py-2 font-body text-body-sm text-light-on-surface">
          Select Whole school to choose a new slot for {selectedPaper.name}.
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
          onClick={() => setFixedAssignments({})}
          className="self-start font-label text-label-sm text-light-primary underline"
        >
          Clear {fixedCount === 1 ? "fixed move" : `${fixedCount} fixed moves`}
        </button>
      )}

      {copyMessage && (
        <p role="status" className="font-body text-body-sm text-light-on-surface-variant">
          {copyMessage}
        </p>
      )}

      {view === "school" ? (
        renderTable()
      ) : (
        <div className="flex flex-col gap-5">
          {classes.map((schoolClass, index) => (
            <section key={schoolClass.id} className="flex flex-col gap-2">
              <h3 className="flex items-center gap-2 font-headline text-headline-sm text-light-on-surface">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: CLASS_COLORS[index % CLASS_COLORS.length],
                  }}
                />
                {schoolClass.name || "Unnamed class"}
              </h3>
              {renderTable(schoolClass)}
            </section>
          ))}
        </div>
      )}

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
