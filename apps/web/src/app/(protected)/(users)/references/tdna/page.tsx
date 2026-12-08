import { redirect } from "next/navigation";
import { tdnaColumns } from "./columns";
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
  const [{ getAuthedUser }, { getTdnaAssemblies }] = await Promise.all([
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

  const { totalCount: availableAssemblies } = await getTdnaAssemblies(user.id);
  const { rows: tdna } = await getTdnaAssemblies(user.id, {
    page,
    pageSize,
    search,
  });

  return (
    <div className="p-8 space-y-8 font-sans">
      <PageHeaderCard
        eyebrow="Reference Library"
        title="T-DNA Constructs"
        description="Manage reference T-DNA constructs used for insertion mapping and alignment workflows."
        metaLabel="Total Constructs"
        metaValue={availableAssemblies}
      />
      <DataTable
        title="Available Constructs"
        columns={tdnaColumns(user.id)}
        data={tdna}
      />

      <ReferenceUploadCard
        userId={user.id}
        uploadType="TDNA_FASTA"
        title="Upload a T-DNA Construct"
        description="Upload a FASTA file to register a new T-DNA construct."
      />
    </div >
  );
}
