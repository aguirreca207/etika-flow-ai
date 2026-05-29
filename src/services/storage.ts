import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

type StoredFile = {
  provider: "supabase" | "local";
  status: "uploaded" | "local-fallback";
  url: string;
  path: string;
};

function safeFileName(name: string) {
  const extension = path.extname(name);
  const base = path.basename(name, extension).replace(/[^a-zA-Z0-9-_]/g, "-").slice(0, 64);
  return `${base || "document"}-${randomUUID()}${extension}`;
}

function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_STORAGE_BUCKET);
}

async function uploadToLocal(file: File, storedName: string): Promise<StoredFile> {
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });

  const storedPath = path.join(uploadDir, storedName);
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(storedPath, bytes);

  return {
    provider: "local",
    status: "local-fallback",
    url: `/uploads/${storedName}`,
    path: storedPath,
  };
}

async function uploadToSupabase(file: File, storedName: string): Promise<StoredFile> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;

  if (!supabaseUrl || !serviceRoleKey || !bucket) {
    throw new Error("Supabase storage is not configured.");
  }

  const objectPath = `documents/${storedName}`;
  const uploadUrl = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${bucket}/${objectPath}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": file.type || "application/octet-stream",
      "x-upsert": "true",
    },
    body: bytes,
  });

  if (!response.ok) {
    throw new Error(`Supabase upload failed with ${response.status}.`);
  }

  return {
    provider: "supabase",
    status: "uploaded",
    url: `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${objectPath}`,
    path: objectPath,
  };
}

export async function storeDocumentFile(file: File): Promise<StoredFile> {
  const storedName = safeFileName(file.name);

  if (isSupabaseConfigured()) {
    try {
      return await uploadToSupabase(file, storedName);
    } catch (error) {
      console.error("[storage.supabase]", error);
    }
  }

  return uploadToLocal(file, storedName);
}
