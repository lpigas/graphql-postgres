import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { mountPoint } from './mount';

type UserSummary = { _id: string; name: string; email: string };
type FieldValue = string | number | boolean | string[] | null;
type DetailFields = Record<string, FieldValue>;
type RelatedRecord = DetailFields & { _id: string; email?: string | null };
type Division = RelatedRecord & {
  divisionName: string;
  departmentName: string | null;
  divisionCode: string;
};
type UserDetails = UserSummary & {
  status: string;
  clockNumber: string;
  employeeNumber: string;
  JobTitle: string;
  startPTO: string;
  division: Division | null;
  manager: (RelatedRecord & { name: string }) | null;
  teamLead: (RelatedRecord & { name: string }) | null;
  position: DetailFields | null;
  PTO: number|null
  switched: UserSummary | null;
  roundingPoliciesID: (RelatedRecord & { policiesName: string }) | null;
  policiePTO: (RelatedRecord & { policieName: string }) | null;
};
type Relation = {
  root: string;
  field?: 'contractor' | 'directReports';
  label: string;
  details?: string;
};
type GraphQLError = { message: string; path?: (string | number)[] };
type GraphQLResponse<T> = { data?: T | null; errors?: GraphQLError[] };
type CatalogEntry = { _id: string; name: string; subtitle?: string | null; departmentName?: string | null };
type CatalogCategory = {
  label: string;
  list: string;
  summary: string;
  detail?: { relation: Relation; fields: string };
};

const userSummary = '_id name email';
const divisionFields = '_id divisionName departmentName divisionCode';
const roundingFields = `_id policiesName break maxHours
  wd1In wd1Out wd2In wd2Out wd3In wd3Out wd4In wd4Out
  wd5In wd5Out wd6In wd6Out wd7In wd7Out`;
const absenceFields = `_id policieName startPTOMonth transferNextYear maxPerYear
  offBoardingPayment adding totalMax transferUsage hoursPerDay delayed`;
const detailsQuery = `query UserDetails($id: ID!) {
  user(_id: $id) {
    ${userSummary}
    status clockNumber employeeNumber JobTitle startPTO PTO firstday lastday
    division { ${divisionFields} }
    manager { _id name email access }
    teamLead { ${userSummary} }
    position { _id name department code departmentCode }
    switched { ${userSummary} }
    roundingPoliciesID { ${roundingFields} }
    policiePTO { ${absenceFields} }
  }
}`;

const relationTypes = {
  manager: { root: 'manager', field: 'directReports', label: 'Менеджер', details: 'Данные менеджера' },
  teamLead: { root: 'teamLead', label: 'Тимлид', details: 'Данные тимлида' },
  division: { root: 'division', label: 'Дивизион', details: 'Данные дивизиона' },
  department:{ root: 'department', label: 'Депертмент', details: 'Данные департамент'},
  roundingPoliciesID: {
    root: 'roundingPolicy',
    label: 'Политика округления',
  },
  policiePTO: {
    root: 'absencePolicy',
    label: 'Политика PTO',
  },
} as const satisfies Record<string, Relation>;

const categories: CatalogCategory[] = [
  { label: 'Пользователи', list: 'users', summary: 'name subtitle: email' },
  {
    label: 'Менеджеры', list: 'managers', summary: 'name subtitle: email',
    detail: { relation: relationTypes.manager, fields: '_id name email access' },
  },
  {
    label: 'Дивизионы', list: 'divisions', summary: 'name: divisionName subtitle: divisionCode departmentName',
    detail: { relation: relationTypes.division, fields: divisionFields },
  },
  {
    label: 'Политики округления', list: 'roundingPolicies', summary: 'name: policiesName',
    detail: { relation: relationTypes.roundingPoliciesID, fields: roundingFields },
  },
  {
    label: 'Политики PTO', list: 'absencePolicies', summary: 'name: policieName',
    detail: { relation: relationTypes.policiePTO, fields: absenceFields },
  },
  {
    label: 'Тимлиды', list: 'teamLeads', summary: 'name subtitle: email',
    detail: { relation: relationTypes.teamLead, fields: userSummary },
  },
];

async function request<T>(query: string, variables: Record<string, unknown> = {}, signal?: AbortSignal) {
  const response = await fetch('/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal,
  });

  const payload: GraphQLResponse<T> | null = await response.json().catch(() => null);
  if (!response.ok || !payload?.data) {
    throw new Error(payload?.errors?.map(({ message }) => message).join(' · ')
      || `Не удалось загрузить данные (HTTP ${response.status}).`);
  }
  return { data: payload.data, errors: payload.errors };
}


