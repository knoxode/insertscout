import { genomeColumns } from "./columns";
import { DataTable } from "@/components/ui/DataTable";
import { ReferenceUploadCard } from "@/ui/references/ReferenceUploadCard";
import { redirect } from "next/navigation";
import { PageHeaderCard } from "@/components/ui/page-header";

export default async function ReferenceGenomesPage(props: {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
  }>;
}) {
  const [{ getAuthedUser }, { getReferenceGenomesPaginated }] =
    await Promise.all([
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

  const { totalCount: availableGenomes } = await getReferenceGenomesPaginated(
    user.id
  );

  const { rows, totalCount } = await getReferenceGenomesPaginated(user.id, {
    page,
    pageSize,
    search,
  });

  return (
    <div className="p-8 space-y-8 font-sans">
      <PageHeaderCard
        eyebrow="Reference Library"
        title="Genome Assemblies"
        description="Manage genome assemblies available for alignment and analysis. Includes global references and your private assemblies."
        metaLabel="Total Assemblies"
        metaValue={availableGenomes}
      />

      <DataTable
        title="Available Assemblies"
        columns={genomeColumns(user.id)}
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
