#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const DEFAULT_DIR = "backups/place-illustrations";
const BUCKET = "place-illustrations";

function parseArgs(argv) {
  const args = { dir: DEFAULT_DIR, dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--dry-run") args.dryRun = true;
    else if (a === "--dir" && argv[i + 1]) args.dir = argv[++i];
  }
  return args;
}

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!fs.existsSync(file)) continue;
    for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#") || !line.includes("=")) continue;
      const idx = line.indexOf("=");
      const k = line.slice(0, idx).trim();
      const v = line
        .slice(idx + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

async function uploadFile(supabase, filePath) {
  const objectName = path.basename(filePath);
  const body = fs.readFileSync(filePath);
  const { error } = await supabase.storage.from(BUCKET).upload(objectName, body, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: true,
  });
  if (error) {
    throw new Error(`${objectName}: ${error.message}`);
  }
  return { objectName, bytes: body.length };
}

async function main() {
  loadEnv();
  const { dir, dryRun } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(dir)) {
    throw new Error(`Illustration directory not found: ${dir}`);
  }
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".webp"))
    .sort()
    .map((f) => path.join(dir, f));

  if (!files.length) {
    throw new Error(`No .webp files found in ${dir}`);
  }

  const totalBytes = files.reduce((acc, f) => acc + fs.statSync(f).size, 0);
  console.log(
    `Found ${files.length} WebP illustrations (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`,
  );

  if (dryRun) {
    console.log("Dry run enabled; no files uploaded.");
    return;
  }

  const baseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(
    /\/$/,
    "",
  );
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
  if (!baseUrl || !secretKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY");
  }

  const supabase = createClient(baseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let uploaded = 0;
  const concurrency = 6;
  for (let i = 0; i < files.length; i += concurrency) {
    const batch = files.slice(i, i + concurrency);
    await Promise.all(batch.map((file) => uploadFile(supabase, file)));
    uploaded += batch.length;
    console.log(`Uploaded ${uploaded}/${files.length}`);
  }
  console.log(`Completed upload to bucket '${BUCKET}'.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
