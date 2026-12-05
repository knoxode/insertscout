
import type { AuthenticatedUser } from "@/ui/user/types";
import type { CompletedProjectDTO } from "@insertscout/core/project/getCompletedProjectAggregate";

type Props = {
  data: CompletedProjectDTO;
  user: AuthenticatedUser;
};

export default function FailedProjectScreen({ user, data }: Props) {
  return <div>Failed Project</div>;
}

