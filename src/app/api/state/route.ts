import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import { NextRequest } from "next/server";
import { getFullPlatformState } from "@/lib/db-seed";
import { currentDemoUser, privateJson } from "@/lib/demo-session";
export async function GET(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  try {
    const userId = await currentDemoUser();
    if (!userId) return privateJson({error: "ابتدا وارد شوید"}, 401);
    const supplied = request.nextUrl.searchParams.get("userId");
    if (supplied !== null && supplied !== String(userId)) return privateJson({error: "دسترسی غیرمجاز"}, 403);
    return privateJson(await getFullPlatformState(userId));
  } catch { return privateJson({error: "خطا در دریافت اطلاعات"}, 500); }
}
