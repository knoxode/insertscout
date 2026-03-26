import { genomeColumns } from "./columns";
import { DataTable } from "@/ui/data-table/DataTable";
import { ReferenceUploadCard } from "@/ui/references/ReferenceUploadCard";
import { headers } from "next/headers";
import { redirect } from 'next/navigation';

export default async function ReferenceGenomesPage(
  props: {
    searchParams: Promise<{
      page?: string
      pageSize?: string
      search?: string
    }>
  }
) {

  const [{ getAuth }, { getCurrentUserCore }, { getReferenceGenomesPaginated }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/users/getCurrent"),
    import("@insertscout/db/queries/views")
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
  const { totalCount: availableGenomes } = await getReferenceGenomesPaginated(user.id);

  const { rows, totalCount } =
    await getReferenceGenomesPaginated(user.id, { page, pageSize, search });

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
              Genome Assemblies
            </h1>
          </div>

          <p className="text-neutral-300 max-w-2xl text-lg">
            Manage genome assemblies available for alignment and analysis.
            Includes global references and your private assemblies.
          </p>
        </div>

        <div className="text-right space-y-3">
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Total Assemblies
          </p>

          <p className="text-3xl font-semibold text-white">
            {availableGenomes}
          </p>
        </div>
      </section>

      {/* Table */}
      <DataTable
        title="Available Assemblies"
        columns={genomeColumns}
        data={rows}
      />
      <ReferenceUploadCard
        userId={user.id}
        uploadType="GENOME_FASTA"
        title="Upload a Genome Assembly"
        description="Upload a FASTA file to register a new genome assembly."
      />
    </div>
  );
}
