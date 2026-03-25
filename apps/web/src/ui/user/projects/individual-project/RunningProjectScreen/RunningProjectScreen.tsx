import type { DraftProjectDTO } from "@insertscout/core/project/getDraftProjectAggregate";
import type { AuthenticatedUser } from "@/ui/user/types";

type Props = {
  data: DraftProjectDTO;
  user: AuthenticatedUser;
};

export default function RunningProjectScreen({ data, user }: Props) {
  return (
    <div className="space-y-10">
      <h2 className="text-xl font-semibold">
        Analysis is running…
      </h2>

      <p className="mt-2 text-muted-foreground">
        Your pipeline jobs are currently being processed.
        This page will update when complete.
      </p>
    </div>
  );
}

