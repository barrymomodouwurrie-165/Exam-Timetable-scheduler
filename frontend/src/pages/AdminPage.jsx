import { useCallback, useEffect, useRef, useState } from "react";
import {
  adminSignIn,
  adminSignOut,
  getAuditLog,
  getCurrentAdmin,
  getSchool,
  getStats,
  listSchools,
  updateSchool,
} from "../api/adminClient.js";
import { Field, inputBase } from "../components/SetupUi.jsx";
import { Icon } from "../components/UiPrimitives.jsx";

const focusRing =
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20";
const primaryButton = `inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-light-primary px-4 font-label text-label-md text-white shadow-[0_6px_16px_-8px_rgba(14,107,87,0.7)] transition hover:bg-light-primary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
const secondaryButton = `inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-light-outline bg-light-surface px-3.5 font-label text-label-sm text-light-on-surface transition hover:border-light-on-surface-variant/40 hover:bg-light-surface-variant active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
const dangerButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-light-error/30 bg-light-surface px-3.5 font-label text-label-sm text-light-error transition hover:bg-light-error-container active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-light-error/20 disabled:cursor-not-allowed disabled:opacity-50";
const chipButton = `inline-flex min-h-8 items-center rounded-full border border-light-outline bg-light-surface px-3 font-label text-label-sm text-light-on-surface-variant transition hover:border-light-primary hover:text-light-primary ${focusRing}`;
const card =
  "rounded-lg border border-light-outline bg-light-surface shadow-[0_1px_2px_rgba(19,33,43,0.04),0_8px_24px_-12px_rgba(19,33,43,0.12)]";

const STATES = {
  pending: {
    label: "Pending",
    badge: "bg-light-warning-container text-light-warning",
    dot: "bg-light-warning",
  },
  active: {
    label: "Active",
    badge: "bg-light-success-container text-light-success",
    dot: "bg-light-success",
  },
  expired: {
    label: "Expired",
    badge: "bg-light-surface-variant text-light-on-surface-variant",
    dot: "bg-light-on-surface-variant",
  },
  suspended: {
    label: "Suspended",
    badge: "bg-light-error-container text-light-error",
    dot: "bg-light-error",
  },
};

const FILTERS = ["pending", "active", "expired", "suspended", ""];

const ACTIONS = {
  approved: { label: "Approved", icon: "check", tone: "bg-light-success-container text-light-success" },
  reactivated: { label: "Reactivated", icon: "play", tone: "bg-light-success-container text-light-success" },
  suspended: { label: "Suspended", icon: "pause", tone: "bg-light-error-container text-light-error" },
  marked_pending: { label: "Set back to pending", icon: "hourglass", tone: "bg-light-warning-container text-light-warning" },
  subscription_changed: { label: "Changed access end date", icon: "calendar", tone: "bg-light-primary-container text-light-primary" },
  notes_changed: { label: "Edited notes", icon: "note", tone: "bg-light-surface-variant text-light-on-surface-variant" },
};

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDateTime(value) {
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function relativeDays(value) {
  if (!value) return "";
  const days = Math.ceil((new Date(value) - Date.now()) / (24 * 60 * 60 * 1000));
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 0) return `in ${days} days`;
  return days === -1 ? "yesterday" : `${-days} days ago`;
}

function toDateInput(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function monthsFrom(value, months) {
  const today = new Date();
  const current = value ? new Date(value) : null;
  const start = current && current > today ? current : today;
  const date = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, start.getUTCDate()),
  );
  return date.toISOString().slice(0, 10);
}

function initials(name = "") {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase());
  return letters.join("") || "?";
}

function describeEntry(entry) {
  const label = ACTIONS[entry.action]?.label || entry.action;
  if (entry.action === "subscription_changed") {
    const from = entry.details?.from ? formatDate(entry.details.from) : "no end date";
    const to = entry.details?.to ? formatDate(entry.details.to) : "no end date";
    return `${label}: ${from} → ${to}`;
  }
  return label;
}

