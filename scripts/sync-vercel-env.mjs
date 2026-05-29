import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

const targetUrl = process.env.VERCEL_AUTH_URL ?? "https://etika-flow-ai.vercel.app";
const requiredKeys = ["DATABASE_URL", "AUTH_SECRET", "AUTH_URL"];
const optionalKeys = [
  "OPENAI_API_KEY",
  "OPENAI_MODEL",
  "TWILIO_ACCOUNT_SID",
  "TWILIO_AUTH_TOKEN",
  "TWILIO_WHATSAPP_FROM",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_STORAGE_BUCKET",
  "UPLOADTHING_TOKEN",
];

function parseEnv(contents) {
  const env = new Map();

  for (const rawLine of contents.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;

    const key = line.slice(0, line.indexOf("=")).trim();
    let value = line.slice(line.indexOf("=") + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    env.set(key, value);
  }

  return env;
}

function addEnv(name, value) {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["vercel", "env", "add", name, "production"], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      output += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve(output);
      } else {
        reject(new Error(output || `vercel env add ${name} failed with ${code}`));
      }
    });

    child.stdin.write(`${value}\n`);
    child.stdin.end();
  });
}

const env = parseEnv(await readFile(".env", "utf8"));
env.set("AUTH_URL", targetUrl);

for (const key of requiredKeys) {
  if (!env.get(key)) {
    throw new Error(`Missing required ${key} in .env`);
  }
}

const keysToSync = [...requiredKeys, ...optionalKeys].filter((key) => Boolean(env.get(key)));

for (const key of keysToSync) {
  process.stdout.write(`Adding ${key}... `);
  await addEnv(key, env.get(key));
  process.stdout.write("done\n");
}

console.log(`Synced ${keysToSync.length} production environment variables.`);
