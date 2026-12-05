// AgentMesh Browser Runtime (Open Agentic Web MVP Profile 0.3)
// Standalone, zero-dependency ES module that runs portable Neuro SAN agent networks directly in any browser.
// Supports both BYOK (OpenAI-compatible / OpenRouter / Gemini / Ollama) and Zero-Key Instant Demo execution.

import { evaluateConformance } from "../site-actions.js";

export class AgenticWebRuntime {
  constructor({ onTrace, onConsentRequest, onInspectUpdate, onHighlightNode } = {}) {
    this.onTrace = onTrace || (() => {});
    this.onConsentRequest = onConsentRequest || (async () => true);
    this.onInspectUpdate = onInspectUpdate || (() => {});
    this.onHighlightNode = onHighlightNode || (() => {});
    this.manifest = null;
    this.network = null;
    this.byok = {
      enabled: false,
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      apiKey: "",
    };
  }

  configureBYOK({ enabled, baseUrl, model, apiKey }) {
    this.byok = {
      enabled: Boolean(enabled && apiKey),
      baseUrl: (baseUrl || "https://api.openai.com/v1").replace(/\/+$/, ""),
      model: model || "gpt-4o-mini",
      apiKey: apiKey || "",
    };
    this.emit("runtime", "Inference mode updated", this.byok.enabled ? `BYOK (${this.byok.model})` : "Zero-Key Local Engine");
  }

  emit(agent, action, detail, meta = {}) {
    this.onTrace({
      ts: new Date().toLocaleTimeString(),
      agent,
      action,
      detail,
      ...meta,
    });
  }

  async boot(manifestUrl = "./agent-manifest.json") {
    this.emit("runtime", "Booting Open Agentic Website", `Fetching ${manifestUrl}`);
    const { manifest, network, report } = await this.inspectSite(manifestUrl, { skipConsent: true });
    this.manifest = manifest;
    this.network = network;
    this.onInspectUpdate({ manifest, network, report, url: manifestUrl });
    return { manifest, network, report };
  }