function StateBadge({ state }) {
  const info = STATES[state] || STATES.expired;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-label text-label-xs ${info.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${info.dot}`} />
      {info.label}
    </span>
  );
}

function Avatar({ name, size = "h-10 w-10 text-label-md" }) {
  return (
    <span className={`inline-flex flex-none items-center justify-center rounded-full bg-light-primary-container font-label font-semibold text-light-primary ${size}`}>
      {initials(name)}
    </span>
  );
}

function ErrorText({ children }) {
  if (!children) return null;
  return (
    <p className="flex items-start gap-2 rounded-md bg-light-error-container px-3 py-2 font-body text-body-sm text-light-error" role="alert">
      <Icon name="alert" className="mt-0.5 h-4 w-4 flex-none" />
      {children}
    </p>
  );
}

function PageBackdrop({ children }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-light-background font-body text-light-on-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-85 bg-linear-to-b from-light-primary-container/70 via-light-primary-container/20 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl"
      />
      <div className="relative">{children}</div>
    </div>
  );
}

function LogoTile({ size = "h-14 w-14", icon = "h-7 w-7" }) {
  return (
    <span className={`inline-flex flex-none items-center justify-center rounded-lg bg-linear-to-br from-light-primary to-teal-500 text-white shadow-[0_10px_24px_-8px_rgba(14,107,87,0.6)] ${size}`}>
      <Icon name="shield" className={icon} />
    </span>
  );
}

function AdminSignIn({ onSignedIn, onExit }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your admin email and password.");
      return;
    }
    setError("");
    setIsSubmitting(true);
    try {
      onSignedIn(await adminSignIn({ email, password }));
    } catch (submitError) {
      setError(submitError.message);
      setIsSubmitting(false);
    }
  };

  return (
    <PageBackdrop>
      <div className="flex min-h-screen items-start justify-center px-4 py-12 sm:items-center">
        <div className="w-full max-w-104">
          <button
            type="button"
            onClick={onExit}
            className={`mb-8 inline-flex items-center gap-1.5 rounded-md font-label text-label-sm text-light-on-surface-variant transition hover:text-light-primary ${focusRing}`}
          >
            <Icon name="back" className="h-4 w-4" />
            Back to home
          </button>
          <div className="mb-6 flex flex-col items-center text-center">
            <LogoTile />
            <h1 className="mt-4 font-headline text-headline-lg-mobile text-light-on-background">
              Admin console
            </h1>
            <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
              Approve schools and manage their access.
            </p>
          </div>
          <form className={`${card} flex flex-col gap-4 p-6`} onSubmit={handleSubmit} noValidate>
            <Field label="Admin email">
              <input
                type="email"
                className={inputBase}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                className={inputBase}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </Field>
            <ErrorText>{error}</ErrorText>
            <button type="submit" className={`${primaryButton} mt-1 w-full`} disabled={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </PageBackdrop>
  );
}

function StatCard({ icon, tone, label, value, note, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${card} group flex flex-col items-start gap-3 p-3.5 text-left sm:flex-row sm:items-center sm:gap-4 sm:p-4 transition hover:-translate-y-0.5 hover:border-light-primary/50 ${focusRing} ${
        active ? "border-light-primary ring-2 ring-light-primary/15" : ""
      }`}
    >
      <span className={`inline-flex h-11 w-11 flex-none items-center justify-center rounded-lg ${tone}`}>
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block font-headline text-[28px] font-bold leading-none tabular-nums text-light-on-surface">
          {value ?? "–"}
        </span>
        <span className="mt-1 block font-label text-label-sm text-light-on-surface-variant">{label}</span>
        {note && <span className="block font-body text-body-sm text-light-on-surface-variant/80">{note}</span>}
      </span>
    </button>
  );
}

