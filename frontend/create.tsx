import { createRoot } from "react-dom/client";
import { useState, type FormEvent } from "react";
import { mountPoint } from "./mount";

type DataKey = "user" | "division" | "manager" | "teamlead";
type DataValue = Record<string, string>;
type Field = {
  key: string;
  label: string;
  type?: "text" | "email" | "date";
  required?: boolean;
};
const forms: Record<DataKey, { label: string; fields: Field[] }> = {
  user: {
    label: "Contractor",
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
      { key: "JobTitle", label: "Job title" },
      { key: "firstday", label: "First workday", type: "date" },
      { key: "clockNumber", label: "Clock number" },
      { key: "employeeNumber", label: "Employee number" },
    ],
  },
  division: {
    label: "Division",
    fields: [
      { key: "divisionName", label: "Division name", required: true },
      { key: "departmentName", label: "Department name" },
      { key: "divisionCode", label: "Division code" },
    ],
  },
  manager: {
    label: "Manager",
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
    ],
  },
  teamlead: {
    label: "Team lead",
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "email", label: "Email", type: "email", required: true },
    ],
  },
};

const types = Object.keys(forms) as DataKey[];
const createMutations: Record<DataKey, string> = {
  user: `
    mutation CreateUser($input: CreateUserInput!) {
      createUser(input: $input) { _id }
    }
  `,
  division: `
    mutation CreateDivision($input: CreateDivisionInput!) {
      createDivision(input: $input) { _id }
    }
  `,
  manager: `
    mutation CreateManager($input: CreateManagerInput!) {
      createManager(input: $input) { _id }
    }
  `,
  teamlead: `
    mutation CreateTeamLead($input: CreateTeamManagerInput!) {
      createTeamLead(input: $input) { _id }
    }
  `,
};
export default function Created() {
  const [selectedType, setSelectedType] = useState<DataKey | null>(null);
  const [drafts, setDrafts] = useState<Record<DataKey, DataValue>>({
    user: {},
    division: {},
    manager: {},
    teamlead: {},
  });
  const [preview, setPreview] = useState<{
    type: DataKey;
    data: DataValue;
  } | null>(null);
  const selectedForm = selectedType === null ? null : forms[selectedType];
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedData, setSavedData] = useState<Record<string, unknown> | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const onSelect = (type: DataKey) => {
    if (type === selectedType) return;
    setSelectedType(type);
    setPreview(null);
    setSavedData(null);
    setErrorMessage(null);
  };

  const onChange = (key: string, value: string) => {
    if (selectedType === null) return;
    setDrafts((prev) => ({
      ...prev,
      [selectedType]: { ...prev[selectedType], [key]: value },
    }));
    setPreview(null);
    setSavedData(null);
    setErrorMessage(null);
  };

  const onDone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedType === null || saving) return;

    const values: DataValue = {};
    for (const field of forms[selectedType].fields) {
      const value = (drafts[selectedType][field.key] ?? "").trim();
      // Keep date input values in ISO format; convert only the preview payload.
      if (field.type === "date" && value) {
        const [year, month, day] = value.split("-");
        values[field.key] = `${Number(month)}/${Number(day)}/${year}`;
      } else {
        values[field.key] = value;
      }
    }
    setSavedData(null);
    setErrorMessage(null);
    setPreview({ type: selectedType, data: values });
  };

  const approve = async () => {
    if (!preview || saving || savedData) return;

    const { type, data } = preview;
    setSaving(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: createMutations[type],
          variables: { input: data },
        }),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || result?.errors?.length || !result?.data) {
        console.log(result);
        setErrorMessage(
          result?.errors?.[0]?.message ||
            `Не удалось сохранить запись (HTTP ${response.status}).`
        );
        return;
      }

      setSavedData(result.data);
    } catch {
      setErrorMessage("Не удалось отправить запрос на сохранение.");
    } finally {
      setSaving(false);
    }
  };

  const onClearValid = () => {
    setErrorMessage(null);
  };

  return (
    <div className="created-page">
      <header className="created-header">
        <a href="/">GraphQL Lab</a>
        <a href="/users">Users</a>
      </header>
      <main className="created-main">
        <h1>{selectedForm ? `${selectedForm.label} data` : "Create record"}</h1>
        <div className="created-layout">
          <nav className="created-types" aria-label="Record type">
            {types.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={selectedType === type}
                disabled={saving}
                onClick={() => onSelect(type)}
              >
                {forms[type].label}
              </button>
            ))}
          </nav>
          <form className="created-form" onSubmit={onDone}>
            <div className="created-fields">
              {selectedType !== null &&
                selectedForm?.fields.map((field) => {
                  const id = `create-${selectedType}-${field.key}`;
                  return (
                    <div className="created-field" key={id}>
                      <label htmlFor={id}>
                        {field.label}
                        {field.required && <span aria-hidden="true"> *</span>}
                      </label>
                      <input
                        id={id}
                        name={field.key}
                        type={field.type ?? "text"}
                        required={field.required}
                        disabled={saving}
                        pattern={
                          field.required && !field.type ? ".*\\S.*" : undefined
                        }
                        value={drafts[selectedType][field.key] ?? ""}
                        onChange={(event) =>
                          onChange(field.key, event.target.value)
                        }
                      />
                    </div>
                  );
                })}
            </div>
            {selectedType && (
              <div className="created-actions">
                <button type="submit" disabled={saving}>
                  Done
                </button>
              </div>
            )}
          </form>
        </div>
        {preview && (
          <section
            className="created-preview"
            aria-labelledby="preview-heading"
          >
            <h2 id="preview-heading">Preview</h2>
            <pre tabIndex={0}>{JSON.stringify(preview, null, 2)}</pre>
            <div className="created-actions">
              <button
                type="button"
                disabled={saving || savedData !== null}
                onClick={approve}
              >
                {saving ? "Сохранение…" : "Approve"}
              </button>
            </div>
          </section>
        )}
        {savedData && (
          <section className="created-preview" aria-labelledby="saved-heading">
            <h2 id="saved-heading" role="status">
              Запись сохранена
            </h2>
            <pre tabIndex={0}>{JSON.stringify(savedData, null, 2)}</pre>
          </section>
        )}
        {errorMessage && (
          <div id="created-error-block">
            <p id="created-error-text">{errorMessage}</p>
            <div onClick={onClearValid} id="created-error-close">
              x
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

createRoot(mountPoint()).render(<Created />);
