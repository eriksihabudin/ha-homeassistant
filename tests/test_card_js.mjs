import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

class FakeElement {
  constructor(tagName = "div") {
    this.tagName = tagName.toUpperCase();
    this.id = "";
    this.className = "";
    this.value = "";
    this.checked = false;
    this.dataset = {};
    this.style = {
      setProperty: (k, v) => {
        this.style[k] = v;
      },
      getPropertyValue: (k) => (this.style[k] !== undefined ? String(this.style[k]) : ""),
    };
    this.children = [];
    this.parentElement = null;
    this._listeners = {};
    this._innerHTML = "";
    this.classList = {
      _set: new Set(),
      add: (...c) => c.forEach((x) => this.classList._set.add(x)),
      remove: (...c) => c.forEach((x) => this.classList._set.delete(x)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (this.classList._set.has(c)) this.classList._set.delete(c);
          else this.classList._set.add(c);
        } else if (force) {
          this.classList._set.add(c);
        } else {
          this.classList._set.delete(c);
        }
      },
      contains: (c) => this.classList._set.has(c),
    };
  }
  attachShadow() {
    this.shadowRoot = new FakeShadowRoot(this);
    return this.shadowRoot;
  }
  addEventListener(type, fn) {
    (this._listeners[type] ||= []).push(fn);
  }
  dispatchEvent(ev) {
    for (const fn of this._listeners[ev.type] || []) fn(ev);
    return true;
  }
  set innerHTML(html) {
    this._innerHTML = String(html);
  }
  get innerHTML() {
    return this._innerHTML;
  }
  querySelectorAll() {
    return [];
  }
  closest() {
    return null;
  }
}

class FakeShadowRoot extends FakeElement {
  constructor(host) {
    super("shadow-root");
    this.host = host;
    this._byId = new Map();
  }
  set innerHTML(html) {
    this._innerHTML = String(html);
    this._byId.clear();
    const idRe = /id="([^"]+)"/g;
    let m;
    while ((m = idRe.exec(this._innerHTML)) !== null) {
      if (!this._byId.has(m[1])) {
        const child = new FakeElement("div");
        child.id = m[1];
        this._byId.set(m[1], child);
      }
    }
  }
  get innerHTML() {
    return this._innerHTML;
  }
  getElementById(id) {
    return this._byId.get(id) || null;
  }
  querySelectorAll(selector) {
    if (selector === "input[type='checkbox']") {
      return [...this._innerHTML.matchAll(/data-key="([^"]+)"/g)].map((m) => {
        const el = new FakeElement("input");
        el.dataset.key = m[1];
        return el;
      });
    }
    return [];
  }
}

const registry = new Map();
globalThis.HTMLElement = FakeElement;
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
};
globalThis.customElements = {
  define(tag, cls) {
    registry.set(tag, cls);
  },
  get(tag) {
    return registry.get(tag);
  },
};
globalThis.document = {
  createElement(tag) {
    const Cls = registry.get(tag);
    return Cls ? new Cls() : new FakeElement(tag);
  },
};
globalThis.window = { customCards: [] };

// 1. Coexistence test: load ZimaOS card AND Home Assistant card in the same global window!
const zimaPath = path.resolve("../ha-zimaos/custom_components/zimaos/frontend/zimaos-card.js");
await import(pathToFileURL(zimaPath).href);
const cardPath = path.resolve("custom_components/ha_self/frontend/homeassistant-card.js");
await import(pathToFileURL(cardPath).href);

const HASelfCard = registry.get("homeassistant-card");
const HASelfCardEditor = registry.get("homeassistant-card-editor");

assert.ok(HASelfCard);
assert.ok(HASelfCardEditor);
assert.equal(globalThis.window.customCards.length, 2);
assert.ok(globalThis.window.customCards.some((c) => c.type === "zimaos-card"));
assert.ok(globalThis.window.customCards.some((c) => c.type === "homeassistant-card"));

// 2. Stub config & Visual Editor
const stubCfg = HASelfCard.getStubConfig({
  devices: {
    dev1: { id: "dev1", identifiers: [["ha_self", "entry1"]], name: "Rumah Pintar (Local)" },
  },
});
assert.equal(stubCfg.device_id, "dev1");
assert.equal(stubCfg.layout, "tabbed");
assert.equal(stubCfg.color_theme, "auto");
assert.equal(stubCfg.theme_mode, "auto");
assert.equal(stubCfg.network_style, "fiber");
assert.equal(stubCfg.network_speed_mode, "realtime");

const editor = HASelfCard.getConfigElement();
assert.ok(editor instanceof HASelfCardEditor);
editor.setConfig(stubCfg);
assert.ok(editor.shadowRoot.innerHTML.includes("Mode Tampilan"));
assert.ok(editor.shadowRoot.getElementById("ed-color-theme"));
assert.ok(editor.shadowRoot.getElementById("ed-theme-mode"));
assert.ok(editor.shadowRoot.getElementById("ed-net-style"));
assert.ok(editor.shadowRoot.getElementById("ed-net-speed"));

const editorChanges = [];
editor.addEventListener("config-changed", (ev) => editorChanges.push(ev.detail.config));
const colorSel = editor.shadowRoot.getElementById("ed-color-theme");
colorSel.value = "ha_blue";
colorSel.dispatchEvent({ type: "change", target: colorSel });
assert.equal(editorChanges.pop().color_theme, "ha_blue");
assert.equal(editor.shadowRoot.getElementById("ed-swatch-dot").style.background, "#038fc7");

// Focus stability during repeated hass updates
const titleInput = editor.shadowRoot.getElementById("ed-title");
titleInput.value = "Server Rumah";
editor.shadowRoot.activeElement = titleInput;
editor.hass = {
  devices: {
    devDirty: {
      id: "devDirty",
      identifiers: [["ha_self", "legacy"]],
      name: "cat: /proc/device-tree: No such file or directory",
      model: "Home Assistant",
    },
  },
};
assert.strictEqual(editor.shadowRoot.getElementById("ed-title"), titleInput);
assert.equal(titleInput.value, "Server Rumah");
assert.ok(!editor.shadowRoot.getElementById("ed-dev").innerHTML.includes("/proc/device-tree"));
editor.disconnectedCallback();

// 3. Full card rendering, 4 tabs, XSS, bay inspector, controls, and confirmation sheet
const card = new HASelfCard();
card.setConfig({ type: "custom:homeassistant-card" });

