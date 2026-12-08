"use client";

import { useCallback, useEffect, useState } from "react";

import { DEFAULT_TEAM_CONFIG, sanitizeTeamConfig, type TeamConfig } from "./team-config";

/**
 * Cấu hình chung của team (tên field, loại issue theo project). Chưa tải xong
 * hoặc lỗi thì dùng mặc định để các màn vẫn chạy được.
 */
export function useTeamConfig() {
  const [config, setConfig] = useState<TeamConfig>(DEFAULT_TEAM_CONFIG);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/team-config", { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error ?? `Lỗi ${response.status}`);
      setConfig(sanitizeTeamConfig(body));
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không tải được cấu hình team");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { config, setConfig, loaded, error, reload };
}
