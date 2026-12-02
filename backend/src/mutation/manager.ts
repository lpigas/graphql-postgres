import type { Db } from "../store.js";
import { type CreateManagerInput } from "../data.js";
import { checkBody } from "../helper/checkBody.js";
import { throwError } from "../resolvers/helpers.js";

export const manager = async (
  _: unknown,
  { input, db }: { input: CreateManagerInput; db: Db }
) => {
  const validBody = checkBody(input);
  if (!validBody.ok) return throwError(validBody.message, validBody.status);
  const { name, email } = validBody.response;
  if (name === null) return throwError("Invalid name field", 400);
  if (email === null) return throwError("Invalid email field", 400);
  return db.transaction(async (db) => {
    const inUse = await db.managers.first({ email });
    if (inUse) return throwError("Email already in use", 409);
    const user = await db.users.first({ email, status: "active" });
    if (!user) return throwError("User not found", 404);
    const record = {
      name,
      email,
      approver: false,
    };
    return db.managers.insert(record);
  });
};
