import { Icon } from "../components/UiPrimitives.jsx";

const DEVELOPER_NAME = "BarryDevHub";
const CONTACT_EMAIL = "barrymomodouwurry@gmail.com";

const FEATURES = [
  {
    icon: "check",
    title: "No clashes",
    text: "A stream never has two papers at the same time, and every paper gets a date within your exam period.",
  },
  {
    icon: "calendar",
    title: "One date per subject",
    text: "All streams taking a subject write it on the same day, so a paper is never written twice.",
  },
  {
    icon: "layers",
    title: "Combined subjects",
    text: "Write subjects such as Islamic and Christian Studies in one slot, or combine any two subjects your streams choose between.",
  },
  {
    icon: "scale",
    title: "Balanced workload",
    text: "Heavy papers are kept on separate days, and core papers like English and Mathematics can be scheduled first.",
  },
  {
    icon: "sliders",
    title: "Easy to adjust",
    text: "Move any paper to another date. Only the papers that clash move with it, and the rest of the timetable stays put.",
  },
  {
    icon: "download",
    title: "Ready to print",
    text: "Download each grade's timetable as a clean PDF to print, share with staff or post on the notice board.",
  },
];

const STEPS = [
  {
    title: "Set your exam period",
    text: "Choose the start and end dates, days with no exams, and the time of the exam session.",
  },
  {
    title: "Add streams and subjects",
    text: "Junior and senior subject lists are filled in for you. Add your streams and tick the subjects each one writes.",
  },
  {
    title: "Generate and download",
    text: "Build a clash-free timetable in seconds, move papers if you need to, then download it as a PDF.",
  },
];

const PREVIEW_STREAMS = ["12ART 1", "12SCIENCE", "12BUSINESS", "12AGRIC"];
const PREVIEW_ROWS = [
  ["Mon 30 Nov", ["Mathematics", "Mathematics", "Mathematics", "Mathematics"]],
  ["Tue 1 Dec", ["Civic Education", "Civic Education", "Civic Education", "Civic Education"]],
  ["Wed 2 Dec", ["Islamic / Christian Studies", "Chemistry", "Economics", "Horticulture"]],
  ["Mon 7 Dec", ["Geography", "Geography", "Commerce", "Geography"]],
  ["Tue 8 Dec", ["History", "Physics", "Financial Accounting", "Fisheries"]],
];

const primaryLink =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-light-primary px-5 font-label text-label-md text-white shadow-sm transition hover:bg-light-primary/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/25";
const secondaryLink =
  "inline-flex min-h-11 items-center justify-center rounded-md border border-light-outline bg-light-surface px-5 font-label text-label-md text-light-on-surface transition hover:border-light-primary hover:text-light-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20";

