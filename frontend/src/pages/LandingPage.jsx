import { useEffect, useRef, useState } from "react";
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
    icon: "calendar",
    title: "Set your exam period",
    text: "Choose the start and end dates, days with no exams, and the time of the exam session.",
  },
  {
    icon: "sliders",
    title: "Add streams and subjects",
    text: "Junior and senior subject lists are filled in for you. Add your streams and tick the subjects each one writes.",
  },
  {
    icon: "download",
    title: "Generate and download",
    text: "Build a clash-free timetable in seconds, move papers if you need to, then download it as a PDF.",
  },
];

const HIGHLIGHTS = [
  ["0", "clashes"],
  ["1", "date per subject"],
  ["PDF", "in one click"],
];

const PREVIEW_STREAMS = ["10ART 1", "10SCIENCE 1", "10BUSINESS", "10AGRIC"];
const PREVIEW_ROWS = [
  ["Mon 30 Nov", ["Mathematics", "Mathematics", "Mathematics", "Mathematics"]],
  ["Tue 1 Dec", ["Civic Education", "Civic Education", "Civic Education", "Civic Education"]],
  ["Wed 2 Dec", ["Islamic / Christian Studies", "Chemistry", "Economics", "Horticulture"]],
  ["Mon 7 Dec", ["Geography", "Geography", "Commerce", "Geography"]],
  ["Tue 8 Dec", ["History", "Physics", "Financial Accounting", "Fisheries"]],
];

const primaryButton =
  "group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-light-primary px-6 font-label text-label-md text-white shadow-[0_10px_30px_-10px_rgba(14,107,87,0.7)] transition duration-300 hover:-translate-y-0.5 hover:bg-light-primary/95 hover:shadow-[0_16px_36px_-12px_rgba(14,107,87,0.75)] focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/25 active:translate-y-0";
const secondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-full border border-light-outline bg-white/70 px-6 font-label text-label-md text-light-on-surface backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:border-light-primary hover:text-light-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 active:translate-y-0";

// Adds .is-visible to every [data-reveal] element inside the page once it
// scrolls into view. The CSS in index.css does the animation.
function useScrollReveal() {
  const pageRef = useRef(null);

  useEffect(() => {
    const items = [...(pageRef.current?.querySelectorAll("[data-reveal]") ?? [])];
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return pageRef;
}

function useScrolled(offset = 8) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > offset);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [offset]);
  return scrolled;
}

const delay = (ms) => ({ animationDelay: `${ms}ms` });
const revealDelay = (ms) => ({ "--reveal-delay": `${ms}ms` });

function SectionHeading({ eyebrow, title, id }) {
  return (
    <div data-reveal className="mx-auto max-w-[44rem] text-center">
      <p className="inline-flex items-center gap-2 rounded-full bg-light-primary-container/70 px-3 py-1 font-label text-label-sm uppercase tracking-wider text-light-primary">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-headline text-[30px] leading-tight font-bold tracking-tight text-light-on-surface text-balance sm:text-[38px]"
      >
        {title}
      </h2>
    </div>
  );
}

