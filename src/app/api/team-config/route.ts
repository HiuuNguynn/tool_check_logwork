import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-route";
import { credentialsFromRequest, fetchMyself } from "@/lib/backlog";
import { ConfigConflictError, readTeamConfig, writeTeamConfig } from "@/lib/team-config-store";

export const dynamic = "force-dynamic";

/** Cấu hình chung không phải bí mật (chỉ là tên field), ai mở tool cũng đọc được. */
export async function GET() {
  try {
    return NextResponse.json(await readTeamConfig());
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Lưu cấu hình chung. Bắt buộc có API key Backlog hợp lệ để ghi lại ai là người
 * sửa — cấu hình ảnh hưởng kết quả của cả team.
 */
export async function PUT(request: Request) {
  try {
    const creds = credentialsFromRequest(request);
    const me = await fetchMyself(creds);
    const body = (await request.json().catch(() => null)) as {
      config?: unknown;
      baseUpdatedAt?: unknown;
    } | null;
    if (!body?.config) {
      return NextResponse.json({ error: "Thiếu nội dung cấu hình." }, { status: 400 });
    }
    const baseUpdatedAt = typeof body.baseUpdatedAt === "string" ? body.baseUpdatedAt : null;
    return NextResponse.json(await writeTeamConfig(body.config, baseUpdatedAt, me.name));
  } catch (error) {
    if (error instanceof ConfigConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return errorResponse(error);
  }
}
