import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { and, eq, gt, lte } from "drizzle-orm";
import { db } from "@/db";
import { demoSessions } from "@/db/schema";
import { ensureSeeded } from "@/lib/db-seed";
import { isDemoEnabled } from "@/lib/demo-policy";

const COOKIE = "rooyesh_demo_session";
const MAX_AGE = 60 * 60 * 12;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
function validToken(token: string | undefined): token is string {
  return typeof token === "string" && /^[a-f0-9]{64}$/.test(token);
}
export function privateJson(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "no-store" } });
}
export function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    return url.host === host && (url.protocol === "http:" || url.protocol === "https:") &&
      url.protocol === request.nextUrl.protocol && url.origin === origin;
  } catch { return false; }
}
export async function currentDemoUser(): Promise<number | null> {
  if (!isDemoEnabled()) return null;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!validToken(token)) return null;
  await ensureSeeded();
  const [session] = await db.select({userId: demoSessions.userId}).from(demoSessions)
    .where(and(eq(demoSessions.tokenHash, hash(token)), gt(demoSessions.expiresAt, new Date())));
  return session?.userId ?? null;
}
export async function revokeDemoSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (validToken(token)) {
    await ensureSeeded();
    await db.delete(demoSessions).where(eq(demoSessions.tokenHash, hash(token)));
  }
}
export async function startDemoSession(userId: number, response: NextResponse, request: NextRequest) {
  await ensureSeeded();
  await revokeDemoSession();
  const token = randomBytes(32).toString("hex");
  await db.delete(demoSessions).where(lte(demoSessions.expiresAt, new Date()));
  await db.insert(demoSessions).values({ tokenHash: hash(token), userId, expiresAt: new Date(Date.now() + MAX_AGE * 1000) });
  response.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "strict", secure: request.nextUrl.protocol === "https:", path: "/", maxAge: MAX_AGE });
  return response;
}
export function clearDemoCookie(response: NextResponse, request: NextRequest) {
  response.cookies.set(COOKIE, "", { httpOnly: true, sameSite: "strict", secure: request.nextUrl.protocol === "https:", path: "/", maxAge: 0 });
  return response;
}
