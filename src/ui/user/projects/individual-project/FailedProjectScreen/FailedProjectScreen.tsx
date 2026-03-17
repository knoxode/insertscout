
import type { AuthenticatedUser } from "@/ui/user/types";
import { CompletedProjectDTO } from "server/queries/getCompletedProjectAggregate";

type Props = {
  data: CompletedProjectDTO;
  user: AuthenticatedUser;
};

export default function FailedProjectScreen({ user, data }: Props) {
  return <div>Failed Project</div>;
}

