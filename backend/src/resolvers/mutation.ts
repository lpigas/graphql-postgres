import type { Db } from "../store.js";
import type {
  CreateDivisionInput,
  CreateManagerInput,
  CreateTeamManagerInput,
  CreateUserInput,
} from "../data.js";
import { division } from "../mutation/division.js";
import { manager } from "../mutation/manager.js";
import { team_manager } from "../mutation/team_manager.js";
import { contractor } from "../mutation/contractor.js";

export const createMutationResolvers = (db: Db) => ({
  createDivision: (
    parent: unknown,
    { input }: { input: CreateDivisionInput }
  ) => division(parent, { input, db }),
  createManager: (parent: unknown, { input }: { input: CreateManagerInput }) =>
    manager(parent, { input, db }),
  createTeamLead: (
    parent: unknown,
    { input }: { input: CreateTeamManagerInput }
  ) => team_manager(parent, { input, db }),
  createUser: (parent: unknown, { input }: { input: CreateUserInput }) =>
    contractor(parent, { input, db }),
});
