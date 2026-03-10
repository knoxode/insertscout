import DraftSamplesSection from "./sections/DraftSamplesSection";
import DraftReferenceSection from "./sections/DraftReferenceSection";
import DraftStartSection from "./sections/DraftStartSection";
// 
import type { DraftProjectDTO } from "server/queries/getDraftProjectAggregate";
import type { AuthenticatedUser } from "@/ui/user/types";

type Props = {
  data: DraftProjectDTO;
  user: AuthenticatedUser;
};

export default function DraftProjectScreen({ data, user }: Props) {
  return (
    <div className="space-y-10">
      <DraftSamplesSection
        userId={user.id}
        projectId={data.project.id}
        samples={data.samples}
      />

      <DraftReferenceSection
        projectId={data.project.id}
        configuration={data.project.configuration}
        options={data.selectableReferences}
      />

      <DraftStartSection
        projectId={data.project.id}
        readiness={data.readiness}
      />
    </div>
  );
}
