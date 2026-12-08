/**
 * Cấu hình dùng chung cả team: tên custom field và loại issue của từng project.
 * Mỗi project Backlog đặt tên field một kiểu (VD `Point` / `Story Point`,
 * `Bug Severity` / `Severity`), nên có giá trị mặc định cho cả team rồi project
 * nào khác thì ghi đè riêng. File này chỉ chứa kiểu dữ liệu và hàm thuần, dùng
 * được cả client lẫn server; phần đọc/ghi file nằm ở `team-config-store.ts`.
 */

export const FIELD_KEYS = [
  "usp",
  "actualEndDate",
  "reEstimateHours",
  "reschedule",
  "rescheduleReason",
  "rescheduleEvidence",
  "madeBy",
  "bugSeverity",
  "bugSource",
  "feedbackLevel",
] as const;

export type FieldKey = (typeof FIELD_KEYS)[number];

export type FieldNames = Record<FieldKey, string>;

export const FIELD_INFO: Record<FieldKey, { label: string; usedFor: string }> = {
  usp: { label: "USP / Point", usedFor: "Năng suất, mật độ lỗi (chưa dùng)" },
  actualEndDate: { label: "Actual End-date", usedFor: "Rule ngày, Tuân thủ dữ liệu" },
  reEstimateHours: { label: "Re-estimate hours", usedFor: "Rule giờ" },
  reschedule: { label: "Reschedule", usedFor: "Quy trình dời hạn" },
  rescheduleReason: { label: "Reschedule Reason", usedFor: "Quy trình dời hạn" },
  rescheduleEvidence: { label: "Reschedule Evidence", usedFor: "Quy trình dời hạn" },
  madeBy: { label: "Made by", usedFor: "Bug tồn đọng, mật độ lỗi (chưa dùng)" },
  bugSeverity: { label: "Mức độ bug", usedFor: "Trọng số lỗi (chưa dùng)" },
  bugSource: { label: "Nguồn phát hiện bug", usedFor: "Lỗi lọt ra khách (chưa dùng)" },
  feedbackLevel: { label: "Mức độ feedback", usedFor: "Điểm feedback (chưa dùng)" },
};

export type ProjectConfig = {
  /** Chỉ để hiển thị; key thật của `TeamConfig.projects` là id project. */
  projectKey: string;
  /** Field nào để trống hoặc không có thì dùng tên mặc định. */
  fields: Partial<FieldNames>;
  /** null = dùng mặc định. */
  groupTaskTypes: string[] | null;
  excludedTypes: string[] | null;
};

export type TeamConfig = {
  defaults: {
    fields: FieldNames;
    /** Loại issue là G-Task (ticket gộp). */
    groupTaskTypes: string[];
    /** Loại issue không đánh giá như subtask: Bug, Feedback… */
    excludedTypes: string[];
  };
  /** key: id project dạng chuỗi (JSON không có key số). */
  projects: Record<string, ProjectConfig>;
  /** ISO, null = chưa ai lưu (đang dùng mặc định của tool). */
  updatedAt: string | null;
  updatedBy: string | null;
};

export type ResolvedConfig = {
  fields: FieldNames;
  groupTaskTypes: string[];
  excludedTypes: string[];
};

/** Mặc định theo Guideline đo Performance V0.8 và tên field đang dùng ở các project. */
export const DEFAULT_TEAM_CONFIG: TeamConfig = {
  defaults: {
    fields: {
      usp: "Point",
      actualEndDate: "Actual End-date",
      reEstimateHours: "Re-estimate hours",
      reschedule: "Reschedule",
      rescheduleReason: "Reschedule Reason",
      rescheduleEvidence: "Reschedule Evidence",
      madeBy: "Made by",
      bugSeverity: "Bug Severity",
      bugSource: "Nguồn phát hiện",
      feedbackLevel: "Feedback Level",
    },
    groupTaskTypes: ["GTask"],
    excludedTypes: ["Bug", "GBug", "Feedback", "UAT Feedback"],
  },
  projects: {},
  updatedAt: null,
  updatedBy: null,
};

