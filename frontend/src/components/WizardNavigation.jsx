import { useRef } from "react";
import { Icon } from "./UiPrimitives.jsx";

const STEPS = ["Setup", "Classes and subjects", "Timetable"];

function WizardNavigation({ activeStep, onStepChange }) {
  const tabRefs = useRef([]);

  const handleKeyDown = (event, currentIndex) => {
    let nextIndex;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % STEPS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + STEPS.length) % STEPS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = STEPS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    tabRefs.current[nextIndex]?.focus();
    onStepChange(nextIndex);
  };

  return (
    <nav className="mb-7" aria-label="Steps">
      <div
        role="tablist"
        aria-label="Steps"
        className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-light-outline bg-light-surface p-1 shadow-sm"
      >
        {STEPS.map((label, index) => {
          const active = activeStep === index;
          const done = index < activeStep;
          return (
            <button
              key={label}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              role="tab"
              id={`tab-${index}`}
              type="button"
              aria-selected={active}
              aria-controls={`panel-${index}`}
              tabIndex={active ? 0 : -1}
              onClick={() => onStepChange(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-4 font-label text-label-md transition focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 ${
                active
                  ? "bg-light-primary text-light-on-primary shadow-[0_6px_14px_-6px_rgba(14,107,87,0.7)]"
                  : "text-light-on-surface-variant hover:bg-light-surface-variant hover:text-light-on-surface"
              }`}
            >
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-label-sm tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : done
                      ? "bg-light-primary text-white"
                      : "bg-light-surface-variant text-light-on-surface-variant"
                }`}
              >
                {done ? (
                  <Icon name="check" className="h-3.5 w-3.5" />
                ) : (
                  index + 1
                )}
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default WizardNavigation;
