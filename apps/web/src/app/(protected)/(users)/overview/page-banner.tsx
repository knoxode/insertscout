import { Card, CardContent } from "@/components/ui/card";

export default function PageBanner({ firstName }: { firstName: string }) {
  return (
    <Card className="overflow-hidden border-border/80 bg-card/40 backdrop-blur-[2px]">
      <CardContent className="flex items-start justify-between gap-6 px-6 py-5">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Dashboard
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Welcome {firstName}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage your active projects, recent job activity, and reference
            library from one place.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
