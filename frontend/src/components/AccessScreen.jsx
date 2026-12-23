import { useState } from "react";
import { getCurrentSchool } from "../api/client.js";
import { BILLING } from "../config/billing.js";
import { Icon } from "./UiPrimitives.jsx";

const TITLES = {
  pending: "Your account is awaiting activation",
  suspended: "Your account is suspended",
  expired: "Your subscription has ended",
};

const secondaryButton =
  "inline-flex min-h-10.5 items-center justify-center rounded-md border border-light-outline bg-light-surface px-4 font-label text-label-md text-light-on-surface transition hover:border-light-primary hover:text-light-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 disabled:cursor-not-allowed disabled:opacity-50";
const primaryButton =
  "inline-flex min-h-10.5 items-center justify-center rounded-md bg-light-primary px-4 font-label text-label-md text-white transition hover:bg-light-primary/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 disabled:cursor-not-allowed disabled:opacity-50";

function AccessScreen({ school, onSchoolChange, onSignOut }) {
  const [isChecking, setIsChecking] = useState(false);
  const [checkResult, setCheckResult] = useState("");
  const showPayment = school.accessState !== "suspended";

  const checkAgain = async () => {
    setIsChecking(true);
    setCheckResult("");
    try {
      const latest = await getCurrentSchool();
      if (!latest) return;
      if (latest.accessState === school.accessState) {
        setCheckResult("Your account has not been activated yet.");
      }
      onSchoolChange(latest);
    } catch (error) {
      setCheckResult(error.message);
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="flex min-h-screen items-start justify-center bg-light-background px-4 py-12 font-body text-light-on-background sm:items-center">
      <div className="w-full max-w-120">
        <header className="mb-6 flex items-center gap-3">
          <span className="inline-flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-linear-to-br from-light-primary to-teal-500 text-white">
            <Icon name={school.accessState === "suspended" ? "shield" : "clock"} className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-headline text-headline-lg-mobile text-light-on-background">
              {TITLES[school.accessState] || "Your account is not active"}
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {school.name} · {school.email}
            </p>
          </div>
        </header>

        <section className="flex flex-col gap-4 rounded-lg border border-light-outline bg-light-surface p-5 shadow-[0_1px_2px_rgba(19,33,43,0.04),0_8px_24px_-12px_rgba(19,33,43,0.12)]">
          <p className="font-body text-body-md text-light-on-surface">
            {school.accessMessage}
          </p>

          {showPayment && (
            <div className="rounded-md border border-light-outline bg-light-background p-4">
              <p className="mb-2 font-label text-label-md text-light-on-surface">
                How to pay · {BILLING.price}
              </p>
              <ol className="ml-5 flex list-decimal flex-col gap-1 font-body text-body-sm text-light-on-surface-variant">
                {BILLING.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {BILLING.contact}
          </p>

          {checkResult && (
            <p className="font-body text-body-sm text-light-on-surface-variant" role="status">
              {checkResult}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className={`${primaryButton} sm:flex-1`} onClick={checkAgain} disabled={isChecking}>
              {isChecking ? "Checking…" : "Check again"}
            </button>
            <button type="button" className={secondaryButton} onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default AccessScreen;
