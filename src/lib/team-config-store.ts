import "server-only";

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { sanitizeTeamConfig, type TeamConfig, DEFAULT_TEAM_CONFIG } from "./team-config";

/**
 * Lưu thành file JSON trên server đang chạy tool (`npm start`), cả team đọc
 * chung. Không commit vào repo: đổi qua trang Cấu hình team là có hiệu lực ngay.
 */
function configPath(): string {
  return process.env.TEAM_CONFIG_PATH || path.join(process.cwd(), "data", "team-config.json");
}

export async function readTeamConfig(): Promise<TeamConfig> {
  try {
    return sanitizeTeamConfig(JSON.parse(await readFile(configPath(), "utf8")));
  } catch {
    // Chưa ai lưu (file chưa có) hoặc file hỏng: dùng mặc định của tool.
    return DEFAULT_TEAM_CONFIG;
  }
}

export class ConfigConflictError extends Error {
  constructor() {
    super("Cấu hình vừa được người khác lưu. Tải lại trang để lấy bản mới rồi sửa tiếp.");
    this.name = "ConfigConflictError";
  }
}

// Ghi tuần tự trong cùng process để 2 lần lưu sát nhau không đè lên nhau.
let writeQueue: Promise<unknown> = Promise.resolve();

/**
 * @param baseUpdatedAt `updatedAt` của bản client đang sửa. Khác bản trên server
 * nghĩa là có người lưu trước đó, từ chối để không ghi đè mất thay đổi của họ.
 */
export function writeTeamConfig(
  input: unknown,
  baseUpdatedAt: string | null,
  updatedBy: string,
): Promise<TeamConfig> {
  const task = writeQueue.then(async () => {
    const current = await readTeamConfig();
    if (current.updatedAt !== baseUpdatedAt) throw new ConfigConflictError();

    const next: TeamConfig = {
      ...sanitizeTeamConfig(input),
      updatedAt: new Date().toISOString(),
      updatedBy,
    };
    const file = configPath();
    await mkdir(path.dirname(file), { recursive: true });
    // Ghi ra file tạm rồi đổi tên để không bao giờ để lại file ghi dở.
    const temp = `${file}.${process.pid}.tmp`;
    await writeFile(temp, `${JSON.stringify(next, null, 2)}\n`, "utf8");
    await rename(temp, file);
    return next;
  });
  writeQueue = task.catch(() => undefined);
  return task;
}
