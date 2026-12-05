import type { AuthenticatedUser } from "@/ui/user/types";
import CompletedSamplesSection from "./sections/CompletedSamplesSection";
import type { CompletedProjectDTO } from "@insertscout/core/project/getCompletedProjectAggregate";

type Props = {
  data: CompletedProjectDTO;
  user: AuthenticatedUser;
};

export default async function CompletedProjectScreen({ data, user }: Props) {
  return (
    <div className="space-y-10">
      <CompletedSamplesSection data={data} />
    </div>
  );
}

