#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, "..");
const DEFAULT_OUT_DIR = join(ROOT_DIR, "output", "demo-short");
const STORYBOARD_PATH = join(DEFAULT_OUT_DIR, "storyboard.json");
const RENDER_SCRIPT_PATH = join(DEFAULT_OUT_DIR, "render", "render.sh");
const SCENE1_SCRIPT_PATH = join(DEFAULT_OUT_DIR, "render", "render-scene_01_hook.sh");

const STATIC_FILES = new Map([
  ["/", { path: join(__dirname, "index.html"), type: "text/html; charset=utf-8" }],
  ["/index.html", { path: join(__dirname, "index.html"), type: "text/html; charset=utf-8" }],
  ["/styles.css", { path: join(__dirname, "styles.css"), type: "text/css; charset=utf-8" }],
  ["/app.js", { path: join(__dirname, "app.js"), type: "text/javascript; charset=utf-8" }],
]);

const ALLOWED_ACTIONS = new Map([
  [
    "dry_run",
    {
      label: "Dry-run pipeline lengkap",
      args: [
        "dist/cli/index.js",
        "--mode",
        "mock",
        "--input",
        "config/story-example.json",
        "--preset",
        "config/presets/kisahasalmula.json",
        "--out",
        "output/demo-short",
      ],
      scriptPath: RENDER_SCRIPT_PATH,
      scriptLabel: "output/demo-short/render/render.sh",
    },
  ],
  [
    "scene1_dry_run",
    {
      label: "Uji 1 adegan pertama (dry-run)",
      args: ["scripts/test-render-first-scene.mjs"],
      scriptPath: SCENE1_SCRIPT_PATH,
      scriptLabel: "output/demo-short/render/render-scene_01_hook.sh",
    },
  ],
  [
    "scene1_synthetic_execute",
    {
      label: "Uji 1 adegan pertama (render sintetis FFmpeg)",
      args: ["scripts/test-render-first-scene.mjs", "--synthetic", "--execute"],
      scriptPath: SCENE1_SCRIPT_PATH,
      scriptLabel: "output/demo-short/render/render-scene_01_hook.sh",
    },
  ],
]);

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

async function readRequestBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 64 * 1024) {
      throw new Error("Payload terlalu besar.");
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf-8");
}

async function safeReadText(filePath) {
  try {
    return await readFile(filePath, "utf-8");
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);

  if (req.method === "GET" && STATIC_FILES.has(url.pathname)) {
    const entry = STATIC_FILES.get(url.pathname);
    try {
      const content = await readFile(entry.path);
      res.writeHead(200, { "Content-Type": entry.type });
      res.end(content);
    } catch {
      sendJson(res, 500, { error: "Gagal membaca file statis web." });
    }
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/storyboard") {
    const raw = await safeReadText(STORYBOARD_PATH);
    if (!raw) {
      sendJson(res, 404, {
        error:
          "output/demo-short/storyboard.json belum ditemukan. Klik 'Picu Render' dengan mode Dry-Run atau jalankan `npm run dry-run`.",
      });
      return;
    }
    try {
      sendJson(res, 200, {
        path: "output/demo-short/storyboard.json",
        storyboard: JSON.parse(raw),
      });
    } catch {
      sendJson(res, 500, { error: "Format output/demo-short/storyboard.json tidak valid." });
    }
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/render-script") {
    const raw = await safeReadText(RENDER_SCRIPT_PATH);
    if (!raw) {
      sendJson(res, 404, {
        error: "output/demo-short/render/render.sh belum tersedia. Jalankan Dry-Run terlebih dahulu.",
      });
      return;
    }
    sendJson(res, 200, {
      path: "output/demo-short/render/render.sh",
      content: raw,
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/render") {
    let body = {};
    try {
      const rawBody = await readRequestBody(req);
      body = rawBody ? JSON.parse(rawBody) : {};
    } catch {
      sendJson(res, 400, { ok: false, error: "Body JSON tidak valid." });
      return;
    }

    const actionKey = body.action;
    const spec = ALLOWED_ACTIONS.get(actionKey);
    if (!spec) {
      sendJson(res, 400, {
        ok: false,
        error: "Action tidak dikenal. Pilihan valid: dry_run, scene1_dry_run, scene1_synthetic_execute.",
      });
      return;
    }

    const result = spawnSync(process.execPath, spec.args, {
      cwd: ROOT_DIR,
      encoding: "utf-8",
      timeout: 120_000,
    });

    const scriptContent = await safeReadText(spec.scriptPath);
    const ok = result.status === 0 && !result.error;
    sendJson(res, ok ? 200 : 500, {
      ok,
      action: actionKey,
      message: ok ? `${spec.label} selesai.` : `${spec.label} gagal.`,
      exitCode: result.status,
      stdout: (result.stdout || "").trim(),
      stderr: (result.stderr || "").trim(),
      error: result.error ? result.error.message : ok ? undefined : "Periksa detail log di bawah.",
      scriptPath: scriptContent ? spec.scriptLabel : undefined,
      scriptContent: scriptContent || undefined,
    });
    return;
  }

  sendJson(res, 404, { error: "Endpoint tidak ditemukan." });
});

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "127.0.0.1";

server.listen(port, host, () => {
  console.log(`Kisah Shorts Studio berjalan di http://${host}:${port}`);
  console.log(`Membaca storyboard dari: ${STORYBOARD_PATH}`);
});
