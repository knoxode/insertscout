import DraftSamplesSection from "./sections/DraftSamplesSection";
import DraftReferenceSection from "./sections/DraftReferenceSection";
import DraftStartSection from "./sections/DraftStartSection";
// 
import type { DraftProjectDTO } from "@/src/server/queries/getDraftProjectAggregate";
import type { AuthenticatedUser } from "@/src/ui/user/types";

type Props = {
  data: DraftProjectDTO;
  user: AuthenticatedUser;
};

export default function DraftProjectScreen({ data }: Props) {
  return (
    <div className="space-y-10">

      <DraftSamplesSection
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
