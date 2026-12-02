import type { EntityId } from "../data.js";
import type { Db } from "../store.js";
import type { PositionDoc } from "../data.js";
import { toId } from "../helper/index.js";
import { parseId } from "./helpers.js";

export const createPositionResolvers = (db: Db) => ({
  contractor: async (position: PositionDoc) => {
    const positionId = parseId(position._id, "Invalid position id");
    return await db.users.list({ position: positionId });
  },
  managers: async (position: PositionDoc) => {
    const positionId = parseId(position._id, "Invalid position id");
    const users = await db.users.list(
        {
          position: positionId,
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
  divisions: async (position: PositionDoc) => {
    const positionId = parseId(position._id, "Invalid position id");
    const users = await db.users.list({ position: positionId });
    const divisionIds = users
      .map((u) => toId(String(u.division)))
      .filter((id): id is EntityId => id !== null);
    return await db.divisions.list({ _id: divisionIds });
  },
  roundingPoliciesID: async (position: PositionDoc) => {
    const positionId = parseId(position._id, "Invalid position id");
    const users = await db.users.list({ position: positionId });
    const roundingIds = users
      .map((u) => toId(String(u.roundingPoliciesID)))
      .filter((id): id is EntityId => id !== null);
    return await db.roundingPolicies.list({ _id: roundingIds });
  },
  absencePolicy: async (position: PositionDoc) => {
    const positionId = parseId(position._id, "Invalid position id");
    const users = await db.users.list({ position: positionId });
    const policiesIds = users
      .map((u) => toId(String(u.policiePTO)))
      .filter((id): id is EntityId => id !== null);
    return await db.absencePolicies.list({ _id: policiesIds });
  },
});
