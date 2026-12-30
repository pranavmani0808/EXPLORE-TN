#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const csvPath = process.argv[2] || "backups/phase-b-2026-12-26/clerk_users.csv";
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;

if (!url || !secret) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY before running.");
  process.exit(1);
}

const raw = fs.readFileSync(path.resolve(csvPath), "utf8").trim().split(/\r?\n/);
const header = raw[0].split(",");
const emailIdx = header.indexOf("email");
const nameIdx = header.indexOf("name");
const idIdx = header.indexOf("id");

const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
const { data: listed, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (listErr) throw listErr;
const byEmail = new Map((listed.users || []).map((u) => [String(u.email || "").toLowerCase(), u]));

for (const line of raw.slice(1)) {
  if (!line.trim()) continue;
  const cols = line.split(",");
  const email = (cols[emailIdx] || "").trim().toLowerCase();
  const name = (cols[nameIdx] || "").trim();
  const oldId = (cols[idIdx] || "").trim();
  if (!email) continue;
  const existing = byEmail.get(email);
  if (existing) {
    console.log(`EXISTS: ${email} -> ${existing.id} (legacy ${oldId})`);
    continue;
  }
  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: name ? { full_name: name, name } : undefined,
  });
  if (error) {
    console.error(`FAILED: ${email}: ${error.message}`);
    process.exitCode = 1;
  } else {
    console.log(`CREATED: ${email} -> ${data.user.id} (legacy ${oldId})`);
  }
}
