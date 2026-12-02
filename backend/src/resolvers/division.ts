import type { EntityId } from "../data.js";
import type { Db } from "../store.js";
import type { DivisionDoc } from "../data.js";
import { toId } from "../helper/index.js";
import { throwError, parseId } from "./helpers.js";

export const createDivisionResolvers = (db: Db) => ({
  contractor: async (division: DivisionDoc) => {
    const divisionId = parseId(division._id, "Invalid division id");

    return db.users.list({
        division: divisionId,
      });
  },

  managers: async (division: DivisionDoc) => {
    const divisionId = parseId(division._id, "Invalid division id");

    const users = await db.users.list(
        {
          division: divisionId,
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
  roundingPoliciesID: async (division: DivisionDoc) => {
    const divisionId = toId(String(division._id));
    if (!divisionId) return throwError("Invalid division id", 409);
    const users = await db.users.list({ division: divisionId });
    const policiesIds = users
      .map((u) => toId(String(u.roundingPoliciesID)))
      .filter((id): id is EntityId => id !== null);

    return await db.roundingPolicies.list({ _id: policiesIds });
  },
  absencePolicy: async (division: DivisionDoc) => {
    const divisionId = toId(String(division._id));
    if (!divisionId) return throwError("Invalid division id", 409);
    const users = await db.users.list({ division: divisionId });
    const policiesIds = users
      .map((u) => toId(String(u.policiePTO)))
      .filter((id): id is EntityId => id !== null);
    return await db.absencePolicies.list({ _id: policiesIds });
  },
  position: async (division: DivisionDoc) => {
    const divisionId = toId(String(division._id));
    if (!divisionId) return throwError("Invalid division id", 409);
    const users = await db.users.list({ division: divisionId });
    const policiesIds = users
      .map((u) => toId(String(u.position)))
      .filter((id): id is EntityId => id !== null);
    return await db.positions.first({ _id: policiesIds });
  },
});
