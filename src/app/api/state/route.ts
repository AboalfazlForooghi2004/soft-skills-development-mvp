import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import { NextRequest, NextResponse } from "next/server";
import { getFullPlatformState } from "@/lib/db-seed";

export async function GET(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  try {
    const userIdParam = request.nextUrl.searchParams.get("userId");
    const userId = userIdParam ? Number(userIdParam) : undefined;
    const state = await getFullPlatformState(userId);
    return NextResponse.json(state);
  } catch (error) {
    console.error("Error fetching state:", error);
    return NextResponse.json(
      { error: "خطا در دریافت اطلاعات از سرور" },
      { status: 500 }
    );
  }
}
