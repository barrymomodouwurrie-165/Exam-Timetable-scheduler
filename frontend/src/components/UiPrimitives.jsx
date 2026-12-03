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
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  shield: "M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3ZM9 12l2 2 4-4",
  layers: "M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5",
  mail: "M4 6h16v12H4V6ZM4 7l8 6 8-6",
  scale: "M12 4v16M8 20h8M5 8h14M5 8l-2.5 6a3 3 0 0 0 5 0L5 8ZM19 8l-2.5 6a3 3 0 0 0 5 0L19 8Z",
};

export function Icon({ name, className = "w-4 h-4" }) {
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

export function TertiaryButton({ icon, children, ...props }) {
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

export function Stat({ value, label }) {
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
