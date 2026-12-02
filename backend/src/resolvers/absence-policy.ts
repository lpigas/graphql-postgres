import type { EntityId } from "../data.js";
import type { Db } from "../store.js";
import type { AbsencePolicyDoc } from "../data.js";
import { toId } from "../helper/index.js";
import { parseId } from "./helpers.js";

export const createAbsencePolicyResolvers = (db: Db) => ({
  contractor: async (
    absencePolicy: AbsencePolicyDoc,
    {
      roundingPolicyId,
      divisionId,
      roundingName,
    }: {
      roundingPolicyId?: string | null;
      roundingName?: string | null;
      divisionId?: string | null;
    }
  ) => {
    const absenceId = parseId(absencePolicy._id, "Invalid absence policy id");

    const roundingId =
      roundingPolicyId == null
        ? null
        : parseId(roundingPolicyId, "Invalid rounding policy id", true);
    const divId =
      divisionId == null
        ? null
        : parseId(divisionId, "Invalid division id", true);
    const roundings = [...(roundingId ? [roundingId] : [])];
    if (typeof roundingName === "string") {
      const find = await db.roundingPolicies.list({ policiesName: roundingName });
      const ids = find
        .map((i) => toId(String(i._id)))
        .filter((id): id is EntityId => id !== null);
      roundings.push(...ids);
    }
    const hasRoundingFilter = roundingPolicyId != null || roundingName != null;
    return db.users.list({
        policiePTO: absenceId,
        ...(hasRoundingFilter
          ? { roundingPoliciesID: roundings }
          : {}),
        ...(divId ? { division: divId } : {}),
      });
  },

  managers: async (absencePolicy: AbsencePolicyDoc) => {
    const absenceId = parseId(absencePolicy._id, "Invalid absence policy id");

    const users = await db.users.list(
        {
          policiePTO: absenceId,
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
  divisions: async (absencePolicy: AbsencePolicyDoc) => {
    const absenceId = parseId(absencePolicy._id, "Invalid absence policy id");

    const users = await db.users.list(
        {
          policiePTO: absenceId,
        }
      );
    const divisionIds = users
      .map((u) => toId(String(u.division)))
      .filter((id): id is EntityId => id !== null);
    return await db.divisions.list({
        _id: divisionIds,
      });
  },
  roundingPoliciesID: async (absencePolicy: AbsencePolicyDoc) => {
    const absenceId = parseId(absencePolicy._id, "Invalid absence policy id");
    const users = await db.users.list({ policiePTO: absenceId });
    const policiesIds = users
      .map((u) => toId(String(u.roundingPoliciesID)))
      .filter((id): id is EntityId => id !== null);
    return await db.roundingPolicies.list({ _id: policiesIds });
  },
  position: async (absencePolicy: AbsencePolicyDoc) => {
    const absenceId = parseId(absencePolicy._id, "Invalid absence policy id");
    const users = await db.users.list({ policiePTO: absenceId });
    const policiesIds = users
      .map((u) => toId(String(u.position)))
      .filter((id): id is EntityId => id !== null);
    return await db.positions.first({ _id: policiesIds });
  },
});
