"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { authHeaders, DEFAULT_SETTINGS, loadSettings, type Settings } from "@/lib/settings";
import {
  FIELD_INFO,
  FIELD_KEYS,
  matchesAny,
  normalizeName,
  resolveProjectConfig,
  sanitizeTeamConfig,
  type FieldKey,
  type ProjectConfig,
  type TeamConfig,
} from "@/lib/team-config";
import { useTeamConfig } from "@/lib/use-team-config";

type Project = { id: number; projectKey: string; name: string };
type ProjectMeta = { customFields: string[]; issueTypes: string[] };

const inputClass =
  "h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-slate-500 focus:outline-none";

function emptyProjectConfig(projectKey: string): ProjectConfig {
  return { projectKey, fields: {}, groupTaskTypes: null, excludedTypes: null };
}

export function TeamConfigView() {
  const { config, setConfig, loaded, error: loadError } = useTeamConfig();
  const [draft, setDraft] = useState<TeamConfig>(config);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<number | null>(null);
  const [meta, setMeta] = useState<ProjectMeta | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  useEffect(() => {
    setSettings(loadSettings());
  }, []);

  // Không chặn khi trình duyệt chưa có API key: server có thể có key mặc định trong .env.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/backlog/projects", { headers: authHeaders(settings) });
        const body = await response.json();
        if (!response.ok) throw new Error(body?.error ?? `Lỗi ${response.status}`);
        if (!cancelled) setProjects(body as Project[]);
      } catch (caught) {
        if (!cancelled) {
          setMetaError(caught instanceof Error ? caught.message : "Không tải được danh sách project");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [settings]);

  useEffect(() => {
    if (projectId === null) return;
    let cancelled = false;
    setMeta(null);
    setMetaError(null);
    (async () => {
      try {
        const response = await fetch(`/api/backlog/project-meta?projectId=${projectId}`, {
          headers: authHeaders(settings),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body?.error ?? `Lỗi ${response.status}`);
        if (!cancelled) setMeta(body as ProjectMeta);
      } catch (caught) {
        if (!cancelled) {
          setMetaError(caught instanceof Error ? caught.message : "Không đọc được field của project");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, settings]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(config), [draft, config]);
  const project = projects.find((item) => item.id === projectId) ?? null;
  const projectConfig = projectId !== null ? draft.projects[String(projectId)] : undefined;

  function updateProject(update: (current: ProjectConfig) => ProjectConfig | null) {
    if (projectId === null || !project) return;
    setDraft((current) => {
      const key = String(projectId);
      const next = update(current.projects[key] ?? emptyProjectConfig(project.projectKey));
      const projectsNext = { ...current.projects };
      if (next) projectsNext[key] = next;
      else delete projectsNext[key];
      return { ...current, projects: projectsNext };
    });
  }

  async function save() {
    setSaving(true);
    setSaveError(null);
    setSavedMessage(null);
    try {
      const headers = new Headers(authHeaders(settings));
      headers.set("content-type", "application/json");
      const response = await fetch("/api/team-config", {
        method: "PUT",
        headers,
        body: JSON.stringify({ config: draft, baseUpdatedAt: config.updatedAt }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error ?? `Lỗi ${response.status}`);
      setConfig(sanitizeTeamConfig(body));
      setSavedMessage("Đã lưu. Cả team sẽ dùng cấu hình này từ lần tải trang tiếp theo.");
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "Lưu thất bại");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Cấu hình team</h1>
          <p className="text-sm text-slate-500">
            Dùng chung cho cả team: tên custom field và loại issue của từng project.{" "}
            {config.updatedAt
              ? `Lưu lần cuối bởi ${config.updatedBy ?? "?"} lúc ${new Date(config.updatedAt).toLocaleString("vi-VN")}.`
              : "Chưa ai lưu — đang dùng mặc định của tool."}
          </p>
        </div>
        <Link
          href="/pm"
          className="flex h-9 items-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          ← Màn PM
        </Link>
      </header>

      {loadError && <ErrorNotice>{loadError}</ErrorNotice>}

      <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-sm font-semibold text-slate-800">Mặc định cho mọi project</h2>
        <p className="text-xs text-slate-500">
          Project nào không cấu hình riêng thì dùng các tên này. So khớp không phân biệt hoa
          thường, dấu cách và dấu gạch ngang.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-xl text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-48 py-2 pr-3 font-medium">Thông tin</th>
                <th className="w-64 py-2 pr-3 font-medium">Dùng cho</th>
                <th className="py-2 font-medium">Tên field trên Backlog</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {FIELD_KEYS.map((key) => (
                <tr key={key}>
                  <td className="py-1.5 pr-3 text-slate-700">{FIELD_INFO[key].label}</td>
                  <td className="py-1.5 pr-3 text-xs text-slate-500">{FIELD_INFO[key].usedFor}</td>
                  <td className="py-1.5">
                    <input
                      value={draft.defaults.fields[key]}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          defaults: {
                            ...current.defaults,
                            fields: { ...current.defaults.fields, [key]: event.target.value },
                          },
                        }))
                      }
                      className={inputClass}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ListInput
            label="Loại issue là G-Task"
            hint="Ngăn cách bằng dấu phẩy. Để trống thì dùng GTask."
            value={draft.defaults.groupTaskTypes}
            onChange={(groupTaskTypes) =>
              setDraft((current) => ({
                ...current,
                defaults: { ...current.defaults, groupTaskTypes },
              }))
            }
          />
          <ListInput
            label="Loại issue không đánh giá như subtask"
            hint="Bug, Feedback… — không tính vào subtask bắt buộc và tuân thủ dữ liệu."
            value={draft.defaults.excludedTypes}
            onChange={(excludedTypes) =>
              setDraft((current) => ({
                ...current,
                defaults: { ...current.defaults, excludedTypes },
              }))
            }
          />
        </div>
      </section>

      <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-sm font-semibold text-slate-800">Cấu hình riêng theo project</h2>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={projectId ?? ""}
            onChange={(event) =>
              setProjectId(event.target.value ? Number(event.target.value) : null)
            }
            className={`${inputClass} max-w-md`}
          >
            <option value="">Chọn project…</option>
            {projects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.projectKey} — {item.name}
                {draft.projects[String(item.id)] ? " (có cấu hình riêng)" : ""}
              </option>
            ))}
          </select>
          {projectConfig && (
            <button
              type="button"
              onClick={() => updateProject(() => null)}
              className="h-9 rounded-md border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Xoá cấu hình riêng, dùng mặc định
            </button>
          )}
        </div>
        {metaError && <ErrorNotice>{metaError}</ErrorNotice>}
        {projectId !== null && !meta && !metaError && (
          <p className="text-xs text-slate-500">Đang đọc field của project…</p>
        )}
        {projectId !== null && meta && (
          <ProjectEditor
            meta={meta}
            projectConfig={projectConfig}
            resolved={resolveProjectConfig(draft, projectId)}
            defaults={draft.defaults}
            onFieldChange={(key, name) =>
              updateProject((current) => {
                const fields = { ...current.fields };
                if (name) fields[key] = name;
                else delete fields[key];
                return { ...current, fields };
              })
            }
            onTypesChange={(kind, types) =>
              updateProject((current) => ({ ...current, [kind]: types }))
            }
          />
        )}
      </section>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <button
          type="button"
          onClick={save}
          disabled={!loaded || saving || !dirty}
          className="h-9 rounded-md bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? "Đang lưu…" : "Lưu cho cả team"}
        </button>
        {dirty && (
          <button
            type="button"
            onClick={() => setDraft(config)}
            className="h-9 rounded-md border border-slate-300 px-4 text-sm text-slate-700 hover:bg-slate-50"
          >
            Huỷ thay đổi
          </button>
        )}
        {dirty && <span className="text-xs text-amber-800">Có thay đổi chưa lưu.</span>}
        {saveError && <span className="text-sm text-rose-700">{saveError}</span>}
        {savedMessage && !dirty && (
          <span className="text-sm text-emerald-700">{savedMessage}</span>
        )}
      </div>
    </div>
  );
}

function ProjectEditor({
  meta,
  projectConfig,
  resolved,
  defaults,
  onFieldChange,
  onTypesChange,
}: {
  meta: ProjectMeta;
  projectConfig: ProjectConfig | undefined;
  resolved: ReturnType<typeof resolveProjectConfig>;
  defaults: TeamConfig["defaults"];
  onFieldChange: (key: FieldKey, name: string) => void;
  onTypesChange: (kind: "groupTaskTypes" | "excludedTypes", types: string[] | null) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-xl text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-48 py-2 pr-3 font-medium">Thông tin</th>
              <th className="py-2 pr-3 font-medium">Field trên project</th>
              <th className="w-56 py-2 font-medium">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {FIELD_KEYS.map((key) => {
              const override = projectConfig?.fields[key] ?? "";
              const name = resolved.fields[key];
              const exists = meta.customFields.some(
                (field) => normalizeName(field) === normalizeName(name),
              );
              return (
                <tr key={key}>
                  <td className="py-1.5 pr-3 text-slate-700">{FIELD_INFO[key].label}</td>
                  <td className="py-1.5 pr-3">
                    <select
                      value={override}
                      onChange={(event) => onFieldChange(key, event.target.value)}
                      className={inputClass}
                    >
                      <option value="">Dùng mặc định ({defaults.fields[key]})</option>
                      {meta.customFields.map((field) => (
                        <option key={field} value={field}>
                          {field}
                        </option>
                      ))}
                      {override && !meta.customFields.includes(override) && (
                        <option value={override}>{override} (không còn trên project)</option>
                      )}
                    </select>
                  </td>
                  <td className="py-1.5 text-xs">
                    {exists ? (
                      <span className="text-emerald-700">Có field “{name}”</span>
                    ) : (
                      <span className="text-amber-800">
                        Project chưa có field “{name}” — bỏ qua các check dùng field này
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TypePicker
          label="Loại issue là G-Task"
          types={meta.issueTypes}
          override={projectConfig?.groupTaskTypes ?? null}
          effective={resolved.groupTaskTypes}
          onChange={(types) => onTypesChange("groupTaskTypes", types)}
        />
        <TypePicker
          label="Loại issue không đánh giá như subtask"
          types={meta.issueTypes}
          override={projectConfig?.excludedTypes ?? null}
          effective={resolved.excludedTypes}
          onChange={(types) => onTypesChange("excludedTypes", types)}
        />
      </div>
    </div>
  );
}

function TypePicker({
  label,
  types,
  override,
  effective,
  onChange,
}: {
  label: string;
  types: string[];
  /** null = đang dùng mặc định. */
  override: string[] | null;
  effective: string[];
  onChange: (types: string[] | null) => void;
}) {
  const useDefault = override === null;
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <p className="mb-2 text-xs font-medium text-slate-700">{label}</p>
      <label className="mb-2 flex items-center gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          checked={useDefault}
          onChange={(event) =>
            onChange(
              event.target.checked
                ? null
                : types.filter((type) => matchesAny(type, effective)),
            )
          }
        />
        Dùng mặc định
      </label>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {types.map((type) => {
          const checked = matchesAny(type, effective);
          return (
            <label
              key={type}
              className={`flex items-center gap-1.5 text-sm ${useDefault ? "text-slate-400" : "text-slate-700"}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={useDefault}
                onChange={() =>
                  onChange(
                    checked
                      ? (override ?? []).filter((item) => !matchesAny(item, [type]))
                      : [...(override ?? []), type],
                  )
                }
              />
              {type}
            </label>
          );
        })}
      </div>
    </div>
  );
}

/** Ô nhập danh sách ngăn cách bằng dấu phẩy, chỉ tách khi rời ô để gõ dấu phẩy không bị mất. */
function ListInput({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [text, setText] = useState(value.join(", "));

  useEffect(() => {
    setText(value.join(", "));
  }, [value]);

  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={() =>
          onChange(
            text
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          )
        }
        className={inputClass}
      />
      <span className="mt-1 block text-xs text-slate-500">{hint}</span>
    </label>
  );
}

function ErrorNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200">
      {children}
    </p>
  );
}