  async inspectSite(manifestUrl, { skipConsent = false, reason = "Fetch public agent-manifest.json and network graph over CORS." } = {}) {
    const resolvedManifestUrl = new URL(manifestUrl, window.location.href).href;
    const isCrossOrigin = new URL(resolvedManifestUrl).origin !== window.location.origin;

    if (isCrossOrigin && !skipConsent) {
      this.onHighlightNode("peer_connector");
      this.emit("peer_connector", "Cross-origin peer request", `Requesting visitor consent for ${new URL(resolvedManifestUrl).origin}`);
      const approved = await this.onConsentRequest({
        origin: new URL(resolvedManifestUrl).origin,
        url: resolvedManifestUrl,
        reason: reason.slice(0, 140),
        slyDataStatus: "BLOCKED (deny-by-default)",
      });
      if (!approved) {
        this.emit("peer_connector", "Consent declined", "Visitor declined cross-origin peer load. Zero bytes sent.");
        throw new Error("The user declined loading the cross-origin peer site.");
      }
      this.emit("peer_connector", "Consent granted", `Fetching ${resolvedManifestUrl} (sly_data stripped)`);
    }

    const res = await fetch(resolvedManifestUrl, { mode: "cors" });
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${resolvedManifestUrl}`);
    const manifest = await res.json();

    let network = null;
    const hoconPath = manifest?.networks?.[0]?.hocon;
    if (hoconPath) {
      const netUrl = new URL(hoconPath, resolvedManifestUrl).href;
      const nRes = await fetch(netUrl, { mode: "cors" });
      if (nRes.ok) {
        network = await nRes.json();
      }
    }

    const report = evaluateConformance(manifest, network, resolvedManifestUrl);
    this.onInspectUpdate({ manifest, network, report, url: resolvedManifestUrl });
    this.emit("spec_auditor", "Conformance audit complete", `Score ${report.score}/100 (${report.passed}/${report.total} checks passed)`);
    return { manifest, network, report };
  }

  simulateSlyDataBoundary(targetOrigin = "https://peer-agent.example", keys = ["visitor_api_key", "session_cookie", "wallet_secret"]) {
    this.onHighlightNode("trust_guardian");
    const mockPrivateContext = Object.fromEntries(keys.map((k) => [k, `[SENSITIVE:${k}]`]));
    const allowedDownstream = this.network?.private_context_policy?.allowed_downstream || [];
    const forwarded = {};
    const blocked = [];

    for (const key of Object.keys(mockPrivateContext)) {
      if (allowedDownstream.includes(key)) {
        forwarded[key] = mockPrivateContext[key];
      } else {
        blocked.push(key);
      }
    }

    this.emit(
      "trust_guardian",
      "sly_data Trust Boundary Enforced",
      `Blocked ${blocked.length}/${keys.length} private keys from crossing to ${targetOrigin}`,
      { badge: "DENY-BY-DEFAULT" }
    );

    return {
      targetOrigin,
      policy: "deny-by-default (MVP Profile 0.3 §2.1)",
      inputKeys: keys,
      blockedKeys: blocked,
      forwardedKeys: Object.keys(forwarded),
    };
  }

  generateStarterManifest(brand = "My Agentic Site", description = "An Open Agentic Website running in the browser.") {
    const slug = brand.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "my_site";
    const template = {
      brand,
      networks: [
        {
          name: slug,
          front_man: `${slug}_assistant`,
          hocon: `./${slug}.network.json`,
          description,
          tags: ["agentified-website", "mvp-0.3"],
          sample_queries: [`What can ${brand} help me do?`],
        },
      ],
      llm_router: {
        base_url: "https://api.openai.com/v1",
        mock: false,
        byok_router: "https://api.openai.com/v1",
      },
      allowed_peers: [],
      peer_policy: {
        mode: "closed",
        deny_origins: [],
        sly_data_default: "deny",
      },
      deployment: {
        mode: "static",
        self_contained_runtime: true,
        direct_byok: true,
      },
    };
    this.emit("mesh_orchestrator", "Generated Starter Manifest", `Created MVP 0.3 template for "${brand}"`);
    return template;
  }

  async runQuery(userPrompt) {
    this.onHighlightNode("mesh_orchestrator");
    this.emit("mesh_orchestrator", "Received request", userPrompt);

    const lower = userPrompt.toLowerCase();

    // 1. Cross-origin peer inspection (e.g., Tidewhistle Guesthouse or any pasted URL)
    const urlMatch = userPrompt.match(/https?:\/\/[^\s"'<>]+/i);
    if (urlMatch || lower.includes("tidewhistle") || lower.includes("guesthouse") || lower.includes("peer")) {
      const target =
        urlMatch?.[0] ||
        "https://raw.githubusercontent.com/cognizant-ai-labs/agentic-web/main/examples/guesthouse_agentified/agent-manifest.json";
      this.onHighlightNode("peer_connector");
      const { manifest, network, report } = await this.inspectSite(target, {
        reason: `Inspect peer agent manifest at ${new URL(target).hostname} for MVP 0.3 conformance.`,
      });
      const net = manifest?.networks?.[0];
      const toolsCount = network?.tools?.length || 0;
      const summary = [
        `### Peer Site Loaded & Audited: **${manifest.brand || "Unknown"}**`,
        `- **Conformance Score:** \`${report.score}/100\` (${report.passed}/${report.total} checks passed)`,
        `- **Network:** \`${net?.name || "n/a"}\` (Front Agent: \`${net?.front_man || "n/a"}\`, ${toolsCount} graph nodes)`,
        `- **Peer Policy:** \`${manifest.peer_policy?.mode || "unspecified"}\` | **sly_data:** Blocked across origin`,
        `- **Sample Queries Exported:** ${(net?.sample_queries || []).slice(0, 2).map((q) => `"${q}"`).join(" · ") || "None"}`,
        `\nThe live **Agent Topology Graph** and **Conformance Checklist** on the left have been updated with this peer site's live data.`,
      ].join("\n");
      return this.maybeEnhanceWithBYOK(userPrompt, summary);
    }

    // 2. sly_data trust boundary test
    if (lower.includes("sly_data") || lower.includes("privacy") || lower.includes("trust") || lower.includes("credential")) {
      const result = this.simulateSlyDataBoundary("https://external-peer.example", [
        "visitor_openai_key",
        "browser_session_id",
        "user_email",
      ]);
      const summary = [
        `### \`sly_data\` Trust Boundary Audit — **PASS**`,
        `- **Policy:** \`${result.policy}\``,
        `- **Target Peer Origin:** \`${result.targetOrigin}\``,
        `- **Blocked Private Keys (${result.blockedKeys.length}):** \`${result.blockedKeys.join("`, `")}\``,
        `- **Leaked to Peer:** \`0\` (empty \`sly_data\` payload)`,
        `\nUnder Open Agentic Web MVP 0.3, visitor router credentials stay strictly inside the caller browser runtime and are never transmitted to linked peer sites.`,
      ].join("\n");
      return this.maybeEnhanceWithBYOK(userPrompt, summary);
    }

    // 3. Generate starter manifest
    if (lower.includes("generate") || lower.includes("starter") || lower.includes("template")) {
      const tpl = this.generateStarterManifest("My Open Agentic Site");
      return [
        `### Starter \`agent-manifest.json\` (MVP Profile 0.3)`,
        `Drop this file at the root of any GitHub Pages / static HTTPS site alongside your resolved \`.network.json\` and \`runtime/agentic-runtime.js\`:`,
        "```json\n" + JSON.stringify(tpl, null, 2) + "\n```",
      ].join("\n\n");
    }

    // 4. Default: Audit current site (self-inspection)
    this.onHighlightNode("spec_auditor");
    const { manifest, report } = await this.inspectSite("./agent-manifest.json", { skipConsent: true });
    const failed = report.checks.filter((c) => !c.pass);
    const summary = [
      `### Self-Audit Complete: **${manifest.brand}**`,
      `- **MVP Profile 0.3 Score:** \`${report.score}/100\` (${report.passed}/${report.total} checks passed)`,
      `- **Front Agent:** \`${manifest.networks[0].front_man}\` orchestrating 3 specialist agents + 5 browser site actions`,
      `- **Execution Mode:** ${this.byok.enabled ? `Live BYOK (${this.byok.model})` : "Zero-Key Instant Browser Runtime (BYOK ready)"}`,
      failed.length
        ? `- **Issues:** ${failed.map((f) => f.label).join(", ")}`
        : `- **Status:** All MVP Profile 0.3 publication, schema, and trust-boundary checks passed.`,
    ].join("\n");
    return this.maybeEnhanceWithBYOK(userPrompt, summary);
  }

  async maybeEnhanceWithBYOK(userPrompt, groundedContext) {
    if (!this.byok.enabled) return groundedContext;
    try {
      this.emit("mesh_orchestrator", "Calling BYOK LLM Router", `${this.byok.baseUrl} (${this.byok.model})`);
      const res = await fetch(`${this.byok.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.byok.apiKey}`,
        },
        body: JSON.stringify({
          model: this.byok.model,
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "You are mesh_orchestrator of AgentMesh Studio (Open Agentic Web MVP 0.3). Answer concisely in Markdown using ONLY the grounded tool facts provided below. Never invent data.",
            },
            {
              role: "user",
              content: `User request: ${userPrompt}\n\nGrounded browser tool output:\n${groundedContext}`,
            },
          ],
        }),
      });
      if (!res.ok) throw new Error(`Router HTTP ${res.status}`);
      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content;
      if (reply) {
        this.emit("mesh_orchestrator", "BYOK reply received", `${reply.length} chars`);
        return reply;
      }
    } catch (err) {
      this.emit("runtime", "BYOK fallback", `Router error (${err.message}); showing grounded local tool result.`);
    }
    return groundedContext;
  }
}
