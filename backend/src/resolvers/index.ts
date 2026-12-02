import type { Db } from "../store.js";
import type { TeamLeadDoc } from "../data.js";
import { parseId } from "./helpers.js";
import { createQueryResolvers } from "./query.js";
import { createUserResolvers } from "./user.js";
import { createManagerResolvers } from "./manager.js";
import { createDivisionResolvers } from "./division.js";
import { createRoundingPolicyResolvers } from "./rounding-policy.js";
import { createAbsencePolicyResolvers } from "./absence-policy.js";
import { createPositionResolvers } from "./position.js";
import { createMutationResolvers } from "./mutation.js";

export const createResolvers = (db: Db) => ({
  Query: createQueryResolvers(db),
  Mutation: createMutationResolvers(db),
  User: createUserResolvers(db),
  Manager: createManagerResolvers(db),
  TeamLead: {
    contractor: (lead: TeamLeadDoc) => {
      const id = parseId(lead._id, "Invalid team lead id");
      return db.users.list({ teamlead: id });
    },
  },
  Division: createDivisionResolvers(db),
  RoundingPolicy: createRoundingPolicyResolvers(db),
  AbsencePolicy: createAbsencePolicyResolvers(db),
  Position: createPositionResolvers(db),
});