function StatsRow({ stats, filter, onFilter }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard
        icon="hourglass"
        tone="bg-light-warning-container text-light-warning"
        label="Awaiting approval"
        value={stats?.pending}
        active={filter === "pending"}
        onClick={() => onFilter("pending")}
      />
      <StatCard
        icon="check"
        tone="bg-light-success-container text-light-success"
        label="Active schools"
        value={stats?.active}
        note={stats?.expiringSoon ? `${stats.expiringSoon} expiring within 14 days` : null}
        active={filter === "active"}
        onClick={() => onFilter("active")}
      />
      <StatCard
        icon="clock"
        tone="bg-light-surface-variant text-light-on-surface-variant"
        label="Expired"
        value={stats?.expired}
        active={filter === "expired"}
        onClick={() => onFilter("expired")}
      />
      <StatCard
        icon="school"
        tone="bg-light-primary-container text-light-primary"
        label="All schools"
        value={stats?.total}
        note={stats?.newThisWeek ? `${stats.newThisWeek} new this week` : null}
        active={filter === ""}
        onClick={() => onFilter("")}
      />
    </div>
  );
}

function Section({ title, icon, children }) {
  return (
    <div className="flex flex-col gap-3 border-t border-light-outline/70 pt-5">
      <h3 className="flex items-center gap-2 font-label text-label-md text-light-on-surface">
        <Icon name={icon} className="h-4 w-4 text-light-on-surface-variant" />
        {title}
      </h3>
      {children}
    </div>
  );
}

