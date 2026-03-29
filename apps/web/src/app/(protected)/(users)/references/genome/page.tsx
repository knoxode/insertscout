import { genomeColumns } from "./columns";
import { DataTable } from "@/components/ui/DataTable";
import { ReferenceUploadCard } from "@/ui/references/ReferenceUploadCard";
import { redirect } from "next/navigation";
import {
  Card,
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
      <Card className="overflow-hidden border-border/80 bg-card/60 backdrop-blur-[2px]">
        <CardHeader className="flex flex-row items-start justify-between gap-6 border-border/60 px-6 py-5">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Reference Library
            </p>
            <CardTitle className="text-4xl font-semibold tracking-tight">
              Genome Assemblies
            </CardTitle>
            <CardDescription className="max-w-2xl text-lg">
              Manage genome assemblies available for alignment and analysis.
              Includes global references and your private assemblies.
            </CardDescription>
          </div>

          <div className="space-y-3 text-right">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Total Assemblies
            </p>
            <p className="text-3xl font-semibold">{availableGenomes}</p>
          </div>
        </CardHeader>
      </Card>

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
