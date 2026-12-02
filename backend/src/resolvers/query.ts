import type { EntityId } from "../data.js";
import type { Db } from "../store.js";
import { throwError, parseId } from "./helpers.js";
import { toId } from "../helper/index.js";

export const createQueryResolvers = (db: Db) => ({
  hello: () => "Привет!",

  // ---------- USERS ----------

  users: async (
    _: unknown,
    {
      name,
      email,
      JobTitle,
      employeeNumber,
      department,
      division,
      rounding,
      absence,
      manager,
      team_manager,
    }: {
      name?: string | null;
      email?: string | null;
      JobTitle?: string | null;
      employeeNumber?: string | null;
      department?: string | null;
      division?: string | null;
      rounding?: string | null;
      absence?: string | null;
      manager?: string | null;
      team_manager?: string | null;
    }
  ) => {
    const divisionIds = [];
    const roundingIds = [];
    const absenceIds = [];
    const managerIds = [];
    const team_managerIds = [];
    if (typeof department === "string" && typeof division !== "string") {
      const divisions = await db.divisions.list({ departmentName: department });
      if (divisions.length) {
        const ids = divisions
          .map(({ _id }) => toId(String(_id)))
          .filter((id): id is EntityId => id !== null);
        divisionIds.push(...ids);
      }
    }
    if (typeof division === "string" && typeof department !== "string") {
      const divisions = await db.divisions.list({ divisionName: division });
      if (divisions.length) {
        const ids = divisions
          .map(({ _id }) => toId(String(_id)))
          .filter((id): id is EntityId => id !== null);
        divisionIds.push(...ids);
      }
    }
    if (typeof division === "string" && typeof department === "string") {
      const divisions = await db.divisions.list({ divisionName: division, departmentName: department });

      const ids = divisions
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      divisionIds.push(...ids);
    }
    if (typeof rounding === "string") {
      const policy = await db.roundingPolicies.list({ policiesName: rounding });
      const ids = policy
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      roundingIds.push(...ids);
    }
    if (typeof absence === "string") {
      const policy = await db.absencePolicies.list({ policieName: absence });
      const ids = policy
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      absenceIds.push(...ids);
    }
    if (typeof manager === "string") {
      const managers = await db.managers.list({ anyOf: [{ name: manager }, { email: manager }] });
      const ids = managers
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      managerIds.push(...ids);
    }
    if (typeof team_manager === "string") {
      const managers = await db.teamLeads.list({ anyOf: [{ name: team_manager }, { email: team_manager }] });
      const ids = managers
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      team_managerIds.push(...ids);
    }

    const query = {
      ...(name != null ? { name } : {}),
      ...(email != null ? { email } : {}),
      ...(JobTitle != null ? { JobTitle } : {}),
      ...(employeeNumber != null ? { employeeNumber } : {}),
      ...((typeof department === "string" || typeof division === "string")
        ? { division: divisionIds }
        : {}),
      ...(typeof rounding === "string"
        ? { roundingPoliciesID: roundingIds }
        : {}),
      ...(typeof absence === "string"
        ? { policiePTO: absenceIds }
        : {}),
      ...(typeof manager === "string" ? { manager: managerIds } : {}),
      ...(typeof team_manager === "string"
        ? { teamlead: team_managerIds }
        : {}),
    };

    return db.users.list(query);
  },

  user: async (
    _: unknown,
    {
      _id,
      name,
      email,
    }: {
      _id?: string | null;
      name?: string | null;
      email?: string | null;
    }
  ) => {
    if (_id == null && name == null && email == null) {
      return throwError("Provide _id, name or email", 400, "BAD_USER_INPUT");
    }

    const user = await db.users.first({
      ...(_id != null
        ? { _id: parseId(_id, "Invalid contractor id", true) }
        : {}),
      ...(name != null ? { name } : {}),
      ...(email != null ? { email } : {}),
    });

    if (!user) {
      return throwError("User not found", 404);
    }

    return user;
  },

  // ---------- MANAGERS ----------

  managers: async () => {
    return db.managers.list({});
  },

  teamLeads: () => db.teamLeads.list({}),

  teamLead: (_: unknown, { _id }: { _id: string }) => {
    const id = parseId(_id, "Invalid team lead id", true);
    return db.teamLeads.first({ _id: id });
  },

  manager: async (_: unknown, { _id }: { _id: string }) => {
    const managerId = parseId(_id, "Invalid manager id", true);

    const manager = await db.managers.first({ _id: managerId });

    if (!manager) {
      return throwError("Manager not found", 404);
    }

    return manager;
  },

  // ---------- DIVISIONS ----------

  divisions: async () => {
    return db.divisions.list({});
  },

  division: async (_: unknown, { _id }: { _id: string }) => {
    const divisionId = parseId(_id, "Invalid division id", true);

    const division = await db.divisions.first({ _id: divisionId });

    if (!division) {
      return throwError("Division not found", 404);
    }

    return division;
  },

  roundingPolicies: async (
    _: unknown,
    {
      name,
      JobTitle,
      employeeNumber,
      department,
      division,
      absence,
      manager,
      team_manager,
    }: {
      name?: string | null;
      JobTitle?: string | null;
      employeeNumber?: string | null;
      department?: string | null;
      division?: string | null;
      absence?: string | null;
      manager?: string | null;
      team_manager?: string | null;
    }
  ) => {
    const filter: Record<string, unknown> = {};
    if (typeof JobTitle === "string") filter.JobTitle = JobTitle;
    if (typeof employeeNumber === "string")
      filter.employeeNumber = employeeNumber;
    if (typeof department === "string" && typeof division !== "string") {
      const divisions = await db.divisions.list({ departmentName: department });
      const divisionIds = divisions
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.division = divisionIds;
    }
    if (typeof division === "string" && typeof department !== "string") {
      const divisions = await db.divisions.list({ divisionName: division });
      const divisionIds = divisions
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.division = divisionIds;
    }
    if (typeof division === "string" && typeof department === "string") {
      const divisions = await db.divisions.list({
          allOf: [{ divisionName: division }, { departmentName: department }],
        });
      const divisionIds = divisions
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.division = divisionIds;
    }
    if (typeof absence === "string") {
      const policy = await db.absencePolicies.list({ policieName: absence });
      const ids = policy
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.policiePTO = ids;
    }
    if (typeof manager === "string") {
      const managers = await db.managers.list({ anyOf: [{ name: manager }, { email: manager }] });
      const ids = managers
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.manager = ids;
    }
    if (typeof team_manager === "string") {
      const managers = await db.teamLeads.list({ anyOf: [{ name: team_manager }, { email: team_manager }] });
      const ids = managers
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.teamlead = ids;
    }

    const policyFilter: Record<string, unknown> = {
      ...(name != null ? { policiesName: name } : {}),
    };

    if (Object.keys(filter).length > 0) {
      const users = await db.users.list(filter);
      const ids = [
        ...new Map(
          users
            .map(({ roundingPoliciesID }) =>
              toId(String(roundingPoliciesID))
            )
            .filter((id): id is EntityId => id !== null)
            .map((id) => [id, id] as const)
        ).values(),
      ];

      policyFilter._id = ids;
    }
    return await db.roundingPolicies.list(policyFilter);
  },
  roundingPolicy: async (_: unknown, { _id }: { _id: string }) => {
    const policyId = parseId(_id, "Invalid rounding policy id", true);

    const policy = await db.roundingPolicies.first({ _id: policyId });

    if (!policy) {
      return throwError("Rounding policy not found", 404);
    }

    return policy;
  },

  absencePolicies: async (
    _: unknown,
    {
      name,
      JobTitle,
      employeeNumber,
      department,
      division,
      rounding,
      manager,
      team_manager,
    }: {
      name?: string | null;
      JobTitle?: string | null;
      employeeNumber?: string | null;
      department?: string | null;
      division?: string | null;
      rounding?: string | null;
      manager?: string | null;
      team_manager?: string | null;
    }
  ) => {
    const filter: Record<string, unknown> = {};
    if (typeof JobTitle === "string") filter.JobTitle = JobTitle;
    if (typeof employeeNumber === "string")
      filter.employeeNumber = employeeNumber;
    if (typeof department === "string" && typeof division !== "string") {
      const divisions = await db.divisions.list({ departmentName: department });
      const divisionIds = divisions
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.division = divisionIds;
    }
    if (typeof division === "string" && typeof department !== "string") {
      const divisions = await db.divisions.list({ divisionName: division });
      const divisionIds = divisions
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.division = divisionIds;
    }
    if (typeof division === "string" && typeof department === "string") {
      const divisions = await db.divisions.list({
          allOf: [{ divisionName: division }, { departmentName: department }],
        });
      const divisionIds = divisions
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.division = divisionIds;
    }
    if (typeof rounding === "string") {
      const policy = await db.roundingPolicies.list({ policiesName: rounding });
      const ids = policy
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.roundingPoliciesID = ids;
    }
    if (typeof manager === "string") {
      const managers = await db.managers.list({ anyOf: [{ name: manager }, { email: manager }] });
      const ids = managers
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.manager = ids;
    }
    if (typeof team_manager === "string") {
      const managers = await db.teamLeads.list({ anyOf: [{ name: team_manager }, { email: team_manager }] });
      const ids = managers
        .map(({ _id }) => toId(String(_id)))
        .filter((id): id is EntityId => id !== null);
      filter.teamlead = ids;
    }

    const policyFilter: Record<string, unknown> = {
      ...(name != null ? { policieName: name } : {}),
    };

    if (Object.keys(filter).length > 0) {
      const users = await db.users.list(filter);
      const ids = [
        ...new Map(
          users
            .map(({ policiePTO }) => toId(String(policiePTO)))
            .filter((id): id is EntityId => id !== null)
            .map((id) => [id, id] as const)
        ).values(),
      ];

      policyFilter._id = ids;
    }
    return await db.absencePolicies.list(policyFilter);
  },

  absencePolicy: async (_: unknown, { _id }: { _id: string }) => {
    const policyId = parseId(_id, "Invalid absence policy id", true);

    const policy = await db.absencePolicies.first({ _id: policyId });

    if (!policy) {
      return throwError("Absence policy not found", 404);
    }

    return policy;
  },

  positions: async () => {
    return await db.positions.list();
  },

  position: async (_: unknown, { _id }: { _id: string }) => {
    const policyId = parseId(_id, "Invalid position id", true);

    const policy = await db.positions.first({ _id: policyId });

    if (!policy) {
      return throwError("Position not found", 404);
    }

    return policy;
  },
});