function errorText(errors?: GraphQLError[]) {
  return errors?.map(({ message, path }) => path?.length ? `${path.join('.')} — ${message}` : message).join(' · ') ?? '';
}

function Fields({ record }: { record: Record<string, FieldValue | undefined> }) {
  return <dl>{Object.entries(record).map(([key, value]) => (
    <Field key={key} name={key} value={value} />
  ))}</dl>;
}

function Field({ name, value }: { name: string; value: FieldValue | undefined }) {
  console.log(name)
  return <><dt>{name}</dt><dd>{value == null ? '—' : Array.isArray(value) ? value.join(', ') || '—' : String(value)}</dd></>;
}

function EntryList({ entries, selectedId, onSelect }: {
  entries: CatalogEntry[];
  selectedId?: string | null;
  onSelect: (entry: CatalogEntry) => void;
}) {
  return <div className="user-list">{entries.map((user) => (
    <button key={user._id} type="button"
      aria-pressed={selectedId === undefined ? undefined : user._id === selectedId}
      onClick={() => onSelect(user)}>
      {user.name}{<small>{user.subtitle||'-'}</small>}
    </button>
  ))}</div>;
}

function UserCard({ user, onRelation }: {
  user: UserDetails;
  onRelation: (type: Relation, id: string, name: string) => void;
}) {
  const { division, manager, teamLead, position, switched, roundingPoliciesID, policiePTO, ...basic } = user;
  const relations = [
    [relationTypes.manager, manager, manager?.name],
    [relationTypes.teamLead, teamLead, teamLead?.name],
    [relationTypes.division, division, division?.divisionName],
    [relationTypes.roundingPoliciesID, roundingPoliciesID, roundingPoliciesID?.policiesName],
    [relationTypes.policiePTO, policiePTO, policiePTO?.policieName],
  ] as const;
  return (
    <>
      <Fields record={basic} />
      
      {([ ['Должность', position], ['Switched', switched]] as const)
        .map(([label, record]) => record && (
          <details key={label}><summary>{label}</summary><Fields record={record} /></details>
        ))}
      {relations.map(([type, record, name]) => record && name !== undefined && (
        <div key={type.root} className="user-policy">
          <button type="button" className="policy-link" onClick={() => onRelation(type, record._id, name)}>
            {type.label} · {name}{record.email && <small>{record.email||'-'}</small>}
          </button>
          <details>
            <summary>{('details' in type ? type.details : undefined) ?? 'Параметры политики'}</summary>
            <Fields record={record} />
          </details>
        </div>
      ))}
    </>
  );
}

