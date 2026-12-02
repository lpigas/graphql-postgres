import { useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { mountPoint } from "./mount";

type Example = [
  label: string,
  query: string,
  variables?: Record<string, unknown>
];

const examples: Example[] = [
  ["Проверка API", "query {\n  hello\n}"],
  [
    "Пользователи",
    `query Users($name: String) {
  users(name: $name) {
    _id
    name
    email
    status
  }
}`,
    { name: null },
  ],
  [
    "Поиск пользователя",
    `query FindUser($id: ID, $name: String, $email: String) {
  user(_id: $id, name: $name, email: $email) {
    _id
    name
    email
    division { divisionName }
    manager { name }
    position { name }
    roundingPoliciesID { policiesName }
    policiePTO { policieName }
  }
}`,
    { name: "Введите имя" },
  ],
  ["Менеджеры", "query {\n  managers { _id name email }\n}"],
  [
    "Подразделения",
    "query {\n  divisions { _id divisionName divisionCode }\n}",
  ],
  [
    "Подразделение и команда",
    `query DivisionTeam($id: ID!) {
  division(_id: $id) {
    divisionName
    contractor {
      name
      manager { email }
    }
  }
}`,
    { id: "Вставьте _id из списка подразделений" },
  ],
  [
    "Политики округления",
    "query {\n  roundingPolicies { _id policiesName wd1In wd1Out }\n}",
  ],
  [
    "Политики отсутствий",
    "query {\n  absencePolicies { _id policieName offBoardingPayment }\n}",
  ],
  ["Должности", "query {\n  positions { _id name department }\n}"],
  ["Ошибка валидации", "query {\n  hello\n  unknownField\n}"],
];

function QueryEditor() {
  const [example, setExample] = useState(0);
  const [query, setQuery] = useState(examples[0][1]);
  const [variables, setVariables] = useState("{}");
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState(
    "Запустите запрос, чтобы увидеть результат."
  );
  const [result, setResult] = useState("");
  const [failed, setFailed] = useState(false);

  function choose(index: number) {
    const [, document, values = {}] = examples[index];
    setExample(index);
    setQuery(document);
    setVariables(JSON.stringify(values, null, 2));
  }

  async function execute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running) return;
    setResult("");
    setFailed(false);

    let parsed: unknown;
    try {
      parsed = JSON.parse(variables.trim() || "{}");
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        throw new Error();
    } catch {
      setStatus("Переменные должны быть JSON-объектом, например {}.");
      setFailed(true);
      event.currentTarget
        .querySelector<HTMLTextAreaElement>("#variables")
        ?.focus();
      return;
    }

    setRunning(true);
    setStatus("Запрос выполняется…");
    const started = performance.now();
    try {
      const response = await fetch("/graphql", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query, variables: parsed }),
      });
      const body = await response.text();
      let payload: unknown;
      try {
        payload = JSON.parse(body);
      } catch {
        // Keep the response body when it is not JSON.
      }

      const errors =
        payload &&
        typeof payload === "object" &&
        "errors" in payload &&
        Array.isArray(payload.errors)
          ? payload.errors.length
          : 0;
      setResult(
        payload === undefined ? body : JSON.stringify(payload, null, 2)
      );
      setStatus(
        [
          `HTTP ${response.status}`,
          `${Math.round(performance.now() - started)} мс`,
          errors ? `Ошибки GraphQL (${errors})` : "",
          payload === undefined ? "Ответ вне формата JSON" : "",
        ]
          .filter(Boolean)
          .join(" · ")
      );
      setFailed(!response.ok || errors > 0 || payload === undefined);
    } catch {
      setStatus("Сетевая ошибка при отправке запроса.");
      setFailed(true);
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <header>
        <div>
          <h1>
            GraphQL <span>Lab</span>
          </h1>
          <code>POST /graphql</code>
          <a href="/users">Пользователи</a>
          <a href="/created">Post request</a>
        </div>
      </header>
      <main>
        <aside>
          <h2>Примеры запросов</h2>
          <nav aria-label="Примеры запросов">
            {examples.map(([label], index) => (
              <button
                key={label}
                type="button"
                aria-pressed={example === index}
                onClick={() => choose(index)}
              >
                {label}
              </button>
            ))}
          </nav>
        </aside>
        <form
          onSubmit={execute}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              event.currentTarget.requestSubmit();
            }
          }}
        >
          <div className="toolbar">
            <label htmlFor="query">Запрос</label>
            <button className="run" type="submit" disabled={running}>
              Выполнить
            </button>
          </div>
          <textarea
            id="query"
            spellCheck={false}
            required
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <label htmlFor="variables">Переменные · JSON</label>
          <textarea
            id="variables"
            spellCheck={false}
            placeholder="{}"
            value={variables}
            onChange={(event) => setVariables(event.target.value)}
          />
        </form>
        <section aria-labelledby="response-heading">
          <div className="toolbar">
            <h2 id="response-heading">Ответ</h2>
          </div>
          <p id="status" role="status" className={failed ? "error" : undefined}>
            {status}
          </p>
          <pre id="result" tabIndex={0} aria-label="Тело ответа">
            {result}
          </pre>
        </section>
      </main>
    </>
  );
}

createRoot(mountPoint()).render(<QueryEditor />);
