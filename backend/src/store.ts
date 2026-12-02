import type { UserDoc, TeamLeadDoc, ManagerDoc, DivisionDoc, RoundingPolicyDoc, AbsencePolicyDoc, PositionDoc } from "./data.js";
import { throwError } from "./resolvers/helpers.js";

export type Sql = {
  query(text: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
};

type Filter = Record<string, unknown>;
type InTransaction = <T>(run: (sql: Sql) => Promise<T>) => Promise<T>;
const quoted = (name: string) => '"' + name + '"';

function repository<T extends { _id: string }>(
  sql: Sql, table: string, fields: string, source = table, derived = "",
) {
  const columns = new Set(("_id " + fields + " " + derived).trim().split(/\s+/));
  const writable = new Set(("_id " + fields).split(" "));
  function column(key: string) {
    if (!columns.has(key)) throw new Error("Unexpected repository column: " + key);
    return quoted(key);
  }

  function where(filter: Filter, parameters: unknown[]): string {
    return Object.entries(filter).map(([key,value]) => {
      if (key === "anyOf" || key === "allOf") {
        const join = key === "anyOf" ? " OR " : " AND ";
        const groups = (value as Filter[]).map(f => where(f, parameters));
        return groups.length ? "(" + groups.join(join) + ")" : key === "anyOf" ? "FALSE" : "TRUE";
      }
      const col = column(key);
      const param = (v: unknown) => "$" + parameters.push(v);
      if (Array.isArray(value)) return value.length ? `${col} IN (${value.map(param).join(", ")})` : "FALSE";
      if (value === null) return `${col} IS NULL`;
      if (value === undefined) throw new Error("Undefined SQL filter");
      return `${col} = ${param(value)}`;
    }).join(" AND ") || "TRUE";
  }

  async function select(filter: Filter, first: boolean): Promise<T[]> {
    const params: unknown[] = [];
    const clause = where(filter, params);
    const result = await sql.query(
      `SELECT * FROM ${source} WHERE ${clause} ORDER BY "_id"${first ? " LIMIT 1" : ""}`,
      params,
    );
    return result.rows as T[];
  }
  async function first(filter: Filter): Promise<T | null> {
    return (await select(filter, true))[0] ?? null;
  }

  async function insert(data: Record<string, unknown>): Promise<T> {
    const fields = Object.entries(data).filter(([, value]) => value !== undefined);
    const keys = fields.map(([key]) => {
      if (!writable.has(key)) throw new Error("Unexpected insert column: " + key);
      return column(key);
    });
    try {
      const result = await sql.query(
        `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${fields.map((_, index) => "$" + (index + 1)).join(", ")}) RETURNING "_id"`,
        fields.map(([key, v]) => {
          if ((key === "firstday" || key === "startPTO") && typeof v === "string") {
            const [m,d,y] = v.split("/");
            return `${y}-${m?.padStart(2, "0")}-${d?.padStart(2,"0")}`;
          }
          return v;
        }),
      );
      const inserted = await first({ _id: result.rows[0]?._id });
      if (!inserted) throw new Error("Inserted row could not be read");
      return inserted;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "23505") return throwError("A record with these values already exists", 409, "CONFLICT");
      if (code === "23503") return throwError("A related record does not exist", 409, "CONFLICT");
      throw error;
    }
  }
  return { list: (filter: Filter = {}) => select(filter, false), first, insert };
}

export function createStore(sql: Sql, inTransaction: InTransaction): Db {
  return {
    users: repository<UserDoc>(sql, "users", "name email status manager division teamlead hrpp position policiePTO roundingPoliciesID clockNumber employeeNumber JobTitle firstday startPTO PTO switched zeroRound lastday", "users_api"),
    managers: repository<ManagerDoc>(sql, "managers", "name email approver", "managers_api", "division access contractor"),
    teamLeads: repository<TeamLeadDoc>(sql,"team_leads","name email","team_leads_api","division access"),
    divisions: repository<DivisionDoc>(sql, "divisions", "divisionCode divisionName departmentName"),
    positions: repository<PositionDoc>(sql, "positions", "name department code departmentCode"),
    roundingPolicies: repository<RoundingPolicyDoc>(sql, "rounding_policies", "policiesName break maxHours wd1In wd1Out wd2In wd2Out wd3In wd3Out wd4In wd4Out wd5In wd5Out wd6In wd6Out wd7In wd7Out"),
    absencePolicies: repository<AbsencePolicyDoc>(sql, "absence_policies", "policieName startPTOMonth transferNextYear maxPerYear offBoardingPayment adding totalMax transferUsage hoursPerDay delayed"),
    transaction: (run) => inTransaction(tx => run(createStore(tx, async () => {
      throw new Error("Nested transactions are not supported");
    }))),
  };
}

export type Db = {
  users: ReturnType<typeof repository<UserDoc>>;
  managers: ReturnType<typeof repository<ManagerDoc>>;
  teamLeads: ReturnType<typeof repository<TeamLeadDoc>>;
  divisions: ReturnType<typeof repository<DivisionDoc>>;
  positions: ReturnType<typeof repository<PositionDoc>>;
  roundingPolicies: ReturnType<typeof repository<RoundingPolicyDoc>>;
  absencePolicies: ReturnType<typeof repository<AbsencePolicyDoc>>;
  transaction<T>(run: (db: Db) => Promise<T>): Promise<T>;
};
