# AgentMesh Studio — Open Agentic Web Inspector & Browser Runtime

**AgentMesh Studio** is a 100% browser-native **Open Agentic Website** and open-source developer studio built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (conforming to **Worldwide Agentic Web MVP Profile 0.3**).

It solves a foundational gap for the emerging agentic web: **how developers and visitors inspect, trust, visualize, and federate portable multi-agent websites without a central registry or server-side runtime.**

## What It Does
1. **Conforming Open Agentic Website**: Publishes a public [`agent-manifest.json`](./agent-manifest.json), a resolved data-only Neuro SAN graph ([`agentmesh_studio.network.json`](./agentmesh_studio.network.json)) with 4 cooperating agents (`mesh_orchestrator`, `spec_auditor`, `trust_guardian`, `peer_connector`), [`links.json`](./links.json), typed [`site-actions.js`](./site-actions.js), and a zero-dependency browser [`runtime/agentic-runtime.js`](./runtime/agentic-runtime.js).
2. **Live MVP Profile 0.3 Conformance Validator**: Paste any Open Agentic Website URL (or click the built-in **Tidewhistle Guesthouse** cross-origin preset) to audit manifest identity, `front_man` entry point, Neuro SAN graph structure, JSON Schemas, `peer_policy`, and BYOK runtime readiness with a live 0–100 score.
3. **Interactive Neuro SAN Topology Visualizer**: Dynamically renders the inspected site's agent network as an SVG graph and pulses active nodes during execution.
4. **Consent-Gated Cross-Origin Federation & `sly_data` Trust Boundary**: Enforces an explicit visitor approval modal before loading any cross-origin peer manifest over CORS, and demonstrates deny-by-default `sly_data` private-context stripping so visitor API keys never leak across origins.
5. **Pluggable BYOK + Zero-Key Instant Mode**: Visitors can plug in any OpenAI-compatible router (OpenAI, OpenRouter, Gemini, Ollama) strictly in browser memory — or test every capability immediately with zero API key.

## Architecture
```
[ Visitor Browser ]
   ├── index.html + app.js (Interactive Inspector, SVG Graph, Chat Console, Consent Modal)
   ├── runtime/agentic-runtime.js (Portable ES Module Browser Runtime + BYOK Router)
   ├── agent-manifest.json (MVP Profile 0.3 Site Index + peer_policy)
   ├── agentmesh_studio.network.json (Resolved Data-Only Neuro SAN 4-Agent Graph)
   ├── site-actions.js (Typed Local Site Actions + Conformance Engine)
   └── CORS Fetch (Consent-Gated, sly_data stripped) ──▶ Peer Open Agentic Websites
```

## Run Locally or Deploy to GitHub Pages
Zero build step required! Serve with any static HTTPS server or enable **GitHub Pages** (`main` branch, root `/` folder):
```bash
npx serve .
```

## License
MIT License — free for the entire Open Agentic Web community to reuse and extend.
