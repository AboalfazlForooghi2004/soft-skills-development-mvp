export function isDemoEnabled(): boolean {
  return process.env.NODE_ENV === "development" && process.env.ROOYESH_DEMO_MODE === "true";
}
export function demoUnavailable(): Response {
  return Response.json({ error: "نسخه نمایشی غیرفعال است." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
