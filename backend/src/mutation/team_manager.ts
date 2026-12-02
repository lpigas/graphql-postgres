import type { Db } from "../store.js";
import type { CreateTeamManagerInput } from "../data.js";
import { checkBody } from "../helper/checkBody.js";
import { throwError } from "../resolvers/helpers.js";

export const team_manager = async (
  _: unknown,
  { input, db }: { input: CreateTeamManagerInput; db: Db }
) => {
  const validBody = checkBody(input);
  if (!validBody.ok) return throwError(validBody.message, validBody.status);
  const { name, email } = validBody.response;
  if (name === null) return throwError("Invalid name field", 400);
  if (email === null) return throwError("Invalid email field", 400);
  return db.transaction(async (db) => {
    const inUse = await db.teamLeads.first({ email });
    if (inUse) return throwError("Email already in use", 409);
    const user = await db.users.first({ email, status: "active" });
    if (!user) return throwError("User not found", 404);
    const record = {
      name,
      email,
    };
    return db.teamLeads.insert(record);
  });
};
