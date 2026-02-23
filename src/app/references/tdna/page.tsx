import { tdnaColumns } from "./columns";
import { DataTable } from "@/src/ui/data-table/DataTable";
import { getCurrentUser } from "@/src/server-actions/auth/getCurrentUser";
import { getTdnaAssemblies } from "@/src/server/queries/referenceTdna";
import { ReferenceUploadCard } from "@/components/references/ReferenceUploadCard";

export default async function ReferenceGenomesPage() {
  const user = await getCurrentUser();
  const tdna = await getTdnaAssemblies(user.id);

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
              T-DNA Constructs
            </h1>
          </div>

          <p className="text-neutral-300 max-w-2xl text-lg">
            Manage reference T-DNA constructs used for insertion mapping
            and alignment workflows.
          </p>
        </div>

        <div className="text-right space-y-3">
          <p className="text-xs uppercase tracking-widest text-neutral-500">
            Total Constructs
          </p>

          <p className="text-3xl font-semibold text-white">
            {tdna.length}
          </p>

          <a
            href="/references/tdna/new"
            className="inline-block mt-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
          >
            Add Construct
          </a>
        </div>
      </section>

      {/* Table */}
      <DataTable
        title="Available Assemblies"
        columns={tdnaColumns}
        data={tdna}
      />
      <ReferenceUploadCard
        userId={user.id}
        uploadType="TDNA_FASTA"
        title="Upload a T-DNA Construct"
        description="Upload a FASTA file to register a new T-DNA construct."
      />
    </div>
  );
}


