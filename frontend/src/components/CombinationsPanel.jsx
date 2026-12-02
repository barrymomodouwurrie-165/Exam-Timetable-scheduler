import { useState } from "react";
import { Icon, TertiaryButton } from "./UiPrimitives.jsx";

function CombinationsPanel({
  subjects,
  combinations,
  setCombinations,
  selectedGradeId,
  onEdited,
  newId,
  selectClassName,
}) {
  const [firstId, setFirstId] = useState("");
  const [secondId, setSecondId] = useState("");
  const [error, setError] = useState("");
  const namedSubjects = subjects.filter((subject) => subject.name.trim());
  const nameById = new Map(
    subjects.map((subject) => [
      subject.id,
      subject.name.trim() || "Unnamed subject",
    ]),
  );
  const combinationOf = (subjectId) =>
    combinations.find((combination) =>
      combination.subjectIds.includes(subjectId),
    );

  const combine = (event) => {
    event.preventDefault();
    if (!firstId || !secondId || firstId === secondId) {
      setError("Choose two different subjects.");
      return;
    }
    const first = combinationOf(firstId);
    const second = combinationOf(secondId);
    if (first && first === second) {
      setError("These subjects are already combined.");
      return;
    }

    onEdited();
    // Combining with a subject that is already combined adds to that group.
    setCombinations((current) => [
      ...current.filter(
        (combination) =>
          combination.id !== first?.id && combination.id !== second?.id,
      ),
      {
        id: first?.id || second?.id || newId(),
        gradeId: selectedGradeId,
        subjectIds: [
          ...new Set([
            ...(first?.subjectIds || [firstId]),
            ...(second?.subjectIds || [secondId]),
          ]),
        ],
      },
    ]);
    setFirstId("");
    setSecondId("");
    setError("");
  };

  const removeFromCombination = (combinationId, subjectId) => {
    onEdited();
    setCombinations((current) =>
      current.map((combination) =>
        combination.id === combinationId
          ? {
              ...combination,
              subjectIds: combination.subjectIds.filter(
                (id) => id !== subjectId,
              ),
            }
          : combination,
      ),
    );
  };

  const separate = (combinationId) => {
    onEdited();
    setCombinations((current) =>
      current.filter((combination) => combination.id !== combinationId),
    );
  };

  const subjectOptions = (excludedId) =>
    namedSubjects
      .filter((subject) => subject.id !== excludedId)
      .map((subject) => (
        <option key={subject.id} value={subject.id}>
          {subject.name.trim()}
          {combinationOf(subject.id) ? " (combined)" : ""}
        </option>
      ));

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-light-outline bg-light-surface p-4">
      <div>
        <h3 className="font-headline text-headline-sm text-light-on-surface">
          Combined subjects
        </h3>
        <p className="mt-1 max-w-[72ch] font-body text-body-sm text-light-on-surface-variant text-pretty">
          Combined subjects are written in the same exam slot. A stream that
          takes more than one of them sits them together, so they use one exam
          day. Remove a subject from a combination to schedule it on its own.
        </p>
      </div>

      {combinations.length === 0 ? (
        <p className="rounded-md border border-dashed border-light-outline px-3 py-2 font-body text-body-sm text-light-on-surface-variant">
          No combined subjects in this grade.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {combinations.map((combination) => (
            <li
              key={combination.id}
              className="flex flex-wrap items-center gap-2 rounded-md border border-light-primary/25 bg-light-primary-container/30 px-3 py-2"
            >
              {combination.subjectIds.map((subjectId, index) => (
                <span
                  key={subjectId}
                  className="inline-flex items-center gap-2"
                >
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="font-label text-label-sm text-light-on-surface-variant"
                    >
                      +
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full border border-light-outline bg-light-surface py-1 pl-3 pr-1.5 font-label text-label-sm text-light-on-surface">
                    {nameById.get(subjectId)}
                    <button
                      type="button"
                      aria-label={`Remove ${nameById.get(subjectId)} from this combination`}
                      onClick={() =>
                        removeFromCombination(combination.id, subjectId)
                      }
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full text-light-on-surface-variant transition hover:bg-light-error-container hover:text-light-error focus:outline-none focus-visible:ring-4 focus-visible:ring-light-error/20"
                    >
                      <Icon name="x" className="h-3 w-3" />
                    </button>
                  </span>
                </span>
              ))}
              <button
                type="button"
                onClick={() => separate(combination.id)}
                className="ml-auto rounded-md px-2 py-1 font-label text-label-sm text-light-primary underline underline-offset-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20"
              >
                Separate
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={combine} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-48 flex-1 flex-col gap-1 font-label text-label-sm text-light-on-surface">
          First subject
          <select
            className={selectClassName}
            value={firstId}
            onChange={(event) => {
              setFirstId(event.target.value);
              setError("");
            }}
          >
            <option value="">Choose a subject</option>
            {subjectOptions(secondId)}
          </select>
        </label>
        <span
          aria-hidden="true"
          className="pb-2 font-label text-label-md text-light-on-surface-variant"
        >
          +
        </span>
        <label className="flex min-w-48 flex-1 flex-col gap-1 font-label text-label-sm text-light-on-surface">
          Second subject
          <select
            className={selectClassName}
            value={secondId}
            onChange={(event) => {
              setSecondId(event.target.value);
              setError("");
            }}
          >
            <option value="">Choose a subject</option>
            {subjectOptions(firstId)}
          </select>
        </label>
        <TertiaryButton
          type="submit"
          icon="plus"
          disabled={!firstId || !secondId}
        >
          Combine subjects
        </TertiaryButton>
      </form>
      {error && (
        <p role="alert" className="font-body text-body-sm text-light-error">
          {error}
        </p>
      )}
    </section>
  );
}

export default CombinationsPanel;
