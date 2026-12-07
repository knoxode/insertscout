import { CardContent } from "@/components/ui/card";
import { Eyebrow, PageCard } from "@/components/ui/panel";

export default function PageBanner({ firstName }: { firstName: string }) {
  return (
    <PageCard>
      <CardContent className="flex items-start justify-between gap-6 px-6 py-5">
        <div className="space-y-2">
          <Eyebrow className="tracking-[0.2em] text-muted-foreground">
            Dashboard
          </Eyebrow>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Welcome {firstName}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage your active projects, recent job activity, and reference
            library from one place.
          </p>
        </div>
      </CardContent>
    </PageCard>
  );
}
