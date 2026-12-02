export const schemas = `
type Position {
  _id: ID!
  name:String!
  department:String!
  code:String!
  departmentCode:String!
  contractor(roundingPolicyId: ID): [User!]!
  managers: [Manager!]!
    divisions: [Division!]!
    roundingPoliciesID: [RoundingPolicy!]!
    absencePolicy: [AbsencePolicy!]!
}

type AbsencePolicy {
  _id: ID!
  policieName: String!
  startPTOMonth: Float!
  transferNextYear: Float!
  maxPerYear: Float!
  offBoardingPayment: Boolean!
  adding: Float!
  totalMax: Float!
  transferUsage: Float!
  hoursPerDay: Float!
  delayed: Float!
  contractor(
    roundingPolicyId: ID
    roundingName: String
    divisionId: ID
  ): [User!]!
    managers: [Manager!]!
    divisions(divisionId: ID): [User!]!
    roundingPoliciesID: [RoundingPolicy!]!
    position: Position

}



  type RoundingPolicy {
  _id: ID!
    policiesName: String!
    break: ID!
    maxHours: Float 
    wd1In: String!
    wd1Out: String!
    wd2In: String!
    wd2Out: String!
    wd3In: String!
    wd3Out: String!
    wd4In: String!
    wd4Out: String!
    wd5In: String!
    wd5Out: String!
    wd6In: String!
    wd6Out: String!
    wd7In: String!
    wd7Out: String!
    contractor: [User!]!
    managers: [Manager!]!
    divisions: [Division!]!
    absencePolicy: [AbsencePolicy!]!
    position: Position
  }

  type Manager {
    _id: ID!
    name: String!
    email: String!
    division: [Division!]!
    access: [ID!]!
    contractor: [User!]!
    directReports: [User!]!
    roundingPoliciesID: [RoundingPolicy!]!
    absencePolicy: [AbsencePolicy!]!
    position: Position
  }

  type Division {
    _id: ID!
    divisionName: String!
    departmentName: String
    divisionCode: String!
    contractor: [User!]!
    managers: [Manager!]!
    roundingPoliciesID: [RoundingPolicy!]!
    absencePolicy: [AbsencePolicy!]!
    position: Position
  }

  type TeamLead {
    _id: ID!
    name: String!
    email: String
    contractor: [User!]!
  }

  type User {
    _id: ID!
    name: String!
    email: String!
    status: String!
    clockNumber: String!
    employeeNumber: String!
    JobTitle: String!
    division: Division
    manager: Manager
    teamLead: TeamLead
    startPTO: String!
    roundingPoliciesID: RoundingPolicy
    policiePTO: AbsencePolicy
    switched: User
    position: Position
    PTO: Float!
    firstday: String
    lastday: String
  }

  type Query {
    hello: String!

    users(name: String, email: String, JobTitle: String,employeeNumber:String, department: String, division: String, rounding:String, manager:String, team_manager:String): [User!]!
    user(_id: ID, name: String, email: String): User

    managers: [Manager!]!
    manager(_id: ID!): Manager
    teamLeads: [TeamLead!]!
    teamLead(_id: ID!): TeamLead

    divisions: [Division!]!
    division(_id: ID!): Division

    roundingPolicies(name: String, JobTitle: String,employeeNumber:String, department: String, division: String, absence:String, manager:String, team_manager:String): [RoundingPolicy!]!
    roundingPolicy(_id: ID!): RoundingPolicy
    
    absencePolicies(name: String, JobTitle: String,employeeNumber:String, department: String, division: String, rounding:String, manager:String, team_manager:String): [AbsencePolicy!]!
    absencePolicy(_id: ID!): AbsencePolicy

    positions: [Position!]!
    position(_id: ID!): Position
    }
    input CreateDivisionInput {
      divisionName: String!
      departmentName: String!
      divisionCode: String!
    }
    input CreateManagerInput {
  name: String!
  email: String!
}
    input CreateTeamManagerInput {
  name: String!
  email: String!
}
    input CreateUserInput {
  name: String!
  email: String!
  JobTitle: String!
  firstday: String!
  clockNumber: String!
  employeeNumber: String!
}

type Mutation {
  createDivision(input: CreateDivisionInput!): Division!
  createManager(input: CreateManagerInput!): Manager!
  createTeamLead(input: CreateTeamManagerInput!): TeamLead!
  createUser(input: CreateUserInput!): User!
}

`;
