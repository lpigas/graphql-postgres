
export type EntityId = string;
export type DivisionDoc = {
  _id: EntityId;
  divisionCode: string;
  divisionName: string;
  departmentName: string;
};
export type PositionDoc = {
  _id: EntityId;
  name: string;
  department: string;
  code: string;
  departmentCode: string;
};

export type TeamLeadDoc = {
  _id: EntityId;
  name: string;
  email: string;
  division: EntityId[];
  access: EntityId[];
};

export type UserDoc = {
  _id: EntityId;
  email: string;
  name: string;
  status: string;
  manager: EntityId;
  division: EntityId;
  teamlead?: EntityId;
  hrpp?: EntityId;
  position?: EntityId; // проверить
  policiePTO: EntityId;
  roundingPoliciesID: EntityId;
  clockNumber: string;
  employeeNumber: string;
  JobTitle: string;
  temporaryRounding?: {
    startDate: string;
    endDate: string;
    roundingPoliciesID: string;
  };
  firstday: string | Date;
  startPTO: string | Date;
  PTO: number;
  switched?: EntityId; // проверить
  zeroRound?: boolean;
};

// _id добавлен: в базе он есть, а на связь user.manager нужен
export type ManagerDoc = {
  _id: EntityId;
  name: string;
  email: string;
  division: EntityId[];
  access: EntityId[];
  contractor: EntityId[];
};

export type RoundingPolicyDoc = {
  _id: EntityId;
  policiesName: string;
  break: EntityId;
  maxHours?: number;
  wd1In: string;
  wd1Out: string;
  wd2In: string;
  wd2Out: string;
  wd3In: string;
  wd3Out: string;
  wd4In: string;
  wd4Out: string;
  wd5In: string;
  wd5Out: string;
  wd6In: string;
  wd6Out: string;
  wd7In: string;
  wd7Out: string;
};

export type AbsencePolicyDoc = {
  _id: EntityId;
  policieName: string;
  startPTOMonth: number;
  transferNextYear: number;
  maxPerYear: number;
  offBoardingPayment: boolean;
  adding: number;
  totalMax: number;
  transferUsage: number;
  hoursPerDay: number;
  delayed: number;
};

export type InputCheckValid = {
  _id?: EntityId;
  name?: string;
  email?: string;
  division?: EntityId[];
  access?: EntityId[];
  contractor?: EntityId[];
  status?: string;
  manager?: EntityId;
  teamlead?: EntityId;
  hrpp?: EntityId;
  position?: EntityId;
  policiePTO?: EntityId;
  roundingPoliciesID?: EntityId;
  clockNumber?: string;
  employeeNumber?: string;
  JobTitle?: string;
  firstday?: string;
  startPTO?: string;
  PTO?: number;
  switched?: EntityId;
  zeroRound?: boolean;
  divisionCode?: string;
  divisionName?: string;
  departmentName?: string;
};

export type InputValid = {
  _id: EntityId | null;
  name: string | null;
  email: string | null;
  division: EntityId[] | null;
  access: EntityId[] | null;
  contractor: EntityId[] | null;
  status: string | null;
  manager: EntityId | null;
  teamlead: EntityId | null;
  hrpp: EntityId | null;
  position: EntityId | null;
  policiePTO: EntityId | null;
  roundingPoliciesID: EntityId | null;
  clockNumber: string | null;
  employeeNumber: string | null;
  JobTitle: string | null;
  firstday: string | null;
  startPTO: string | null;
  PTO: number | null;
  switched: EntityId | null;
  zeroRound: boolean | null;
  divisionCode: string | null;
  divisionName: string | null;
  departmentName: string | null;
};

export type CreateManagerInput = {
  name: string;
  email: string;
};
export type CreateTeamManagerInput = {
  name: string;
  email: string;
};
export type CreateUserInput = {
  name: string;
  email: string;
  JobTitle?: string;
  firstday?: string;
  clockNumber: string;
  employeeNumber: string;
};
export type CreateDivisionInput = {
  divisionName: string;
  departmentName: string;
  divisionCode: string;
};
