import { AuthCard } from "@/components/auth/AuthCard";

export default function Home() {
  return (
    <div className="grid flex-1 grid-cols-12 items-center gap-16">
      <section className="col-span-7 flex flex-col gap-5">
        <h1 className="text-6xl font-semibold leading-[1.08] tracking-h1 text-foreground">
          Organize your semester in seconds.
        </h1>
        <p className="max-w-lg text-lg leading-relaxed text-secondary">
          Keep track of your courses, deadlines, exams, and weekly study plan
          with a calm workspace built for focused academic work.
        </p>
      </section>

      <section className="col-span-5 flex w-full justify-end">
        <AuthCard />
      </section>
    </div>
  );
}