function TimetablePreview() {
  return (
    <div className="relative motion-safe:animate-float">
      <div
        aria-hidden="true"
        className="absolute -inset-4 rounded-[28px] bg-linear-to-br from-teal-300/40 via-emerald-200/30 to-transparent blur-2xl"
      />
      <figure className="relative overflow-hidden rounded-2xl border border-white/70 bg-white/90 shadow-[0_2px_4px_rgba(19,33,43,0.04),0_30px_60px_-28px_rgba(19,33,43,0.45)] ring-1 ring-light-outline/60 backdrop-blur transition duration-500 lg:transform-[perspective(1400px)_rotateY(-7deg)_rotateX(3deg)] lg:hover:transform-[perspective(1400px)_rotateY(0deg)_rotateX(0deg)]">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 origin-left bg-linear-to-r from-light-primary via-emerald-500 to-teal-400 motion-safe:animate-progress"
          style={delay(400)}
        />
        <figcaption className="flex items-center justify-between gap-3 border-b border-light-outline/70 px-4 py-3.5">
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="flex gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff6b5f]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            </span>
            <span className="ml-1.5 font-headline text-headline-sm text-light-on-surface">
              Grade 10 Examination Timetable
            </span>
          </span>
          <span
            className="inline-flex flex-none items-center gap-1 whitespace-nowrap rounded-full bg-light-success-container px-2.5 py-1 font-label text-label-xs text-light-success motion-safe:animate-pop"
            style={delay(1900)}
          >
            <Icon name="check" className="h-3 w-3" />
            No clashes
          </span>
        </figcaption>
        <div className="overflow-x-auto">
          <table className="w-full min-w-120 border-collapse text-left">
            <thead>
              <tr className="bg-light-primary text-white">
                <th scope="col" className="px-3 py-2.5 font-label text-label-xs">
                  Date
                </th>
                {PREVIEW_STREAMS.map((stream) => (
                  <th key={stream} scope="col" className="px-3 py-2.5 font-label text-label-xs">
                    {stream}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PREVIEW_ROWS.map(([date, papers], rowIndex) => {
                const shared = new Set(papers).size === 1;
                return (
                  <tr
                    key={date}
                    className="border-t border-light-outline/70 motion-safe:animate-row-in"
                    style={delay(600 + rowIndex * 220)}
                  >
                    <th
                      scope="row"
                      className="whitespace-nowrap bg-light-surface-variant/70 px-3 py-2.5 font-label text-label-xs text-light-on-surface"
                    >
                      {date}
                    </th>
                    {papers.map((paper, index) => (
                      <td
                        key={index}
                        className={`px-3 py-2.5 font-body text-[12px] leading-4 ${
                          shared
                            ? "bg-light-primary-container/60 font-medium text-light-on-primary-container"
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

      <div
        className="absolute -bottom-16 left-6 hidden items-center gap-3 rounded-xl border border-white/70 bg-white/95 px-4 py-3 shadow-[0_18px_40px_-20px_rgba(19,33,43,0.5)] ring-1 ring-light-outline/60 motion-safe:animate-pop sm:flex"
        style={delay(2300)}
      >
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-light-primary text-white">
          <Icon name="download" className="h-4.5 w-4.5" />
        </span>
        <span className="flex flex-col">
          <span className="font-label text-label-sm text-light-on-surface">
            grade-10-exam-timetable.pdf
          </span>
          <span className="font-body text-[12px] text-light-on-surface-variant">
            Ready to print
          </span>
        </span>
      </div>
    </div>
  );
}

function LandingPage({ onSignIn, onRegister }) {
  const pageRef = useScrollReveal();
  const scrolled = useScrolled();

  return (
    <div
      ref={pageRef}
      className="min-h-screen overflow-x-clip bg-light-background font-body text-light-on-background"
    >
      <header
        className={`sticky top-0 z-40 transition duration-300 ${
          scrolled
            ? "border-b border-light-outline/70 bg-white/80 shadow-[0_6px_24px_-18px_rgba(19,33,43,0.5)] backdrop-blur-lg"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a
            href="#"
            className="flex items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-light-primary to-teal-500 text-white shadow-[0_6px_16px_-6px_rgba(14,107,87,0.8)]">
              <Icon name="calendar" className="h-5 w-5" />
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface sm:text-headline-md">
              Exam Timetable Maker
            </span>
          </a>
          <div className="flex items-center gap-1 sm:gap-2">
            <a
              href="#features"
              className="hidden min-h-10 items-center rounded-full px-3 font-label text-label-md text-light-on-surface-variant transition hover:text-light-primary md:inline-flex"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hidden min-h-10 items-center rounded-full px-3 font-label text-label-md text-light-on-surface-variant transition hover:text-light-primary md:inline-flex"
            >
              How it works
            </a>
            <button
              type="button"
              onClick={onSignIn}
              className="hidden min-h-10 items-center rounded-full px-3 font-label text-label-md text-light-on-surface transition hover:text-light-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/20 sm:inline-flex"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={onRegister}
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full bg-light-primary px-4 font-label text-label-md text-white transition duration-300 hover:-translate-y-0.5 hover:bg-light-primary/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-light-primary/25"
            >
              <span className="sm:hidden">Get started</span>
              <span className="hidden sm:inline">Create account</span>
            </button>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative -mt-16 overflow-hidden pt-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -top-32 -left-24 h-[26rem] w-[26rem] rounded-full bg-teal-300/35 blur-3xl motion-safe:animate-blob" />
            <div
              className="absolute top-20 -right-28 h-[30rem] w-[30rem] rounded-full bg-emerald-200/45 blur-3xl motion-safe:animate-blob"
              style={delay(-6000)}
            />
            <div
              className="absolute -bottom-40 left-1/3 h-[22rem] w-[22rem] rounded-full bg-sky-200/40 blur-3xl motion-safe:animate-blob"
              style={delay(-11000)}
            />
            <div className="absolute inset-0 bg-[radial-gradient(#cfd9e0_1px,transparent_1px)] bg-size-[22px_22px] mask-[radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent)]" />
          </div>

          <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-14 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:pt-20 lg:pb-28">
            <div className="flex flex-col items-start gap-6">
              <span
                className="inline-flex items-center gap-2 rounded-full border border-light-primary/20 bg-white/70 px-3 py-1.5 font-label text-label-sm text-light-primary shadow-sm backdrop-blur motion-safe:animate-fade-up"
                style={delay(50)}
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-light-primary opacity-60 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-light-primary" />
                </span>
                For junior and senior secondary schools
              </span>

              <h1 className="font-headline text-[40px] leading-[1.05] font-bold tracking-tight text-light-on-surface sm:text-[56px]">
                <span className="block motion-safe:animate-fade-up" style={delay(150)}>
                  Clash-free exam
                </span>
                <span className="block motion-safe:animate-fade-up" style={delay(270)}>
                  timetables, built
                </span>
                <span className="relative inline-block motion-safe:animate-fade-up" style={delay(390)}>
                  <span className="bg-linear-to-r from-light-primary via-emerald-500 to-teal-500 bg-size-[200%_auto] bg-clip-text text-transparent motion-safe:animate-gradient-pan">
                    in minutes.
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 300 16"
                    preserveAspectRatio="none"
                    className="absolute -bottom-2 left-0 h-3 w-full text-teal-400"
                  >
                    <path
                      d="M3 11 C 70 3, 150 3, 297 9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                      pathLength="1"
                      strokeDasharray="1"
                      className="motion-safe:animate-draw"
                      style={delay(900)}
                    />
                  </svg>
                </span>
              </h1>

              <p
                className="max-w-[52ch] text-[17px] leading-7 text-light-on-surface-variant text-pretty sm:text-[18px] sm:leading-8 motion-safe:animate-fade-up"
                style={delay(520)}
              >
                Exam Timetable Maker turns your streams, subjects and exam dates
                into a complete timetable. No two papers clash for any stream,
                and every subject is written on one date across the school.
              </p>

              <div
                className="flex flex-wrap gap-3 motion-safe:animate-fade-up"
                style={delay(640)}
              >
                <button type="button" onClick={onRegister} className={primaryButton}>
                  Create your school account
                  <Icon
                    name="arrow"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>
                <button type="button" onClick={onSignIn} className={secondaryButton}>
                  Sign in
                </button>
              </div>

              <dl
                className="mt-2 flex flex-wrap gap-x-8 gap-y-4 motion-safe:animate-fade-up"
                style={delay(760)}
              >
                {HIGHLIGHTS.map(([value, label]) => (
                  <div key={label} className="flex flex-col">
                    <dt className="order-2 font-body text-body-sm text-light-on-surface-variant">
                      {label}
                    </dt>
                    <dd className="font-headline text-[26px] leading-tight font-bold text-light-on-surface">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              <p
                className="flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant motion-safe:animate-fade-up"
                style={delay(860)}
              >
                <Icon name="shield" className="h-4 w-4 text-light-primary" />
                Each school's timetables are private to its own account.
              </p>
            </div>

            <div className="motion-safe:animate-fade-up sm:pb-12" style={delay(350)}>
              <TimetablePreview />
            </div>
          </div>
        </section>

        <section
          id="features"
          aria-labelledby="features-title"
          className="relative scroll-mt-16 border-y border-light-outline/60 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              id="features-title"
              eyebrow="What it does"
              title="The rules exam officers check by hand, handled for you"
            />
            <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, index) => (
                <li key={feature.title} data-reveal style={revealDelay((index % 3) * 110)}>
                  <div className="group relative h-full overflow-hidden rounded-2xl border border-light-outline/80 bg-light-background/50 p-6 transition duration-300 hover:-translate-y-1.5 hover:border-light-primary/30 hover:bg-white hover:shadow-[0_24px_48px_-24px_rgba(14,107,87,0.35)]">
                    <div
                      aria-hidden="true"
                      className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-teal-200/0 blur-2xl transition duration-500 group-hover:bg-teal-200/50"
                    />
                    <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-br from-light-primary to-teal-500 text-white shadow-[0_8px_20px_-8px_rgba(14,107,87,0.7)] transition duration-300 group-hover:scale-110 group-hover:-rotate-6">
                      <Icon name={feature.icon} className="h-5.5 w-5.5" />
                    </span>
                    <h3 className="relative mt-5 font-headline text-headline-md text-light-on-surface">
                      {feature.title}
                    </h3>
                    <p className="relative mt-2 font-body text-body-md text-light-on-surface-variant text-pretty">
                      {feature.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="steps-title"
          className="relative scroll-mt-16 overflow-hidden py-20 sm:py-24"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-[30rem] w-[50rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-100/60 blur-3xl"
          />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              id="steps-title"
              eyebrow="How it works"
              title="From an empty page to a printed timetable in three steps"
            />
            <ol className="relative mt-14 grid gap-6 md:grid-cols-3">
              <span
                aria-hidden="true"
                data-reveal="line"
                className="absolute top-10 right-[16%] left-[16%] hidden h-0.5 bg-linear-to-r from-light-primary via-emerald-400 to-teal-400 md:block"
                style={revealDelay(300)}
              />
              {STEPS.map((step, index) => (
                <li key={step.title} data-reveal style={revealDelay(index * 160)} className="relative">
                  <div className="group flex h-full flex-col items-center gap-3 rounded-2xl border border-light-outline/80 bg-white p-6 text-center shadow-[0_1px_2px_rgba(19,33,43,0.04)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-24px_rgba(19,33,43,0.35)]">
                    <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-light-primary to-teal-500 text-white ring-8 ring-light-background transition duration-300 group-hover:scale-105">
                      <Icon name={step.icon} className="h-6 w-6" />
                      <span className="absolute -top-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white font-headline text-[13px] font-bold text-light-primary shadow ring-1 ring-light-outline tabular-nums">
                        {index + 1}
                      </span>
                    </span>
                    <h3 className="mt-2 font-headline text-headline-md text-light-on-surface">
                      {step.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      {step.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div
            data-reveal
            className="relative overflow-hidden rounded-3xl bg-linear-to-r from-light-primary via-emerald-600 to-teal-500 bg-size-[200%_200%] p-8 text-white shadow-[0_30px_60px_-30px_rgba(14,107,87,0.8)] motion-safe:animate-gradient-pan sm:p-12"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute -top-20 -right-10 h-64 w-64 rounded-full border-40 border-white/10" />
              <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            </div>
            <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-[50ch]">
                <h2 className="font-headline text-[28px] leading-tight font-bold text-balance sm:text-[34px]">
                  Ready to plan your school's exams?
                </h2>
                <p className="mt-3 text-[16px] leading-7 text-white/85 text-pretty">
                  Create an account with your school's name and email, and your
                  first timetable is a few clicks away.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onRegister}
                  className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 font-label text-label-md text-light-primary shadow-lg transition duration-300 hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                >
                  Get started
                  <Icon
                    name="arrow"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </button>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex min-h-12 items-center rounded-full border border-white/50 px-6 font-label text-label-md text-white transition duration-300 hover:-translate-y-0.5 hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                >
                  Sign in
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="flex max-w-[34ch] flex-col gap-3">
            <span className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-light-primary to-teal-500 text-white">
                <Icon name="calendar" className="h-4 w-4" />
              </span>
              <span className="font-headline text-headline-sm text-light-on-surface">
                Exam Timetable Maker
              </span>
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Clash-free exam timetables for junior and senior secondary
              schools. Built by {DEVELOPER_NAME}.
            </span>
          </div>
          <div className="flex max-w-[46ch] flex-col gap-1.5">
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
