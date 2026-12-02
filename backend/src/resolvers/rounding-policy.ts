import type { EntityId } from "../data.js";
import type { Db } from "../store.js";
import type { RoundingPolicyDoc } from "../data.js";
import { toId } from "../helper/index.js";
import { throwError, parseId } from "./helpers.js";

export const createRoundingPolicyResolvers = (db: Db) => ({
  contractor: async (roundingPolicy: RoundingPolicyDoc) => {
    const roundingId = parseId(
      roundingPolicy._id,
      "Invalid rounding policy id"
    );

    return db.users.list({
        roundingPoliciesID: roundingId,
      });
  },
  managers: async (rounding: RoundingPolicyDoc) => {
    const roundingId = parseId(rounding._id, "Invalid rounding policy id");

    const users = await db.users.list(
        {
          roundingPoliciesID: roundingId,
        }
      );

    const managerIds = [
      ...new Map(
        users
          .map((user) => {
            if (!user.manager) {
              return null;
            }

            return toId(String(user.manager));
          })
          .filter((id): id is EntityId => id !== null)
          .map((id) => [id, id] as const)
      ).values(),
    ];

    if (managerIds.length === 0) {
      return [];
    }

    // 3. Одним запросом получаем менеджеров.

    return db.managers.list({
        _id: managerIds,
      });
  },
  divisions: async (roundingPolicy: RoundingPolicyDoc) => {
    const roundingId = parseId(
      roundingPolicy._id,
      "Invalid rounding policy id"
    );

    const users = await db.users.list(
        {
          roundingPoliciesID: roundingId,
        }
      );
    const divisionIds = users
      .map((u) => toId(String(u.division)))
      .filter((id): id is EntityId => id !== null);
    return await db.divisions.list({
        _id: divisionIds,
      });
  },
  absencePolicy: async (roundingPolicy: RoundingPolicyDoc) => {
    const policyId = toId(String(roundingPolicy._id));
    if (!policyId) return throwError("Invalid rounding policy id", 409);
    const users = await db.users.list({ roundingPoliciesID: policyId });
    const policiesIds = users
      .map((u) => toId(String(u.policiePTO)))
      .filter((id): id is EntityId => id !== null);
    return await db.absencePolicies.list({ _id: policiesIds });
  },
  position: async (roundingPolicy: RoundingPolicyDoc) => {
    const policyId = toId(String(roundingPolicy._id));
    if (!policyId) return throwError("Invalid rounding policy id", 409);
    const users = await db.users.list({ roundingPoliciesID: policyId });
    const policiesIds = users
      .map((u) => toId(String(u.position)))
      .filter((id): id is EntityId => id !== null);
    return await db.positions.first({ _id: policiesIds });
  },
});
