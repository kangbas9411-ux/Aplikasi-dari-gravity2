const state = {
  storyboard: null,
  selectedIndex: 0,
  serverOnline: false,
  sourceLabel: "output/demo-short/storyboard.json",
};

const el = {
  title: document.getElementById("project-title"),
  banner: document.getElementById("status-banner"),
  metaRatio: document.getElementById("meta-ratio"),
  metaScenes: document.getElementById("meta-scenes"),
  metaDuration: document.getElementById("meta-duration"),
  metaPreset: document.getElementById("meta-preset"),
  metaSource: document.getElementById("meta-source"),
  scenesList: document.getElementById("scenes-list"),
  anchorsDetails: document.getElementById("anchors-details"),
  anchorsContent: document.getElementById("anchors-content"),
  selectedSceneId: document.getElementById("selected-scene-id"),
  selectedSceneBeat: document.getElementById("selected-scene-beat"),
  selectedDuration: document.getElementById("selected-duration"),
  previewMotion: document.getElementById("preview-motion"),
  previewReview: document.getElementById("preview-review"),
  previewPromptSnippet: document.getElementById("preview-prompt-snippet"),
  previewSubtitle: document.getElementById("preview-subtitle"),
  detailNarration: document.getElementById("detail-narration"),
  detailPrompt: document.getElementById("detail-prompt"),
  detailAsset: document.getElementById("detail-asset"),
  serverIndicator: document.getElementById("server-indicator"),
  renderAction: document.getElementById("render-action"),
  triggerRenderBtn: document.getElementById("trigger-render-btn"),
  loadScriptBtn: document.getElementById("load-script-btn"),
  renderOutputWrap: document.getElementById("render-output-wrap"),
  renderOutputLabel: document.getElementById("render-output-label"),
  renderOutput: document.getElementById("render-output"),
  copyOutputBtn: document.getElementById("copy-output-btn"),
  refreshBtn: document.getElementById("refresh-btn"),
  jsonFileInput: document.getElementById("json-file-input"),
};

function showBanner(message, tone = "ok") {
  el.banner.textContent = message;
  el.banner.dataset.tone = tone;
  el.banner.hidden = false;
}

function hideBanner() {
  el.banner.hidden = true;
}

function showOutput(label, text) {
  el.renderOutputLabel.textContent = label;
  el.renderOutput.textContent = text;
  el.renderOutputWrap.hidden = false;
}

function setServerStatus(online, label) {
  state.serverOnline = online;
  el.serverIndicator.dataset.online = String(online);
  el.serverIndicator.textContent = label;
  el.triggerRenderBtn.disabled = !online;
  el.loadScriptBtn.disabled = !online;
}

function extractActionSnippet(prompt) {
  if (!prompt) return "—";
  const match = prompt.match(/Action:\s*(.+?)(?:\s+Emotion\/Tone:|$)/);
  return match ? match[1] : prompt;
}

function formatSec(value) {
  const num = Number(value);
  return Number.isFinite(num) ? `${num.toFixed(2)} dtk` : "—";
}

function renderAnchors(anchors) {
  if (!anchors) {
    el.anchorsDetails.hidden = true;
    return;
  }
  el.anchorsContent.innerHTML = "";
  const items = [
    ["Gaya Visual", anchors.style_anchor],
    [
      "Karakter",
      (anchors.characters || []).map((c) => `${c.name}: ${c.appearance}`).join(" | "),
    ],
    [
      "Latar & Cahaya",
      anchors.setting
        ? `${anchors.setting.location}. Palet: ${anchors.setting.color_palette}. Cahaya: ${anchors.setting.lighting}.`
        : "—",
    ],
    ["Negative Prompt", anchors.negative_prompt || "—"],
  ];

  for (const [label, value] of items) {
    const p = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    p.append(strong, document.createTextNode(value));
    el.anchorsContent.append(p);
  }
  el.anchorsDetails.hidden = false;
}

function renderSelectedScene() {
  const scenes = state.storyboard?.scenes || [];
  const scene = scenes[state.selectedIndex];
  if (!scene) return;

  el.selectedSceneId.textContent = scene.scene_id;
  el.selectedSceneBeat.textContent = scene.beat ? scene.beat.replace(/_/g, " ") : "Adegan";
  el.selectedDuration.textContent = formatSec(scene.duration_sec);
  el.previewMotion.textContent = scene.camera_motion || "static";
  el.previewReview.textContent = (scene.review_status || "pending_review").replace(/_/g, " ");
  el.previewPromptSnippet.textContent = extractActionSnippet(scene.visual_prompt);
  el.previewSubtitle.textContent = scene.subtitle_text || scene.narration || "—";
  el.detailNarration.textContent = scene.narration || "—";
  el.detailPrompt.textContent = scene.visual_prompt || "—";

  const asset = scene.asset_ref || {};
  const license = asset.license || {};
  el.detailAsset.textContent = [
    `id: ${asset.asset_id || "—"}`,
    `mode: ${asset.source_type || "—"}`,
    `status: ${asset.status || "—"}`,
    `uri: ${asset.uri || "—"}`,
    `lisensi: ${license.license_type || "pending_verification"} (atribusi: ${license.attribution_required ? "wajib" : "tidak wajib"})`,
  ].join("\n");

  const buttons = el.scenesList.querySelectorAll(".scene-row");
  buttons.forEach((btn, idx) => {
    btn.setAttribute("aria-selected", String(idx === state.selectedIndex));
  });
}

