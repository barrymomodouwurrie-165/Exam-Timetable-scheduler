import { Icon } from "./UiPrimitives.jsx";

export const inputBase =
  "w-full rounded-md border border-light-outline bg-light-surface px-3 min-h-[42px] " +
  "font-body text-body-md text-light-on-surface tabular-nums shadow-[inset_0_1px_0_rgba(19,33,43,0.03)] " +
  "transition placeholder:text-light-on-surface-variant/60 " +
  "hover:border-light-on-surface-variant/50 " +
  "focus:outline-none focus:border-light-primary focus:ring-4 focus:ring-light-primary/15";

export function Card({ icon, title, subtitle, children }) {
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

export function Field({ label, hint, className = "", children }) {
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

export function SectionLabel({ children }) {
  return (
    <div className="mb-2 font-label text-label-xs uppercase tracking-[0.08em] text-light-on-surface-variant">
      {children}
    </div>
  );
}

export function Switch({ checked, onChange, children }) {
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

export function Operator({ children }) {
  return (
    <span
      className="font-headline text-headline-md text-white/60"
      aria-hidden="true"
    >
      {children}
    </span>
  );
}
