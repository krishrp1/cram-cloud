import Image from "next/image";
import Link from "next/link";
import { FileCheck2, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { BRANCHES, DEPARTMENT_GROUPS, SEMESTERS } from "@/lib/constants";
import { DevViewButton } from "@/dev-view/header-button";

// Public page for signed-out visitors. Every picture is the real app; the
// small step illustrations are drawn from the same constants the app uses.

const CTA =
  "bg-cta text-cta-foreground hover:bg-cta/90 inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 outline-none";
const SECONDARY =
  "hover:bg-muted inline-flex min-h-11 items-center justify-center rounded-lg border px-5 font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 outline-none";

function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-card ring-foreground/10 overflow-hidden rounded-xl shadow-[0_24px_60px_-30px_rgb(15_23_42/0.35)] ring-1 ${className ?? ""}`}>
      {children}
    </div>
  );
}

const TRUST = [
  { icon: Mail, title: "College emails only", body: "Sign-up needs an @bmsce.ac.in address, so everyone here studies at BMSCE." },
  { icon: FileCheck2, title: "Checked on upload", body: "Only admins upload notes, and every file is checked to be a real PDF of 50 MB or less." },
  { icon: LockKeyhole, title: "Private files", body: "Notes sit in private storage. A PDF opens only after sign-in, through a link that expires within a minute." },
  { icon: ShieldCheck, title: "Moderated", body: "Admins can remove any comment or thread, and every admin action is written to a log." },
];

export function Landing() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-2 sm:px-6">
        <Link href="/" className="mr-auto flex min-h-11 items-center rounded-md">
          <Logo />
        </Link>
        <DevViewButton />
        <ThemeToggle />
        <Link href="/login" className="hover:bg-muted inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap">
          Sign in
        </Link>
        <Link
          href="/register"
          className="bg-cta text-cta-foreground hover:bg-cta/90 hidden min-h-10 items-center rounded-lg px-4 text-sm font-semibold whitespace-nowrap sm:inline-flex"
        >
          Create an account
        </Link>
      </header>

      <main>
        {/* hero */}
        <section aria-labelledby="hero-h" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
          <div className="max-w-3xl">
            <h1 id="hero-h" className="font-heading text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
              Semester{" "}
              <span className="relative isolate whitespace-nowrap">
                notes
                <span aria-hidden className="highlighter bg-cta/45 absolute inset-x-[-0.08em] bottom-[0.1em] -z-10 h-[0.42em] -skew-x-6 rounded-[3px]" />
              </span>{" "}
              for BMSCE students
            </h1>
            <p className="text-muted-foreground mt-5 max-w-2xl text-lg text-pretty">
              Read lecture notes for your branch and semester, ask questions right under each one, and talk it through with
              your batch in the forum.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={CTA}>
                Create an account
              </Link>
              <Link href="/login" className={SECONDARY}>
                Sign in
              </Link>
            </div>
            <p className="text-muted-foreground mt-5 text-sm">
              {BRANCHES.length} branches · {SEMESTERS.length} semesters · Free with your college email
            </p>
          </div>

          <Frame className="mt-12">
            <Image
              src="/landing/reader.webp"
              width={1440}
              height={800}
              priority
              sizes="(min-width: 1152px) 1104px, 100vw"
              alt="The Cram Cloud note reader: a list of CSE Core semester 3 notes, the Data Structures Unit 3 PDF open in the middle, and two comments from classmates beside it."
            />
          </Frame>
        </section>

        {/* how it is organised */}
        <section aria-labelledby="steps-h" className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <h2 id="steps-h" className="font-heading max-w-2xl text-4xl font-semibold tracking-tight text-balance">
            Three clicks to your semester
          </h2>
          <p className="text-muted-foreground mt-3 max-w-2xl text-lg">Notes are filed the way your timetable is: department, branch, then semester.</p>

          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            <li>
              <Frame className="p-4">
                <ul className="grid grid-cols-2 gap-2 text-sm" aria-hidden>
                  {DEPARTMENT_GROUPS.map((d) => (
                    <li key={d.name} className={`rounded-lg px-3 py-2.5 ring-1 ring-foreground/10 ${d.name === "CSE" ? "bg-accent text-accent-foreground font-semibold" : "bg-background"}`}>
                      {d.name}
                    </li>
                  ))}
                </ul>
              </Frame>
              <h3 className="mt-5 font-semibold">1. Your department</h3>
              <p className="text-muted-foreground mt-1">CSE and AI open into their branches; the others go straight to semesters.</p>
            </li>
            <li>
              <Frame className="p-4">
                <ul className="grid grid-cols-4 gap-2 text-center text-sm" aria-hidden>
                  {SEMESTERS.map((s, i) => (
                    <li key={s} className={`rounded-lg py-2.5 ring-1 ring-foreground/10 ${i === 2 ? "bg-accent text-accent-foreground font-semibold" : "bg-background"}`}>
                      {i + 1}
                    </li>
                  ))}
                </ul>
                <p className="text-muted-foreground mt-3 text-xs" aria-hidden>CSE - Core · choose a semester</p>
              </Frame>
              <h3 className="mt-5 font-semibold">2. Your semester</h3>
              <p className="text-muted-foreground mt-1">All eight semesters, so seniors&rsquo; notes are there when you get to them.</p>
            </li>
            <li>
              <Frame className="p-4">
                <div aria-hidden className="text-sm">
                  <div className="bg-accent text-accent-foreground rounded-lg px-3 py-2.5 font-medium">Data Structures - Unit 3 Trees</div>
                  <div className="mt-2 rounded-lg px-3 py-2.5 ring-1 ring-foreground/10">
                    <div className="text-xs font-semibold">asha.cs24</div>
                    <div className="text-muted-foreground mt-0.5">The AVL rotation cases finally made sense.</div>
                  </div>
                </div>
              </Frame>
              <h3 className="mt-5 font-semibold">3. Read, then ask</h3>
              <p className="text-muted-foreground mt-1">Open the PDF in the page and leave a question underneath for whoever reads next.</p>
            </li>
          </ol>
        </section>

        {/* discussion */}
        <section aria-labelledby="talk-h" className="bg-muted/50 border-y">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 sm:py-32 lg:grid-cols-[2fr_3fr]">
            <div>
              <h2 id="talk-h" className="font-heading text-4xl font-semibold tracking-tight text-balance">
                Questions go where the notes are
              </h2>
              <p className="text-muted-foreground mt-4 text-lg">
                Comment under a note when a step doesn&rsquo;t click. For anything bigger, start a thread in your
                semester&rsquo;s forum. Your batch sees it; other semesters don&rsquo;t.
              </p>
              <Link href="/register" className={`${CTA} mt-8`}>
                Join your batch
              </Link>
            </div>
            <Frame>
              <Image
                src="/landing/forum.webp"
                width={1600}
                height={1200}
                sizes="(min-width: 1024px) 640px, 100vw"
                alt="A semester 3 forum thread asking which textbook explains AVL rotations, with two replies recommending books."
              />
            </Frame>
          </div>
        </section>

        {/* trust */}
        <section aria-labelledby="trust-h" className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <h2 id="trust-h" className="font-heading max-w-2xl text-4xl font-semibold tracking-tight text-balance">
            Kept inside your college
          </h2>
          <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <span className="bg-accent flex size-10 items-center justify-center rounded-full">
                  <Icon className="text-accent-foreground size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="text-muted-foreground mt-1">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* close */}
        <section aria-labelledby="close-h" className="bg-foreground text-background">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-20 sm:px-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="close-h" className="font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                Find your semester&rsquo;s notes
              </h2>
              <p className="mt-3 text-lg opacity-75">It takes a college email and a password.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className={CTA}>
                Create an account
              </Link>
              <Link
                href="/login"
                className="border-background/30 hover:bg-background/10 inline-flex min-h-11 items-center rounded-lg border px-5 font-semibold transition-colors"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm sm:px-6">
        <Logo className="text-base" />
        <p className="text-muted-foreground">
          A student project, not an official BMS College of Engineering service. Built by{" "}
          <a href="https://krish-pareet.vercel.app/" className="text-foreground underline underline-offset-4">
            Krish Ramesh Pareet
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
