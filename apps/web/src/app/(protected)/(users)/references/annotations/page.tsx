import { redirect } from "next/navigation";
import { annotationColumns } from "./columns";
import { DataTable } from "@/components/ui/DataTable";
import { ReferenceUploadCard } from "@/ui/references/ReferenceUploadCard";
import { PageHeaderCard } from "@/components/ui/page-header";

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
      <PageHeaderCard
        eyebrow="Reference Library"
        title="Genome Annotations"
        description="Manage annotation sets linked to genome assemblies. Includes system and user-provided annotations."
        metaLabel="Total Annotations"
        metaValue={availableAnnotations}
      />

      <DataTable
        title="Available Annotations"
        columns={annotationColumns(user.id)}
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
