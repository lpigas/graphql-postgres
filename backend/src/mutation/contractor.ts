import type { Db } from "../store.js";
import { type CreateUserInput } from "../data.js";
import { checkBody } from "../helper/checkBody.js";
import { throwError } from "../resolvers/helpers.js";
import { toId } from "../helper/index.js";

export const contractor = async (
  _: unknown,
  { input, db }: { input: CreateUserInput; db: Db }
) => {
  const validBody = checkBody(input);
  if (!validBody.ok) return throwError(validBody.message, validBody.status);
  const { name, email, JobTitle, clockNumber, employeeNumber, firstday } =
    validBody.response;
  if (name === null) return throwError("Invalid name field", 400);
  if (email === null) return throwError("Invalid email field", 400);
  if (JobTitle === null) return throwError("Invalid JobTitle field", 400);
  if (clockNumber === null)
    return throwError("Invalid clock number field", 400);
  if (employeeNumber === null)
    return throwError("Invalid employee number field", 400);
  if (firstday === null) return throwError("Invalid firstday field", 400);
  return db.transaction(async (db) => {
    const emailUse = await db.users.first({ email });
    if (emailUse) throwError("Email already used", 409);
    const numberUse = await db.users.first({ clockNumber });
    if (numberUse) throwError("Clock number already used", 409);

    const managers = await db.managers.list();
    const divisions = await db.divisions.list();
    const team_managers = await db.teamLeads.list();
    const absencePolicies = await db.absencePolicies.list();
    const roundingPolicies = await db.roundingPolicies.list();

    const minLength = Math.min(
      managers.length,
      divisions.length,
      team_managers.length,
      absencePolicies.length,
      roundingPolicies.length
    );
    if (minLength === 0) return throwError("Load the demo reference data before creating users", 409);
    const num = Math.floor(Math.random() * minLength);
    const position = (await db.positions.list())[0]?._id;

    const managerId = toId(String(managers.at(num)?._id));
    const divisionId = toId(String(divisions.at(num)?._id));
    const team_managerId = toId(String(team_managers.at(num)?._id));
    const absenceId = toId(String(absencePolicies.at(num)?._id));
    const roundingId = toId(String(roundingPolicies.at(num)?._id));

    if (!managerId) return throwError("Invalid manager id", 409);
    if (!divisionId) return throwError("Invalid division id", 409);
    if (!team_managerId) return throwError("Invalid team manager id", 409);
    if (!absenceId) return throwError("Invalid absence id", 409);
    if (!roundingId) return throwError("Invalid rounding id", 409);
    const record = {
      email,
      name,
      status: "active",
      manager: managerId,
      division: divisionId,
      teamlead: team_managerId,
      position,
      policiePTO: absenceId,
      roundingPoliciesID: roundingId,
      clockNumber,
      employeeNumber,
      JobTitle,
      firstday,
      startPTO: firstday,
      PTO: 0,
      zeroRound: false,
    };

    return db.users.insert(record);
  });
};
