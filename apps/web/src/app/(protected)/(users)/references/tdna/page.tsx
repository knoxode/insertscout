import { redirect } from "next/navigation";
import { tdnaColumns } from "./columns";
import { DataTable } from "@/components/ui/DataTable";
import { ReferenceUploadCard } from "@/ui/references/ReferenceUploadCard";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import { Table, TableHead } from "@/components/table";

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
      <Card className="overflow-hidden border-border/80 bg-card/60 backdrop-blur-[2px]">
        <CardHeader className="flex flex-row items-start justify-between gap-6 border-border/60 px-6 py-5">
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                Reference Library
              </p>
              <CardTitle className="text-4xl font-semibold tracking-tight">
                T-DNA Constructs
              </CardTitle>
            </div>

            <CardDescription className="max-w-2xl text-lg">
              Manage reference T-DNA constructs used for insertion mapping and
              alignment workflows.
            </CardDescription>
          </div>

          <div className="space-y-3 text-right">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Total Constructs
            </p>
            <p className="text-3xl font-semibold">
              {availableAssemblies}
            </p>
          </div>
        </CardHeader>
      </Card>
      <DataTable
        title="Available Constructs"
        columns={tdnaColumns}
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