const serviceCalls = [];
const mockHass = {
  themes: { darkMode: true },
  devices: {
    dev1: { id: "dev1", identifiers: [["ha_self", "entry1"]], name: "Rumah Pintar (Local)", model: "Home Assistant OS" },
  },
  entities: {
    "sensor.ha_info": { entity_id: "sensor.ha_info", platform: "ha_self", device_id: "dev1" },
    "binary_sensor.ha_online": { entity_id: "binary_sensor.ha_online", platform: "ha_self", device_id: "dev1" },
    "binary_sensor.ha_safe": { entity_id: "binary_sensor.ha_safe", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_cpu": { entity_id: "sensor.ha_cpu", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_mem": { entity_id: "sensor.ha_mem", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_storage": { entity_id: "sensor.ha_storage", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_db": { entity_id: "sensor.ha_db", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_down": { entity_id: "sensor.ha_down", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_up": { entity_id: "sensor.ha_up", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_evt": { entity_id: "sensor.ha_evt", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_ent": { entity_id: "sensor.ha_ent", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_autos": { entity_id: "sensor.ha_autos", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_ints": { entity_id: "sensor.ha_ints", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_upds": { entity_id: "sensor.ha_upds", platform: "ha_self", device_id: "dev1" },
    "switch.ha_auto_heal": { entity_id: "switch.ha_auto_heal", platform: "ha_self", device_id: "dev1" },
    "switch.ha_addon_mqtt": { entity_id: "switch.ha_addon_mqtt", platform: "ha_self", device_id: "dev1" },
    "button.ha_refresh": { entity_id: "button.ha_refresh", platform: "ha_self", device_id: "dev1" },
    "button.ha_restart": { entity_id: "button.ha_restart", platform: "ha_self", device_id: "dev1" },
    "button.ha_reboot": { entity_id: "button.ha_reboot", platform: "ha_self", device_id: "dev1" },
  },
  states: {
    "sensor.ha_info": {
      entity_id: "sensor.ha_info",
      state: "Home Assistant OS",
      attributes: {
        entity_role: "system_info",
        entry_id: "entry1",
        mode: "local",
        location_name: "Rumah Pintar",
        hostname: "homeassistant",
        installation_type: "Home Assistant OS",
        arch: "x86_64",
        core_version: "2026.12.1",
        os_version: "14.2",
        supervisor_version: "2026.11.0",
        python_version: "3.13.2",
        supervisor_available: true,
        healthy: true,
        supported: true,
        update_available: true,
        addons_available: true,
        addons: [{ slug: "core_mosquitto", name: "Mosquitto", version: "6.4.1", running: true, update_available: false }],
      },
    },
    "binary_sensor.ha_online": { entity_id: "binary_sensor.ha_online", state: "on", attributes: { entity_role: "system_online" } },
    "binary_sensor.ha_safe": { entity_id: "binary_sensor.ha_safe", state: "off", attributes: { entity_role: "safe_mode" } },
    "sensor.ha_cpu": { entity_id: "sensor.ha_cpu", state: "24.2", attributes: { entity_role: "cpu_usage", cores: 4, load_1m: 0.45 } },
    "sensor.ha_mem": { entity_id: "sensor.ha_mem", state: "48.0", attributes: { entity_role: "memory_usage", used_gb: 3.84, total_gb: 8.0, core_rss_mb: 312 } },
    "sensor.ha_storage": {
      entity_id: "sensor.ha_storage",
      state: "32.0",
      attributes: {
        entity_role: "storage_usage",
        used_gb: 41.0,
        total_gb: 128.0,
        free_gb: 87.0,
        volumes: [{ id: "config", name: "Config", mount_point: "/config", fs_type: "ext4", used_gb: 41.0, total_gb: 128.0, used_pct: 32.0, healthy: true }],
        system_bays: [
          { id: "config_storage", name: "Storage", kind: "STORAGE", metric: "32%", meta: "ext4", healthy: true, detail: "Terpakai 41 GB dari 128 GB" },
          { id: "recorder_db", name: "Recorder", kind: "SQLITE", metric: "420 MB", meta: "WAL 8 MB", healthy: true, detail: "SQLite 420 MB" },
        ],
        recorder: { engine: "SQLite", db_found: true, db_size_mb: 420.0, wal_size_mb: 8.0 },
        logs: { log_size_mb: 1.2, warnings: 1, errors: 0, recent_errors: [] },
        backups: { count: 3, total_size_gb: 2.1, items: [{ slug: "b1", name: "Daily Backup", size_mb: 720, date: "2026-12-16T01:00:00Z", type: "full" }] },
      },
    },
    "sensor.ha_db": { entity_id: "sensor.ha_db", state: "420.0", attributes: { entity_role: "db_size" } },
    "sensor.ha_down": { entity_id: "sensor.ha_down", state: "42.5", attributes: { entity_role: "net_download", interfaces: ["eth0"] } },
    "sensor.ha_up": { entity_id: "sensor.ha_up", state: "11.2", attributes: { entity_role: "net_upload", interfaces: ["eth0"] } },
    "sensor.ha_evt": { entity_id: "sensor.ha_evt", state: "88", attributes: { entity_role: "event_rate" } },
    "sensor.ha_ent": { entity_id: "sensor.ha_ent", state: "320", attributes: { entity_role: "entities_total", devices_total: 40, areas_total: 7, unavailable_list: [] } },
    "sensor.ha_autos": {
      entity_id: "sensor.ha_autos",
      state: "1",
      attributes: {
        entity_role: "automations_active",
        total: 2,
        enabled: 1,
        disabled: 1,
        automations: [
          { entity_id: "automation.porch", name: "<script>xss</script> Porch Light", enabled: true, state: "on", mode: "single" },
          { entity_id: "automation.away", name: "Away Mode", enabled: false, state: "off", mode: "single" },
        ],
      },
    },
    "sensor.ha_ints": {
      entity_id: "sensor.ha_ints",
      state: "2",
      attributes: {
        entity_role: "integrations_loaded",
        total: 2,
        loaded: 2,
        error: 0,
        integrations: [
          { entry_id: "e_mqtt", domain: "mqtt", title: "MQTT", state: "loaded", is_custom: false },
          { entry_id: "e_ha", domain: "ha_self", title: "Home Assistant Self", state: "loaded", is_custom: true },
        ],
      },
    },
    "sensor.ha_upds": { entity_id: "sensor.ha_upds", state: "1", attributes: { entity_role: "updates_pending", updates: [] } },
    "switch.ha_auto_heal": { entity_id: "switch.ha_auto_heal", state: "off", attributes: { entity_role: "auto_heal" } },
    "switch.ha_addon_mqtt": { entity_id: "switch.ha_addon_mqtt", state: "on", attributes: { entity_role: "addon_switch", slug: "core_mosquitto" } },
    "button.ha_refresh": { entity_id: "button.ha_refresh", state: "unknown", attributes: { entity_role: "refresh" } },
    "button.ha_restart": { entity_id: "button.ha_restart", state: "unknown", attributes: { entity_role: "restart_core" } },
    "button.ha_reboot": { entity_id: "button.ha_reboot", state: "unknown", attributes: { entity_role: "reboot_host" } },
  },
  callService(domain, service, data) {
    serviceCalls.push({ domain, service, data });
  },
};

card.hass = mockHass;
const sr = card.shadowRoot;
assert.ok(sr.getElementById("sec-header").innerHTML.includes("Rumah Pintar"));
assert.ok(!sr.getElementById("sec-header").innerHTML.includes('data-action="restart-core"'));
assert.ok(!sr.getElementById("sec-header").innerHTML.includes('data-action="refresh"'));
assert.ok(sr.getElementById("sec-system").innerHTML.includes('data-action="restart-core"'));
assert.ok(sr.getElementById("sec-system").innerHTML.includes('data-action="reboot-host"'));
assert.ok(sr.getElementById("sec-resources").innerHTML.includes("24%"));
assert.ok(sr.getElementById("sec-network").innerHTML.includes("42.50"));
assert.ok(sr.getElementById("sec-storage").innerHTML.includes("420.00 MB"));

// System Bay Inspector
card._handleClick({ target: { closest: () => ({ dataset: { action: "inspect-bay", bayId: "recorder_db" } }) } });
assert.ok(sr.getElementById("sec-bays").innerHTML.includes("SQLite 420 MB"));

// Jump to Automations + XSS guard
card._handleClick({ target: { closest: () => ({ dataset: { action: "jump-autos", filter: "all" } }) } });
assert.equal(sr.getElementById("tab-automations").classList.contains("hidden"), false);
assert.ok(sr.getElementById("sec-autos").innerHTML.includes("&lt;script&gt;xss&lt;/script&gt; Porch Light"));
assert.ok(!sr.getElementById("sec-autos").innerHTML.includes("<script>xss</script>"));

// Trigger & Toggle Automation
card._handleClick({ target: { closest: () => ({ dataset: { action: "trigger-automation", entity: "automation.porch" } }) } });
assert.equal(serviceCalls.pop().service, "trigger_automation");

card._handleClick({ target: { closest: () => ({ dataset: { action: "toggle-automation", entity: "automation.porch", switchEntity: "", enabled: "1" } }) } });
const togCall = serviceCalls.pop();
assert.equal(togCall.domain, "ha_self");
assert.equal(togCall.service, "toggle_automation");
assert.equal(togCall.data.enable, false);

// Integrations filter & reload
card._handleClick({ target: { closest: () => ({ dataset: { action: "filter-autos", filter: "integrations" } }) } });
assert.ok(sr.getElementById("sec-autos").innerHTML.includes("MQTT"));
card._handleClick({ target: { closest: () => ({ dataset: { action: "reload-integration", entryId: "e_mqtt" } }) } });
assert.equal(serviceCalls.pop().data.target_entry_id, "e_mqtt");

// 2-step safe Restart Core & Reboot Host confirmation sheet
const restartBtn = { dataset: { action: "restart-core" } };
card._handleClick({ target: { closest: () => restartBtn } });
assert.equal(card._restartCorePending, true);
assert.ok(sr.getElementById("sec-system").innerHTML.includes("m3-dialog-card"));
card._handleClick({ target: { closest: () => ({ dataset: { action: "cancel-power" } }) } });
assert.equal(card._restartCorePending, false);
card._handleClick({ target: { closest: () => restartBtn } });
card._handleClick({ target: { closest: () => restartBtn } });
assert.equal(serviceCalls.pop().data.entity_id, "button.ha_restart");

// Color theme & all 6 network styles + realtime speed reactivity
for (const themeKey of ["auto", "ha_blue", "zimaos", "teal", "violet", "amber", "rose", "monochrome"]) {
  card.setConfig({ type: "custom:homeassistant-card", color_theme: themeKey, theme_mode: "light" });
  card.hass = mockHass;
  assert.ok(sr.getElementById("card-root").className.includes(`theme-${themeKey}`));
}

const bridgeSlot = sr.getElementById("net-bridge-slot");
for (const [styleKey, marker] of [
  ["fiber", "fiber-comet"],
  ["ethernet", "eth-chev"],
  ["spectrum", "sp-bar"],
  ["rail", "mid-pill"],
  ["wavy", "wavy-cap"],
]) {
  card.setConfig({ type: "custom:homeassistant-card", network_style: styleKey, network_speed_mode: "realtime" });
  card.hass = mockHass;
  assert.equal(bridgeSlot.classList.contains("hidden"), false);
  assert.ok(bridgeSlot.innerHTML.includes(marker));
}
card.setConfig({ type: "custom:homeassistant-card", network_style: "none" });
card.hass = mockHass;
assert.equal(bridgeSlot.classList.contains("hidden"), true);

// 4. Real-world discovery: hass.entities without `platform` field & entity_ids without "ha_self"
const realWorldHass = {
  themes: { darkMode: true },
  devices: {
    devReal: { id: "devReal", identifiers: [["ha_self", "entry_real"]], name: "Rumah Pintar (Local)", model: "Home Assistant OS" },
  },
  entities: {
    "sensor.rumah_pintar_local_info_system": { entity_id: "sensor.rumah_pintar_local_info_system", device_id: "devReal" },
    "sensor.rumah_pintar_local_cpu_usage": { entity_id: "sensor.rumah_pintar_local_cpu_usage", device_id: "devReal" },
    "sensor.rumah_pintar_local_memory_usage": { entity_id: "sensor.rumah_pintar_local_memory_usage", device_id: "devReal" },
    "sensor.rumah_pintar_local_integrations_loaded": { entity_id: "sensor.rumah_pintar_local_integrations_loaded", device_id: "devReal" },
    "button.rumah_pintar_local_quick_reload_failed_integrations": { entity_id: "button.rumah_pintar_local_quick_reload_failed_integrations", device_id: "devReal" },
  },
  states: {
    "sensor.rumah_pintar_local_info_system": {
      entity_id: "sensor.rumah_pintar_local_info_system",
      state: "Home Assistant OS",
      attributes: { entity_role: "system_info", entry_id: "entry_real", location_name: "Rumah Pintar", core_version: "2026.12.2", installation_type: "Home Assistant OS" },
    },
    "sensor.rumah_pintar_local_cpu_usage": {
      entity_id: "sensor.rumah_pintar_local_cpu_usage",
      state: "32.2",
      attributes: { entity_role: "cpu_usage", cores: 8, load_1m: 1.42 },
    },
    "sensor.rumah_pintar_local_memory_usage": {
      entity_id: "sensor.rumah_pintar_local_memory_usage",
      state: "60.7",
      attributes: { entity_role: "memory_usage", used_gb: 9.42, total_gb: 15.51, core_rss_mb: 711.7 },
    },
    "sensor.rumah_pintar_local_integrations_loaded": {
      entity_id: "sensor.rumah_pintar_local_integrations_loaded",
      state: "1",
      attributes: {
        entity_role: "integrations_loaded",
        total: 2,
        loaded: 1,
        error: 1,
        integrations: [
          { entry_id: "ok_1", domain: "mqtt", title: "Alpha MQTT", state: "loaded", is_custom: false },
          { entry_id: "err_1", domain: "zha", title: "ZHA Zigbee", state: "setup_error", is_custom: false },
        ],
      },
    },
    "button.rumah_pintar_local_quick_reload_failed_integrations": {
      entity_id: "button.rumah_pintar_local_quick_reload_failed_integrations",
      state: "unknown",
      attributes: { entity_role: "reload_failed" },
    },
  },
  callService(domain, service, data) {
    serviceCalls.push({ domain, service, data });
  },
};

const realCard = new HASelfCard();
const dispatchedEvents = [];
realCard.dispatchEvent = (ev) => {
  dispatchedEvents.push(ev);
  return true;
};
realCard.setConfig({ type: "custom:homeassistant-card" });
realCard.hass = realWorldHass;
assert.equal(realCard._discovered._isPreview, false);
assert.ok(realCard.shadowRoot.getElementById("sec-resources").innerHTML.includes("32%"));
assert.ok(realCard.shadowRoot.getElementById("sec-resources").innerHTML.includes("61%"));
assert.ok(!realCard.shadowRoot.getElementById("sec-header").innerHTML.includes("Mode Pratinjau"));
assert.ok(realCard.shadowRoot.getElementById("sec-stats").innerHTML.includes("Integrasi (1 Err)"));

// Verify failed integrations sort first & reload-failed triggers bulk reload button
realCard._handleClick({ target: { closest: () => ({ dataset: { action: "jump-autos", filter: "integrations" } }) } });
const autosHtml = realCard.shadowRoot.getElementById("sec-autos").innerHTML;
assert.ok(autosHtml.indexOf("ZHA Zigbee") < autosHtml.indexOf("Alpha MQTT"));
realCard._handleClick({ target: { closest: () => ({ dataset: { action: "reload-failed" } }) } });
assert.equal(serviceCalls.pop().data.entity_id, "button.rumah_pintar_local_quick_reload_failed_integrations");

// Verify hass-more-info dispatch
realCard._handleClick({ target: { closest: () => ({ dataset: { action: "more-info", entity: "sensor.rumah_pintar_local_cpu_usage" } }) } });
assert.equal(dispatchedEvents.pop().detail.entityId, "sensor.rumah_pintar_local_cpu_usage");

// 5. Fallback when hass.entities is completely empty (both attribute-based & v1.0.0 prefix-based)
const legacyStatesOnlyHass = {
  devices: {},
  entities: {},
  states: realWorldHass.states,
};
const legacyCard = new HASelfCard();
legacyCard.setConfig({ type: "custom:homeassistant-card" });
legacyCard.hass = legacyStatesOnlyHass;
assert.equal(legacyCard._discovered._isPreview, false);
assert.equal(legacyCard._discovered.cpuUsage.entity_id, "sensor.rumah_pintar_local_cpu_usage");

// 6. v1.1.0 Modular Card Modes, Drag & Drop Layout/Header Reorder, More-Info & Scroll-Jump Fixes
const modEditor = HASelfCard.getConfigElement();
const modEdChanges = [];
modEditor.addEventListener("config-changed", (ev) => modEdChanges.push(ev.detail.config));
modEditor.setConfig(stubCfg);
modEditor.hass = mockHass;

const edModeSel = modEditor.shadowRoot.getElementById("ed-card-mode");
assert.ok(edModeSel);
edModeSel.value = "network";
edModeSel.dispatchEvent({ type: "change", target: edModeSel });
assert.equal(modEdChanges.at(-1).card_mode, "network");
assert.equal(modEditor.shadowRoot.getElementById("ed-mod-hint").classList.contains("hidden"), false);

edModeSel.value = "full";
edModeSel.dispatchEvent({ type: "change", target: edModeSel });
assert.equal(modEdChanges.at(-1).card_mode, "full");
assert.equal(modEditor.shadowRoot.getElementById("ed-mod-hint").classList.contains("hidden"), true);

// Section arrow reorder & Drag & Drop reorder
const upNetBtn = modEditor.shadowRoot.getElementById("sec-up-network");
assert.ok(upNetBtn);
upNetBtn.dispatchEvent({ type: "click" });
assert.deepEqual(modEdChanges.at(-1).section_order, ["network", "resources", "bays", "stats"]);

const resRow = modEditor.shadowRoot.getElementById("sec-row-resources");
const statsRow = modEditor.shadowRoot.getElementById("sec-row-stats");
resRow.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
statsRow.dispatchEvent({ type: "drop", preventDefault() {} });
assert.deepEqual(modEdChanges.at(-1).section_order, ["network", "bays", "stats", "resources"]);

// Header chip toggle & Drag & Drop reorder
modEditor.setConfig({ ...modEdChanges.at(-1), header_items: ["install_type", "core_version", "uptime"] });
const chipCpu = modEditor.shadowRoot.getElementById("hdr-chip-cpu");
const chipHost = modEditor.shadowRoot.getElementById("hdr-chip-hostname");
chipCpu.dispatchEvent({ type: "click" });
chipHost.dispatchEvent({ type: "click" });
assert.deepEqual(modEdChanges.at(-1).header_items, ["install_type", "core_version", "uptime", "cpu", "hostname"]);
chipHost.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
modEditor.shadowRoot.getElementById("hdr-chip-install_type").dispatchEvent({ type: "drop", preventDefault() {} });
assert.deepEqual(modEdChanges.at(-1).header_items, ["hostname", "install_type", "core_version", "uptime", "cpu"]);

// Custom header items + header element toggles + section order CSS on Card
const modCard = new HASelfCard();
const modMoreEvents = [];
modCard.addEventListener("hass-more-info", (ev) => modMoreEvents.push(ev.detail.entityId));
modCard.setConfig({
  type: "custom:homeassistant-card",
  header_items: ["hostname", "cpu", "memory", "storage", "db_size", "events", "entities", "integrations", "updates"],
  section_order: ["stats", "bays", "network", "resources"],
});
modCard.hass = {
  ...mockHass,
  states: {
    ...mockHass.states,
    "sensor.ha_info": {
      ...mockHass.states["sensor.ha_info"],
      attributes: {
        ...mockHass.states["sensor.ha_info"].attributes,
        core_version: "2026.12.2",
        os_version: "18.4",
      },
    },
    "sensor.ha_backups": { entity_id: "sensor.ha_backups", state: "5", attributes: { entity_role: "backups_total" } },
    "sensor.ha_logs": { entity_id: "sensor.ha_logs", state: "2", attributes: { entity_role: "log_issues", errors: 0, warnings: 2 } },
  },
};
const modSr = modCard.shadowRoot;
const hdrHtmlMod = modSr.getElementById("sec-header").innerHTML;
assert.ok(hdrHtmlMod.includes("homeassistant"));
assert.ok(hdrHtmlMod.includes("CPU 24%"));
assert.ok(hdrHtmlMod.includes("RAM 48%"));
assert.ok(hdrHtmlMod.includes("Disk 32%"));
assert.ok(hdrHtmlMod.includes("DB 420 MB"));
assert.ok(hdrHtmlMod.includes("88 evt/mnt"));
assert.ok(hdrHtmlMod.includes("320 Entitas"));
assert.ok(hdrHtmlMod.includes("2/2 Integrasi"));
assert.ok(modSr.getElementById("sec-stats").style.getPropertyValue("order") === "0");
assert.ok(modSr.getElementById("sec-bays").style.getPropertyValue("order") === "1");
assert.ok(modSr.getElementById("sec-network-wrap").style.getPropertyValue("order") === "2");
assert.ok(modSr.getElementById("sec-resources").style.getPropertyValue("order") === "3");

// Click hostname chip to copy & click metric cards for hass-more-info
modCard._handleClick({ target: { closest: () => ({ dataset: { action: "copy-text", value: "homeassistant", label: "Hostname" } }) } });
assert.ok(modSr.getElementById("sec-toast").innerHTML.includes("Hostname disalin: homeassistant"));
assert.ok(modSr.getElementById("sec-resources").innerHTML.includes('data-action="more-info" data-entity="sensor.ha_cpu"'));
assert.ok(modSr.getElementById("sec-resources").innerHTML.includes('data-action="more-info" data-entity="sensor.ha_mem"'));
assert.ok(modSr.getElementById("sec-network").innerHTML.includes('data-action="more-info" data-entity="sensor.ha_down"'));
modCard._handleClick({ target: { closest: () => ({ dataset: { action: "more-info", entity: "sensor.ha_down" } }) } });
assert.equal(modMoreEvents.pop(), "sensor.ha_down");

// Hide header elements cleanly
modCard.setConfig({
  type: "custom:homeassistant-card",
  header_items: [],
  show_header_status: false,
  show_header_icon: false,
  show_header_banners: false,
});
const bareHdr = modSr.getElementById("sec-header").innerHTML;
assert.ok(!bareHdr.includes("hdr-sub"));
assert.ok(!bareHdr.includes("hero-eyebrow"));
assert.ok(!bareHdr.includes("ha-cookie-bg"));
assert.ok(!bareHdr.includes("hero-banners"));

// Standalone modular card mode & adaptive getCardSize / getGridOptions
modCard.setConfig({ type: "custom:homeassistant-card", card_mode: "network" });
assert.equal(modSr.getElementById("card-root").classList.contains("is-modular"), true);
assert.equal(modSr.getElementById("sec-header").classList.contains("hidden"), true);
assert.equal(modSr.getElementById("tab-bar").classList.contains("hidden"), true);
assert.equal(modSr.getElementById("sec-network-wrap").classList.contains("hidden"), false);
assert.equal(modSr.getElementById("sec-resources").classList.contains("hidden"), true);
assert.equal(modCard.getCardSize(), 4);
assert.deepEqual(modCard.getGridOptions(), { columns: 6, min_columns: 4, rows: 4, min_rows: 3 });

modCard.setConfig({ type: "custom:homeassistant-card", card_mode: "stats" });
assert.equal(modSr.getElementById("sec-stats").classList.contains("hidden"), false);
assert.ok(modSr.getElementById("sec-stats").innerHTML.includes('data-action="more-info" data-entity="sensor.ha_autos"'));
assert.equal(modCard.getCardSize(), 2);

modCard.setConfig({ type: "custom:homeassistant-card", card_mode: "header", header_items: ["cpu", "integrations"] });
assert.equal(modSr.getElementById("sec-header").classList.contains("hidden"), false);
assert.ok(modSr.getElementById("sec-header").innerHTML.includes('data-action="more-info" data-entity="sensor.ha_cpu"'));
assert.ok(modSr.getElementById("sec-header").innerHTML.includes('data-action="more-info" data-entity="sensor.ha_ints"'));

// Scroll-jump preservation, edge-button focus preservation, and differential setConfig
const edHtml = modEditor.shadowRoot.innerHTML;
assert.ok(edHtml.includes("overflow-anchor: none"));
assert.ok(edHtml.includes("position: relative; overflow: hidden;"));
assert.ok(edHtml.includes("inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0;"));
assert.ok(modSr.innerHTML.includes("overflow-anchor: none"));

const scrollEditor = HASelfCard.getConfigElement();
const scrollHost = { scrollHeight: 1600, clientHeight: 600, scrollTop: 340, parentElement: null };
scrollEditor.getRootNode = () => ({ host: scrollHost });
scrollEditor.setConfig({ ...stubCfg, header_items: ["install_type", "core_version"] });
scrollEditor.addEventListener("config-changed", () => {
  scrollHost.scrollTop = 1100;
});
scrollEditor.shadowRoot.getElementById("hdr-chip-uptime").dispatchEvent({ type: "click" });
assert.equal(scrollHost.scrollTop, 340);

scrollEditor.setConfig({ ...stubCfg, section_order: ["resources", "network", "bays", "stats"] });
const upNetScrollBtn = scrollEditor.shadowRoot.getElementById("sec-up-network");
const dnNetScrollBtn = scrollEditor.shadowRoot.getElementById("sec-down-network");
scrollEditor.shadowRoot.activeElement = upNetScrollBtn;
let focusedOpts = null;
dnNetScrollBtn.focus = (opts) => {
  focusedOpts = opts;
};
upNetScrollBtn.dispatchEvent({ type: "click" });
assert.equal(upNetScrollBtn.disabled, true);
assert.deepEqual(focusedOpts, { preventScroll: true });

// Differential setConfig preserves DOM on untouched sections (sec-bays)
const diffCard = new HASelfCard();
diffCard.setConfig({ type: "custom:homeassistant-card", device_id: "dev1", show_automations: true });
diffCard.hass = mockHass;
const diffSr = diffCard.shadowRoot;
const diffBaysEl = diffSr.getElementById("sec-bays");
const origBaysHtml = diffBaysEl.innerHTML;
let bayWrites = 0;
Object.defineProperty(diffBaysEl, "innerHTML", {
  get: () => origBaysHtml,
  set: () => {
    bayWrites += 1;
  },
});
diffCard.setConfig({
  type: "custom:homeassistant-card",
  device_id: "dev1",
  header_items: ["install_type", "uptime"],
  show_automations: false,
});
assert.equal(bayWrites, 0);
assert.ok(diffSr.getElementById("sec-header").innerHTML.includes("Home Assistant OS"));
assert.ok(diffSr.getElementById("tab-bar").innerHTML.includes("ringkasan") || !diffSr.getElementById("tab-bar").innerHTML.includes("Otomasi"));

assert.ok(!sr.getElementById("card-root").innerHTML.includes("Mode Pratinjau"));

// 7. v1.2.0 Per-Individual Chip/Tile/Bay/Badge Customization, Modular Chips Mode & Universal More-Info
const v12Ed = HASelfCard.getConfigElement();
const v12Changes = [];
v12Ed.addEventListener("config-changed", (ev) => v12Changes.push(ev.detail.config));
v12Ed.setConfig(stubCfg);
v12Ed.hass = mockHass;

// Stub config includes all 4 chip/tile arrays
assert.deepEqual(stubCfg.resource_chips, ["core_memory", "db_size", "event_rate", "entities", "log_issues"]);
assert.deepEqual(stubCfg.stat_items, ["automations", "integrations", "unavailable", "updates"]);
assert.deepEqual(stubCfg.bay_items, ["config_storage", "recorder_db", "integrations_core", "backups_logs"]);
assert.deepEqual(stubCfg.section_badges, ["resources_uptime", "network_meta", "bays_hint"]);

// Resource chips toggle, drag-and-drop, clear & reset
const resCpu = v12Ed.shadowRoot.getElementById("res-chip-cpu");
const resLoad = v12Ed.shadowRoot.getElementById("res-chip-cpu_load");
const resFree = v12Ed.shadowRoot.getElementById("res-chip-storage_free");
resCpu.dispatchEvent({ type: "click" });
resLoad.dispatchEvent({ type: "click" });
resFree.dispatchEvent({ type: "click" });
assert.ok(v12Changes.at(-1).resource_chips.includes("cpu"));
assert.ok(v12Changes.at(-1).resource_chips.includes("cpu_load"));
assert.ok(v12Changes.at(-1).resource_chips.includes("storage_free"));
resFree.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
v12Ed.shadowRoot.getElementById("res-chip-core_memory").dispatchEvent({ type: "drop", preventDefault() {} });
assert.equal(v12Changes.at(-1).resource_chips[0], "storage_free");
v12Ed.shadowRoot.getElementById("res-clear").dispatchEvent({ type: "click" });
assert.deepEqual(v12Changes.at(-1).resource_chips, []);
v12Ed.shadowRoot.getElementById("res-reset").dispatchEvent({ type: "click" });
assert.deepEqual(v12Changes.at(-1).resource_chips, ["core_memory", "db_size", "event_rate", "entities", "log_issues"]);

// Stat tiles toggle, drag-and-drop, clear & reset
const statBackups = v12Ed.shadowRoot.getElementById("stat-chip-backups");
const statAddons = v12Ed.shadowRoot.getElementById("stat-chip-addons");
statBackups.dispatchEvent({ type: "click" });
statAddons.dispatchEvent({ type: "click" });
assert.ok(v12Changes.at(-1).stat_items.includes("backups"));
assert.ok(v12Changes.at(-1).stat_items.includes("addons"));
statAddons.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
v12Ed.shadowRoot.getElementById("stat-chip-automations").dispatchEvent({ type: "drop", preventDefault() {} });
assert.equal(v12Changes.at(-1).stat_items[0], "addons");
v12Ed.shadowRoot.getElementById("stat-clear").dispatchEvent({ type: "click" });
assert.deepEqual(v12Changes.at(-1).stat_items, []);
v12Ed.shadowRoot.getElementById("stat-reset").dispatchEvent({ type: "click" });
assert.deepEqual(v12Changes.at(-1).stat_items, ["automations", "integrations", "unavailable", "updates"]);

// Bay items toggle, drag-and-drop, clear & reset
const bayRec = v12Ed.shadowRoot.getElementById("bay-chip-recorder_db");
const baySt = v12Ed.shadowRoot.getElementById("bay-chip-config_storage");
bayRec.dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
baySt.dispatchEvent({ type: "drop", preventDefault() {} });
assert.deepEqual(v12Changes.at(-1).bay_items.slice(0, 2), ["recorder_db", "config_storage"]);
v12Ed.shadowRoot.getElementById("bay-clear").dispatchEvent({ type: "click" });
assert.deepEqual(v12Changes.at(-1).bay_items, []);
v12Ed.shadowRoot.getElementById("bay-reset").dispatchEvent({ type: "click" });
assert.deepEqual(v12Changes.at(-1).bay_items, ["config_storage", "recorder_db", "integrations_core", "backups_logs"]);

// Section badges toggle, clear & reset + scroll preservation on res-chip click
v12Ed.shadowRoot.getElementById("badge-chip-network_meta").dispatchEvent({ type: "click" });
assert.equal(v12Changes.at(-1).section_badges.includes("network_meta"), false);
v12Ed.shadowRoot.getElementById("badge-clear").dispatchEvent({ type: "click" });
assert.deepEqual(v12Changes.at(-1).section_badges, []);
v12Ed.shadowRoot.getElementById("badge-reset").dispatchEvent({ type: "click" });
assert.deepEqual(v12Changes.at(-1).section_badges, ["resources_uptime", "network_meta", "bays_hint"]);

const chipScrollEd = HASelfCard.getConfigElement();
const chipScrollHost = { scrollHeight: 1900, clientHeight: 620, scrollTop: 520, parentElement: null };
chipScrollEd.getRootNode = () => ({ host: chipScrollHost });
chipScrollEd.setConfig({ ...stubCfg, resource_chips: ["cpu_temp"] });
chipScrollEd.addEventListener("config-changed", () => {
  chipScrollHost.scrollTop = 1280;
});
chipScrollEd.shadowRoot.getElementById("res-chip-db_size").dispatchEvent({ type: "click" });
assert.equal(chipScrollHost.scrollTop, 520);

// Rich hass state covering volumes, health_problem, logs (0 Err / 0 Warn), addons, storage_free
const fullHass = {
  ...mockHass,
  entities: {
    ...mockHass.entities,
    "binary_sensor.ha_health": { entity_id: "binary_sensor.ha_health", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_vol_config": { entity_id: "sensor.ha_vol_config", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_free": { entity_id: "sensor.ha_free", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_backups": { entity_id: "sensor.ha_backups", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_logs": { entity_id: "sensor.ha_logs", platform: "ha_self", device_id: "dev1" },
    "sensor.ha_addons": { entity_id: "sensor.ha_addons", platform: "ha_self", device_id: "dev1" },
  },
  states: {
    ...mockHass.states,
    "binary_sensor.ha_health": { entity_id: "binary_sensor.ha_health", state: "off", attributes: { entity_role: "health_problem", healthy: true, supported: true } },
    "sensor.ha_vol_config": { entity_id: "sensor.ha_vol_config", state: "32.0", attributes: { entity_role: "volume_usage", volume_id: "config" } },
    "sensor.ha_free": { entity_id: "sensor.ha_free", state: "87.0", attributes: { entity_role: "storage_free" } },
    "sensor.ha_backups": { entity_id: "sensor.ha_backups", state: "3", attributes: { entity_role: "backups_total" } },
    "sensor.ha_logs": { entity_id: "sensor.ha_logs", state: "0", attributes: { entity_role: "log_issues", errors: 0, warnings: 0 } },
    "sensor.ha_addons": { entity_id: "sensor.ha_addons", state: "1", attributes: { entity_role: "addons_running", total: 2, running: 1 } },
    "sensor.ha_storage": {
      ...mockHass.states["sensor.ha_storage"],
      attributes: {
        ...mockHass.states["sensor.ha_storage"].attributes,
        free_gb: 87.0,
        logs: { log_size_mb: 1.2, warnings: 0, errors: 0, recent_errors: [] },
      },
    },
  },
};

// Modular card_mode: "chips" + custom ordered resource_chips + log_issues at 0 Err / 0 Warn
const chipsCard = new HASelfCard();
const chipsMore = [];
chipsCard.addEventListener("hass-more-info", (ev) => chipsMore.push(ev.detail.entityId));
chipsCard.setConfig({
  type: "custom:homeassistant-card",
  card_mode: "chips",
  resource_chips: ["log_issues", "cpu_load", "storage_free", "addons", "hostname"],
});
chipsCard.hass = fullHass;
const chipsHtml = chipsCard.shadowRoot.getElementById("sec-chips").innerHTML;
assert.ok(chipsHtml.includes("Log: 0 Err / 0 Warn"));
assert.ok(chipsHtml.includes("Load: 0.45"));
assert.ok(chipsHtml.includes("Bebas: 87.0 GB"));
assert.ok(chipsHtml.includes("Add-on: 1/2"));
assert.ok(chipsHtml.includes("homeassistant"));
assert.ok(chipsHtml.indexOf("Log: 0 Err / 0 Warn") < chipsHtml.indexOf("Load: 0.45"));
assert.equal(chipsCard.getCardSize(), 2);
assert.deepEqual(chipsCard.getGridOptions(), { columns: 6, min_columns: 4, rows: 2, min_rows: 1 });
chipsCard.setConfig({ type: "custom:homeassistant-card", card_mode: "chips", resource_chips: [] });
assert.ok(chipsCard.shadowRoot.getElementById("sec-chips").innerHTML.includes("Belum ada chip sensor"));

// Custom stat_items, bay_items, section_badges, and universal hass-more-info targets
const v12Card = new HASelfCard();
const v12More = [];
v12Card.addEventListener("hass-more-info", (ev) => v12More.push(ev.detail.entityId));
v12Card.setConfig({
  type: "custom:homeassistant-card",
  layout: "stacked",
  header_items: ["integrations", "updates", "storage_free", "addons", "backups"],
  stat_items: ["backups"],
  bay_items: ["recorder_db"],
  section_badges: [],
});
v12Card.hass = fullHass;
const v12Sr = v12Card.shadowRoot;
assert.ok(v12Sr.getElementById("sec-header").innerHTML.includes('class="ha-badge-btn clickable" data-action="more-info" data-entity="binary_sensor.ha_online"'));
assert.ok(v12Sr.getElementById("sec-header").innerHTML.includes('data-action="more-info" data-entity="sensor.ha_ints"'));
assert.ok(v12Sr.getElementById("sec-header").innerHTML.includes("Bebas 87.0 GB"));
assert.ok(v12Sr.getElementById("sec-header").innerHTML.includes("1/2 Add-on"));
assert.equal(v12Sr.getElementById("net-iface-meta").classList.contains("hidden"), true);
assert.equal(v12Sr.getElementById("net-bridge-slot").dataset.action, "more-info");
assert.equal(v12Sr.getElementById("net-bridge-slot").dataset.entity, "sensor.ha_down");

// Check bay order/filter, single stat tile .cols-1 & stacked fallback to more-info
const bayHtml = v12Sr.getElementById("sec-bays").innerHTML;
assert.ok(bayHtml.includes("Recorder") && !bayHtml.includes('data-bay-id="config_storage"'));
assert.ok(bayHtml.includes('cols-1') && bayHtml.includes('data-action="more-info" data-entity="binary_sensor.ha_health"'));
const statHtml = v12Sr.getElementById("sec-stats").innerHTML;
assert.ok(statHtml.includes("stat-grid cols-1") && statHtml.includes('data-action="more-info" data-entity="sensor.ha_backups"'));

// Check Storage tab volumes (using volumeSensors), backups, and System tab all rows clickable
const stHtml = v12Sr.getElementById("sec-storage").innerHTML;
assert.ok(stHtml.includes('data-action="more-info" data-entity="sensor.ha_vol_config"'));
assert.ok(stHtml.includes("Backup Home Assistant (3)"));
assert.ok(stHtml.includes('data-action="more-info" data-entity="sensor.ha_backups"'));
const sysHtml = v12Sr.getElementById("sec-system").innerHTML;
assert.ok(sysHtml.includes('data-action="more-info" data-entity="sensor.ha_info"'));
assert.ok(sysHtml.includes('data-action="more-info" data-entity="binary_sensor.ha_health"'));
assert.ok(sysHtml.includes('data-action="more-info" data-entity="switch.ha_auto_heal"'));

// Check Integrasi & Add-ons expanded detail buttons
v12Card._autoFilter = "integrations";
v12Card._expandedItemId = "e_mqtt";
v12Card._renderAutomationsList(v12Card._discovered);
assert.ok(v12Sr.getElementById("sec-autos").innerHTML.includes('Riwayat Integrasi'));
v12Card._autoFilter = "addons";
v12Card._expandedItemId = "core_mosquitto";
v12Card._renderAutomationsList(v12Card._discovered);
assert.ok(v12Sr.getElementById("sec-autos").innerHTML.includes('data-entity="switch.ha_addon_mqtt"'));

// Check Text-node-like event target without .closest falls back to parentElement
v12Card._handleClick({ target: { parentElement: { closest: () => ({ dataset: { action: "more-info", entity: "sensor.ha_vol_config" } }) } } });
assert.equal(v12More.pop(), "sensor.ha_vol_config");

// Check Preview -> Live _fp invalidation (no stale sensor.ha_self_* attributes left behind!)
const transitionCard = new HASelfCard();
transitionCard.setConfig({ type: "custom:homeassistant-card" });
assert.equal(transitionCard._discovered._isPreview, true);
assert.ok(transitionCard.shadowRoot.getElementById("sec-resources").innerHTML.includes("sensor.ha_self_cpu_usage"));
// Click in preview shows helpful toast instead of silent drop
transitionCard._handleClick({ target: { closest: () => ({ dataset: { action: "more-info", entity: "sensor.ha_self_cpu_usage" } }) } });
assert.ok(transitionCard.shadowRoot.getElementById("sec-toast").innerHTML.includes("Mode Pratinjau"));
// Transition to live hass wipes stale preview entity_ids from every section
transitionCard.hass = fullHass;
assert.equal(transitionCard._discovered._isPreview, false);
assert.ok(!transitionCard.shadowRoot.getElementById("sec-resources").innerHTML.includes("sensor.ha_self_cpu_usage"));
assert.ok(transitionCard.shadowRoot.getElementById("sec-resources").innerHTML.includes("sensor.ha_cpu"));

// Device discovery fallback when hass.devices lacks `identifiers`
const noIdentHass = {
  devices: { devX: { id: "devX", name: "Rumah Tanpa Identifiers", model: "Home Assistant OS" } },
  entities: {
    "sensor.x_info": { entity_id: "sensor.x_info", platform: "ha_self", device_id: "devX" },
    "sensor.x_cpu": { entity_id: "sensor.x_cpu", platform: "ha_self", device_id: "devX" },
  },
  states: {
    "sensor.x_info": { entity_id: "sensor.x_info", state: "Home Assistant OS", attributes: { entity_role: "system_info", core_version: "2026.12.2", location_name: "Rumah X" } },
    "sensor.x_cpu": { entity_id: "sensor.x_cpu", state: "15.0", attributes: { entity_role: "cpu_usage" } },
  },
};
assert.equal(HASelfCard._findFirstDeviceId(noIdentHass), "devX");
const noIdentEd = HASelfCard.getConfigElement();
noIdentEd.setConfig(stubCfg);
noIdentEd.hass = noIdentHass;
assert.ok(noIdentEd.shadowRoot.getElementById("ed-dev").innerHTML.includes("Rumah Tanpa Identifiers"));
const noIdentCard = new HASelfCard();
noIdentCard.setConfig({ type: "custom:homeassistant-card" });
noIdentCard.hass = noIdentHass;
assert.equal(noIdentCard._discovered._isPreview, false);
assert.equal(noIdentCard._discovered.cpuUsage.entity_id, "sensor.x_cpu");

// 8. v1.2.1 Ruijie-matched compact header, clean eyebrow, default banners=false & exclusive-role fallback
assert.deepEqual(stubCfg.header_items, ["install_type", "core_version"]);
assert.equal(stubCfg.show_header_banners, false);

const previewHdrCard = new HASelfCard();
previewHdrCard.setConfig({ type: "custom:homeassistant-card" });
const previewHdrHtml = previewHdrCard.shadowRoot.getElementById("sec-header").innerHTML;
assert.ok(!previewHdrHtml.includes("Mode Pratinjau"));
assert.ok(!previewHdrHtml.includes("hero-banners"));
assert.ok(previewHdrCard.shadowRoot.getElementById("sec-resources").innerHTML.includes("Uptime 5h 13j 40m"));

// Enabling show_header_banners shows .hero-banners and syncs #chk-inp-show_header_banners accurately
previewHdrCard.setConfig({ type: "custom:homeassistant-card", show_header_banners: true });
assert.ok(previewHdrCard.shadowRoot.getElementById("sec-header").innerHTML.includes("hero-banners"));
assert.equal(v12Ed.shadowRoot.getElementById("chk-inp-show_header_banners").checked, false);
v12Ed.setConfig({ ...stubCfg, show_header_banners: true });
assert.equal(v12Ed.shadowRoot.getElementById("chk-inp-show_header_banners").checked, true);

// Exclusive HA Self role fallback when system_info sensor is omitted and entities/devices empty
const noSysInfoHass = {
  devices: {},
  entities: {
    "sensor.cust_core_mem": { entity_id: "sensor.cust_core_mem", device_id: "dev_only_res" },
    "sensor.cust_cpu": { entity_id: "sensor.cust_cpu", device_id: "dev_only_res" },
  },
  states: {
    "sensor.cust_core_mem": { entity_id: "sensor.cust_core_mem", state: "512", attributes: { entity_role: "core_memory" } },
    "sensor.cust_cpu": { entity_id: "sensor.cust_cpu", state: "19.5", attributes: { entity_role: "cpu_usage", cores: 4 } },
    "sensor.unrelated_zima_cpu": { entity_id: "sensor.unrelated_zima_cpu", state: "99.0", attributes: { entity_role: "cpu_usage" } },
  },
};
const noSysCard = new HASelfCard();
noSysCard.setConfig({ type: "custom:homeassistant-card" });
noSysCard.hass = noSysInfoHass;
assert.equal(noSysCard._discovered._isPreview, false);
assert.equal(noSysCard._discovered.coreMemory.entity_id, "sensor.cust_core_mem");
assert.equal(noSysCard._discovered.cpuUsage.entity_id, "sensor.cust_cpu");

// 9. v1.2.2 ZimaOS-matched CPU temperature & load pills inside CPU gauge card (cpu_items)
assert.deepEqual(stubCfg.cpu_items, ["cores", "temp", "load"]);
assert.equal(stubCfg.resource_chips.includes("cpu_temp"), false);

const previewResHtml = previewHdrCard.shadowRoot.getElementById("sec-resources").innerHTML;
assert.ok(previewResHtml.includes('<span class="cpu-core-pill">4 Core</span>'));
assert.ok(previewResHtml.includes('class="cpu-meta-pill clickable" data-action="more-info" data-entity="sensor.ha_self_cpu_temperature"'));
assert.ok(previewResHtml.includes("45.2°C"));
assert.ok(previewResHtml.includes("Load 0.48"));
assert.ok(!previewResHtml.includes("CPU: 45.2°C"));

// Live card with dedicated cpu_temperature entity, load_1m/5m/15m, warn/bad temperature thresholds & clicks
const tempHass = {
  ...fullHass,
  entities: {
    ...fullHass.entities,
    "sensor.ha_temp": { entity_id: "sensor.ha_temp", platform: "ha_self", device_id: "dev1" },
  },
  states: {
    ...fullHass.states,
    "sensor.ha_cpu": {
      entity_id: "sensor.ha_cpu",
      state: "24.2",
      attributes: { entity_role: "cpu_usage", cores: 4, load_1m: 0.45, load_5m: 0.38, load_15m: 0.31, temperature: 45.2 },
    },
    "sensor.ha_temp": {
      entity_id: "sensor.ha_temp",
      state: "46.8",
      attributes: { entity_role: "cpu_temperature" },
    },
  },
};

const cpuCard = new HASelfCard();
const cpuMore = [];
cpuCard.addEventListener("hass-more-info", (ev) => cpuMore.push(ev.detail.entityId));
cpuCard.setConfig({ type: "custom:homeassistant-card" });
assert.ok(cpuCard.shadowRoot.getElementById("sec-resources").innerHTML.includes("sensor.ha_self_cpu_temperature"));

cpuCard.hass = tempHass;
let cpuResHtml = cpuCard.shadowRoot.getElementById("sec-resources").innerHTML;
assert.ok(!cpuResHtml.includes("sensor.ha_self_cpu_temperature"));
assert.ok(cpuResHtml.includes('data-action="more-info" data-entity="sensor.ha_temp"'));
assert.ok(cpuResHtml.includes("46.8°C"));
assert.ok(cpuResHtml.includes("Load 0.45"));
assert.ok(!cpuResHtml.includes("CPU: 46.8°C"));
assert.ok(cpuResHtml.indexOf("cpu-core-pill") < cpuResHtml.indexOf("cpu-telemetry-row"));

// Clicking temp pill vs outer CPU card opens distinct entities
cpuCard._handleClick({ target: { closest: () => ({ dataset: { action: "more-info", entity: "sensor.ha_temp" } }) } });
assert.equal(cpuMore.pop(), "sensor.ha_temp");
cpuCard._handleClick({ target: { closest: () => ({ dataset: { action: "more-info", entity: "sensor.ha_cpu" } }) } });
assert.equal(cpuMore.pop(), "sensor.ha_cpu");

// Temperature threshold classes (>=70 warn, >=80 bad)
cpuCard.hass = {
  ...tempHass,
  states: { ...tempHass.states, "sensor.ha_temp": { entity_id: "sensor.ha_temp", state: "74.5", attributes: { entity_role: "cpu_temperature" } } },
};
assert.ok(cpuCard.shadowRoot.getElementById("sec-resources").innerHTML.includes('class="cpu-meta-pill warn clickable"'));
cpuCard.hass = {
  ...tempHass,
  states: { ...tempHass.states, "sensor.ha_temp": { entity_id: "sensor.ha_temp", state: "82.0", attributes: { entity_role: "cpu_temperature" } } },
};
assert.ok(cpuCard.shadowRoot.getElementById("sec-resources").innerHTML.includes('class="cpu-meta-pill bad clickable"'));

// Custom cpu_items order (telemetry before cores + load_avg) and opt-in cpu_temp in resource_chips
cpuCard.hass = tempHass;
cpuCard.setConfig({
  type: "custom:homeassistant-card",
  cpu_items: ["temp", "load_avg", "cores"],
  resource_chips: ["cpu_temp", "core_memory"],
});
cpuResHtml = cpuCard.shadowRoot.getElementById("sec-resources").innerHTML;
assert.ok(cpuResHtml.includes("0.45 / 0.38 / 0.31"));
assert.ok(cpuResHtml.includes("CPU: 46.8°C"));
assert.ok(cpuResHtml.indexOf("cpu-telemetry-row") < cpuResHtml.indexOf("cpu-core-pill"));

// Editor #cpu-chip-* toggle, drag-and-drop reorder, clear, and reset
const cpuEdChanges = [];
const cpuEd = HASelfCard.getConfigElement();
cpuEd.addEventListener("config-changed", (ev) => cpuEdChanges.push(ev.detail.config));
cpuEd.setConfig(stubCfg);
cpuEd.hass = tempHass;
cpuEd.shadowRoot.getElementById("cpu-chip-load_avg").dispatchEvent({ type: "click" });
assert.deepEqual(cpuEdChanges.at(-1).cpu_items, ["cores", "temp", "load", "load_avg"]);
cpuEd.shadowRoot.getElementById("cpu-chip-temp").dispatchEvent({ type: "dragstart", dataTransfer: { setData() {} } });
cpuEd.shadowRoot.getElementById("cpu-chip-cores").dispatchEvent({ type: "drop", preventDefault() {} });
assert.equal(cpuEdChanges.at(-1).cpu_items[0], "temp");
cpuEd.shadowRoot.getElementById("cpu-clear").dispatchEvent({ type: "click" });
assert.deepEqual(cpuEdChanges.at(-1).cpu_items, []);
cpuEd.shadowRoot.getElementById("cpu-reset").dispatchEvent({ type: "click" });
assert.deepEqual(cpuEdChanges.at(-1).cpu_items, ["cores", "temp", "load"]);

// 10. v1.2.4 / v1.2.5 Network speed unit displays Mb/s & Peak header label (no Maks, no Mbps)
assert.equal(stubCfg.speed_unit, "mbps");
const mbpsNetHtml = cpuCard.shadowRoot.getElementById("sec-network").innerHTML;
assert.ok(mbpsNetHtml.includes('<span class="flow-unit">Mb/s</span>'));
assert.ok(mbpsNetHtml.includes('<span class="flow-peak">Peak 42.5</span>'));
assert.ok(mbpsNetHtml.includes('<span class="flow-peak">Peak 11.2</span>'));
assert.ok(!mbpsNetHtml.includes("Maks"));
assert.ok(!mbpsNetHtml.includes("Mbps"));

cpuCard.setConfig({
  type: "custom:homeassistant-card",
  header_items: ["traffic"],
  resource_chips: ["traffic"],
});
const hdrTrafficHtml = cpuCard.shadowRoot.getElementById("sec-header").innerHTML;
const resTrafficHtml = cpuCard.shadowRoot.getElementById("sec-resources").innerHTML;
assert.ok(hdrTrafficHtml.includes("11.2 Mb/s") && !hdrTrafficHtml.includes("Mbps"));
assert.ok(resTrafficHtml.includes("↓42.5 ↑11.2 Mb/s") && !resTrafficHtml.includes("Mbps"));

// 11. v1.2.5 Preview -> Live resets stale preview peaks, converts units (_toMbps) & switches speed_unit
const peakResetCard = new HASelfCard();
peakResetCard.setConfig({ type: "custom:homeassistant-card" });
const prevPeakHtml = peakResetCard.shadowRoot.getElementById("sec-network").innerHTML;
assert.ok(prevPeakHtml.includes("Peak 24.6") && prevPeakHtml.includes("Peak 8.2"));

peakResetCard.hass = {
  ...tempHass,
  states: {
    ...tempHass.states,
    "sensor.ha_down": { entity_id: "sensor.ha_down", state: "3.09", attributes: { entity_role: "net_download", interfaces: ["eth0"] } },
    "sensor.ha_up": { entity_id: "sensor.ha_up", state: "0.22", attributes: { entity_role: "net_upload", interfaces: ["eth0"] } },
  },
};
const livePeakHtml = peakResetCard.shadowRoot.getElementById("sec-network").innerHTML;
assert.ok(livePeakHtml.includes("Peak 3.1") && livePeakHtml.includes("Peak 0.2"));
assert.ok(!livePeakHtml.includes("24.6") && !livePeakHtml.includes("8.2"));

// Unit conversion via unit_of_measurement (kbit/s and MB/s) & speed_unit modes (MBps, mbit, auto)
const unitCard = new HASelfCard();
unitCard.setConfig({ type: "custom:homeassistant-card", speed_unit: "MBps" });
unitCard.hass = {
  ...tempHass,
  states: {
    ...tempHass.states,
    "sensor.ha_down": { entity_id: "sensor.ha_down", state: "3.0", attributes: { entity_role: "net_download", unit_of_measurement: "MB/s", interfaces: ["eth0"] } },
    "sensor.ha_up": { entity_id: "sensor.ha_up", state: "2500", attributes: { entity_role: "net_upload", unit_of_measurement: "kbit/s", interfaces: ["eth0"] } },
  },
};
let unitNetHtml = unitCard.shadowRoot.getElementById("sec-network").innerHTML;
assert.ok(unitNetHtml.includes("3.00<span class=\"flow-unit\">MB/s</span>") && unitNetHtml.includes("Peak 3.0"));
assert.ok(unitNetHtml.includes("0.31<span class=\"flow-unit\">MB/s</span>") && unitNetHtml.includes("Peak 0.3"));

unitCard.setConfig({ type: "custom:homeassistant-card", speed_unit: "mbit" });
assert.ok(unitCard.shadowRoot.getElementById("sec-network").innerHTML.includes('<span class="flow-unit">Mbit/s</span>'));

const autoCard = new HASelfCard();
autoCard.setConfig({ type: "custom:homeassistant-card", speed_unit: "auto" });
autoCard.hass = {
  ...tempHass,
  states: {
    ...tempHass.states,
    "sensor.ha_down": { entity_id: "sensor.ha_down", state: "0.45", attributes: { entity_role: "net_download", interfaces: ["eth0"] } },
    "sensor.ha_up": { entity_id: "sensor.ha_up", state: "0.12", attributes: { entity_role: "net_upload", interfaces: ["eth0"] } },
  },
};
unitNetHtml = autoCard.shadowRoot.getElementById("sec-network").innerHTML;
assert.ok(unitNetHtml.includes('450<span class="flow-unit">Kb/s</span>') && unitNetHtml.includes("Peak 450 Kb/s"));
autoCard.disconnectedCallback();

// Visual Editor #ed-speed-unit selector updates config and syncs
const suEl = cpuEd.shadowRoot.getElementById("ed-speed-unit");
assert.equal(suEl.value, "mbps");
suEl.value = "MBps";
suEl.dispatchEvent({ type: "change", target: suEl });
assert.equal(cpuEdChanges.at(-1).speed_unit, "MBps");

unitCard.disconnectedCallback();
peakResetCard.disconnectedCallback();
cpuEd.disconnectedCallback();
cpuCard.disconnectedCallback();
noSysCard.disconnectedCallback();
previewHdrCard.disconnectedCallback();
noIdentCard.disconnectedCallback();
noIdentEd.disconnectedCallback();
transitionCard.disconnectedCallback();
v12Card.disconnectedCallback();
chipsCard.disconnectedCallback();
chipScrollEd.disconnectedCallback();
v12Ed.disconnectedCallback();
diffCard.disconnectedCallback();
scrollEditor.disconnectedCallback();
modEditor.disconnectedCallback();
modCard.disconnectedCallback();
realCard.disconnectedCallback();
legacyCard.disconnectedCallback();
card.disconnectedCallback();
console.log("ALL HOME ASSISTANT SELF CARD JS TESTS PASSED");
