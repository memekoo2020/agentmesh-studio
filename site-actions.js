// Local Site Actions for AgentMesh Studio (Open Agentic Web MVP Profile 0.3)
// Each action declares its name, purpose, effect classification, JSON Schema, and browser handler.

export const SITE_ACTIONS = [
  {
    name: "inspect_agentic_site",
    effect: "read",
    description: "Fetch an Open Agentic Website's agent-manifest.json and resolved network JSON over CORS.",
    parameters: {
      type: "object",
      properties: {
        manifest_url: { type: "string", description: "Relative or HTTPS URL to agent-manifest.json" },
      },
      required: ["manifest_url"],
    },
  },
  {
    name: "validate_mvp_conformance",
    effect: "read",
    description: "Evaluate a loaded manifest and network graph against MVP Profile 0.3 conformance checks.",
    parameters: {
      type: "object",
      properties: {
        manifest: { type: "object" },
        network: { type: "object" },
      },
      required: ["manifest"],
    },
  },
  {
    name: "simulate_sly_data_boundary",
    effect: "read",
    description: "Demonstrate deny-by-default sly_data private-context stripping across a peer boundary.",
    parameters: {
      type: "object",
      properties: {
        target_origin: { type: "string" },
        sample_sly_keys: { type: "array", items: { type: "string" } },
      },
      required: ["target_origin"],
    },
  },
  {
    name: "generate_starter_manifest",
    effect: "write-ui",
    description: "Generate a ready-to-deploy MVP 0.3 agent-manifest.json template for any website.",
    parameters: {
      type: "object",
      properties: {
        brand: { type: "string" },
        network_name: { type: "string" },
        description: { type: "string" },
      },
      required: ["brand"],
    },
  },
  {
    name: "highlight_graph_node",
    effect: "write-ui",
    description: "Highlight an active agent node in the live SVG topology canvas.",
    parameters: {
      type: "object",
      properties: {
        node_name: { type: "string" },
      },
      required: ["node_name"],
    },
  },
];

export function evaluateConformance(manifest, network, sourceUrl) {
  const checks = [];
  const add = (id, label, pass, detail) => checks.push({ id, label, pass: Boolean(pass), detail });

  const net0 = Array.isArray(manifest?.networks) ? manifest.networks[0] : null;
  add(
    "manifest_identity",
    "Manifest Brand & Networks Index",
    Boolean(manifest?.brand && net0?.name),
    net0 ? `Brand "${manifest.brand}", network "${net0.name}"` : "Missing brand or networks[0].name"
  );
  add(
    "front_man",
    "Declared Front Agent (front_man)",
    Boolean(net0?.front_man),
    net0?.front_man ? `Entry point: ${net0.front_man}` : "No front_man specified in manifest"
  );
  add(
    "resolved_network",
    "Resolved Data-Only Neuro SAN Graph",
    Boolean(network && Array.isArray(network.tools) && network.tools.length > 0),
    network?.tools ? `${network.tools.length} agent/tool nodes loaded` : "Could not load resolved .network.json"
  );

  const hasFrontInGraph = Boolean(
    net0?.front_man && network?.tools?.some((t) => t.name === net0.front_man)
  );
  add(
    "front_man_in_graph",
    "Front Agent Exists in Network Graph",
    hasFrontInGraph,
    hasFrontInGraph ? `Verified "${net0.front_man}" node with invocation schema` : "front_man missing from tools[]"
  );

  const schemasValid = Boolean(
    network?.tools?.every((t) => t.function && t.function.description && t.function.parameters)
  );
  add(
    "json_schemas",
    "JSON Schema Invocation Contracts",
    schemasValid,
    schemasValid ? "All agents expose typed JSON Schema parameters" : "Some agents lack function.parameters schema"
  );

  const hasPeerPolicy = Boolean(manifest?.peer_policy && typeof manifest.peer_policy.mode === "string");
  add(
    "peer_policy",
    "Peer-Link & Trust Boundary Policy",
    hasPeerPolicy,
    hasPeerPolicy
      ? `Mode "${manifest.peer_policy.mode}" (${(manifest.allowed_peers || []).length} allowed peers)`
      : "Missing peer_policy metadata"
  );

  const hasDeployment = Boolean(manifest?.deployment?.self_contained_runtime || manifest?.llm_router);
  add(
    "browser_runtime",
    "Browser Runtime & BYOK Inference Config",
    hasDeployment,
    manifest?.deployment?.direct_byok
      ? "Static self-contained runtime with BYOK enabled"
      : "Router metadata present"
  );

  const passed = checks.filter((c) => c.pass).length;
  const score = Math.round((passed / checks.length) * 100);

  return {
    ok: true,
    sourceUrl,
    score,
    passed,
    total: checks.length,
    checks,
  };
}
