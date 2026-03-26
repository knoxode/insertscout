import { headers } from "next/headers";
import { redirect } from 'next/navigation';
import { annotationColumns } from "./columns";
import { DataTable } from "@/ui/data-table/DataTable";
import { ReferenceUploadCard } from "@/ui/references/ReferenceUploadCard";

export default async function ReferenceGenomesPage(
  props: {
    searchParams: Promise<{
      page?: string
      pageSize?: string
      search?: string
    }>
  }
) {

  const [{ getAuth }, { getCurrentUserCore }, { getReferenceAnnotationRows, getReferenceGenomesPaginated }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/users/getCurrent"),
    import("@insertscout/db/queries/views"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  };

  const user = await getCurrentUserCore(session!.user.id);
  if (!user) throw new Error("Unauthorized");

  const searchParams = await props.searchParams;

  const page = Math.max(1, Number(searchParams.page) || 1);
  const pageSize = Math.max(1, Number(searchParams.pageSize) || 5);
  const search = searchParams.search ?? "";

  const { totalCount: availableAnnotations } = await getReferenceAnnotationRows(user.id);
  const { rows: annotations, totalCount } = await getReferenceAnnotationRows(user.id, { page, pageSize, search });
  const { rows: assemblies } = await getReferenceGenomesPaginated(user.id);

  return (
    <div className="p-8 space-y-8">
      {/* Banner */}
      <section className="page-top-banner flex items-start justify-between">
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-neutral-500">
              Reference Library
            </p>

            <h1 className="text-4xl font-semibold tracking-tight text-white">
              Genome Annotations
            </h1>
          </div>

          <p className="text-neutral-300 max-w-2xl text-lg">
            Manage annotation sets linked to genome assemblies.
            Includes system and user-provided annotations.
          </p>
        </div>

        <div className="text-right space-y-3">
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Total Annotations
          </p>

          <p className="text-3xl font-semibold text-white">
            {availableAnnotations}
          </p>
        </div>
      </section>

      {/* Table */}
      <DataTable
        title="Available Annotations"
        columns={annotationColumns}
        data={annotations}
      //page={page}
      //pageSize={pageSize}
      //totalCount={totalCount}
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

