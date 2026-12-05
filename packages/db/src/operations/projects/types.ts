export type {
  ProjectAggregate,
  ProjectConfiguration,
  ProjectStatus,
} from "../../queries/domain/types";

export class ProjectTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectTransitionError";
  }
}
