import { useCallback, useEffect, useRef, useState } from "react";
import { createSchool, listSchools } from "../api/client.js";
import { Field, inputBase } from "./SetupUi.jsx";

const STORAGE_KEY = "exam-timetable-selected-school";

function getRememberedSchoolId(onStorageError) {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    onStorageError();
    return null;
  }
}

function rememberSchool(school, onStorageError) {
  try {
    if (school) {
      window.localStorage.setItem(STORAGE_KEY, school._id);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    return true;
  } catch {
    onStorageError();
    return false;
  }
}

function SchoolWorkspaceSelector({ onSelect }) {
  const [schools, setSchools] = useState([]);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [newSchoolName, setNewSchoolName] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [createError, setCreateError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const selectedSchoolRef = useRef(null);
  const onSelectRef = useRef(onSelect);

  const reportStorageError = useCallback(() => {
    setStorageWarning(
      "This browser could not remember the selected workspace. You may need to select it again next time.",
    );
  }, []);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const chooseSchool = useCallback(
    async (school) => {
      if (selectedSchoolRef.current?._id === school?._id) return;

      setSelectionError("");
      setIsSelecting(true);
      try {
        await onSelectRef.current(school);
        selectedSchoolRef.current = school;
        setSelectedSchool(school);
        if (rememberSchool(school, reportStorageError)) {
          setStorageWarning("");
        }
      } catch (error) {
        setSelectionError(error.message);
      } finally {
        setIsSelecting(false);
      }
    },
    [reportStorageError],
  );

  const applySchools = useCallback(
    (availableSchools) => {
      setSchools(availableSchools);

      const currentSchool = selectedSchoolRef.current;
      const rememberedId = currentSchool
        ? currentSchool._id
        : getRememberedSchoolId(reportStorageError);
      const matchingSchool = availableSchools.find(
        (school) => school._id === rememberedId,
      );

      chooseSchool(matchingSchool || null);
    },
    [chooseSchool, reportStorageError],
  );

  useEffect(() => {
    let active = true;
    listSchools()
      .then((availableSchools) => {
        if (active) applySchools(availableSchools);
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applySchools]);

  const refreshSchools = useCallback(() => {
    setIsLoading(true);
    setLoadError("");

    listSchools()
      .then(applySchools)
      .catch((error) => setLoadError(error.message))
      .finally(() => setIsLoading(false));
  }, [applySchools]);

  const handleCreateSchool = async (event) => {
    event.preventDefault();
    setCreateError("");
    setIsCreating(true);

    try {
      const school = await createSchool(newSchoolName);
      setSchools((current) => [school, ...current]);
      setNewSchoolName("");
      setIsCreateOpen(false);
      await chooseSchool(school);
    } catch (error) {
      setCreateError(error.message);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <section className="mb-6 rounded-lg border border-light-outline bg-light-surface p-4 shadow-[0_1px_2px_rgba(19,33,43,0.04),0_8px_24px_-12px_rgba(19,33,43,0.12)]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            School workspace
          </h2>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
            Choose a school or create a workspace for one.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:min-w-72 sm:flex-row sm:items-end">
          <Field label="Active school" className="min-w-0 flex-1">
            <select
              className={inputBase}
              value={selectedSchool?._id || ""}
              onChange={(event) => {
                const school = schools.find(
                  (entry) => entry._id === event.target.value,
                );
                if (school) chooseSchool(school);
              }}
              disabled={isLoading || isSelecting || schools.length === 0}
            >
              <option value="">
                {isLoading ? "Loading schools..." : "Select a school"}
              </option>
              {schools.map((school) => (
                <option key={school._id} value={school._id}>
                  {school.name}
                </option>
              ))}
            </select>
          </Field>
          <button
            type="button"
            className="inline-flex min-h-10.5 items-center justify-center rounded-md border border-light-primary/40 bg-light-primary-container/50 px-3 font-label text-label-sm text-light-primary transition hover:border-light-primary hover:bg-light-primary-container focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => {
              setCreateError("");
              setIsCreateOpen((open) => !open);
            }}
            disabled={isLoading || isCreating || isSelecting}
            aria-expanded={isCreateOpen}
          >
            {isCreateOpen ? "Cancel" : "Create school"}
          </button>
        </div>
      </div>

      {isLoading && (
        <p className="mt-3 font-body text-body-sm text-light-on-surface-variant" role="status">
          Loading school workspaces...
        </p>
      )}

      {isSelecting && (
        <p className="mt-3 font-body text-body-sm text-light-on-surface-variant" role="status">
          Switching workspace…
        </p>
      )}

      {selectionError && (
        <p className="mt-3 font-body text-body-sm text-light-error" role="alert">
          Could not switch workspaces: {selectionError}
        </p>
      )}

      {loadError && (
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-light-error/20 bg-light-error-container px-3 py-2"
          role="alert"
        >
          <p className="font-body text-body-sm text-light-error">{loadError}</p>
          <button
            type="button"
            className="rounded-md px-2 py-1 font-label text-label-sm text-light-error underline underline-offset-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-error/20"
            onClick={() => {
              setIsLoading(true);
              setLoadError("");
              refreshSchools();
            }}
            disabled={isLoading}
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !loadError && schools.length === 0 && (
        <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
          No school workspaces yet. Create one to start setting up a timetable.
        </p>
      )}

      {isCreateOpen && (
        <form
          className="mt-4 flex flex-col gap-3 rounded-md bg-light-background p-3 sm:flex-row sm:items-end"
          onSubmit={handleCreateSchool}
        >
          <Field label="School name" className="min-w-0 flex-1">
            <input
              type="text"
              className={inputBase}
              value={newSchoolName}
              onChange={(event) => setNewSchoolName(event.target.value)}
              placeholder="Enter the school name"
              maxLength={120}
              autoComplete="organization"
              required
            />
          </Field>
          <button
            type="submit"
            className="inline-flex min-h-10.5 items-center justify-center rounded-md bg-light-primary px-4 font-label text-label-sm text-white transition hover:bg-light-primary/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={
              isLoading || isCreating || isSelecting || !newSchoolName.trim()
            }
          >
            
            {isCreating ? "Creating..." : "Create workspace"}
          </button>
        </form>
      )}

      {createError && (
        <p className="mt-3 font-body text-body-sm text-light-error" role="alert">
          {createError}
        </p>
      )}

      {storageWarning && (
        <p className="mt-3 font-body text-body-sm text-light-warning" role="status">
          {storageWarning}
        </p>
      )}

      <p className="mt-3 border-t border-light-outline pt-3 font-body text-body-sm text-light-on-surface-variant">
        This internal pilot uses workspace selection, not sign-in. Timetable
        settings and per-grade schedules save automatically to this workspace.
      </p>
    </section>
  );
}

export default SchoolWorkspaceSelector;
