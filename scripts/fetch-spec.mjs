// Downloads Stripe's public OpenAPI spec so build-time code can parse it.
// Skips the download if the file already exists; pass --force to refetch.
import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";

const SPEC_URL =
  "https://raw.githubusercontent.com/stripe/openapi/master/openapi/spec3.json";
const OUT_PATH = path.join(process.cwd(), "data", "spec.json");
const force = process.argv.includes("--force");

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!force && (await exists(OUT_PATH))) {
    console.log(`[fetch-spec] ${OUT_PATH} already exists, skipping download.`);
    return;
  }

  console.log(`[fetch-spec] downloading ${SPEC_URL}`);
  const res = await fetch(SPEC_URL);
  if (!res.ok) {
    throw new Error(`[fetch-spec] failed to download spec: ${res.status} ${res.statusText}`);
  }
  const body = await res.text();

  await mkdir(path.dirname(OUT_PATH), { recursive: true });
  await writeFile(OUT_PATH, body);
  console.log(`[fetch-spec] wrote ${OUT_PATH} (${(body.length / 1024 / 1024).toFixed(1)} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
