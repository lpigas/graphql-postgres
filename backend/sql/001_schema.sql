CREATE TABLE divisions (
  _id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "divisionCode" text NOT NULL UNIQUE,
  "divisionName" text NOT NULL, "departmentName" text NOT NULL,
  UNIQUE ("divisionName", "departmentName"), CHECK ("divisionCode" ~ '^[0-9]+(_[0-9]+)?$')
);
CREATE TABLE managers (
  _id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text NOT NULL UNIQUE,
  approver boolean NOT NULL DEFAULT false
);
CREATE TABLE team_leads (
  _id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text UNIQUE
);
CREATE TABLE positions (
  _id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,
  department text NOT NULL, code text NOT NULL, "departmentCode" text NOT NULL
);
CREATE TABLE breaks (_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL);
CREATE TABLE absence_policies (
  _id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "policieName" text NOT NULL,
  "startPTOMonth" double precision NOT NULL, "transferNextYear" double precision NOT NULL,
  "maxPerYear" double precision NOT NULL, "offBoardingPayment" boolean NOT NULL,
  adding double precision NOT NULL, "totalMax" double precision NOT NULL,
  "transferUsage" double precision NOT NULL, "hoursPerDay" double precision NOT NULL,
  delayed double precision NOT NULL
);
CREATE TABLE rounding_policies (
  _id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "policiesName" text NOT NULL,
  "break" uuid NOT NULL REFERENCES breaks(_id), "maxHours" double precision,
  "wd1In" text NOT NULL,
  "wd1Out" text NOT NULL,
  "wd2In" text NOT NULL,
  "wd2Out" text NOT NULL,
  "wd3In" text NOT NULL,
  "wd3Out" text NOT NULL,
  "wd4In" text NOT NULL,
  "wd4Out" text NOT NULL,
  "wd5In" text NOT NULL,
  "wd5Out" text NOT NULL,
  "wd6In" text NOT NULL,
  "wd6Out" text NOT NULL,
  "wd7In" text NOT NULL,
  "wd7Out" text NOT NULL
);
CREATE TABLE users (
  _id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE, name text NOT NULL,
  status text NOT NULL, manager uuid REFERENCES managers(_id),
  division uuid NOT NULL REFERENCES divisions(_id), teamlead uuid REFERENCES team_leads(_id),
  hrpp uuid, position uuid REFERENCES positions(_id),
  "policiePTO" uuid NOT NULL REFERENCES absence_policies(_id),
  "roundingPoliciesID" uuid NOT NULL REFERENCES rounding_policies(_id),
  "clockNumber" text NOT NULL UNIQUE, "employeeNumber" text NOT NULL, "JobTitle" text NOT NULL,
  firstday date, lastday date, "startPTO" date NOT NULL, "PTO" double precision NOT NULL DEFAULT 0,
  switched uuid REFERENCES users(_id), "zeroRound" boolean NOT NULL DEFAULT false
);
CREATE INDEX users_by_manager ON users (manager);
CREATE INDEX users_by_team_lead ON users (teamlead);
CREATE INDEX users_by_division ON users (division);
CREATE INDEX users_by_position ON users (position);
CREATE INDEX users_by_rounding_policy ON users ("roundingPoliciesID");
CREATE INDEX users_by_absence_policy ON users ("policiePTO");
CREATE INDEX users_by_name ON users (name);

CREATE TABLE manager_divisions (
  manager_id uuid REFERENCES managers(_id) ON DELETE CASCADE,
  division_id uuid REFERENCES divisions(_id) ON DELETE CASCADE, PRIMARY KEY (manager_id, division_id)
);
CREATE TABLE manager_contractors (
  manager_id uuid REFERENCES managers(_id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(_id) ON DELETE CASCADE, PRIMARY KEY (manager_id, user_id)
);
CREATE TABLE manager_access (
  manager_id uuid REFERENCES managers(_id) ON DELETE CASCADE,
  access_id uuid, PRIMARY KEY (manager_id, access_id)
);
CREATE TABLE team_lead_divisions (
  lead_id uuid REFERENCES team_leads(_id) ON DELETE CASCADE,
  division_id uuid REFERENCES divisions(_id) ON DELETE CASCADE, PRIMARY KEY (lead_id, division_id)
);
CREATE TABLE team_lead_access (
  lead_id uuid REFERENCES team_leads(_id) ON DELETE CASCADE,
  access_id uuid, PRIMARY KEY (lead_id, access_id)
);
CREATE VIEW users_api AS
  SELECT _id, email, name, status, manager, division, teamlead, hrpp, position, "policiePTO",
    "roundingPoliciesID", "clockNumber", "employeeNumber", "JobTitle",
    to_char(firstday, 'FMMM/FMDD/YYYY') AS firstday,
    to_char(lastday, 'FMMM/FMDD/YYYY') AS lastday,
    to_char("startPTO", 'FMMM/FMDD/YYYY') AS "startPTO", "PTO", switched, "zeroRound"
  FROM users;
CREATE VIEW managers_api AS
  SELECT m.*,
    ARRAY(SELECT division_id FROM manager_divisions WHERE manager_id = m._id ORDER BY division_id) AS division,
    ARRAY(SELECT user_id FROM manager_contractors WHERE manager_id = m._id ORDER BY user_id) AS contractor,
    ARRAY(SELECT access_id FROM manager_access WHERE manager_id = m._id ORDER BY access_id) AS access
  FROM managers AS m;
CREATE VIEW team_leads_api AS
  SELECT t.*,
    ARRAY(SELECT division_id FROM team_lead_divisions WHERE lead_id = t._id ORDER BY division_id) AS division,
    ARRAY(SELECT access_id FROM team_lead_access WHERE lead_id = t._id ORDER BY access_id) AS access
  FROM team_leads AS t;
