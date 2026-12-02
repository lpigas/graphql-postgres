import type { Db } from "../store.js";
import { GraphQLError } from "graphql";
import type { UserDoc } from "../data.js";
import { throwError, parseId } from "./helpers.js";

export const createUserResolvers = (db: Db) => ({
  switched: async (user: UserDoc) => {
    if (user.switched == null) return null;

    const switchedId = parseId(user.switched, "Invalid switched user id");

    const switchedUser = await db.users.first({ _id: switchedId });

    if (!switchedUser) {
      throw new GraphQLError("Referenced switched user not found", {
        extensions: {
          code: "BROKEN_REFERENCE",
          status: 500,
          contractorId: String(user._id),
        },
      });
    }

    return switchedUser;
  },

  teamLead: (user: UserDoc) => {
    if (user.teamlead == null) return null;

    const id = parseId(user.teamlead, "Invalid team lead id");
    return db.teamLeads.first({ _id: id });
  },

  manager: async (user: UserDoc) => {
    if (!user.manager) {
      return null;
    }

    const managerId = parseId(user.manager, "Invalid manager id");

    if (!managerId) {
      return null;
    }

    return (
      (await db.managers.first({ _id: managerId })) ?? null
    );
  },

  division: async (user: UserDoc) => {
    const divisionId = parseId(user.division, "Invalid division id");

    const division = await db.divisions.first({ _id: divisionId });

    return division ?? null;
  },

  roundingPoliciesID: async (user: UserDoc) => {
    const policyId = parseId(
      user.roundingPoliciesID,
      "Invalid rounding policy id"
    );

    const policy = await db.roundingPolicies.first({ _id: policyId });
    if (!policy) {
      return throwError(
        "Referenced rounding policy not found",
        500,
        "BROKEN_REFERENCE"
      );
    }
    return policy;
  },
  policiePTO: async (user: UserDoc) => {
    const policyId = parseId(user.policiePTO, "Invalid absence policy id");

    const policy = await db.absencePolicies.first({ _id: policyId });
    if (!policy) {
      return throwError(
        "Referenced absence policy not found",
        500,
        "BROKEN_REFERENCE"
      );
    }
    return policy;
  },

  position: async (user: UserDoc) => {
    if (user.position == null) return null;
    const policyId = parseId(user.position, "Invalid position id");

    const policy = await db.positions.first({ _id: policyId });
    if (!policy) {
      return throwError(
        "Referenced position not found",
        500,
        "BROKEN_REFERENCE"
      );
    }
    return policy;
  },
});
