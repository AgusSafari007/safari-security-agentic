// Checks that the Safari Security agentified site's network, manifest and actions
// work together. Run: node --test "tests/*.test.mjs"
// Uses the real runtime and page code with a scripted model; no LLM provider calls.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { buildToolTable, runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";
import { StubOption } from "./stub_option.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const NETWORK_NAME = "safari_security";
const BASE = "http://localhost:8080";
const CALL_BUDGET = 16000;

globalThis.document = StubDocument.fromHtml(
  await readFile(new URL("../index.html", import.meta.url), "utf8"),
  `${BASE}/`,
);
globalThis.Option = StubOption;
const { registerActions } = await import("../site-actions.js");
const { App } = await import("../script.js");
// The receipt panel writes into a [data-receipt] child; the stub matches tag names
// only, so provide that child explicitly.
document.querySelector("#quote-result").provide("[data-receipt]", [new StubElement("div")]);
await import("../site.js");

class T {
  static async load() {
    const config = JSON.parse(
      await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"),
    );
    const manifest = JSON.parse(
      await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"),
    );
    return { config, manifest, network: new AgentNetwork(config, NETWORK_NAME) };
  }

  static scope() {
    return { base: BASE, network: NETWORK_NAME };
  }

  static async registry() {
    const registry = new ActionRegistry();
    await registerActions({
      register: registry.register.bind(registry, T.scope()),
    });
    return registry;
  }

  static ref(registry, name) {
    for (const entry of registry.catalog(T.scope())) {
      if (entry.name === name) return entry.ref;
    }
    throw new Error(`Action ${name} is not registered.`);
  }

  static async execute(registry, name, args, approve = true) {
    const plan = registry.prepare({
      kind: "action",
      action: T.ref(registry, name),
      arguments: args,
    });
    const receipts = await registry.execute(plan, async () => approve, "test");
    return receipts ? receipts[0] : null;
  }

  static context(loaded, registry, model) {
    return {
      network: loaded.network,
      manifest: loaded.manifest,
      actions: registry,
      baseOrigin: BASE,
      displayOrigin: new URL(BASE).host,
      trace: new TraceBus(),
      isTop: true,
      frontMan: loaded.network.findFrontMan(),
      history: [],
      llm: model,
      confirmWebsiteActions: async () => true,
    };
  }
}

test("network validates and front agent is safari_security_assistant", async () => {
  const loaded = await T.load();
  assert.deepEqual(validateNetwork(loaded.network).errors, []);
  assert.equal(loaded.network.findFrontMan(), "safari_security_assistant");
});

test("manifest lists the four website tools and they register", async () => {
  const loaded = await T.load();
  const registry = await T.registry();
  const names = [...registry.catalog(T.scope())].map((e) => e.name).sort();
  assert.deepEqual(names, ["get_faq", "get_pricing", "get_services", "request_quote"]);
  const spec = loaded.network.getAgentSpec(loaded.network.findFrontMan());
  const ctx = T.context(loaded, registry, new ScriptedModel([]));
  const table = await buildToolTable(ctx, spec, [], null);
  for (const n of names) {
    assert.ok(table.toolByName.get(`website_${n}`), `tool website_${n} offered`);
  }
});

test("get_pricing returns the real packages", async () => {
  const registry = await T.registry();
  const receipt = await T.execute(registry, "get_pricing", {});
  const text = JSON.stringify(receipt.result);
  assert.match(text, /300000|300\.000/);
  assert.match(text, /1499000|1\.499\.000/);
  assert.match(text, /Audit Dasar/);
  assert.match(text, /Standar/);
});

test("get_services and get_faq return site data", async () => {
  const registry = await T.registry();
  const services = await T.execute(registry, "get_services", {});
  assert.ok(JSON.stringify(services.result).length > 50);
  const faq = await T.execute(registry, "get_faq", {});
  assert.ok(JSON.stringify(faq.result).length > 50);
});

test("request_quote refuses a target the visitor does not own", async () => {
  const registry = await T.registry();
  const receipt = await T.execute(registry, "request_quote", {
    name: "Uji",
    contact: "uji@example.com",
    target: "https://situs-kompetitor.example",
    packageId: "audit-dasar",
    ownsTarget: false,
  });
  const text = JSON.stringify(receipt.result ?? receipt);
  assert.doesNotMatch(text, /SS-[A-Z0-9]{4,}/);
});

test("request_quote with ownership + approval returns a receipt reference", async () => {
  const registry = await T.registry();
  const receipt = await T.execute(registry, "request_quote", {
    name: "Uji",
    contact: "uji@example.com",
    target: "https://toko-saya.example",
    packageId: "standar",
    ownsTarget: true,
  });
  assert.match(JSON.stringify(receipt.result), /SS-/);
});

test("request_quote declined at confirmation records nothing", async () => {
  const registry = await T.registry();
  const before = App.page.getQuoteCount ? App.page.getQuoteCount() : null;
  const receipt = await T.execute(
    registry,
    "request_quote",
    {
      name: "Uji",
      contact: "uji@example.com",
      target: "https://toko-saya.example",
      packageId: "audit-dasar",
      ownsTarget: true,
    },
    false,
  );
  assert.equal(receipt, null);
  if (before !== null) assert.equal(App.page.getQuoteCount(), before);
});

test("scripted agent answers pricing by calling website_get_pricing", async () => {
  const loaded = await T.load();
  const registry = await T.registry();
  const model = new ScriptedModel([
    { tool: "website_get_pricing", arguments: {} },
    { text: "Paket Standar Rp1.499.000." },
  ]);
  const ctx = T.context(loaded, registry, model);
  const spec = loaded.network.getAgentSpec(loaded.network.findFrontMan());
  const table = await buildToolTable(ctx, spec, [], null);
  const promptChars =
    JSON.stringify(spec).length +
    [...table.toolByName.values()].reduce((n, t) => n + JSON.stringify(t).length, 0);
  assert.ok(promptChars < CALL_BUDGET, `call budget: ${promptChars} chars`);
  const result = await runAgent(ctx, ctx.frontMan, "Berapa harga paket Standar?", null, []);
  assert.match(JSON.stringify(result), /1\.499\.000|1499000/);
});
