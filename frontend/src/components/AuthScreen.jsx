import { useState } from "react";
import { registerSchool, signIn } from "../api/client.js";
import { Field, inputBase } from "./SetupUi.jsx";
import { Icon } from "./UiPrimitives.jsx";
import {
  MAX_PASSWORD_LENGTH,
  PASSWORD_RULES,
  passwordMeetsRules,
} from "../utils/passwordRules.js";

const primaryButton =
  "inline-flex min-h-10.5 w-full items-center justify-center rounded-md bg-light-primary px-4 font-label text-label-md text-white transition hover:bg-light-primary/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 disabled:cursor-not-allowed disabled:opacity-50";

function RegisterForm({ onSignedIn }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const passwordsMatch = password === confirmPassword;
  const canSubmit =
    name.trim() &&
    email.trim() &&
    passwordMeetsRules(password) &&
    passwordsMatch &&
    !isSubmitting;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    setError("");
    setIsSubmitting(true);
    try {
      onSignedIn(
        await registerSchool({ name, email, password, confirmPassword }),
      );
    } catch (submitError) {
      setError(submitError.message);
      setIsSubmitting(false);
    }
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <Field label="School name">
        <input
          type="text"
          className={inputBase}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          autoComplete="organization"
          required
        />
      </Field>
      <Field label="School email">
        <input
          type="email"
          className={inputBase}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={254}
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Password">
        <input
          type={showPasswords ? "text" : "password"}
          className={inputBase}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          maxLength={MAX_PASSWORD_LENGTH}
          autoComplete="new-password"
          aria-describedby="password-rules"
          required
        />
      </Field>
      <ul id="password-rules" className="-mt-2 flex flex-col gap-1">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(password);
          return (
            <li
              key={rule.label}
              className={`flex items-center gap-2 font-body text-body-sm ${
                met ? "text-light-success" : "text-light-on-surface-variant"
              }`}
            >
              <Icon name={met ? "check" : "x"} className="h-3.5 w-3.5" />
              {rule.label}
              <span className="sr-only">{met ? "(done)" : "(missing)"}</span>
            </li>
          );
        })}
      </ul>
      <Field label="Confirm password">
        <input
          type={showPasswords ? "text" : "password"}
          className={inputBase}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          maxLength={MAX_PASSWORD_LENGTH}
          autoComplete="new-password"
          required
        />
      </Field>
      {confirmPassword && !passwordsMatch && (
        <p className="-mt-2 font-body text-body-sm text-light-error" role="alert">
          Passwords do not match.
        </p>
      )}
      <label className="flex items-center gap-2 font-body text-body-sm text-light-on-surface">
        <input
          type="checkbox"
          className="h-4 w-4 accent-light-primary"
          checked={showPasswords}
          onChange={(event) => setShowPasswords(event.target.checked)}
        />
        Show passwords
      </label>

      {error && (
        <p className="font-body text-body-sm text-light-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={primaryButton} disabled={!canSubmit}>
        {isSubmitting ? "Creating account…" : "Create school account"}
      </button>
    </form>
  );
}

function SignInForm({ onSignedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your school email and password.");
      return;
    }
    setError("");
    setIsSubmitting(true);
    try {
      onSignedIn(await signIn({ email, password }));
    } catch (submitError) {
      setError(submitError.message);
      setIsSubmitting(false);
    }
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <Field label="School email">
        <input
          type="email"
          className={inputBase}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Password">
        <input
          type="password"
          className={inputBase}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          maxLength={MAX_PASSWORD_LENGTH}
          autoComplete="current-password"
          required
        />
      </Field>
      {error && (
        <p className="font-body text-body-sm text-light-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={primaryButton} disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

function AuthScreen({ mode, onModeChange, onBack, notice, onSignedIn }) {
  return (
    <div className="flex min-h-screen items-start justify-center bg-light-background px-4 py-12 font-body text-light-on-background sm:items-center">

      <div className="w-full max-w-112">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-1.5 rounded-md font-label text-label-sm text-light-on-surface-variant transition hover:text-light-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20"
        >
          <Icon name="back" className="h-4 w-4" />
          Back to home
        </button>
        <header className="mb-6 flex items-center gap-3">
          <span className="inline-flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-linear-to-br from-light-primary to-teal-500 text-white">
            <Icon name="calendar" className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-headline text-headline-lg-mobile text-light-on-background">
              Exam Timetable Maker
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Each school's timetables are private to its own account.
            </p>
          </div>
        </header>

        {notice && (
          <p
            className="mb-4 rounded-md border border-light-warning/30 bg-light-warning-container px-4 py-3 font-body text-body-sm text-light-on-warning-container"
            role="status"
          >
            {notice}
          </p>
        )}

        <section className="rounded-lg border border-light-outline bg-light-surface p-5 shadow-[0_1px_2px_rgba(19,33,43,0.04),0_8px_24px_-12px_rgba(19,33,43,0.12)]">
          <div
            role="tablist"
            aria-label="Account"
            className="mb-5 grid grid-cols-2 gap-1 rounded-full border border-light-outline bg-light-background p-1"
          >
            {[
              ["signIn", "Sign in"],
              ["register", "Create account"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => onModeChange(value)}
                className={`rounded-full py-1.5 font-label text-label-md transition focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 ${
                  mode === value
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "signIn" ? (
            <SignInForm onSignedIn={onSignedIn} />
          ) : (
            <RegisterForm onSignedIn={onSignedIn} />
          )}
        </section>
      </div>
    </div>
  );
}

export default AuthScreen;
