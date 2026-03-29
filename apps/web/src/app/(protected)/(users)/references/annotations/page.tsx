import { redirect } from "next/navigation";
import { annotationColumns } from "./columns";
import { DataTable } from "@/components/ui/DataTable";
import { ReferenceUploadCard } from "@/ui/references/ReferenceUploadCard";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function ReferenceGenomesPage(props: {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
  }>;
}) {
  const [
    { getAuthedUser },
    { getReferenceAnnotationRows, getReferenceGenomesPaginated },
  ] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
    import("@insertscout/db/queries/views"),
  ]);

  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  const searchParams = await props.searchParams;

  const page = Math.max(1, Number(searchParams.page) || 1);
  const pageSize = Math.max(1, Number(searchParams.pageSize) || 5);
  const search = searchParams.search ?? "";

  const { totalCount: availableAnnotations } = await getReferenceAnnotationRows(
    user.id
  );
  const { rows: annotations, totalCount } = await getReferenceAnnotationRows(
    user.id,
    { page, pageSize, search }
  );
  const { rows: assemblies } = await getReferenceGenomesPaginated(user.id);

  return (
    <div className="p-8 space-y-8 font-sans">
      <Card className="overflow-hidden border-border/80 bg-card/60 backdrop-blur-[2px]">
        <CardHeader className="flex flex-row items-start justify-between gap-6 border-border/60 px-6 py-5">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Reference Library
            </p>
            <CardTitle className="text-4xl font-semibold tracking-tight">
              Genome Annotations
            </CardTitle>
            <CardDescription className="max-w-2xl text-lg">
              Manage annotation sets linked to genome assemblies. Includes system
              and user-provided annotations.
            </CardDescription>
          </div>

          <div className="space-y-3 text-right">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Total Annotations
            </p>
            <p className="text-3xl font-semibold">{availableAnnotations}</p>
          </div>
        </CardHeader>
      </Card>

      <DataTable
        title="Available Annotations"
        columns={annotationColumns}
        data={annotations}
      />

      <ReferenceUploadCard
        userId={user.id}
        uploadType="GENOME_ANNOTATION"
        title="Upload Genome Annotations"
        description="Upload a GTF/GFF file to register a new genome annotation."
        assemblies={assemblies}
      />
    </div>
  );
}
