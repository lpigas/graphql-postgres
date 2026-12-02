import type { EntityId } from "../data.js";
import type { Db } from "../store.js";
import type { ManagerDoc } from "../data.js";
import { toId } from "../helper/index.js";
import { throwError, parseId, parseIds } from "./helpers.js";

export const createManagerResolvers = (db: Db) => ({
  directReports: (manager: ManagerDoc) => {
    const id = parseId(manager._id, "Invalid manager id");
    return db.users.list({ manager: id });
  },

  contractor: async (manager: ManagerDoc) => {
    const contractorIds = parseIds(manager.contractor);

    if (contractorIds.length === 0) {
      return [];
    }

    return db.users.list({
        _id: contractorIds,
      });
  },
  division: async (manager: ManagerDoc) => {
    const divisionIds = parseIds(manager.division);

    if (divisionIds.length === 0) {
      return [];
    }

    return await db.divisions.list({
        _id: divisionIds,
      });
  },
  roundingPoliciesID: async (manager: ManagerDoc) => {
    const managerId = toId(String(manager._id));
    if (!managerId) return throwError("Invalid manager id", 409);
    const users = await db.users.list({ manager: managerId });
    const policiesIds = users
      .map((u) => toId(String(u.roundingPoliciesID)))
      .filter((id): id is EntityId => id !== null);
    return (
      (await db.roundingPolicies.list({ _id: policiesIds })) ?? null
    );
  },
  absencePolicy: async (manager: ManagerDoc) => {
    const managerId = toId(String(manager._id));
    if (!managerId) return throwError("Invalid manager id", 409);
    const users = await db.users.list({ manager: managerId });
    const policiesIds = users
      .map((u) => toId(String(u.policiePTO)))
      .filter((id): id is EntityId => id !== null);
    return await db.absencePolicies.list({ _id: policiesIds });
  },
  position: async (manager: ManagerDoc) => {
    const managerId = toId(String(manager._id));
    if (!managerId) return throwError("Invalid manager id", 409);
    const users = await db.users.list({ manager: managerId });
    const policiesIds = users
      .map((u) => toId(String(u.position)))
      .filter((id): id is EntityId => id !== null);
    return await db.positions.first({ _id: policiesIds });
  },
});
