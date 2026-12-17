/** Reads the settings files the way Next.js does: what is already set always wins. */
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {}
}
