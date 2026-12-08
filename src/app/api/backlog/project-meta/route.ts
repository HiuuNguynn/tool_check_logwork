import { NextResponse } from "next/server";

import { errorResponse } from "@/lib/api-route";
import { credentialsFromRequest, fetchProjectMeta } from "@/lib/backlog";

export const dynamic = "force-dynamic";

/** Tên custom field và loại issue thật của 1 project, để trang Cấu hình team cho chọn. */
export async function GET(request: Request) {
  try {
    const creds = credentialsFromRequest(request);
    const projectId = Number(new URL(request.url).searchParams.get("projectId"));
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return NextResponse.json({ error: "Thiếu projectId hợp lệ." }, { status: 400 });
    }
    return NextResponse.json(await fetchProjectMeta(creds, projectId));
  } catch (error) {
    return errorResponse(error);
  }
}
