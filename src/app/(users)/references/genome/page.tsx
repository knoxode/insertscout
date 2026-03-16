import { getReferenceGenomes } from "server/queries/referenceGenomes";
import { genomeColumns } from "./columns";
import { DataTable } from "@/ui/data-table/DataTable";
import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";
import { ReferenceUploadCard } from "@/components/references/ReferenceUploadCard";
import { get } from "node:http";

export default async function ReferenceGenomesPage(
  props: {
    searchParams: Promise<{
      page?: string
      pageSize?: string
      search?: string
    }>
  }
) {
  const user = await getCurrentUser();
  const searchParams = await props.searchParams;

  const page = Math.max(1, Number(searchParams.page) || 1);
  const pageSize = Math.max(1, Number(searchParams.pageSize) || 5);
  const search = searchParams.search ?? "";
  const { totalCount: availableGenomes } = await getReferenceGenomes(user.id);

  const { rows, totalCount } =
    await getReferenceGenomes(user.id, { page, pageSize, search });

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
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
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
