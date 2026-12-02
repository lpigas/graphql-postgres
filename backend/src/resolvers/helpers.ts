import type { EntityId } from "../data.js";
import { GraphQLError } from "graphql";
import { toId } from "../helper/index.js";

export const throwError = (
  message: string,
  status: number,
  code?: string
): never => {
  throw new GraphQLError(message, {
    extensions: {
      code: code ?? (status === 400 ? "BAD_USER_INPUT" : status === 404 ? "NOT_FOUND" : status === 409 ? "CONFLICT" : "INTERNAL_SERVER_ERROR"),
      status,
    },
  });
};

// Stored references are server data; invalid client arguments are handled separately.
export const parseId = (
  value: unknown,
  message: string,
  input = false
): EntityId => {
  const id = toId(String(value));

  if (!id) {
    return throwError(
      message,
      input ? 400 : 500,
      input ? "BAD_USER_INPUT" : "INVALID_STORED_REFERENCE"
    );
  }

  return id;
};

export const parseIds = (values: unknown): EntityId[] => {
  if (!Array.isArray(values)) {
    return [];
  }

  return values
    .map((value) => toId(String(value)))
    .filter((id): id is EntityId => id !== null);
};
