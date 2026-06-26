import { ThinkingTheater } from "@/components/ui/ThinkingTheater";

export const runtime = "edge";

export default function ResearchPage({ params }: { params: { slug: string } }) {
  return (
    <div className="min-h-[calc(100vh-64px)] px-6 py-12 flex flex-col items-center">
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold font-display mb-3">
          Research in Progress
        </h1>
        <p className="text-[var(--text-muted)] max-w-xl mx-auto">
          Please wait while our AI analysts compile the report. This typically takes 10-15 seconds.
          Do not refresh the page.
        </p>
      </div>

      <ThinkingTheater slug={params.slug} />
    </div>
  );
}
