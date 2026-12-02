import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../src/app.js";
import { createStore, type Sql } from "../src/store.js";

let database: PGlite;
let app: Awaited<ReturnType<typeof createApp>>;
before(async () => {
  database = new PGlite();
  for (const file of ["001_schema.sql", "002_demo.sql"]) {
    await database.exec(await readFile(new URL(`../sql/${file}`, import.meta.url), "utf8"));
  }
  const db = createStore(database, run => database.transaction(tx => run(tx as Sql)));
  app = await createApp(db);
  await app.ready();
});
after(async () => {
  await app?.close();
  await database?.close();
});
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
async function graphql(query: string, variables?: object) {
  const response = await app.inject({ method: "POST", url: "/graphql", payload: { query, variables } });
  assert.equal(response.statusCode, 200, response.body);
  return response.json();
}
async function success(query: string, variables?: object) {
  const result = await graphql(query, variables);
  assert.equal(result.errors, undefined, JSON.stringify(result));
  return result.data;
}

test("reads the catalog and nested PostgreSQL relations", async () => {
  const result = await success(`query Get($id: ID!) {
    user(_id: $id) {
      name startPTO firstday
      manager { contractor { name } directReports { name } division { divisionName } access }
      teamLead { name contractor { name } }
      division { divisionName position { name } }
      position { name }
      roundingPoliciesID { policiesName wd1In }
      policiePTO { policieName }
      switched { name }
    }
  }`, { id: id(9) });
  assert.equal(result.user.name, "Taylor Demo");
  assert.equal(result.user.startPTO, "1/2/2026");
  assert.equal(result.user.firstday, "1/2/2026");
  assert.equal(result.user.manager.contractor.length, 2);
  assert.equal(result.user.manager.directReports.length, 3);
  assert.equal(result.user.manager.division.length, 2);
  assert.equal(result.user.teamLead.contractor.length, 3);
  assert.equal(result.user.position.name, "Backend Developer");
  assert.equal(result.user.division.position.name, "Backend Developer");
  assert.equal(result.user.switched.name, "Sam Demo");
  assert.equal(result.user.policiePTO.policieName, "Standard leave");
});
test("keeps list filters, lookup fields and policy links working", async () => {
  const result = await success(`query {
    users(division: "Community Support", manager: "alex@example.test") { name }
    missing: users(division: "Unknown") { name }
    named: user(name: "Sam Demo") { email }
    emailed: user(email: "taylor@example.test") { name }
    roundingPolicies(division: "Community Support") { policiesName }
    absencePolicies(team_manager: "Robin Demo") {
      contractor(divisionId: "${id(1)}", roundingName: "Weekday schedule") { name }
      position { name }
    }
  }`);
  assert.deepEqual(result.users, [{ name: "Sam Demo" }]);
  assert.deepEqual(result.missing, []);
  assert.equal(result.named.email, "sam@example.test");
  assert.equal(result.emailed.name, "Taylor Demo");
  assert.equal(result.roundingPolicies.length, 1);
  assert.equal(result.absencePolicies[0].contractor.length, 2);
  assert.equal(result.absencePolicies[0].position.name, "Backend Developer");
});
test("create page mutations persist and reject duplicates", async () => {
  const createDivision = 'mutation($input: CreateDivisionInput!) { createDivision(input: $input) { _id divisionCode } }';
  const createManager = 'mutation($input: CreateManagerInput!) { createManager(input: $input) { _id name division { _id } } }';
  const createTeamLead = 'mutation($input: CreateTeamManagerInput!) { createTeamLead(input: $input) { _id name } }';
  const createUser = 'mutation($input: CreateUserInput!) { createUser(input: $input) { _id name firstday position { name } manager { _id } } }';
  const division = { divisionName: "Data Lab", departmentName: "Engineering", divisionCode: "23_1" };
  const user = { name: "Casey Demo", email: "casey@example.test", JobTitle: "Data Engineer", firstday: "2/3/2026", clockNumber: "C77", employeeNumber: "E77" };
  assert.equal((await success(createDivision, { input: division })).createDivision.divisionCode, "23_1");
  assert.deepEqual((await success(createManager, { input: { name: "Taylor", email: "taylor@example.test" } })).createManager.division, []);
  assert.equal((await success(createTeamLead, { input: { name: "Sam", email: "sam@example.test" } })).createTeamLead.name, "Sam");
  const saved = (await success(createUser, { input: user })).createUser;
  assert.ok(saved._id && saved.manager._id);
  assert.equal(saved.firstday, "2/3/2026");
  assert.equal(saved.position.name, "Backend Developer");
  const duplicate = await graphql(createUser, { input: { ...user, email: "other@example.test" } });
  assert.equal(duplicate.errors[0].extensions.status, 409);
  const invalid = await graphql(createUser, { input: { ...user, firstday: "2/31/2026" } });
  assert.equal(invalid.errors[0].extensions.status, 400);
  assert.equal((await success('query { user(email: "casey@example.test") { _id } }')).user._id, saved._id);
});
test("rejects invalid IDs and treats search text as data", async () => {
  const invalid = await graphql('query { user(_id: "not-a-uuid") { name } }');
  assert.equal(invalid.errors[0].extensions.status, 400);
  const result = await success('query($name: String!) { users(name: $name) { _id } }', { name: "x' OR 1=1 --" });
  assert.deepEqual(result.users, []);
});
test("PostgreSQL enforces reference integrity", async () => {
  await assert.rejects(database.query('UPDATE users SET manager = $1 WHERE _id = $2', [id(99), id(9)]), { code: "23503" });
});
