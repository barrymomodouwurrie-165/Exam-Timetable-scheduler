import { useEffect, useRef, useState } from "react";
import { Icon, TertiaryButton } from "./UiPrimitives.jsx";

// Lets a senior grade add the practicals it sits, one at a time.
const PracticalsMenu = ({ available, onAdd }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <TertiaryButton
        icon="plus"
        aria-expanded={open}
        aria-controls="practicals-menu"
        disabled={available.length === 0}
        title={
          available.length === 0
            ? "Every practical is already in this grade"
            : undefined
        }
        onClick={() => setOpen((current) => !current)}
      >
        Add practicals
      </TertiaryButton>

      {open && available.length > 0 && (
        <div
          id="practicals-menu"
          className="absolute bottom-full left-0 z-40 mb-2 w-80 rounded-lg border border-light-outline bg-light-surface p-2 shadow-[0_12px_32px_-12px_rgba(19,33,43,0.35)]"
        >
          <p className="px-2 pb-2 pt-1 font-body text-body-sm text-light-on-surface-variant text-pretty">
            Practicals are written on a different day from the theory paper.
            Each is ticked for the streams that take its theory paper.
          </p>
          <ul className="flex max-h-72 flex-col overflow-y-auto">
            {available.map((practical) => (
              <li key={practical.name}>
                <button
                  type="button"
                  onClick={() => {
                    onAdd(practical);
                    if (available.length === 1) setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left font-body text-body-md text-light-on-surface transition hover:bg-light-primary-container/60 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20"
                >
                  <Icon name="plus" className="h-4 w-4 text-light-primary" />
                  {practical.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default PracticalsMenu;
