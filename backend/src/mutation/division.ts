import type { Db } from "../store.js";
import type { CreateDivisionInput } from "../data.js";
import { checkBody } from "../helper/checkBody.js";
import { throwError } from "../resolvers/helpers.js";

export const division = async (
  _: unknown,
  { input, db }: { input: CreateDivisionInput; db: Db }
) => {
  const validBody = checkBody(input);
  if (!validBody.ok) return throwError(validBody.message, validBody.status);
  const { departmentName, divisionName, divisionCode } = validBody.response;
  if (departmentName === null)
    return throwError("Invalid departmentName field", 400);
  if (divisionName === null)
    return throwError("Invalid divisionName field", 400);
  if (divisionCode === null)
    return throwError("Invalid divisionCode field", 400);
  return db.transaction(async (db) => {
    const departmentCode = divisionCode.split("_").at(0);
    if (typeof departmentCode !== "string")
      return throwError("Invalid department number", 400);
    const client = await db.divisions.first({ divisionCode: departmentCode });
    if (client) {
      const clientName = client.departmentName;
      if (clientName !== departmentName)
        return throwError("Department name not assigned to client", 409);
    }
    const divisionCodeBusy = await db.divisions.first({ anyOf: [{ divisionCode }, { divisionName, departmentName }] });
    if (divisionCodeBusy)
      return throwError("Division code or name in use", 409);
    const division = {
      departmentName,
      divisionName,
      divisionCode,
    };
    return db.divisions.insert(division);
  });
};