function SchoolDetail({ schoolId, onChanged, onClose }) {
  const [school, setSchool] = useState(null);
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const panelRef = useRef(null);

  useEffect(() => {
    if (window.innerWidth < 1024) {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const applySchool = useCallback((next) => {
    setSchool(next);
    setEndDate(toDateInput(next.subscriptionEndsAt));
    setNotes(next.adminNotes || "");
  }, []);

  useEffect(() => {
    let active = true;
    getSchool(schoolId)
      .then((loaded) => active && applySchool(loaded))
      .catch((loadError) => active && setError(loadError.message));
    return () => {
      active = false;
    };
  }, [schoolId, applySchool]);

  const save = async (changes, doneMessage) => {
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      const updated = await updateSchool(schoolId, changes);
      applySchool(updated);
      setMessage(doneMessage);
      onChanged();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (!school) {
    return (
      <aside ref={panelRef} className={`${card} p-6`}>
        {error ? (
          <ErrorText>{error}</ErrorText>
        ) : (
          <div className="flex animate-pulse flex-col gap-3" role="status" aria-label="Loading school">
            <div className="h-10 w-10 rounded-full bg-light-surface-variant" />
            <div className="h-4 w-2/3 rounded bg-light-surface-variant" />
            <div className="h-3 w-1/2 rounded bg-light-surface-variant" />
          </div>
        )}
      </aside>
    );
  }

  const savedEndDate = toDateInput(school.subscriptionEndsAt);
  const endDateLabel = endDate ? formatDate(`${endDate}T00:00:00Z`) : "";
  const approve = () =>
    save(
      { status: "active", ...(endDate ? { subscriptionEndsAt: endDate } : {}) },
      endDate ? `Approved. Access runs until ${endDateLabel}.` : "Approved with no end date.",
    );
  const reactivate = () =>
    save({ status: "active", subscriptionEndsAt: endDate || null }, "School reactivated.");
  const suspend = () => {
    if (window.confirm(`Suspend ${school.name}? They will not be able to use the scheduler.`)) {
      save({ status: "suspended" }, "School suspended.");
    }
  };

  return (
    <aside ref={panelRef} className={`${card} flex flex-col gap-5 p-6 lg:sticky lg:top-6`} aria-label={`${school.name} details`}>
      <header className="flex items-start gap-3">
        <Avatar name={school.name} size="h-12 w-12 text-label-md" />
        <div className="min-w-0 flex-1">
          <h2 className="font-headline text-headline-md text-light-on-surface">{school.name}</h2>
          <p className="truncate font-body text-body-sm text-light-on-surface-variant">{school.email}</p>
          <div className="mt-2">
            <StateBadge state={school.accessState} />
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className={`rounded-md p-1.5 text-light-on-surface-variant transition hover:bg-light-surface-variant hover:text-light-on-surface ${focusRing}`}
        >
          <Icon name="x" className="h-5 w-5" />
        </button>
      </header>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-light-outline bg-light-outline">
        {[
          ["Registered", formatDate(school.createdAt)],
          ["Approved", formatDate(school.approvedAt)],
          [
            "Access ends",
            school.subscriptionEndsAt ? formatDate(school.subscriptionEndsAt) : "No end date",
            school.subscriptionEndsAt ? relativeDays(school.subscriptionEndsAt) : "",
          ],
          ["Timetables", school.timetableCount],
        ].map(([label, value, hint]) => (
          <div key={label} className="bg-light-surface px-3.5 py-3">
            <dt className="font-label text-label-xs uppercase tracking-wider text-light-on-surface-variant">{label}</dt>
            <dd className="mt-1 font-label text-label-md tabular-nums text-light-on-surface">{value}</dd>
            {hint && <dd className="font-body text-body-sm text-light-on-surface-variant">{hint}</dd>}
          </div>
        ))}
      </dl>

      <Section title="Access" icon="calendar">
        {school.status === "pending" && (
          <p className="rounded-md bg-light-warning-container px-3 py-2 font-body text-body-sm text-light-on-warning-container">
            Approve this school once you have received its payment.
          </p>
        )}
        <Field label="Access end date" hint="Leave empty for access with no end date.">
          <input
            type="date"
            className={inputBase}
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chipButton} onClick={() => setEndDate(monthsFrom(school.subscriptionEndsAt, 4))}>
            + 1 term
          </button>
          <button type="button" className={chipButton} onClick={() => setEndDate(monthsFrom(school.subscriptionEndsAt, 12))}>
            + 1 year
          </button>
          {endDate && (
            <button type="button" className={chipButton} onClick={() => setEndDate("")}>
              No end date
            </button>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-2">
          {school.status === "pending" && (
            <button type="button" className={`${primaryButton} flex-1`} onClick={approve} disabled={isSaving}>
              <Icon name="check" className="h-4 w-4" />
              {endDate ? `Approve until ${endDateLabel}` : "Approve"}
            </button>
          )}
          {school.status === "suspended" && (
            <button type="button" className={`${primaryButton} flex-1`} onClick={reactivate} disabled={isSaving}>
              <Icon name="play" className="h-4 w-4" />
              Reactivate
            </button>
          )}
          {school.status === "active" && endDate !== savedEndDate && (
            <button
              type="button"
              className={`${primaryButton} flex-1`}
              onClick={() => save({ subscriptionEndsAt: endDate || null }, "Access end date updated.")}
              disabled={isSaving}
            >
              <Icon name="check" className="h-4 w-4" />
              Save end date
            </button>
          )}
          {school.status !== "suspended" && (
            <button type="button" className={dangerButton} onClick={suspend} disabled={isSaving}>
              <Icon name="pause" className="h-4 w-4" />
              Suspend
            </button>
          )}
        </div>
        <ErrorText>{error}</ErrorText>
        {message && (
          <p className="flex items-center gap-2 rounded-md bg-light-success-container px-3 py-2 font-body text-body-sm text-light-success" role="status">
            <Icon name="check" className="h-4 w-4 flex-none" />
            {message}
          </p>
        )}
      </Section>

      <Section title="Internal notes" icon="note">
        <textarea
          className={`${inputBase} min-h-24 py-2.5`}
          value={notes}
          maxLength={2000}
          placeholder="Only admins see this. For example, the Wave payment reference."
          aria-label="Internal notes"
          onChange={(event) => setNotes(event.target.value)}
        />
        {notes !== (school.adminNotes || "") && (
          <button
            type="button"
            className={`${secondaryButton} self-start`}
            onClick={() => save({ adminNotes: notes }, "Notes saved.")}
            disabled={isSaving}
          >
            Save notes
          </button>
        )}
      </Section>

      <Section title="History" icon="activity">
        {school.history.length ? <Timeline entries={school.history} /> : (
          <p className="font-body text-body-sm text-light-on-surface-variant">No admin changes yet.</p>
        )}
      </Section>
    </aside>
  );
}

function Timeline({ entries, showSchool = false }) {
  return (
    <ol className="relative flex flex-col gap-4">
      <span aria-hidden="true" className="absolute bottom-2 left-3.75 top-2 w-px bg-light-outline" />
      {entries.map((entry) => {
        const action = ACTIONS[entry.action] || ACTIONS.notes_changed;
        return (
          <li key={entry._id} className="relative flex gap-3">
            <span className={`relative inline-flex h-8 w-8 flex-none items-center justify-center rounded-full ring-4 ring-light-surface ${action.tone}`}>
              <Icon name={action.icon} className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 pt-1 font-body text-body-sm">
              <p className="text-light-on-surface">
                {showSchool && <span className="font-label text-label-md">{entry.schoolName} · </span>}
                {describeEntry(entry)}
              </p>
              <p className="text-light-on-surface-variant">
                {entry.adminEmail} · {formatDateTime(entry.createdAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function SchoolsTab({ stats, filter, onFilter, refreshStats }) {
  const [search, setSearch] = useState("");
  const [schools, setSchools] = useState(null);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      listSchools({ status: filter, q: search })
        .then((list) => {
          if (!active) return;
          setSchools(list);
          setError("");
        })
        .catch((loadError) => active && setError(loadError.message));
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filter, search, reloadKey]);

  const handleChanged = useCallback(() => {
    setReloadKey((key) => key + 1);
    refreshStats();
  }, [refreshStats]);

  const compact = Boolean(selectedId);
  const columns = compact ? ["School", "Status", "Access ends"] : ["School", "Status", "Registered", "Access ends", "Timetables"];
  const responsive = {
    Registered: "hidden md:table-cell",
    "Access ends": "hidden sm:table-cell",
    Timetables: "hidden md:table-cell",
  };

  return (
    <div className={`grid items-start gap-6 ${selectedId ? "lg:grid-cols-[minmax(0,1fr)_24rem]" : ""}`}>
      <section className={`${card} min-w-0 overflow-hidden`}>
        <div className={`flex flex-col gap-3 border-b border-light-outline px-5 py-4 ${compact ? "" : "md:flex-row md:items-center"}`}>
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-light-surface-variant p-1" role="group" aria-label="Filter schools">
            {FILTERS.map((value) => {
              const selected = filter === value;
              const count = stats ? (value ? stats[value] : stats.total) : null;
              return (
                <button
                  key={value || "all"}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onFilter(value)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-label text-label-sm transition ${focusRing} ${
                    selected
                      ? "bg-light-surface text-light-on-surface shadow-[0_1px_3px_rgba(19,33,43,0.12)]"
                      : "text-light-on-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  {value ? STATES[value].label : "All"}
                  {count != null && (
                    <span className={`rounded-full px-1.5 text-label-xs tabular-nums ${selected ? "bg-light-primary-container text-light-primary" : "bg-light-surface/70"}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <label className={`relative ${compact ? "" : "md:ml-auto md:w-72"}`}>
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              type="search"
              className={`${inputBase} pl-9`}
              placeholder="Search by name or email"
              aria-label="Search schools"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        {error && (
          <div className="px-5 pt-4">
            <ErrorText>{error}</ErrorText>
          </div>
        )}

        {!schools ? (
          <div className="flex flex-col gap-3 p-5" role="status" aria-label="Loading schools">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex animate-pulse items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-light-surface-variant" />
                <div className="h-3 flex-1 rounded bg-light-surface-variant" />
              </div>
            ))}
          </div>
        ) : schools.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-variant text-light-on-surface-variant">
              <Icon name={search ? "search" : "school"} className="h-6 w-6" />
            </span>
            <p className="font-label text-label-md text-light-on-surface">
              {search
                ? "No schools match your search"
                : filter === "pending"
                  ? "No schools are waiting for approval"
                  : "No schools here yet"}
            </p>
            <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
              {filter === "pending" && !search ? "New sign-ups will appear here." : "Try another filter."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full border-collapse font-body text-body-sm ${compact ? "" : "md:min-w-160"}`}>
              <thead>
                <tr className="bg-light-background/60 text-left">
                  {columns.map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className={`whitespace-nowrap px-3 py-2.5 sm:px-5 font-label text-label-xs uppercase tracking-wider text-light-on-surface-variant ${heading === "Timetables" ? "text-right" : ""} ${responsive[heading] || ""}`}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schools.map((school) => {
                  const selected = selectedId === school._id;
                  return (
                    <tr
                      key={school._id}
                      onClick={() => setSelectedId(school._id)}
                      className={`cursor-pointer border-t border-light-outline/70 transition ${
                        selected ? "bg-light-primary-container/50" : "hover:bg-light-background"
                      }`}
                    >
                      <td className={`px-3 py-3 sm:px-5 ${selected ? "shadow-[inset_3px_0_0_var(--color-light-primary)]" : ""}`}>
                        <button
                          type="button"
                          className={`flex items-center gap-3 rounded-md text-left ${focusRing}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedId(school._id);
                          }}
                        >
                          <Avatar name={school.name} size="h-9 w-9 text-label-sm" />
                          <span className="min-w-0">
                            <span className="block font-label text-label-md text-light-on-surface">{school.name}</span>
                            <span className="block truncate text-light-on-surface-variant">{school.email}</span>
                          </span>
                        </button>
                      </td>
                      <td className="px-3 py-3 sm:px-5">
                        <StateBadge state={school.accessState} />
                      </td>
                      {!compact && (
                        <td className={`whitespace-nowrap px-3 py-3 sm:px-5 tabular-nums text-light-on-surface ${responsive.Registered}`}>
                          {formatDate(school.createdAt)}
                        </td>
                      )}
                      <td className={`whitespace-nowrap px-3 py-3 sm:px-5 tabular-nums ${responsive["Access ends"]}`}>
                        {school.subscriptionEndsAt ? (
                          <>
                            <span className="block text-light-on-surface">{formatDate(school.subscriptionEndsAt)}</span>
                            <span className="block text-light-on-surface-variant">{relativeDays(school.subscriptionEndsAt)}</span>
                          </>
                        ) : (
                          <span className="text-light-on-surface-variant">{school.status === "active" ? "No end date" : "—"}</span>
                        )}
                      </td>
                      {!compact && (
                        <td className={`px-3 py-3 sm:px-5 text-right font-label text-label-md tabular-nums text-light-on-surface ${responsive.Timetables}`}>
                          {school.timetableCount}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedId && (
        <SchoolDetail
          key={selectedId}
          schoolId={selectedId}
          onChanged={handleChanged}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function ActivityTab() {
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAuditLog(200).then(setEntries).catch((loadError) => setError(loadError.message));
  }, []);

  return (
    <section className={`${card} p-6`}>
      <h2 className="font-headline text-headline-md text-light-on-surface">Recent activity</h2>
      <p className="mb-5 font-body text-body-sm text-light-on-surface-variant">
        Every change an admin has made, newest first.
      </p>
      <ErrorText>{error}</ErrorText>
      {!entries ? (
        !error && <p role="status" className="font-body text-body-sm text-light-on-surface-variant">Loading activity…</p>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-variant text-light-on-surface-variant">
            <Icon name="activity" className="h-6 w-6" />
          </span>
          <p className="font-label text-label-md text-light-on-surface">No activity yet</p>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
            Approvals, suspensions and date changes will show here.
          </p>
        </div>
      ) : (
        <Timeline entries={entries} showSchool />
      )}
    </section>
  );
}

function AdminDashboard({ admin, onSignOut, onExit }) {
  const [tab, setTab] = useState("schools");
  const [filter, setFilter] = useState("pending");
  const [stats, setStats] = useState(null);

  const refreshStats = useCallback(() => {
    getStats().then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  const showFilter = (value) => {
    setFilter(value);
    setTab("schools");
  };

  const tabs = [
    { id: "schools", label: "Schools", icon: "school", count: stats?.pending },
    { id: "activity", label: "Activity", icon: "activity" },
  ];

  return (
    <PageBackdrop>
      <div className="mx-auto flex max-w-295 flex-col gap-6 px-4 pb-16 pt-6 sm:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <LogoTile />
            <div>
              <h1 className="font-headline text-headline-lg-mobile text-light-on-background sm:text-headline-lg">
                Admin console
              </h1>
              <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
                Approve schools, manage their access and keep track of changes.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            <div className="hidden items-center gap-2.5 rounded-full border border-light-outline bg-light-surface/80 py-1 pl-1 pr-3.5 backdrop-blur md:flex">
              <Avatar name={admin.name} size="h-8 w-8 text-label-xs" />
              <span className="leading-tight">
                <span className="block font-label text-label-sm text-light-on-surface">{admin.name}</span>
                <span className="block font-body text-[12px] text-light-on-surface-variant">{admin.email}</span>
              </span>
            </div>
            <button type="button" className={secondaryButton} onClick={onExit}>
              <Icon name="external" className="h-4 w-4" />
              Open app
            </button>
            <button type="button" className={secondaryButton} onClick={onSignOut}>
              <Icon name="logout" className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </header>

        <StatsRow stats={stats} filter={tab === "schools" ? filter : null} onFilter={showFilter} />

        <nav className="flex gap-6 border-b border-light-outline" aria-label="Admin sections">
          {tabs.map(({ id, label, icon, count }) => {
            const selected = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={selected ? "page" : undefined}
                onClick={() => setTab(id)}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1 pb-3 pt-1 font-label text-label-md transition ${focusRing} ${
                  selected
                    ? "border-light-primary text-light-primary"
                    : "border-transparent text-light-on-surface-variant hover:border-light-outline hover:text-light-on-surface"
                }`}
              >
                <Icon name={icon} className="h-4 w-4" />
                {label}
                {count > 0 && (
                  <span className="rounded-full bg-light-warning-container px-2 py-0.5 text-label-xs tabular-nums text-light-warning">
                    {count} pending
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {tab === "schools" ? (
          <SchoolsTab stats={stats} filter={filter} onFilter={setFilter} refreshStats={refreshStats} />
        ) : (
          <ActivityTab />
        )}
      </div>
    </PageBackdrop>
  );
}

function AdminPage({ onExit }) {
  const [admin, setAdmin] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentAdmin()
      .then((current) => {
        if (!active) return;
        setAdmin(current);
        setStatus(current ? "signedIn" : "signedOut");
      })
      .catch((loadError) => active && setError(loadError.message));
    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = async () => {
    await adminSignOut();
    setAdmin(null);
    setStatus("signedOut");
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-light-background px-4 font-body text-body-md text-light-on-surface-variant">
        {error ? <ErrorText>{error}</ErrorText> : <p role="status">Loading…</p>}
      </div>
    );
  }

  if (status === "signedOut") {
    return (
      <AdminSignIn
        onExit={onExit}
        onSignedIn={(signedIn) => {
          setAdmin(signedIn);
          setStatus("signedIn");
        }}
      />
    );
  }

  return <AdminDashboard admin={admin} onSignOut={handleSignOut} onExit={onExit} />;
}

export default AdminPage;