function TimetablePreview() {
  return (
    <figure className="overflow-hidden rounded-lg border border-light-outline bg-light-surface shadow-[0_1px_2px_rgba(19,33,43,0.05),0_24px_48px_-24px_rgba(19,33,43,0.35)]">
      <figcaption className="flex items-center justify-between gap-3 border-b border-light-outline px-4 py-3">
        <span className="font-headline text-headline-sm text-light-on-surface">
          Grade 12 Examination Timetable
        </span>
        <span className="inline-flex flex-none items-center gap-1 whitespace-nowrap rounded-full bg-light-success-container px-2 py-0.5 font-label text-label-xs text-light-success">
          <Icon name="check" className="h-3 w-3" />
          No clashes
        </span>
      </figcaption>
      <div className="overflow-x-auto">
        <table className="w-full min-w-120 border-collapse text-left">
          <thead>
            <tr className="bg-light-primary text-white">
              <th scope="col" className="px-3 py-2 font-label text-label-xs">
                Date
              </th>
              {PREVIEW_STREAMS.map((stream) => (
                <th key={stream} scope="col" className="px-3 py-2 font-label text-label-xs">
                  {stream}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PREVIEW_ROWS.map(([date, papers]) => {
              const shared = new Set(papers).size === 1;
              return (
                <tr key={date} className="border-t border-light-outline">
                  <th
                    scope="row"
                    className="whitespace-nowrap bg-light-surface-variant px-3 py-2 font-label text-label-xs text-light-on-surface"
                  >
                    {date}
                  </th>
                  {papers.map((paper, index) => (
                    <td
                      key={index}
                      className={`px-3 py-2 font-body text-[12px] leading-4 ${
                        shared
                          ? "bg-light-primary-container/60 text-light-on-primary-container"
                          : "text-light-on-surface"
                      }`}
                    >
                      {paper}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function LandingPage({ onSignIn, onRegister }) {
  return (
    <div className="min-h-screen bg-light-background font-body text-light-on-background">
      <header className="border-b border-light-outline/70 bg-light-surface/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a href="#" className="flex items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-linear-to-br from-light-primary to-teal-500 text-white">
              <Icon name="calendar" className="h-5 w-5" />
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface sm:text-headline-md">
              Exam Timetable Maker
            </span>
          </a>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSignIn}
              className="hidden min-h-10 items-center rounded-md px-3 font-label text-label-md text-light-on-surface transition hover:text-light-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 sm:inline-flex"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={onRegister}
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-md bg-light-primary px-4 font-label text-label-md text-white transition hover:bg-light-primary/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/25"
            >
              <span className="sm:hidden">Get started</span>
              <span className="hidden sm:inline">Create account</span>
            </button>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-20">
          <div className="flex flex-col items-start gap-6">
            <span className="rounded-full border border-light-primary/25 bg-light-primary-container/60 px-3 py-1 font-label text-label-sm text-light-primary">
              For junior and senior secondary schools
            </span>
            <h1 className="font-headline text-[36px] leading-[1.08] font-bold tracking-tight text-light-on-surface text-balance sm:text-[48px]">
              Clash-free exam timetables, built in minutes.
            </h1>
            <p className="max-w-[54ch] text-[17px] leading-7 text-light-on-surface-variant text-pretty">
              Exam Timetable Maker turns your streams, subjects and exam dates
              into a complete timetable. No two papers clash for any stream,
              and every subject is written on one date across the school.
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={onRegister} className={primaryLink}>
                Create your school account
                <Icon name="arrow" className="h-4 w-4" />
              </button>
              <button type="button" onClick={onSignIn} className={secondaryLink}>
                Sign in
              </button>
            </div>
            <p className="flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant">
              <Icon name="shield" className="h-4 w-4 text-light-primary" />
              Each school's timetables are private to its own account.
            </p>
          </div>
          <TimetablePreview />
        </section>

        <section
          id="features"
          aria-labelledby="features-title"
          className="border-y border-light-outline/70 bg-light-surface"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="max-w-[60ch]">
              <p className="font-label text-label-sm uppercase tracking-wider text-light-primary">
                What it does
              </p>
              <h2
                id="features-title"
                className="mt-2 font-headline text-[28px] leading-tight font-bold text-light-on-surface text-balance"
              >
                The rules exam officers check by hand, handled for you
              </h2>
            </div>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <li
                  key={feature.title}
                  className="flex flex-col gap-3 rounded-lg border border-light-outline bg-light-background/60 p-5"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-light-primary-container text-light-primary">
                    <Icon name={feature.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    {feature.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    {feature.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="steps-title"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
        >
          <div className="max-w-[60ch]">
            <p className="font-label text-label-sm uppercase tracking-wider text-light-primary">
              How it works
            </p>
            <h2
              id="steps-title"
              className="mt-2 font-headline text-[28px] leading-tight font-bold text-light-on-surface text-balance"
            >
              From an empty page to a printed timetable in three steps
            </h2>
          </div>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="relative flex flex-col gap-3 rounded-lg border border-light-outline bg-light-surface p-5"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-light-primary font-headline text-headline-sm text-white tabular-nums">
                  {index + 1}
                </span>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  {step.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="relative flex flex-col items-start gap-5 overflow-hidden rounded-lg bg-linear-to-r from-light-primary via-emerald-700 to-teal-600 p-8 text-white sm:p-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-[52ch]">
              <h2 className="font-headline text-[26px] leading-tight font-bold text-balance">
                Ready to plan your school's exams?
              </h2>
              <p className="mt-2 text-[16px] leading-6 text-white/85 text-pretty">
                Create an account with your school's name and email, and your
                first timetable is a few clicks away.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onRegister}
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-5 font-label text-label-md text-light-primary transition hover:bg-white/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                Get started
                <Icon name="arrow" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex min-h-11 items-center rounded-md border border-white/50 px-5 font-label text-label-md text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                Sign in
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline bg-light-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-1">
            <span className="font-headline text-headline-sm text-light-on-surface">
              Exam Timetable Maker
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Built by {DEVELOPER_NAME}
            </span>
          </div>
          <div className="flex max-w-[46ch] flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              Questions or account help
            </span>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-2 break-all font-body text-body-md text-light-primary underline-offset-2 hover:underline"
            >
              <Icon name="mail" className="h-4 w-4 flex-none" />
              {CONTACT_EMAIL}
            </a>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Forgot your password? Email us from your school address and we
              will help you get back in.
            </span>
          </div>
        </div>
        <p className="border-t border-light-outline/70 px-4 py-4 text-center font-body text-body-sm text-light-on-surface-variant">
          © {new Date().getFullYear()} {DEVELOPER_NAME}. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default LandingPage;