function renderStoryboard(data, sourceLabel) {
  state.storyboard = data;
  state.sourceLabel = sourceLabel;
  const scenes = Array.isArray(data?.scenes) ? data.scenes : [];
  state.selectedIndex = Math.min(state.selectedIndex, Math.max(0, scenes.length - 1));

  const totalDuration = scenes.reduce((sum, s) => sum + (Number(s.duration_sec) || 0), 0);

  el.title.textContent = data?.title || "Storyboard Tanpa Judul";
  el.metaRatio.textContent = data?.aspect_ratio || "—";
  el.metaScenes.textContent = `${scenes.length} adegan`;
  el.metaDuration.textContent = formatSec(totalDuration);
  el.metaPreset.textContent = data?.preset_id || "custom";
  el.metaSource.textContent = sourceLabel;

  el.scenesList.innerHTML = "";
  scenes.forEach((scene, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "scene-row";
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String(index === state.selectedIndex));

    const badge = document.createElement("span");
    badge.className = "scene-index";
    badge.textContent = String(index + 1).padStart(2, "0");

    const main = document.createElement("span");
    main.className = "scene-main";

    const top = document.createElement("span");
    top.className = "scene-top";

    const idSpan = document.createElement("span");
    idSpan.className = "scene-id";
    idSpan.textContent = scene.scene_id;
    top.append(idSpan);

    if (scene.beat) {
      const beatSpan = document.createElement("span");
      beatSpan.className = "scene-beat";
      beatSpan.textContent = scene.beat.replace(/_/g, " ");
      top.append(beatSpan);
    }

    const narration = document.createElement("span");
    narration.className = "scene-narration";
    narration.textContent = scene.narration || "";

    const meta = document.createElement("span");
    meta.className = "scene-meta";
    meta.textContent = `Kamera: ${scene.camera_motion || "—"} · Aset: ${scene.asset_ref?.status || "—"}`;

    main.append(top, narration, meta);

    const dur = document.createElement("span");
    dur.className = "duration-chip";
    dur.textContent = formatSec(scene.duration_sec);

    button.append(badge, main, dur);
    button.addEventListener("click", () => {
      state.selectedIndex = index;
      renderSelectedScene();
    });

    el.scenesList.append(button);
  });

  renderAnchors(data?.consistency_anchors);
  renderSelectedScene();
}

async function loadFromServer() {
  hideBanner();
  if (window.location.protocol === "file:") {
    setServerStatus(false, "Mode file lokal");
    showBanner(
      "Jalankan `npm run web` untuk memuat storyboard otomatis dan memicu render, atau gunakan tombol Muat JSON Lokal.",
      "error",
    );
    return;
  }

  try {
    const res = await fetch("/api/storyboard", { cache: "no-store" });
    const payload = await res.json();
    if (!res.ok) {
      setServerStatus(true, "Server aktif");
      showBanner(payload.error || "Gagal memuat storyboard.json dari server.", "error");
      return;
    }
    setServerStatus(true, "Server lokal aktif");
    renderStoryboard(payload.storyboard, payload.path || "output/demo-short/storyboard.json");
  } catch {
    setServerStatus(false, "Server tidak terhubung");
    showBanner(
      "Tidak dapat terhubung ke API lokal. Jalankan `npm run web` atau muat file storyboard.json secara manual.",
      "error",
    );
  }
}

async function handleTriggerRender() {
  if (!state.serverOnline) return;
  const action = el.renderAction.value;
  el.triggerRenderBtn.disabled = true;
  el.triggerRenderBtn.textContent = "Memproses…";
  hideBanner();

  try {
    const res = await fetch("/api/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const payload = await res.json();
    const combinedLog = [payload.stdout, payload.stderr, payload.error]
      .filter(Boolean)
      .join("\n")
      .trim();

    if (!res.ok || !payload.ok) {
      showBanner(payload.error || "Eksekusi render gagal.", "error");
      showOutput(`Gagal (${action})`, combinedLog || "Tidak ada detail error.");
      return;
    }

    showBanner(payload.message || "Perintah render selesai.", "ok");
    showOutput(
      payload.scriptPath || `Hasil (${action})`,
      combinedLog + (payload.scriptContent ? `\n\n--- ${payload.scriptPath} ---\n${payload.scriptContent}` : ""),
    );

    if (action === "dry_run") {
      await loadFromServer();
    }
  } catch (err) {
    showBanner(`Gagal memanggil server render: ${err.message}`, "error");
  } finally {
    el.triggerRenderBtn.disabled = !state.serverOnline;
    el.triggerRenderBtn.textContent = "Picu Render";
  }
}

async function handleLoadScript() {
  if (!state.serverOnline) return;
  try {
    const res = await fetch("/api/render-script", { cache: "no-store" });
    const payload = await res.json();
    if (!res.ok) {
      showBanner(payload.error || "File render.sh belum tersedia.", "error");
      return;
    }
    showOutput(payload.path || "render.sh", payload.content || "");
  } catch (err) {
    showBanner(`Gagal membaca render.sh: ${err.message}`, "error");
  }
}

el.refreshBtn.addEventListener("click", loadFromServer);
el.triggerRenderBtn.addEventListener("click", handleTriggerRender);
el.loadScriptBtn.addEventListener("click", handleLoadScript);

el.copyOutputBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(el.renderOutput.textContent || "");
    el.copyOutputBtn.textContent = "Tersalin";
    setTimeout(() => {
      el.copyOutputBtn.textContent = "Salin";
    }, 1500);
  } catch {
    showBanner("Tidak bisa menyalin otomatis ke clipboard.", "error");
  }
});

el.jsonFileInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    renderStoryboard(parsed, file.name);
    showBanner(`Berhasil memuat ${file.name} (${parsed.scenes?.length || 0} adegan).`, "ok");
  } catch {
    showBanner("File yang dipilih bukan JSON storyboard yang valid.", "error");
  }
});

loadFromServer();
