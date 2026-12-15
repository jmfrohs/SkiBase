const baseUrl = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3001";

async function check(pathname, expectedStatus) {
  const response = await fetch(`${baseUrl}${pathname}`);
  if (!response.ok && response.status !== expectedStatus) {
    throw new Error(`${pathname}: HTTP ${response.status}`);
  }
  console.log(`PASS ${pathname}: HTTP ${response.status}`);
  return response;
}

(async () => {
  await check("/api/health", 200);
  await check("/api/auth/config", 200);
  await check("/login.html", 200);
  await check("/settings.html", 200);
  await check("/profile.html", 200);
  console.log("Lokaler HTTP-Smoke-Test erfolgreich.");
})().catch((error) => {
  console.error(`Lokaler HTTP-Smoke-Test fehlgeschlagen: ${error.message}`);
  process.exitCode = 1;
});
