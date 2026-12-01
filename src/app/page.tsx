import { AuthCard } from "@/components/auth/AuthCard";

export default function Home() {
  return (
    <div className="mx-auto grid min-h-screen w-full max-w-6xl grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:gap-16 lg:px-12">
      <section className="flex flex-col gap-5 lg:col-span-7">
        <h1 className="text-4xl font-semibold leading-[1.08] tracking-h1 text-foreground sm:text-5xl lg:text-6xl">
          Organize your semester in seconds.
        </h1>
        <p className="max-w-lg text-base leading-relaxed text-secondary sm:text-lg">
          Keep track of your courses, deadlines, exams, and weekly study plan
          with a calm workspace built for focused academic work.
        </p>
      </section>

      <section className="flex w-full justify-center lg:col-span-5 lg:justify-end">
        <AuthCard />
      </section>
    </div>
  );
}
