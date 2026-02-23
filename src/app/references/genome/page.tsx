import { getReferenceGenomes } from "@/src/server/queries/referenceGenomes";
import { genomeColumns } from "./columns";
import { DataTable } from "@/src/ui/data-table/DataTable";
import { getCurrentUser } from "@/src/server-actions/auth/getCurrentUser";
import { ReferenceUploadCard } from "@/components/references/ReferenceUploadCard";

export default async function ReferenceGenomesPage() {
  const user = await getCurrentUser();
  const genomes = await getReferenceGenomes(user.id);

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
            {genomes.length}
          </p>

          <a
            href="/references/genome/new"
            className="inline-block mt-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
          >
            Add Genome
          </a>
        </div>
      </section>

      {/* Table */}
      <DataTable
        title="Available Assemblies"
        columns={genomeColumns}
        data={genomes}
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