function UsersPage() {
  const [search, setSearch] = useState('');
  const [categoryIndex, setCategoryIndex] = useState(0);
  const category = categories[categoryIndex];
  const [entries, setEntries] = useState<CatalogEntry[] | null>(null);
  const [listError, setListError] = useState('');
  const [selected, setSelected] = useState<CatalogEntry | null>(null);
  const [details, setDetails] = useState<UserDetails | null>(null);
  const [entityFields, setEntityFields] = useState<DetailFields | null>(null);
  const [detailStatus, setDetailStatus] = useState('Выбери пользователя из списка.');
  const [related, setRelated] = useState<{ name: string; status: string; users: UserSummary[] } | null>(null);
  const detailRequest = useRef<AbortController | null>(null);
  const relatedRequest = useRef<AbortController | null>(null);
  const relatedPanel = useRef<HTMLElement | null>(null);
  const relatedName = related?.name;
  useEffect(() => {
    const controller = new AbortController();
    const query = `query CatalogEntries { entries: ${category.list} { _id ${category.summary} } }`;
    request<{ entries: CatalogEntry[] }>(query, {}, controller.signal).then(({ data, errors }) => {
      if (controller.signal.aborted) return;
      setEntries(data.entries);
      setListError(errorText(errors));
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setListError(message(error));
    });
    return () => {
      controller.abort();
      detailRequest.current?.abort();
      relatedRequest.current?.abort();
    };
  }, [category]);

  useEffect(() => {
    if (relatedName !== undefined) relatedPanel.current?.scrollIntoView({ block: 'nearest' });
  }, [relatedName]);

  async function selectEntry(user: CatalogEntry, entity?: CatalogCategory['detail']) {
    detailRequest.current?.abort();
    relatedRequest.current?.abort();
    const controller = new AbortController();
    detailRequest.current = controller;
    setSelected(user);
    setDetails(null);
    setEntityFields(null);
    setRelated(null);
    setDetailStatus('Загружаем карточку…');

    try {
      if (entity) {
        const query = `query CatalogDetails($id: ID!) {
          entry: ${entity.relation.root}(_id: $id) { ${entity.fields} }
        }`;
        const { data, errors } = await request<{ entry: DetailFields | null }>(query, { id: user._id }, controller.signal);
        if (controller.signal.aborted) return;
        setEntityFields(data.entry);
        setDetailStatus(errorText(errors) || (data.entry ? '' : 'Запись не найдена.'));
        return;
      }
      const { data, errors } = await request<{ user: UserDetails | null }>(detailsQuery, { id: user._id }, controller.signal);
      if (controller.signal.aborted) return;
      setDetails(data.user);
      setDetailStatus(errorText(errors) || (data.user ? '' : 'Пользователь не найден.'));
    } catch (error) {
      if (!controller.signal.aborted) setDetailStatus(message(error));
    }
  }

  async function selectRelation(type: Relation, id: string, name: string) {
    relatedRequest.current?.abort();
    const controller = new AbortController();
    relatedRequest.current = controller;
    setRelated({ name, status: 'Загружаем список…', users: [] });

    const field = type.field ?? 'contractor';
    const query = `query RelatedUsers($id: ID!) {
      ${type.root}(_id: $id) { ${field} { ${userSummary} } }
    }`
    try {
      const { data, errors } = await request<Record<string, Partial<Record<typeof field, UserSummary[]>> | null>>(query, { id }, controller.signal);
      if (controller.signal.aborted) return;
      const records = data[type.root]?.[field];
      let status = errorText(errors);
      if (!status) {
        if (records?.length) status = `Найдено ${records.length}`;
        else status = records ? 'Пользователи не найдены.' : 'Связь не найдена.';
      }
      setRelated({ name, status, users: records ?? [] });
    } catch (error) {
      if (!controller.signal.aborted) setRelated({ name, status: message(error), users: [] });
    }
  }

  const term = search.trim().toLocaleLowerCase();
  const matching = entries?.filter(({ name, subtitle, departmentName }) =>
    [name, subtitle, departmentName].some((value) => value?.toLocaleLowerCase().includes(term))) ?? [];
  const listStatus = listError || (entries === null ? 'Загружаем список…'
    : matching.length ? `Найдено ${matching.length}` : 'Записи не найдены.');

  function changeCategory(index: number) {
    detailRequest.current?.abort();
    relatedRequest.current?.abort();
    setCategoryIndex(index);
    setSearch('');
    setEntries(null);
    setListError('');
    setSelected(null);
    setDetails(null);
    setEntityFields(null);
    setRelated(null);
    setDetailStatus('Выбери запись из списка.');
  }

  return (
    <>
      <header><div><h1>GraphQL <span>Lab</span></h1><a href="/">Редактор запросов</a></div></header>
      <main className="users-page">
        <section>
          <label>Тип записей{' '}
            <select value={categoryIndex} onChange={(event) => changeCategory(Number(event.target.value))}>
              {categories.map(({ label, list }, index) => <option key={list} value={index}>{label}</option>)}
            </select>
          </label>
          <h2>{category.label}</h2>
          <label className="user-search">Поиск по списку
            <input type="search" autoComplete="off" disabled={!entries}
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <p role="status">{listStatus}</p>
          <EntryList entries={matching} selectedId={selected?._id ?? null}
            onSelect={(entry) => selectEntry(entry, category.detail)} />
        </section>
        <section>
          <h2>{selected?.name ?? 'Карточка'}</h2>
          <p role="status">{detailStatus}</p>
          {details && <UserCard user={details} onRelation={selectRelation} />}
          
          {entityFields && category.detail && selected && (
            <>
              <Fields record={entityFields} />
              <button type="button" className="policy-link"
                onClick={() => category.detail && selectRelation(category.detail.relation, selected._id, selected.name)}>
                Пользователи
              </button>
            </>
          )}
          {related && <section id="policy-panel" ref={relatedPanel}>
            <button type="button" onClick={() => {
              relatedRequest.current?.abort();
              setRelated(null);
            }}>Закрыть</button>
            <h2>Пользователи · {related.name}</h2>
            <p role="status">{related.status}</p>
            <EntryList entries={related.users.map((user) => ({ ...user, subtitle: user.email }))}
              onSelect={(entry) => selectEntry(entry)} />
          </section>}
        </section>
      </main>
    </>
  );
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось загрузить данные.';
}

createRoot(mountPoint()).render(<UsersPage />);
