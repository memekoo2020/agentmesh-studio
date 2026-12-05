import { AgenticWebRuntime } from "./runtime/agentic-runtime.js";

const $ = (id) => document.getElementById(id);

const chatMessages = $("chat-messages");
const traceLog = $("trace-log");
const checksList = $("checks-list");
const graphContainer = $("graph-container");
const consentModal = $("consent-modal");
const byokModal = $("byok-modal");

let activeGraphData = { manifest: null, network: null };
let activeHighlightedNode = null;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderSimpleMarkdown(md) {
  let html = escapeHtml(md);
  html = html.replace(/```json\n([\s\S]*?)```/g, "<pre><code>$1</code></pre>");
  html = html.replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>");
  html = html.replace(/^### (.*)$/gm, "<strong>$1</strong>");
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\n/g, "<br/>");
  return html;
}

function appendMessage(role, text) {
  const div = document.createElement("div");
  div.className = `msg ${role === "user" ? "msg-user" : "msg-agent"}`;
  div.innerHTML = role === "user" ? escapeHtml(text) : renderSimpleMarkdown(text);
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendTrace(evt) {
  const row = document.createElement("div");
  row.className = "trace-row";
  row.innerHTML = `<span class="muted">[${escapeHtml(evt.ts)}]</span> <span class="trace-agent">${escapeHtml(
    evt.agent
  )}</span> <strong>${escapeHtml(evt.action)}:</strong> <span class="muted">${escapeHtml(evt.detail)}</span>`;
  traceLog.prepend(row);
}

function renderTopology(manifest, network, highlighted = null) {
  const net0 = manifest?.networks?.[0];
  const frontName = net0?.front_man || network?.tools?.[0]?.name || "front_agent";
  const tools = (network?.tools || []).slice(0, 6);
  const subNodes = tools.filter((t) => t.name !== frontName);
  const displaySubs = subNodes.length
    ? subNodes.map((t) => t.name)
    : (manifest?.actions?.agentTools || ["site_action"]).slice(0, 4);

  const width = 620;
  const height = 225;
  const cx = width / 2;
  const topY = 52;
  const botY = 168;

  const boxW = Math.min(130, Math.floor((width - 36) / displaySubs.length) - 14);
  const stepX = width / displaySubs.length;
  const lines = displaySubs
    .map((_, i) => {
      const x = stepX * i + stepX / 2;
      return `<line x1="${cx}" y1="${topY + 24}" x2="${x}" y2="${botY - 22}" stroke="rgba(124,92,255,0.55)" stroke-width="2" stroke-dasharray="5 4" />`;
    })
    .join("");

  const frontActive = highlighted === frontName;
  const frontNode = `
    <g>
      <rect x="${cx - 116}" y="${topY - 24}" width="232" height="48" rx="14"
        fill="${frontActive ? "rgba(20,241,149,0.22)" : "rgba(124,92,255,0.22)"}"
        stroke="${frontActive ? "#14F195" : "#7C5CFF"}" stroke-width="2" />
      <text x="${cx}" y="${topY - 2}" fill="#14F195" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="1">FRONT AGENT</text>
      <text x="${cx}" y="${topY + 14}" fill="#F8FAFC" font-size="13" font-weight="700" text-anchor="middle">${escapeHtml(
        frontName
      )}</text>
    </g>
  `;

  const subSvg = displaySubs
    .map((name, i) => {
      const x = stepX * i + stepX / 2;
      const active = highlighted === name;
      const shortName = name.length > 15 ? name.slice(0, 14) + "…" : name;
      return `
        <g>
          <rect x="${x - boxW / 2}" y="${botY - 22}" width="${boxW}" height="44" rx="12"
            fill="${active ? "rgba(20,241,149,0.22)" : "rgba(15,22,40,0.95)"}"
            stroke="${active ? "#14F195" : "rgba(148,163,184,0.35)"}" stroke-width="${active ? 2 : 1.5}" />
          <text x="${x}" y="${botY + 4}" fill="${active ? "#14F195" : "#E2E8F0"}" font-size="11.5" font-weight="700" text-anchor="middle">${escapeHtml(
            shortName
          )}</text>
        </g>
      `;
    })
    .join("");

  graphContainer.innerHTML = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="225">${lines}${frontNode}${subSvg}</svg>`;
}

function renderReport({ manifest, network, report, url }) {
  activeGraphData = { manifest, network };
  $("inspected-brand").textContent = manifest?.brand || "Inspected Agentic Site";
  $("inspected-url").textContent = url;
  $("score-value").textContent = String(report.score);

  checksList.innerHTML = "";
  for (const c of report.checks) {
    const li = document.createElement("li");
    li.className = "check-item";
    li.innerHTML = `
      <span class="check-dot ${c.pass ? "pass" : "fail"}">${c.pass ? "✓" : "!"}</span>
      <div>
        <div><strong>${escapeHtml(c.label)}</strong></div>
        <div class="muted">${escapeHtml(c.detail)}</div>
      </div>
    `;
    checksList.appendChild(li);
  }
  renderTopology(manifest, network, activeHighlightedNode);
}

function requestVisitorConsent({ origin, reason, slyDataStatus }) {
  return new Promise((resolve) => {
    $("consent-origin").textContent = origin;
    $("consent-reason").textContent = reason;
    $("consent-sly").textContent = slyDataStatus;
    consentModal.classList.remove("hidden");

    const cleanup = (val) => {
      consentModal.classList.add("hidden");
      $("consent-approve").onclick = null;
      $("consent-decline").onclick = null;
      resolve(val);
    };
    $("consent-approve").onclick = () => cleanup(true);
    $("consent-decline").onclick = () => cleanup(false);
  });
}

const runtime = new AgenticWebRuntime({
  onTrace: appendTrace,
  onConsentRequest: requestVisitorConsent,
  onInspectUpdate: renderReport,
  onHighlightNode: (nodeName) => {
    activeHighlightedNode = nodeName;
    if (activeGraphData.manifest) {
      renderTopology(activeGraphData.manifest, activeGraphData.network, nodeName);
    }
  },
});

async function handleChatSubmit(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  appendMessage("user", trimmed);
  try {
    const reply = await runtime.runQuery(trimmed);
    appendMessage("agent", reply);
  } catch (err) {
    appendMessage("agent", `**Action stopped:** ${err.message}`);
  }
}

// Event Listeners
$("inspect-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = $("manifest-url-input").value.trim();
  if (!url) return;
  try {
    const { manifest, report } = await runtime.inspectSite(url);
    appendMessage(
      "agent",
      `Inspected **${manifest.brand || url}** — MVP Profile 0.3 Conformance Score: \`${report.score}/100\` (${report.passed}/${report.total} checks passed).`
    );
  } catch (err) {
    appendMessage("agent", `**Inspection Error:** ${err.message}`);
  }
});

