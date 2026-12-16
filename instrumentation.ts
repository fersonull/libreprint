// Enforces the data retention promise: on start, then hourly.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { manageData } = await import("@/features/staff/server");
  const purge = () => manageData.purgeExpired().catch((error) => console.error("Retention purge:", error));
  await purge();
  setInterval(purge, 60 * 60_000).unref();
}
