import type { EntityId } from "../data.js";
import { GraphQLError } from "graphql";
import type { InputCheckValid, InputValid } from "../data.js";
import { parseId, throwError } from "../resolvers/helpers.js";

type CheckBodyResult =
  | { ok: false; message: string; status: number }
  | { ok: true; response: InputValid };

function invalid(field: string, expectation: string): never {
  return throwError(`${field}: ${expectation}`, 400, "BAD_USER_INPUT");
}

function checkId(value: unknown, field: string): EntityId | null {
  if (value == null) return null;
  return requireId(value, field);
}

function requireId(value: unknown, field: string): EntityId {
  if (typeof value !== "string") {
    return invalid(field, "ожидается UUID");
  }
  return parseId(value, `${field}: некорректный UUID`, true);
}

function checkIds(value: unknown, field: string): EntityId[] | null {
  if (value == null) return null;
  if (!Array.isArray(value)) return invalid(field, "ожидается массив UUID");

  return Array.from(value, (item, index) =>
    requireId(item, `${field}[${index}]`)
  );
}

function checkText(value: unknown, field: string): string | null {
  if (value == null) return null;
  if (typeof value !== "string" || !value.trim()) {
    return invalid(field, "ожидается непустая строка");
  }
  return value.trim();
}

function checkEmail(value: unknown): string | null {
  const email = checkText(value, "email");
  if (email !== null && !/^[^\s@]+@example\.test$/i.test(email.trim())) {
    return invalid("email", "некорректный email");
  }
  return email;
}

function checkUsDate(value: unknown, field: string): string | null {
  const text = checkText(value, field);
  if (text === null) return null;

  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (!match) return invalid(field, "ожидается дата в формате M/D/YYYY");

  const [, month, day, year] = match;
  const date = new Date(0);
  date.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  if (
    year === "0000" ||
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() + 1 !== Number(month) ||
    date.getUTCDate() !== Number(day)
  ) {
    return invalid(field, "некорректная календарная дата");
  }

  return text;
}

function checkNumber(value: unknown, field: string): number | null {
  if (value == null) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return invalid(field, "ожидается конечное число");
  }
  return value;
}

function checkBoolean(value: unknown, field: string): boolean | null {
  if (value == null) return null;
  if (typeof value !== "boolean")
    return invalid(field, "ожидается true или false");
  return value;
}

function checkDivisionCode(value: unknown): string | null {
  const code = checkText(value, "divisionCode");
  if (code !== null && !/^\d+(?:_\d+)?$/.test(code)) {
    return invalid(
      "divisionCode",
      "ожидаются цифры с необязательным суффиксом, например 23 или 23_1"
    );
  }
  return code;
}

export function checkBody(body: InputCheckValid): CheckBodyResult {
  try {
    return {
      ok: true,
      response: {
        _id: checkId(body._id, "_id"),
        name: checkText(body.name, "name"),
        email: checkEmail(body.email),
        division: checkIds(body.division, "division"),
        access: checkIds(body.access, "access"),
        contractor: checkIds(body.contractor, "contractor"),
        status: checkText(body.status, "status"),
        manager: checkId(body.manager, "manager"),
        teamlead: checkId(body.teamlead, "teamlead"),
        hrpp: checkId(body.hrpp, "hrpp"),
        position: checkId(body.position, "position"),
        policiePTO: checkId(body.policiePTO, "policiePTO"),
        roundingPoliciesID: checkId(
          body.roundingPoliciesID,
          "roundingPoliciesID"
        ),
        clockNumber: checkText(body.clockNumber, "clockNumber"),
        employeeNumber: checkText(body.employeeNumber, "employeeNumber"),
        JobTitle: checkText(body.JobTitle, "JobTitle"),
        firstday: checkUsDate(body.firstday, "firstday"),
        startPTO: checkUsDate(body.startPTO, "startPTO"),
        PTO: checkNumber(body.PTO, "PTO"),
        switched: checkId(body.switched, "switched"),
        zeroRound: checkBoolean(body.zeroRound, "zeroRound"),
        divisionCode: checkDivisionCode(body.divisionCode),
        divisionName: checkText(body.divisionName, "divisionName"),
        departmentName: checkText(body.departmentName, "departmentName"),
      },
    };
  } catch (error) {
    if (
      error instanceof GraphQLError &&
      error.extensions.code === "BAD_USER_INPUT"
    ) {
      return { ok: false, message: error.message, status: 400 };
    }
    throw error;
  }
}