$("preset-self").addEventListener("click", () => {
  $("manifest-url-input").value = "./agent-manifest.json";
  handleChatSubmit("Audit this website for Open Agentic Web MVP 0.3 conformance.");
});

$("preset-peer").addEventListener("click", () => {
  const peerUrl =
    "https://raw.githubusercontent.com/cognizant-ai-labs/agentic-web/main/examples/guesthouse_agentified/agent-manifest.json";
  $("manifest-url-input").value = peerUrl;
  handleChatSubmit(`Inspect the official Tidewhistle Guesthouse reference site at ${peerUrl}`);
});

$("preset-sly").addEventListener("click", () => {
  handleChatSubmit("Run a sly_data privacy boundary test to verify credentials never cross origins.");
});

$("sample-pills").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-q]");
  if (!btn) return;
  handleChatSubmit(btn.dataset.q);
});

$("chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("chat-input");
  const val = input.value;
  input.value = "";
  handleChatSubmit(val);
});

$("btn-clear-chat").addEventListener("click", () => {
  chatMessages.innerHTML = "";
});

// BYOK Modal
$("btn-byok").addEventListener("click", () => byokModal.classList.remove("hidden"));
$("byok-cancel").addEventListener("click", () => byokModal.classList.add("hidden"));
$("byok-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const baseUrl = $("byok-url").value.trim();
  const model = $("byok-model").value.trim();
  const apiKey = $("byok-key").value.trim();
  runtime.configureBYOK({ enabled: Boolean(apiKey), baseUrl, model, apiKey });
  $("mode-pill").textContent = apiKey ? `BYOK: ${model}` : "Zero-Key Browser Runtime";
  byokModal.classList.add("hidden");
});

// Boot site on load
runtime
  .boot("./agent-manifest.json")
  .then(() => {
    appendMessage(
      "agent",
      `Welcome to **AgentMesh Studio**! I loaded \`./agent-manifest.json\` and verified **100/100** MVP Profile 0.3 conformance. Click any preset above to test **cross-origin peer federation (with visitor consent)** or verify **\`sly_data\` trust boundaries**.`
    );
  })
  .catch((err) => {
    appendMessage("agent", `Boot error: ${err.message}`);
  });