/** "Re-estimate hours" / "re_estimate hours" / "G-Task" -> so khớp không phân biệt cách viết. */
export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[\s_\-–—/.()]+/g, "");
}

export function matchesAny(name: string | undefined, candidates: string[]): boolean {
  const target = normalizeName(name ?? "");
  return !!target && candidates.some((candidate) => normalizeName(candidate) === target);
}

export function resolveProjectConfig(config: TeamConfig, projectId: number): ResolvedConfig {
  const project = config.projects[String(projectId)];
  const fields = { ...config.defaults.fields };
  for (const key of FIELD_KEYS) {
    const name = project?.fields[key]?.trim();
    if (name) fields[key] = name;
  }
  return {
    fields,
    groupTaskTypes: project?.groupTaskTypes ?? config.defaults.groupTaskTypes,
    excludedTypes: project?.excludedTypes ?? config.defaults.excludedTypes,
  };
}

function cleanName(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

function cleanList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(cleanName).filter(Boolean))].slice(0, 50);
}

/**
 * Chuẩn hoá dữ liệu đọc từ file hoặc client gửi lên: bỏ key lạ, cắt chuỗi dài,
 * thiếu gì thì lấy mặc định. Không throw — dữ liệu hỏng thì về mặc định.
 */
export function sanitizeTeamConfig(input: unknown): TeamConfig {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const rawDefaults = (raw.defaults && typeof raw.defaults === "object"
    ? raw.defaults
    : {}) as Record<string, unknown>;
  const rawFields = (rawDefaults.fields && typeof rawDefaults.fields === "object"
    ? rawDefaults.fields
    : {}) as Record<string, unknown>;

  const fields = { ...DEFAULT_TEAM_CONFIG.defaults.fields };
  for (const key of FIELD_KEYS) {
    const name = cleanName(rawFields[key]);
    if (name) fields[key] = name;
  }
  const groupTaskTypes = cleanList(rawDefaults.groupTaskTypes);
  const excludedTypes = Array.isArray(rawDefaults.excludedTypes)
    ? cleanList(rawDefaults.excludedTypes)
    : DEFAULT_TEAM_CONFIG.defaults.excludedTypes;

  const projects: Record<string, ProjectConfig> = {};
  const rawProjects = (raw.projects && typeof raw.projects === "object"
    ? raw.projects
    : {}) as Record<string, unknown>;
  for (const [id, value] of Object.entries(rawProjects)) {
    if (!/^\d+$/.test(id) || !value || typeof value !== "object") continue;
    const project = value as Record<string, unknown>;
    const projectFields: Partial<FieldNames> = {};
    const rawProjectFields = (project.fields && typeof project.fields === "object"
      ? project.fields
      : {}) as Record<string, unknown>;
    for (const key of FIELD_KEYS) {
      const name = cleanName(rawProjectFields[key]);
      if (name) projectFields[key] = name;
    }
    projects[id] = {
      projectKey: cleanName(project.projectKey),
      fields: projectFields,
      groupTaskTypes: Array.isArray(project.groupTaskTypes)
        ? cleanList(project.groupTaskTypes)
        : null,
      excludedTypes: Array.isArray(project.excludedTypes)
        ? cleanList(project.excludedTypes)
        : null,
    };
  }

  return {
    defaults: {
      fields,
      // Không có loại G-Task nào thì tool không tìm được G-Task, nên rỗng = mặc định.
      groupTaskTypes: groupTaskTypes.length
        ? groupTaskTypes
        : DEFAULT_TEAM_CONFIG.defaults.groupTaskTypes,
      excludedTypes,
    },
    projects,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
    updatedBy: typeof raw.updatedBy === "string" ? raw.updatedBy : null,
  };
}
