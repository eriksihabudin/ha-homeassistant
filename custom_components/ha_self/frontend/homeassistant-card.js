/**
 * Home Assistant Command Center Card & Visual Editor (v1.2.6)
 * Complete Material Design 3 Expressive (m3.material.io) &
 * Material Web (material-components/material-web) architecture:
 * - Authentic M3 Neutral Surface Container hierarchy & Expressive color roles
 * - 8 Color Themes (Auto HA, HA Sky Blue, ZimaOS Blue, Teal, Violet, Amber, Rose, Monochrome)
 * - 6 Selectable Network Flow Bridges & Web Animations playbackRate realtime speed engine
 * - Modular Card Modes (`chips`, `header`, `resources`, `network`, `bays`, `stats`, etc.)
 * - Per-Individual Customizable & Draggable Chips, Stat Tiles, Slot Modules & Badges
 * - Universal Click-for-Detail (`hass-more-info`), Shape Library, & Scroll-Safe M3 Editor
 */

(() => {
  "use strict";

const DOMAIN = "ha_self";
const CARD_TAG = "homeassistant-card";
const EDITOR_TAG = "homeassistant-card-editor";
const CARD_VERSION = "1.2.6";

const CARD_MODES = {
  full: "Lengkap (Semua Bagian)",
  header: "Modular: Header Home Assistant",
  resources: "Modular: Sumber Daya (CPU/RAM/Storage)",
  chips: "Modular: Chip Sensor & Runtime",
  network: "Modular: Traffic Jaringan & Event Bus",
  bays: "Modular: Slot Sistem HA",
  stats: "Modular: Stat Ringkasan Cepat",
  automations: "Modular: Otomasi, Integrasi & Add-on",
  storage: "Modular: Storage, Recorder DB & Log",
  system: "Modular: Sistem, Auto-Heal & Aksi",
};

const DEFAULT_SECTION_ORDER = ["resources", "network", "bays", "stats"];
const OVERVIEW_SECTIONS = [
  ["resources", "show_resources", "Gauge CPU, Memori & Storage"],
  ["network", "show_network", "Traffic Jaringan & Event Bus"],
  ["bays", "show_storage", "Slot Sistem HA (4 Modul)"],
  ["stats", "show_stats", "Tile Ringkasan Cepat"],
];
const _VALID_SECTIONS = new Set(DEFAULT_SECTION_ORDER);
const _SECTION_DOM_IDS = {
  resources: "sec-resources",
  network: "sec-network-wrap",
  bays: "sec-bays",
  stats: "sec-stats",
};

const DEFAULT_HEADER_ITEMS = ["install_type", "core_version"];
const HEADER_CHIP_DEFS = [
  ["install_type", "Tipe Instalasi"],
  ["core_version", "Versi Core"],
  ["uptime", "Uptime Core"],
  ["host_uptime", "Uptime Host"],
  ["os_version", "Versi HAOS"],
  ["python", "Python"],
  ["hostname", "Hostname"],
  ["cpu", "CPU (%)"],
  ["cpu_temp", "Suhu CPU"],
  ["memory", "RAM (%)"],
  ["storage", "Storage (%)"],
  ["storage_free", "Storage Bebas"],
  ["db_size", "Recorder DB"],
  ["traffic", "Traffic Live"],
  ["events", "Event/mnt"],
  ["entities", "Entitas"],
  ["integrations", "Integrasi"],
  ["updates", "Update"],
  ["addons", "Add-on Aktif"],
  ["backups", "Backup"],
  ["logs", "Log Isu"],
];
const _VALID_HEADER_ITEMS = new Set(HEADER_CHIP_DEFS.map(([k]) => k));

const DEFAULT_CPU_ITEMS = ["cores", "temp", "load"];
const CPU_CHIP_DEFS = [
  ["cores", "Jumlah Core"],
  ["temp", "Suhu CPU"],
  ["load", "Load 1m"],
  ["load_avg", "Load 1/5/15m"],
];
const _VALID_CPU_ITEMS = new Set(CPU_CHIP_DEFS.map(([k]) => k));

const DEFAULT_RESOURCE_CHIPS = ["core_memory", "db_size", "event_rate", "entities", "log_issues"];
const RESOURCE_CHIP_DEFS = [
  ["cpu_temp", "Suhu CPU"],
  ["core_memory", "Memori Core"],
  ["db_size", "Recorder DB"],
  ["event_rate", "Event Bus"],
  ["entities", "Entitas"],
  ["log_issues", "Log Isu"],
  ["cpu", "CPU (%)"],
  ["cpu_load", "CPU Load 1m"],
  ["memory", "RAM (%)"],
  ["storage", "Storage (%)"],
  ["storage_free", "Storage Bebas"],
  ["traffic", "Traffic Live"],
  ["uptime", "Uptime Core"],
  ["host_uptime", "Uptime Host"],
  ["integrations", "Integrasi"],
  ["backups", "Backup"],
  ["updates", "Update"],
  ["addons", "Add-on Aktif"],
  ["hostname", "Hostname"],
];
const _VALID_RESOURCE_CHIPS = new Set(RESOURCE_CHIP_DEFS.map(([k]) => k));

const DEFAULT_STAT_ITEMS = ["automations", "integrations", "unavailable", "updates"];
const STAT_ITEM_DEFS = [
  ["automations", "Otomasi Aktif"],
  ["integrations", "Integrasi"],
  ["unavailable", "Entitas Unavail"],
  ["updates", "Update Pending"],
  ["backups", "Backup"],
  ["addons", "Add-on Aktif"],
  ["logs", "Log Isu"],
];
const _VALID_STAT_ITEMS = new Set(STAT_ITEM_DEFS.map(([k]) => k));

const DEFAULT_BAY_ITEMS = ["config_storage", "recorder_db", "integrations_core", "backups_logs"];
const BAY_ITEM_DEFS = [
  ["config_storage", "Storage"],
  ["recorder_db", "Recorder DB"],
  ["integrations_core", "Integrasi"],
  ["backups_logs", "Backup & Log"],
];
const _VALID_BAY_ITEMS = new Set(BAY_ITEM_DEFS.map(([k]) => k));

const DEFAULT_SECTION_BADGES = ["resources_uptime", "network_meta", "bays_hint"];
const SECTION_BADGE_DEFS = [
  ["resources_uptime", "Uptime (Sumber Daya)"],
  ["network_meta", "Interface & Event (Traffic)"],
  ["bays_hint", "Hint Klik Modul (Slot HA)"],
];
const _VALID_SECTION_BADGES = new Set(SECTION_BADGE_DEFS.map(([k]) => k));

const DEFAULT_CONFIG = {
  type: `custom:${CARD_TAG}`,
  title: "",
  device_id: "",
  color_theme: "auto",
  theme_mode: "auto",
  network_style: "fiber",
  network_speed_mode: "realtime",
  speed_unit: "mbps",
  card_mode: "full",
  layout: "tabbed",
  default_tab: "overview",
  animations: true,
  show_header: true,
  show_header_status: true,
  show_header_icon: true,
  show_header_banners: false,
  header_items: [...DEFAULT_HEADER_ITEMS],
  cpu_items: [...DEFAULT_CPU_ITEMS],
  resource_chips: [...DEFAULT_RESOURCE_CHIPS],
  stat_items: [...DEFAULT_STAT_ITEMS],
  bay_items: [...DEFAULT_BAY_ITEMS],
  section_badges: [...DEFAULT_SECTION_BADGES],
  section_order: [...DEFAULT_SECTION_ORDER],
  show_resources: true,
  show_network: true,
  show_storage: true,
  show_stats: true,
  show_automations: true,
  show_storage_tab: true,
  show_system_tab: true,
  compact: false,
  max_items: 12,
};

function _normalizeChipArray(rawArr, validSet, fallback) {
  if (!Array.isArray(rawArr)) return [...fallback];
  const out = [];
  for (const rawItem of rawArr) {
    const k = String(rawItem || "").trim();
    if (validSet.has(k) && !out.includes(k)) {
      out.push(k);
    }
  }
  return out;
}

function _normalizeConfig(rawCfg) {
  const cfg = { ...DEFAULT_CONFIG, ...(rawCfg || {}) };
  if (!COLOR_THEMES[cfg.color_theme]) cfg.color_theme = "auto";
  if (!["auto", "dark", "light"].includes(cfg.theme_mode)) cfg.theme_mode = "auto";
  if (!CARD_MODES[cfg.card_mode]) cfg.card_mode = "full";
  if (!["tabbed", "stacked"].includes(cfg.layout)) cfg.layout = "tabbed";
  if (!["overview", "automations", "storage", "system"].includes(cfg.default_tab)) cfg.default_tab = "overview";
  if (!NETWORK_STYLES[cfg.network_style]) cfg.network_style = "fiber";
  if (!NETWORK_SPEED_MODES[cfg.network_speed_mode]) cfg.network_speed_mode = "realtime";
  if (!SPEED_UNITS[cfg.speed_unit]) cfg.speed_unit = "mbps";

  cfg.header_items = _normalizeChipArray(rawCfg && rawCfg.header_items, _VALID_HEADER_ITEMS, DEFAULT_HEADER_ITEMS);
  cfg.cpu_items = _normalizeChipArray(rawCfg && rawCfg.cpu_items, _VALID_CPU_ITEMS, DEFAULT_CPU_ITEMS);
  cfg.resource_chips = _normalizeChipArray(rawCfg && rawCfg.resource_chips, _VALID_RESOURCE_CHIPS, DEFAULT_RESOURCE_CHIPS);
  cfg.stat_items = _normalizeChipArray(rawCfg && rawCfg.stat_items, _VALID_STAT_ITEMS, DEFAULT_STAT_ITEMS);
  cfg.bay_items = _normalizeChipArray(rawCfg && rawCfg.bay_items, _VALID_BAY_ITEMS, DEFAULT_BAY_ITEMS);
  cfg.section_badges = _normalizeChipArray(rawCfg && rawCfg.section_badges, _VALID_SECTION_BADGES, DEFAULT_SECTION_BADGES);

  if (rawCfg && Array.isArray(rawCfg.section_order)) {
    const order = [];
    for (const rawSec of rawCfg.section_order) {
      const s = String(rawSec || "").trim();
      if (_VALID_SECTIONS.has(s) && !order.includes(s)) {
        order.push(s);
      }
    }
    for (const defSec of DEFAULT_SECTION_ORDER) {
      if (!order.includes(defSec)) order.push(defSec);
    }
    cfg.section_order = order;
  } else {
    cfg.section_order = [...DEFAULT_SECTION_ORDER];
  }

  cfg.animations = rawCfg && rawCfg.animations !== undefined ? Boolean(rawCfg.animations) : true;
  cfg.show_header = rawCfg && rawCfg.show_header !== undefined ? Boolean(rawCfg.show_header) : true;
  cfg.show_header_status = rawCfg && rawCfg.show_header_status !== undefined ? Boolean(rawCfg.show_header_status) : true;
  cfg.show_header_icon = rawCfg && rawCfg.show_header_icon !== undefined ? Boolean(rawCfg.show_header_icon) : true;
  cfg.show_header_banners = rawCfg && rawCfg.show_header_banners !== undefined ? Boolean(rawCfg.show_header_banners) : false;
  cfg.show_resources = rawCfg && rawCfg.show_resources !== undefined ? Boolean(rawCfg.show_resources) : true;
  cfg.show_network = rawCfg && rawCfg.show_network !== undefined ? Boolean(rawCfg.show_network) : true;
  cfg.show_storage = rawCfg && rawCfg.show_storage !== undefined ? Boolean(rawCfg.show_storage) : true;
  cfg.show_stats = rawCfg && rawCfg.show_stats !== undefined ? Boolean(rawCfg.show_stats) : true;
  cfg.show_automations = rawCfg && rawCfg.show_automations !== undefined ? Boolean(rawCfg.show_automations) : true;
  cfg.show_storage_tab = rawCfg && rawCfg.show_storage_tab !== undefined ? Boolean(rawCfg.show_storage_tab) : true;
  cfg.show_system_tab = rawCfg && rawCfg.show_system_tab !== undefined ? Boolean(rawCfg.show_system_tab) : true;
  cfg.compact = Boolean(rawCfg && rawCfg.compact);
  cfg.max_items = Math.max(1, Number((rawCfg && (rawCfg.max_items || rawCfg.max_apps)) || 12) || 12);
  return cfg;
}

const KNOWN_HA_SELF_ROLES = new Set([
  "system_info", "core_version", "uptime", "cpu_usage", "cpu_temperature",
  "memory_usage", "core_memory", "storage_usage", "storage_free", "volume_usage",
  "db_size", "net_download", "net_upload", "event_rate", "entities_total",
  "entities_unavailable", "automations_active", "integrations_loaded",
  "updates_pending", "backups_total", "log_issues", "addons_running",
  "system_online", "health_problem", "integrations_problem", "safe_mode",
  "core_update", "auto_heal", "addon_switch", "automation_switch",
  "refresh", "deep_probe", "reload_automations", "reload_failed",
  "create_backup", "purge_recorder", "clear_log", "restart_core", "reboot_host",
]);
const _EXCLUSIVE_HA_SELF_ROLES = new Set([
  "core_memory", "db_size", "event_rate", "entities_total", "entities_unavailable",
  "automations_active", "integrations_loaded", "updates_pending", "backups_total",
  "log_issues", "addons_running", "auto_heal", "integrations_problem", "safe_mode",
]);

const COLOR_THEMES = {
  auto: { label: "Auto (HA)", swatch: "" },
  ha_blue: { label: "HA Sky Blue", swatch: "#038fc7" },
  zimaos: { label: "ZimaOS Blue", swatch: "#2563eb" },
  teal: { label: "Teal Ocean", swatch: "#0d9488" },
  violet: { label: "Violet", swatch: "#7c3aed" },
  amber: { label: "Warm Amber", swatch: "#d97706" },
  rose: { label: "Rose Coral", swatch: "#e11d48" },
  monochrome: { label: "Monochrome", swatch: "#475569" },
};

const NETWORK_STYLES = {
  fiber: "Fiber-Optic",
  ethernet: "Ethernet",
  spectrum: "Spectrum",
  rail: "Rail + Pill",
  wavy: "Wavy M3",
  none: "Sembunyikan",
};

const NETWORK_SPEED_MODES = {
  realtime: "Realtime",
  constant: "Konstan",
  off: "Statis",
};

const SPEED_UNITS = {
  mbps: "Mb/s (Megabit/s)",
  MBps: "MB/s (Megabyte/s)",
  mbit: "Mbit/s (Standar HA)",
  auto: "Auto (Kb/s – Mb/s)",
};

function _parseColorLuminance(cssColor) {
  const s = String(cssColor || "").trim().toLowerCase();
  if (!s) return null;
  let r;
  let g;
  let b;
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6 || hex.length === 8) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    } else {
      return null;
    }
  } else {
    const m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
    if (!m) return null;
    r = Number(m[1]);
    g = Number(m[2]);
    b = Number(m[3]);
  }
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const PREVIEW_STATES = {
  _isPreview: true,
  systemInfo: {
    entity_id: "sensor.ha_self_info_system",
    state: "Home Assistant OS",
    attributes: {
      entity_role: "system_info",
      entry_id: "preview",
      mode: "local",
      location_name: "Rumah Pintar",
      hostname: "homeassistant",
      installation_type: "Home Assistant OS",
      model: "Home Assistant OS",
      arch: "x86_64",
      core_version: "2026.12.1",
      latest_core_version: "2026.12.1",
      os_version: "14.2",
      supervisor_version: "2026.11.0",
      python_version: "3.13.2",
      kernel_version: "6.12.10-haos",
      timezone: "Asia/Jakarta",
      safe_mode: false,
      recovery_mode: false,
      supervisor_available: true,
      healthy: true,
      supported: true,
      unsupported_reasons: [],
      unhealthy_reasons: [],
      update_available: true,
      base_url: "http://192.168.1.50:8123",
      addons_available: true,
      addons: [
        { slug: "core_mosquitto", name: "Mosquitto broker", version: "6.4.1", version_latest: "6.4.1", update_available: false, running: true, state: "started" },
        { slug: "a0d7b954_vscode", name: "Studio Code Server", version: "5.17.2", version_latest: "5.18.0", update_available: true, running: true, state: "started" },
        { slug: "core_mariadb", name: "MariaDB", version: "2.7.2", version_latest: "2.7.2", update_available: false, running: false, state: "stopped" },
      ],
    },
  },
  systemOnline: {
    entity_id: "binary_sensor.ha_self_system_running",
    state: "on",
    attributes: { entity_role: "system_online", mode: "local", base_url: "http://192.168.1.50:8123" },
  },
  healthProblem: {
    entity_id: "binary_sensor.ha_self_system_health_problem",
    state: "off",
    attributes: { entity_role: "health_problem", healthy: true, supported: true, unhealthy_reasons: [], unsupported_reasons: [] },
  },
  integrationsProblem: {
    entity_id: "binary_sensor.ha_self_integrations_problem",
    state: "off",
    attributes: { entity_role: "integrations_problem", failed: [] },
  },
  safeMode: {
    entity_id: "binary_sensor.ha_self_system_safe_mode",
    state: "off",
    attributes: { entity_role: "safe_mode", recovery_mode: false },
  },
  coreVersion: {
    entity_id: "sensor.ha_self_info_core_version",
    state: "2026.12.1",
    attributes: { entity_role: "core_version", latest_core_version: "2026.12.1", update_available: true },
  },
  coreUpdate: {
    entity_id: "binary_sensor.ha_self_system_update_available",
    state: "on",
    attributes: { entity_role: "core_update", installed_version: "2026.12.1", latest_version: "2026.12.1", pending_total: 1 },
  },
  uptime: {
    entity_id: "sensor.ha_self_system_core_uptime",
    state: "481200",
    attributes: { entity_role: "uptime", host_uptime_sec: 1204800 },
  },
  cpuUsage: {
    entity_id: "sensor.ha_self_cpu_usage",
    state: "18.6",
    attributes: { entity_role: "cpu_usage", cores: 4, load_1m: 0.48, load_5m: 0.41, load_15m: 0.36, temperature: 45.2 },
  },
  cpuTemp: {
    entity_id: "sensor.ha_self_cpu_temperature",
    state: "45.2",
    attributes: { entity_role: "cpu_temperature" },
  },
  memoryUsage: {
    entity_id: "sensor.ha_self_memory_usage",
    state: "41.8",
    attributes: { entity_role: "memory_usage", used_gb: 3.34, total_gb: 8.0, available_gb: 4.66, core_rss_mb: 342.5, swap_used_pct: 2.1 },
  },
  coreMemory: {
    entity_id: "sensor.ha_self_memory_core_process",
    state: "342.5",
    attributes: { entity_role: "core_memory" },
  },
  storageUsage: {
    entity_id: "sensor.ha_self_storage_usage",
    state: "34.5",
    attributes: {
      entity_role: "storage_usage",
      used_gb: 44.2,
      total_gb: 128.0,
      free_gb: 83.8,
      healthy: true,
      volumes: [
        { id: "config", name: "Config", mount_point: "/config", fs_type: "ext4", used_gb: 44.2, total_gb: 128.0, free_gb: 83.8, used_pct: 34.5, healthy: true },
        { id: "backup", name: "Backup", mount_point: "/backup", fs_type: "ext4", used_gb: 12.8, total_gb: 128.0, free_gb: 115.2, used_pct: 10.0, healthy: true },
      ],
      system_bays: [
        { id: "config_storage", name: "Storage", kind: "STORAGE", metric: "35%", meta: "ext4", healthy: true, detail: "Terpakai 44.2 GB dari 128.0 GB • Bebas 83.8 GB (ext4)" },
        { id: "recorder_db", name: "Recorder", kind: "SQLITE", metric: "428 MB", meta: "WAL 8.4 MB", healthy: true, detail: "Database SQLite 428.40 MB • WAL 8.40 MB" },
        { id: "integrations_core", name: "Integrasi", kind: "ENTRIES", metric: "24/24", meta: "Semua OK", healthy: true, detail: "24 integrasi aktif dari 24 total (4 custom)" },
        { id: "backups_logs", name: "Backup", kind: "ARCHIVE", metric: "5 File", meta: "2 warn", healthy: true, detail: "5 backup lokal (3.85 GB) • Log: 0 error, 2 warning" },
      ],
      recorder: { engine: "SQLite", db_found: true, db_size_mb: 428.4, wal_size_mb: 8.4 },
      logs: { log_size_mb: 1.42, warnings: 2, errors: 0, issues_total: 2, recent_errors: [] },
      backups: {
        count: 5,
        total_size_gb: 3.85,
        latest_name: "Auto Backup Harian",
        latest_date: "2026-12-16T03:00:00Z",
        items: [
          { slug: "bkp_01", name: "Auto Backup Harian", size_mb: 842.0, date: "2026-12-16T03:00:00Z", type: "full" },
          { slug: "bkp_02", name: "Sebelum Update Core", size_mb: 798.5, date: "2026-12-14T21:15:00Z", type: "partial" },
        ],
      },
    },
  },
  storageFree: {
    entity_id: "sensor.ha_self_storage_free_space",
    state: "83.8",
    attributes: { entity_role: "storage_free" },
  },
  dbSize: {
    entity_id: "sensor.ha_self_database_recorder_size",
    state: "428.4",
    attributes: { entity_role: "db_size", engine: "SQLite", db_found: true, wal_size_mb: 8.4 },
  },
  netDownload: {
    entity_id: "sensor.ha_self_network_download",
    state: "24.6",
    attributes: { entity_role: "net_download", raw_bytes_per_sec: 3075000, interfaces: ["eth0"] },
    last_updated: "p1",
  },
  netUpload: {
    entity_id: "sensor.ha_self_network_upload",
    state: "8.2",
    attributes: { entity_role: "net_upload", raw_bytes_per_sec: 1025000, interfaces: ["eth0"] },
    last_updated: "p1",
  },
  eventRate: {
    entity_id: "sensor.ha_self_events_bus_rate",
    state: "142",
    attributes: { entity_role: "event_rate", events_per_sec: 2.37 },
  },
  entitiesTotal: {
    entity_id: "sensor.ha_self_entities_total",
    state: "486",
    attributes: {
      entity_role: "entities_total",
      unavailable: 1,
      unknown: 2,
      devices_total: 64,
      areas_total: 9,
      domains: { sensor: 210, binary_sensor: 72, switch: 58, light: 34, automation: 28 },
      unavailable_list: ["sensor.ruang_tamu_temp"],
    },
  },
  entitiesUnavailable: {
    entity_id: "sensor.ha_self_entities_unavailable",
    state: "1",
    attributes: { entity_role: "entities_unavailable", entities: ["sensor.ruang_tamu_temp"], unknown_count: 2 },
  },
  automationsActive: {
    entity_id: "sensor.ha_self_automations_active",
    state: "24",
    attributes: {
      entity_role: "automations_active",
      total: 28,
      enabled: 24,
      disabled: 4,
      scripts_total: 11,
      scenes_total: 6,
      automations: [
        { entity_id: "automation.lampu_teras_malam", name: "Lampu Teras Otomatis Malam", enabled: true, state: "on", last_triggered: "2026-12-16T11:30:00Z", mode: "single" },
        { entity_id: "automation.notifikasi_pintu_garasi", name: "Notifikasi Pintu Garasi Terbuka", enabled: true, state: "on", last_triggered: "2026-12-16T08:12:00Z", mode: "restart" },
        { entity_id: "automation.backup_mingguan_nas", name: "Backup Mingguan ke NAS", enabled: true, state: "on", last_triggered: "2026-12-15T02:00:00Z", mode: "single" },
        { entity_id: "automation.mode_liburan", name: "Simulasi Kehadiran Mode Liburan", enabled: false, state: "off", last_triggered: null, mode: "single" },
      ],
    },
  },
  integrationsLoaded: {
    entity_id: "sensor.ha_self_integrations_loaded",
    state: "24",
    attributes: {
      entity_role: "integrations_loaded",
      total: 24,
      loaded: 24,
      error: 0,
      custom_count: 4,
      integrations: [
        { entry_id: "ent_ha_self", domain: "ha_self", title: "Rumah Pintar (Local)", state: "loaded", is_custom: true },
        { entry_id: "ent_zimaos", domain: "zimaos", title: "ZimaCube Pro (192.168.1.100)", state: "loaded", is_custom: true },
        { entry_id: "ent_mqtt", domain: "mqtt", title: "Mosquitto MQTT", state: "loaded", is_custom: false },
        { entry_id: "ent_esphome", domain: "esphome", title: "ESPHome Devices", state: "loaded", is_custom: false },
      ],
    },
  },
  updatesPending: {
    entity_id: "sensor.ha_self_updates_pending",
    state: "1",
    attributes: {
      entity_role: "updates_pending",
      core_update: false,
      os_update: false,
      updates: [
        { entity_id: "update.studio_code_server_update", title: "Studio Code Server", installed: "5.17.2", latest: "5.18.0" },
      ],
    },
  },
  backupsTotal: {
    entity_id: "sensor.ha_self_backups_total",
    state: "5",
    attributes: { entity_role: "backups_total", total_size_gb: 3.85 },
  },
  logIssues: {
    entity_id: "sensor.ha_self_logs_warnings_errors",
    state: "2",
    attributes: { entity_role: "log_issues", warnings: 2, errors: 0, log_size_mb: 1.42, recent_errors: [] },
  },
  addonsRunning: {
    entity_id: "sensor.ha_self_add_ons_running",
    state: "2",
    attributes: { entity_role: "addons_running", total: 3, running: 2, upgradable: 1 },
  },
  autoHealSwitch: {
    entity_id: "switch.ha_self_system_auto_heal_integrations",
    state: "off",
    attributes: { entity_role: "auto_heal" },
  },
  volumeSensors: {
    config: { entity_id: "sensor.ha_self_volume_config", state: "34.5", attributes: { entity_role: "volume_usage", volume_id: "config" } },
    backup: { entity_id: "sensor.ha_self_volume_backup", state: "10.0", attributes: { entity_role: "volume_usage", volume_id: "backup" } },
  },
  addonSwitches: {},
  automationSwitches: {},
  refreshButton: { entity_id: "button.ha_self_debug_refresh_data", state: "unknown", attributes: { entity_role: "refresh" } },
  restartCoreButton: { entity_id: "button.ha_self_system_restart_home_assistant", state: "unknown", attributes: { entity_role: "restart_core" } },
  rebootHostButton: { entity_id: "button.ha_self_system_reboot_host", state: "unknown", attributes: { entity_role: "reboot_host" } },
};

function _esc(val) {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function _safeUrl(url) {
  const s = String(url || "").trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
  return "";
}

function _num(val, fallback = null) {
  if (val === null || val === undefined || val === "" || val === "unknown" || val === "unavailable") {
    return fallback;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function _fmtDuration(secVal) {
  const sec = _num(secVal);
  if (sec === null || sec <= 0) return null;
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}h ${h}j ${m}m`;
  if (h > 0) return `${h}j ${m}m`;
  return `${m}m`;
}

function _toMbps(entityObj) {
  if (!entityObj) return null;
  const val = _num(entityObj.state, null);
  if (val === null) return null;
  const rawUnit = String((entityObj.attributes && entityObj.attributes.unit_of_measurement) || "").trim();
  const unitLow = rawUnit.toLowerCase();
  if (rawUnit === "MB/s" || rawUnit === "MBps" || rawUnit === "MiB/s") return val * 8;
  if (rawUnit === "kB/s" || rawUnit === "KB/s" || rawUnit === "KBps" || rawUnit === "KiB/s") return val * 8 / 1000;
  if (rawUnit === "GB/s" || rawUnit === "GiB/s") return val * 8000;
  if (rawUnit === "B/s") return val * 8 / 1e6;
  if (unitLow === "kbit/s" || unitLow === "kbps" || unitLow === "kb/s") return val / 1000;
  if (unitLow === "bit/s" || unitLow === "bps") return val / 1e6;
  if (unitLow === "gbit/s" || unitLow === "gbps" || unitLow === "gb/s") return val * 1000;
  return val;
}

function _formatTrafficRate(mbpsVal, unitMode = "mbps", decimals = 2) {
  const mode = SPEED_UNITS[unitMode] ? unitMode : "mbps";
  const safe = mbpsVal !== null && Number.isFinite(mbpsVal) ? Math.max(0, mbpsVal) : null;
  if (safe === null) {
    const unitText = mode === "MBps" ? "MB/s" : (mode === "mbit" ? "Mbit/s" : "Mb/s");
    return { valueText: "--", unitText, compactText: `-- ${unitText}` };
  }
  if (mode === "MBps") {
    const mb = safe / 8;
    const valueText = mb.toFixed(decimals);
    const comp = mb >= 10 ? mb.toFixed(1) : mb.toFixed(2);
    return { valueText, unitText: "MB/s", compactText: `${comp} MB/s` };
  }
  if (mode === "auto" && safe > 0 && safe < 1) {
    const kbps = safe * 1000;
    const valueText = kbps >= 100 ? kbps.toFixed(0) : kbps.toFixed(1);
    return { valueText, unitText: "Kb/s", compactText: `${valueText} Kb/s` };
  }
  const unitText = mode === "mbit" ? "Mbit/s" : "Mb/s";
  const valueText = safe.toFixed(decimals);
  const comp = safe >= 10 ? safe.toFixed(0) : safe.toFixed(1);
  return { valueText, unitText, compactText: `${comp} ${unitText}` };
}

function _formatPeakRate(peakMbps, unitMode = "mbps") {
  const mode = SPEED_UNITS[unitMode] ? unitMode : "mbps";
  const safe = Number.isFinite(peakMbps) ? Math.max(0, peakMbps) : 0;
  if (mode === "MBps") {
    const mb = safe / 8;
    return mb >= 100 ? mb.toFixed(0) : mb.toFixed(1);
  }
  if (mode === "auto" && safe > 0 && safe < 1) {
    return `${Math.round(safe * 1000)} Kb/s`;
  }
  return safe >= 100 ? safe.toFixed(0) : safe.toFixed(1);
}

function _fmtGb(gbVal) {
  const gb = _num(gbVal);
  if (gb === null) return "--";
  if (gb >= 1000) return `${(gb / 1024).toFixed(2)} TB`;
  if (gb >= 100) return `${gb.toFixed(0)} GB`;
  return `${gb.toFixed(1)} GB`;
}

function _fmtGbPair(usedVal, totalVal) {
  const u = _num(usedVal);
  const t = _num(totalVal);
  if (u === null || t === null || t <= 0) return "";
  if (t >= 1000 && u >= 1000) {
    return `${(u / 1024).toFixed(2)}/${(t / 1024).toFixed(2)} TB`;
  }
  if (t < 1000) {
    return `${u >= 100 ? u.toFixed(0) : u.toFixed(1)}/${t >= 100 ? t.toFixed(0) : t.toFixed(1)} GB`;
  }
  return `${_fmtGb(u)}/${_fmtGb(t)}`;
}

function _fmtShortDate(isoStr) {
  if (!isoStr) return "Belum pernah";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return String(isoStr).slice(0, 16);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* --------------------------------------------------------------------------
 * Material 3 Expressive Shape Library (cookie12, clover4, burst8, squircle)
 * -------------------------------------------------------------------------- */

function _m3ShapePath(kind, cx = 24, cy = 24, r = 20) {
  const steps = kind === "cookie12" ? 72 : 64;
  const pts = [];
  for (let i = 0; i < steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    let rad = r;
    if (kind === "cookie12") {
      rad = r * (0.89 + 0.11 * Math.cos(12 * theta));
    } else if (kind === "clover4") {
      rad = r * (0.81 + 0.19 * Math.cos(4 * theta));
    } else if (kind === "burst8") {
      rad = r * (0.85 + 0.15 * Math.cos(8 * theta));
    } else {
      const c = Math.abs(Math.cos(theta));
      const s = Math.abs(Math.sin(theta));
      rad = (r * 0.94) / Math.pow(Math.pow(c, 4.2) + Math.pow(s, 4.2), 1 / 4.2);
    }
    pts.push([cx + rad * Math.cos(theta), cy + rad * Math.sin(theta)]);
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[steps - 1], pts[0]);
  let d = `M ${start[0].toFixed(2)},${start[1].toFixed(2)}`;
  for (let i = 0; i < steps; i += 1) {
    const curr = pts[i];
    const next = pts[(i + 1) % steps];
    const m = mid(curr, next);
    d += ` Q ${curr[0].toFixed(2)},${curr[1].toFixed(2)} ${m[0].toFixed(2)},${m[1].toFixed(2)}`;
  }
  return `${d} Z`;
}

const _SHAPE_CACHE = {
  cookie12_62: _m3ShapePath("cookie12", 31, 31, 27),
  cookie12_40: _m3ShapePath("cookie12", 20, 20, 17.5),
  clover4_40: _m3ShapePath("clover4", 20, 20, 17.5),
  burst8_28: _m3ShapePath("burst8", 14, 14, 12.2),
  squircle_40: _m3ShapePath("squircle", 20, 20, 17.5),
};

function _uiIconSvg(name, cls = "") {
  const icons = {
    update: '<path d="M12 4l-6 6h4v6h4v-6h4l-6-6zm-7 14v2h14v-2H5z" fill="currentColor"/>',
    clock: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 10.4l3.2 1.9-.8 1.4L11 13V7h2v5.4z" fill="currentColor"/>',
    refresh: '<path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.75 10h-2.1A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" fill="currentColor"/>',
    restart: '<path d="M12 5V2L8 6l4 4V7a5 5 0 1 1-4.9 6H5.02A7 7 0 1 0 12 5z" fill="currentColor"/>',
    power: '<path d="M11 3h2v9h-2V3zm4.9 2.6l-1.4 1.4A5 5 0 1 1 9.5 7L8.1 5.6a7 7 0 1 0 7.8 0z" fill="currentColor"/>',
    temp: '<path d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0zM12 4a1 1 0 0 1 1 1v5h-2V5a1 1 0 0 1 1-1z" fill="currentColor"/>',
    disk: '<path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5zm8 2a4 4 0 1 0 4 4 4 4 0 0 0-4-4zm0 5.5a1.5 1.5 0 1 1 1.5-1.5 1.5 1.5 0 0 1-1.5 1.5zM7 17v1.5h3V17H7z" fill="currentColor"/>',
    db: '<path d="M12 3C7.58 3 4 4.79 4 7v10c0 2.21 3.58 4 8 4s8-1.79 8-4V7c0-2.21-3.58-4-8-4zm0 2c3.31 0 6 1.12 6 2s-2.69 2-6 2-6-1.12-6-2 2.69-2 6-2zm0 14c-3.31 0-6-1.12-6-2v-2.23c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23V17c0 .88-2.69 2-6 2zm0-5c-3.31 0-6-1.12-6-2V9.77C7.61 10.55 9.72 11 12 11s4.39-.45 6-1.23V12c0 .88-2.69 2-6 2z" fill="currentColor"/>',
    puzzle: '<path d="M20.5 11H19V7a2 2 0 0 0-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4a2 2 0 0 0-2 2v3.8h1.5a2.7 2.7 0 0 1 0 5.4H2V20a2 2 0 0 0 2 2h3.8v-1.5a2.7 2.7 0 0 1 5.4 0V22H17a2 2 0 0 0 2-2v-4h1.5a2.5 2.5 0 0 0 0-5z" fill="currentColor"/>',
    archive: '<path d="M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5 6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z" fill="currentColor"/>',
    robot: '<path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h4a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h4V5.73A2 2 0 0 1 10 4a2 2 0 0 1 2-2zm-3 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-5 5v1h4v-1h-4z" fill="currentColor"/>',
    play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    pulse: '<path d="M3 13h4l2.5-6 4 10 2.5-4H21v2h-3.8l-3.7 5.9L9.5 10.6 7.8 15H3v-2z" fill="currentColor"/>',
    shield: '<path d="M12 2 4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1 14-4-4 1.41-1.41L11 13.17l5.59-5.59L18 9l-7 7z" fill="currentColor"/>',
    open: '<path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z" fill="currentColor"/>',
    probe: '<path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z" fill="currentColor"/>',
    down: '<path d="M11 4h2v10.2l3.6-3.6L18 12l-6 6-6-6 1.4-1.4 3.6 3.6V4z" fill="currentColor"/>',
    up: '<path d="M11 20h2V9.8l3.6 3.6L18 12l-6-6-6 6 1.4 1.4 3.6-3.6V20z" fill="currentColor"/>',
    check: '<path d="M9.55 17.65 4.9 13l1.4-1.4 3.25 3.25 7.45-7.45 1.4 1.4-8.85 8.85Z" fill="currentColor"/>',
    off: '<path d="M7 11h10v2H7v-2z" fill="currentColor"/>',
    close: '<path d="M18.3 5.71 12 12l6.3 6.29-1.41 1.41L10.59 13.41 4.29 19.7 2.88 18.29 9.17 12 2.88 5.71 4.29 4.3l6.3 6.29 6.29-6.3 1.42 1.42Z" fill="currentColor"/>',
    warning: '<path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill="currentColor"/>',
    host: '<path d="M4 3h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 11h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2zm2-8v3h3V6H6zm0 10v2h3v-2H6z" fill="currentColor"/>',
    globe: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.81 2h2.95a15.65 15.65 0 0 0 1.38 3.56A8.03 8.03 0 0 1 5.07 16zm2.95-8H5.07a8.03 8.03 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.02 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z" fill="currentColor"/>',
    broom: '<path d="M19.36 2.72 20.78 4.14l-5.66 5.66 1.41 1.41-1.41 1.42-5.66-5.66 1.41-1.41 1.42 1.41 5.66-5.66c.39-.39 1.02-.39 1.41 0zM5.64 14.36l2.83-2.83 4 4-2.83 2.83c-.78.78-2.05.78-2.83 0L3.93 15.5l1.71-1.14zM2 20h10v2H2v-2z" fill="currentColor"/>',
    drag: '<path d="M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" fill="currentColor"/>',
    copy: '<path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z" fill="currentColor"/>',
    cpu: '<path d="M9 3h2v2h2V3h2v2h1a3 3 0 0 1 3 3v1h2v2h-2v2h2v2h-2v1a3 3 0 0 1-3 3h-1v2h-2v-2h-2v2H9v-2H8a3 3 0 0 1-3-3v-1H3v-2h2v-2H3V9h2V8a3 3 0 0 1 3-3h1V3zm-1 4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1H8zm2 2h4v6h-4V9z" fill="currentColor"/>',
    memory: '<path d="M17 7V5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v2H5v2h2v2H5v2h2v2H5v2h2v2a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-2h2v-2h-2v-2h2v-2h-2V9h2V7h-2zm-2 12H9V5h6v14zm-4-11h2v8h-2V8z" fill="currentColor"/>',
    code: '<path d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z" fill="currentColor"/>',
  };
  return `<svg class="ui-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || ""}</svg>`;
}

function _moreInfoAttrs(entityObj, title = "Klik untuk grafik & riwayat") {
  const eid = entityObj && entityObj.entity_id ? String(entityObj.entity_id) : "";
  return eid ? `data-action="more-info" data-entity="${_esc(eid)}" title="${_esc(title)}"` : "";
}

function _tabIconSvg(tabId) {
  const svgs = {
    overview: '<svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6c.6 0 1-.4 1-1V4c0-.6-.4-1-1-1H4c-.6 0-1 .4-1 1v8c0 .6.4 1 1 1zm0 8h6c.6 0 1-.4 1-1v-4c0-.6-.4-1-1-1H4c-.6 0-1 .4-1 1v4c0 .6.4 1 1 1zm10 0h6c.6 0 1-.4 1-1v-8c0-.6-.4-1-1-1h-6c-.6 0-1 .4-1 1v8c0 .6.4 1 1 1zM13 4v4c0 .6.4 1 1 1h6c.6 0 1-.4 1-1V4c0-.6-.4-1-1-1h-6c-.6 0-1 .4-1 1z" fill="currentColor"/></svg>',
    automations: '<svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h4a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h4V5.73A2 2 0 0 1 10 4a2 2 0 0 1 2-2zm-3 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-5 5v1h4v-1h-4z" fill="currentColor"/></svg>',
    storage: '<svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 10h16a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2zm2-7v2h2V7H6zm0 10v2h2v-2H6z" fill="currentColor"/></svg>',
    system: '<svg class="tab-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4zm8.9 3-1.8-.3a7.2 7.2 0 0 0-.7-1.6l1.1-1.5a1 1 0 0 0-.1-1.3l-1.4-1.4a1 1 0 0 0-1.3-.1L15.2 6a7.2 7.2 0 0 0-1.6-.7L13.3 3.5a1 1 0 0 0-1-.8h-2a1 1 0 0 0-1 .8l-.3 1.8a7.2 7.2 0 0 0-1.6.7L5.9 4.9a1 1 0 0 0-1.3.1L3.2 6.4a1 1 0 0 0-.1 1.3L4.2 9.2a7.2 7.2 0 0 0-.7 1.6l-1.8.3a1 1 0 0 0-.8 1v2a1 1 0 0 0 .8 1l1.8.3a7.2 7.2 0 0 0 .7 1.6l-1.1 1.5a1 1 0 0 0 .1 1.3l1.4 1.4a1 1 0 0 0 1.3.1l1.5-1.1a7.2 7.2 0 0 0 1.6.7l.3 1.8a1 1 0 0 0 1 .8h2a1 1 0 0 0 1-.8l.3-1.8a7.2 7.2 0 0 0 1.6-.7l1.5 1.1a1 1 0 0 0 1.3-.1l1.4-1.4a1 1 0 0 0 .1-1.3L19.8 15a7.2 7.2 0 0 0 .7-1.6l1.8-.3a1 1 0 0 0 .8-1v-2a1 1 0 0 0-.8-1z" fill="currentColor"/></svg>',
  };
  return svgs[tabId] || "";
}

function _haCookieSvg(online, safeMode = false) {
  const gradId = online ? "haHeroCookieGradOn" : "haHeroCookieGradOff";
  const cStart = !online
    ? "var(--md-sys-color-error)"
    : (safeMode ? "var(--md-sys-color-warning)" : "var(--md-sys-color-primary-filled)");
  const cEnd = !online
    ? "var(--md-sys-color-error)"
    : (safeMode ? "var(--md-sys-color-warning)" : "var(--md-sys-color-primary-accent-end)");
  const glyphColor = "var(--md-sys-color-on-primary)";
  const statusDot = !online
    ? "var(--md-sys-color-error)"
    : (safeMode ? "var(--md-sys-color-warning)" : "var(--md-sys-color-success)");
  return `
    <svg class="ha-badge" viewBox="0 0 62 62" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="10%" y1="5%" x2="90%" y2="95%">
          <stop offset="0%" stop-color="${cStart}" />
          <stop offset="100%" stop-color="${cEnd}" />
        </linearGradient>
      </defs>
      <g class="ha-cookie-bg">
        <path d="${_SHAPE_CACHE.cookie12_62}" fill="url(#${gradId})" />
        <path d="${_SHAPE_CACHE.cookie12_62}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.2" />
      </g>
      <!-- Home Assistant Smart-Home House & Circuit Node Tree -->
      <path d="M31 18.5 L19.5 28.5 V41.5 H42.5 V28.5 Z" fill="none" stroke="${glyphColor}" stroke-width="2.5" stroke-linejoin="round" />
      <path d="M31 41.5 V27.5 M31 35 L26 30.5 M31 33 L36 29" fill="none" stroke="${glyphColor}" stroke-width="2.2" stroke-linecap="round" />
      <circle cx="31" cy="26.5" r="2.1" fill="${glyphColor}" />
      <circle cx="25.5" cy="30" r="1.9" fill="${glyphColor}" />
      <circle cx="36.5" cy="28.5" r="1.9" fill="${glyphColor}" />
      <circle cx="50" cy="12" r="6" fill="var(--md-sys-color-surface-container-low)" />
      <circle cx="50" cy="12" r="3.9" fill="${statusDot}" />
      <circle cx="48.8" cy="10.8" r="1.1" fill="rgba(255,255,255,0.5)" />
    </svg>
  `;
}

function _wavyCircularGaugeSvg(pct, label, sub, tone) {
  const cx = 56;
  const cy = 56;
  const R = 43.5;
  const amp = 2.1;
  const waves = 12;
  const strokeVar = `var(--tone-${tone}, var(--md-sys-color-primary))`;
  const trackVar = `color-mix(in srgb, ${strokeVar} 22%, transparent)`;

  let trackSvg = "";
  let activeSvg = "";

  if (pct === null) {
    trackSvg = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${trackVar}" stroke-width="6.5" />`;
  } else {
    const safe = Math.max(0, Math.min(100, pct));
    const startTheta = -Math.PI / 2;
    const endTheta = startTheta + (safe / 100) * Math.PI * 2;
    const gapAng = 0.25;

    if (safe <= 1.5) {
      activeSvg = `<circle class="wavy-ring-arc" cx="${cx}" cy="${cy - R}" r="3.25" fill="${strokeVar}" />`;
      const tStart = startTheta + gapAng;
      const tEnd = startTheta + Math.PI * 2 - gapAng;
      const x0 = cx + R * Math.cos(tStart);
      const y0 = cy + R * Math.sin(tStart);
      const x1 = cx + R * Math.cos(tEnd);
      const y1 = cy + R * Math.sin(tEnd);
      trackSvg = `<path d="M ${x0.toFixed(2)},${y0.toFixed(2)} A ${R},${R} 0 1 1 ${x1.toFixed(2)},${y1.toFixed(2)}" fill="none" stroke="${trackVar}" stroke-width="6.5" stroke-linecap="round" />`;
    } else {
      const spanDeg = (safe / 100) * 360;
      const steps = Math.max(12, Math.round(spanDeg / 2.5));
      let d = "";
      for (let i = 0; i <= steps; i += 1) {
        const theta = startTheta + (i / steps) * (endTheta - startTheta);
        const rad = R + amp * Math.sin(waves * (theta - startTheta));
        const x = cx + rad * Math.cos(theta);
        const y = cy + rad * Math.sin(theta);
        d += i === 0 ? `M ${x.toFixed(2)},${y.toFixed(2)}` : ` L ${x.toFixed(2)},${y.toFixed(2)}`;
      }
      activeSvg = `<path class="wavy-ring-arc" d="${d}" fill="none" stroke="${strokeVar}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />`;

      if (safe < 91) {
        const tStart = endTheta + gapAng;
        const tEnd = startTheta + Math.PI * 2 - gapAng;
        if (tEnd > tStart + 0.08) {
          const largeArc = (tEnd - tStart) > Math.PI ? 1 : 0;
          const x0 = cx + R * Math.cos(tStart);
          const y0 = cy + R * Math.sin(tStart);
          const x1 = cx + R * Math.cos(tEnd);
          const y1 = cy + R * Math.sin(tEnd);
          trackSvg = `<path d="M ${x0.toFixed(2)},${y0.toFixed(2)} A ${R},${R} 0 ${largeArc} 1 ${x1.toFixed(2)},${y1.toFixed(2)}" fill="none" stroke="${trackVar}" stroke-width="6.5" stroke-linecap="round" />`;
        }
      }
    }
  }

  return `
    <div class="wavy-ring-wrap tone-${_esc(tone)}">
      <svg class="wavy-ring-svg" viewBox="0 0 112 112" aria-hidden="true">
        ${trackSvg}
        ${activeSvg}
      </svg>
      <div class="wavy-ring-center">
        <div class="wavy-ring-val">${pct !== null ? `${Math.round(pct)}%` : "--"}</div>
        <div class="wavy-ring-lbl">${_esc(label)}</div>
      </div>
    </div>
  `;
}

function _buildWavePath(totalW = 540, cy = 7, amp = 2.6, halfPeriod = 10) {
  let d = `M 0,${cy}`;
  const count = Math.ceil(totalW / halfPeriod);
  for (let i = 0; i < count; i += 1) {
    const xEnd = (i + 1) * halfPeriod;
    const xCtrl = i * halfPeriod + halfPeriod / 2;
    const yCtrl = i % 2 === 0 ? cy - amp : cy + amp;
    d += ` Q ${xCtrl},${yCtrl} ${xEnd},${cy}`;
  }
  return d;
}

const _WAVY_LINEAR_PATH = _buildWavePath(540, 7, 2.5, 10);

function _m3ProgressBarHtml(pct, tone = "primary", wavy = true) {
  const safe = Math.max(0, Math.min(100, _num(pct, 0)));
  const showRest = safe < 97;
  const clipStyle = safe <= 0
    ? "width:0;display:none"
    : (showRest ? `width:calc(${safe.toFixed(1)}% - 3px)` : "width:100%");
  const activeInner = wavy
    ? `<svg class="m3-wave-svg" viewBox="0 0 540 14" preserveAspectRatio="none" aria-hidden="true">
         <path d="${_WAVY_LINEAR_PATH}" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" />
       </svg>`
    : `<div class="m3-flat-fill"></div>`;
  return `
    <div class="m3-wavy-bar ${wavy ? "" : "flat"} tone-${_esc(tone)}">
      <div class="m3-wave-clip" style="${clipStyle}">
        ${activeInner}
      </div>
      ${showRest ? `<div class="m3-track-rest"><span class="m3-stop-dot"></span></div>` : ""}
    </div>
  `;
}

function _calcFlowMetrics(mbps, speedMode = "realtime") {
  const v = Math.max(0, _num(mbps, 0) || 0);
  if (speedMode === "off") {
    return { rate: 0, amp: 0.48, op: 0.72, idle: false, dur: "2.20s" };
  }
  if (speedMode === "constant") {
    return { rate: 1.0, amp: 0.68, op: 0.92, idle: false, dur: "2.20s" };
  }
  if (v < 0.05) {
    return { rate: 0.22, amp: 0.22, op: 0.34, idle: true, dur: "6.40s" };
  }
  const norm = Math.min(1, Math.log10(1 + v * 2.5) / 3.4);
  const rate = Number((0.45 + norm * 3.15).toFixed(2));
  const amp = Number((0.34 + norm * 0.66).toFixed(2));
  const op = Number((0.52 + norm * 0.48).toFixed(2));
  const dur = `${(2.2 / rate).toFixed(2)}s`;
  return { rate, amp, op, idle: false, dur };
}

const _SPECTRUM_WEIGHTS = [
  0.24, 0.36, 0.54, 0.72, 0.88, 0.96, 0.80, 0.60, 0.42, 0.32, 0.50,
  0.70, 0.92, 1.00, 0.84, 0.62, 0.44, 0.34, 0.54, 0.76, 0.86, 0.48,
];

function _networkBridgeHtml(style) {
  if (style === "none") return "";

  if (style === "ethernet") {
    return `
      <span class="bridge-pill"><span class="bridge-led down"></span> HA Core</span>
      <div class="bridge-track fade-mask">
        <svg class="eth-svg" viewBox="0 0 320 22" preserveAspectRatio="none" aria-hidden="true">
          <line class="eth-dash down" x1="0" y1="6" x2="320" y2="6" stroke="var(--md-sys-color-primary)" stroke-opacity="0.34" stroke-width="1.5" stroke-dasharray="4 6" />
          <line class="eth-dash up" x1="0" y1="16" x2="320" y2="16" stroke="var(--md-sys-color-tertiary)" stroke-opacity="0.34" stroke-width="1.5" stroke-dasharray="4 6" />
          <g class="eth-chev down" fill="none" stroke="var(--md-sys-color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 152,3 L 148,6 L 152,9" opacity="1.0" />
            <path d="M 160,3 L 156,6 L 160,9" opacity="0.65" />
            <path d="M 168,3 L 164,6 L 168,9" opacity="0.32" />
          </g>
          <g class="eth-chev down lag" fill="none" stroke="var(--md-sys-color-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 152,3 L 148,6 L 152,9" opacity="1.0" />
            <path d="M 160,3 L 156,6 L 160,9" opacity="0.65" />
            <path d="M 168,3 L 164,6 L 168,9" opacity="0.32" />
          </g>
          <g class="eth-chev up" fill="none" stroke="var(--md-sys-color-tertiary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 152,13 L 156,16 L 152,19" opacity="0.32" />
            <path d="M 160,13 L 164,16 L 160,19" opacity="0.65" />
            <path d="M 168,13 L 172,16 L 168,19" opacity="1.0" />
          </g>
          <g class="eth-chev up lag" fill="none" stroke="var(--md-sys-color-tertiary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 152,13 L 156,16 L 152,19" opacity="0.32" />
            <path d="M 160,13 L 164,16 L 160,19" opacity="0.65" />
            <path d="M 168,13 L 172,16 L 168,19" opacity="1.0" />
          </g>
        </svg>
      </div>
      <span class="bridge-pill alt">Jaringan <span class="bridge-led up"></span></span>
    `;
  }

  if (style === "spectrum") {
    const n = _SPECTRUM_WEIGHTS.length;
    const barsHtml = _SPECTRUM_WEIGHTS.map((w, idx) => {
      const edge = Math.min(idx, n - 1 - idx);
      const edgeOp = edge === 0 ? 0.48 : (edge === 1 ? 0.72 : 0.94);
      const barMin = (w * 0.28).toFixed(2);
      const barMax = Math.min(1, w * 0.95).toFixed(2);
      const delay = `${(-idx * 0.14).toFixed(2)}s`;
      const toneCls = idx % 2 === 0 ? "down" : "up";
      return `<span class="sp-bar ${toneCls}" style="--bar-rest:${w};--bar-min:${barMin};--bar-max:${barMax};--bar-delay:${delay};opacity:${edgeOp}"></span>`;
    }).join("");
    return `
      <span class="bridge-pill">${_uiIconSvg("host", "bridge-ico")} HA Core</span>
      <div class="bridge-track">
        <div class="sp-wrap">${barsHtml}</div>
      </div>
      <span class="bridge-pill alt">${_uiIconSvg("globe", "bridge-ico")} Jaringan</span>
    `;
  }

  if (style === "rail") {
    return `
      <span class="bridge-pill">${_uiIconSvg("host", "bridge-ico")} HA Core</span>
      <div class="mid-track">
        <div class="mid-side fade-mask">
          <div class="fiber-rail"><span class="rail-bead down"></span></div>
          <div class="fiber-rail"><span class="rail-bead up"></span></div>
        </div>
        <span class="mid-pill"><span class="mid-accent">&harr;</span><span class="mid-pill-val">LAN</span></span>
        <div class="mid-side fade-mask">
          <div class="fiber-rail"><span class="rail-bead down lag"></span></div>
          <div class="fiber-rail"><span class="rail-bead up lag"></span></div>
        </div>
      </div>
      <span class="bridge-pill alt">${_uiIconSvg("globe", "bridge-ico")} Jaringan</span>
    `;
  }

  if (style === "wavy") {
    const topWave = _buildWavePath(540, 6.5, 1.5, 13);
    const botWave = _buildWavePath(540, 14.5, 1.5, 13);
    return `
      <span class="bridge-pill">HA Core</span>
      <div class="bridge-track fade-mask">
        <svg class="bridge-line" viewBox="0 0 540 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="${topWave}" fill="none" stroke="var(--md-sys-color-primary)" stroke-opacity="0.46" stroke-width="1.9" stroke-linecap="round" class="bridge-wave down"/>
          <path d="${botWave}" fill="none" stroke="var(--md-sys-color-tertiary)" stroke-opacity="0.46" stroke-width="1.9" stroke-linecap="round" class="bridge-wave-rev up"/>
        </svg>
        <span class="wavy-cap down"></span>
        <span class="wavy-cap up"></span>
      </div>
      <span class="bridge-pill alt">Jaringan</span>
    `;
  }

  return `
    <span class="bridge-pill">${_uiIconSvg("host", "bridge-ico")} HA Core</span>
    <div class="bridge-track fade-mask">
      <div class="fiber-lanes">
        <div class="fiber-rail">
          <span class="fiber-comet down"><span class="comet-head"></span></span>
          <span class="fiber-comet down lag"><span class="comet-head"></span></span>
        </div>
        <div class="fiber-rail">
          <span class="fiber-comet up"><span class="comet-head"></span></span>
          <span class="fiber-comet up lag"><span class="comet-head"></span></span>
        </div>
      </div>
    </div>
    <span class="bridge-pill alt">${_uiIconSvg("globe", "bridge-ico")} Jaringan</span>
  `;
}

function _smoothSparkSvg(values, stroke, fillId) {
  const pts = values.length >= 2 ? values : [0, ...(values.length ? values : [0])];
  const w = 160;
  const h = 38;
  const max = Math.max(1, ...pts);
  const step = w / Math.max(1, pts.length - 1);
  const coords = pts.map((v, i) => ({
    x: i * step,
    y: h - 6 - (Math.max(0, v) / max) * (h - 12),
  }));

  let linePath = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i += 1) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    linePath += ` C ${cx},${prev.y.toFixed(1)} ${cx},${curr.y.toFixed(1)} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`;
  }
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;
  const last = coords[coords.length - 1];

  return `
    <svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${fillId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${stroke}" stop-opacity="0.30" />
          <stop offset="100%" stop-color="${stroke}" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#${fillId})" />
      <path d="${linePath}" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
      <circle class="spark-dot-halo" cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="6" fill="${stroke}" opacity="0.24" />
      <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.2" fill="${stroke}" />
    </svg>
  `;
}

function _shapeIconBadgeHtml(shapeKey, iconHtml, toneClass = "primary") {
  const path = _SHAPE_CACHE[shapeKey] || _SHAPE_CACHE.squircle_40;
  return `
    <div class="m3-shape-badge ${toneClass}">
      <svg class="m3-shape-bg" viewBox="0 0 40 40" aria-hidden="true">
        <path d="${path}" fill="currentColor" />
      </svg>
      <span class="m3-shape-fg">${iconHtml}</span>
    </div>
  `;
}

function _m3SwitchHtml(isOn, attrsStr) {
  return `
    <button class="tg-btn ${isOn ? "on" : ""}" ${attrsStr}>
      <span class="tg-track">
        <span class="tg-thumb">
          ${_uiIconSvg(isOn ? "check" : "off", "tg-ico")}
        </span>
      </span>
    </button>
  `;
}

const CARD_CSS = `
  :host {
    display: block;
    overflow-anchor: none;
    container-type: inline-size;
    container-name: hacard;

    --md-ripple-hover-opacity: 0.08;
    --md-ripple-pressed-opacity: 0.14;
    --md-focus-ring-color: var(--md-sys-color-primary);
    --md-switch-track-width: 52px;
    --md-switch-track-height: 32px;
    --md-filled-tonal-button-container-shape: 9999px;

    --md-sys-motion-spring-fast-spatial: cubic-bezier(0.42, 1.67, 0.21, 0.90);
    --md-sys-motion-spring-default-spatial: cubic-bezier(0.38, 1.21, 0.22, 1.00);
    --md-sys-motion-spring-slow-spatial: cubic-bezier(0.39, 1.29, 0.35, 0.98);
    --md-sys-motion-spring-fast-effects: cubic-bezier(0.31, 0.94, 0.34, 1.00);
    --md-sys-motion-spring-default-effects: cubic-bezier(0.34, 0.80, 0.34, 1.00);
    --md-sys-motion-spring-slow-effects: cubic-bezier(0.34, 0.88, 0.34, 1.00);

    --md-sys-shape-corner-small: 10px;
    --md-sys-shape-corner-medium: 16px;
    --md-sys-shape-corner-large: 24px;
    --md-sys-shape-corner-extra-large: 32px;
    --md-sys-shape-corner-full: 9999px;

    --tone-primary: var(--md-sys-color-primary);
    --tone-secondary: var(--md-sys-color-secondary);
    --tone-tertiary: var(--md-sys-color-tertiary);
    --tone-warn: var(--md-sys-color-warning);
    --tone-bad: var(--md-sys-color-error);
  }

  ha-card {
    --md-sys-color-surface: var(--ha-card-background, var(--card-background-color, #ffffff));
    --md-sys-color-on-surface: var(--primary-text-color, #1b1d24);
    --md-sys-color-on-surface-variant: var(--secondary-text-color, #585f70);
    --md-sys-color-primary: var(--primary-color, #038fc7);
  }
  ha-card.mode-explicit.mode-dark {
    --md-sys-color-surface: #14161c;
    --md-sys-color-on-surface: #e8eaf2;
    --md-sys-color-on-surface-variant: #9aa2b4;
  }
  ha-card.mode-explicit.mode-light {
    --md-sys-color-surface: #ffffff;
    --md-sys-color-on-surface: #1b1d24;
    --md-sys-color-on-surface-variant: #585f70;
  }

  ha-card.mode-light {
    --md-surface-tint: color-mix(in srgb, var(--md-sys-color-primary) 22%, var(--md-sys-color-on-surface));
    --md-sys-color-surface-container-lowest: color-mix(in srgb, var(--md-sys-color-surface) 97%, #ffffff 3%);
    --md-sys-color-surface-container-low: color-mix(in srgb, var(--md-sys-color-surface) 96%, var(--md-surface-tint) 4%);
    --md-sys-color-surface-container: color-mix(in srgb, var(--md-sys-color-surface) 93%, var(--md-surface-tint) 7%);
    --md-sys-color-surface-container-high: color-mix(in srgb, var(--md-sys-color-surface) 89%, var(--md-surface-tint) 11%);
    --md-sys-color-surface-container-highest: color-mix(in srgb, var(--md-sys-color-surface) 84%, var(--md-surface-tint) 16%);
    --md-sys-color-outline: color-mix(in srgb, var(--md-sys-color-on-surface) 28%, transparent);
    --md-sys-color-outline-variant: color-mix(in srgb, var(--md-sys-color-on-surface) 10%, transparent);

    --md-sys-color-primary-filled: var(--md-sys-color-primary);
    --md-sys-color-primary-accent-end: color-mix(in srgb, var(--md-sys-color-primary) 76%, var(--md-sys-color-on-surface));
    --md-sys-color-on-primary: #ffffff;
    --md-sys-color-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 13%, var(--md-sys-color-surface));
    --md-sys-color-on-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 64%, var(--md-sys-color-on-surface));

    --md-sys-color-secondary: color-mix(in srgb, var(--md-sys-color-primary) 68%, var(--md-sys-color-on-surface-variant));
    --md-sys-color-secondary-container: color-mix(in srgb, var(--md-sys-color-primary) 12%, var(--md-sys-color-surface-container-low));
    --md-sys-color-on-secondary-container: var(--md-sys-color-on-primary-container);

    --md-sys-color-tertiary: color-mix(in srgb, var(--md-sys-color-primary) 54%, var(--md-sys-color-on-surface-variant));
    --md-sys-color-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 13%, var(--md-sys-color-surface));
    --md-sys-color-on-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 62%, var(--md-sys-color-on-surface));

    --md-sys-color-success: #15803d;
    --md-sys-color-success-container: color-mix(in srgb, #16a34a 13%, var(--md-sys-color-surface));
    --md-sys-color-on-success-container: #14532d;

    --md-sys-color-warning: #b45309;
    --md-sys-color-warning-container: color-mix(in srgb, #d97706 14%, var(--md-sys-color-surface));
    --md-sys-color-on-warning-container: #78350f;

    --md-sys-color-error: #dc2626;
    --md-sys-color-error-container: color-mix(in srgb, #dc2626 13%, var(--md-sys-color-surface));
    --md-sys-color-on-error-container: #7f1d1d;
  }

  ha-card.mode-dark {
    --md-sys-color-primary: var(--primary-color, #41bdf5);
    --md-surface-tint: color-mix(in srgb, var(--md-sys-color-primary) 24%, var(--md-sys-color-on-surface));
    --md-sys-color-surface-container-lowest: color-mix(in srgb, var(--md-sys-color-surface) 94%, #000000 6%);
    --md-sys-color-surface-container-low: color-mix(in srgb, var(--md-sys-color-surface) 95%, var(--md-surface-tint) 5%);
    --md-sys-color-surface-container: color-mix(in srgb, var(--md-sys-color-surface) 91%, var(--md-surface-tint) 9%);
    --md-sys-color-surface-container-high: color-mix(in srgb, var(--md-sys-color-surface) 86%, var(--md-surface-tint) 14%);
    --md-sys-color-surface-container-highest: color-mix(in srgb, var(--md-sys-color-surface) 80%, var(--md-surface-tint) 20%);
    --md-sys-color-outline: color-mix(in srgb, var(--md-sys-color-on-surface) 30%, transparent);
    --md-sys-color-outline-variant: color-mix(in srgb, var(--md-sys-color-on-surface) 12%, transparent);

    --md-sys-color-primary-filled: color-mix(in srgb, var(--md-sys-color-primary) 80%, #0b1220);
    --md-sys-color-primary-accent-end: color-mix(in srgb, var(--md-sys-color-primary) 62%, #0b1220);
    --md-sys-color-on-primary: #ffffff;
    --md-sys-color-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 18%, var(--md-sys-color-surface));
    --md-sys-color-on-primary-container: color-mix(in srgb, var(--md-sys-color-primary) 42%, var(--md-sys-color-on-surface));

    --md-sys-color-secondary: color-mix(in srgb, var(--md-sys-color-primary) 72%, var(--md-sys-color-on-surface-variant));
    --md-sys-color-secondary-container: color-mix(in srgb, var(--md-sys-color-primary) 16%, var(--md-sys-color-surface-container));
    --md-sys-color-on-secondary-container: var(--md-sys-color-on-primary-container);

    --md-sys-color-tertiary: color-mix(in srgb, var(--md-sys-color-primary) 62%, var(--md-sys-color-on-surface-variant));
    --md-sys-color-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 18%, var(--md-sys-color-surface));
    --md-sys-color-on-tertiary-container: color-mix(in srgb, var(--md-sys-color-tertiary) 45%, var(--md-sys-color-on-surface));

    --md-sys-color-success: #34d399;
    --md-sys-color-success-container: color-mix(in srgb, #10b981 18%, var(--md-sys-color-surface));
    --md-sys-color-on-success-container: #86efac;

    --md-sys-color-warning: #fbbf24;
    --md-sys-color-warning-container: color-mix(in srgb, #f59e0b 18%, var(--md-sys-color-surface));
    --md-sys-color-on-warning-container: #fde68a;

    --md-sys-color-error: #f87171;
    --md-sys-color-error-container: color-mix(in srgb, #ef4444 19%, var(--md-sys-color-surface));
    --md-sys-color-on-error-container: #fecaca;
  }

  /* 8 Harmonious Color Theme Presets */
  ha-card.mode-light.theme-ha_blue {
    --md-sys-color-primary: #038fc7;
    --md-sys-color-primary-filled: #038fc7;
    --md-sys-color-primary-accent-end: #026aa7;
    --md-sys-color-tertiary: #0284c7;
  }
  ha-card.mode-dark.theme-ha_blue {
    --md-sys-color-primary: #41bdf5;
    --md-sys-color-primary-filled: #038fc7;
    --md-sys-color-primary-accent-end: #2563eb;
    --md-sys-color-tertiary: #38bdf8;
  }
  ha-card.mode-light.theme-zimaos {
    --md-sys-color-primary: #0b57d0;
    --md-sys-color-primary-filled: #0b57d0;
    --md-sys-color-primary-accent-end: #0284c7;
    --md-sys-color-tertiary: #0284c7;
  }
  ha-card.mode-dark.theme-zimaos {
    --md-sys-color-primary: #6ea8fe;
    --md-sys-color-primary-filled: #2563eb;
    --md-sys-color-primary-accent-end: #0284c7;
    --md-sys-color-tertiary: #38bdf8;
  }
  ha-card.mode-light.theme-teal {
    --md-sys-color-primary: #0f766e;
    --md-sys-color-primary-filled: #0f766e;
    --md-sys-color-primary-accent-end: #0284c7;
    --md-sys-color-tertiary: #0284c7;
  }
  ha-card.mode-dark.theme-teal {
    --md-sys-color-primary: #2dd4bf;
    --md-sys-color-primary-filled: #0d9488;
    --md-sys-color-primary-accent-end: #0284c7;
    --md-sys-color-tertiary: #38bdf8;
  }
  ha-card.mode-light.theme-violet {
    --md-sys-color-primary: #6d28d9;
    --md-sys-color-primary-filled: #6d28d9;
    --md-sys-color-primary-accent-end: #4f46e5;
    --md-sys-color-tertiary: #4f46e5;
  }
  ha-card.mode-dark.theme-violet {
    --md-sys-color-primary: #a78bfa;
    --md-sys-color-primary-filled: #7c3aed;
    --md-sys-color-primary-accent-end: #4f46e5;
    --md-sys-color-tertiary: #818cf8;
  }
  ha-card.mode-light.theme-amber {
    --md-sys-color-primary: #b45309;
    --md-sys-color-primary-filled: #b45309;
    --md-sys-color-primary-accent-end: #c2410c;
    --md-sys-color-tertiary: #d97706;
  }
  ha-card.mode-dark.theme-amber {
    --md-sys-color-primary: #fbbf24;
    --md-sys-color-primary-filled: #d97706;
    --md-sys-color-primary-accent-end: #ea580c;
    --md-sys-color-tertiary: #fb923c;
  }
  ha-card.mode-light.theme-rose {
    --md-sys-color-primary: #be123c;
    --md-sys-color-primary-filled: #be123c;
    --md-sys-color-primary-accent-end: #9d174d;
    --md-sys-color-tertiary: #db2777;
  }
  ha-card.mode-dark.theme-rose {
    --md-sys-color-primary: #fb7185;
    --md-sys-color-primary-filled: #e11d48;
    --md-sys-color-primary-accent-end: #be185d;
    --md-sys-color-tertiary: #f472b6;
  }
  ha-card.mode-light.theme-monochrome {
    --md-sys-color-primary: #334155;
    --md-sys-color-primary-filled: #1e293b;
    --md-sys-color-primary-accent-end: #475569;
    --md-sys-color-tertiary: #64748b;
  }
  ha-card.mode-dark.theme-monochrome {
    --md-sys-color-primary: #cbd5e1;
    --md-sys-color-primary-filled: #475569;
    --md-sys-color-primary-accent-end: #334155;
    --md-sys-color-tertiary: #94a3b8;
  }

  @keyframes haM3Pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.22); opacity: 0.55; } }
  @keyframes haM3CookieSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes haM3Spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes haM3NavPillIn { from { transform: scaleX(0.45); opacity: 0.35; } to { transform: scaleX(1); opacity: 1; } }
  @keyframes haM3TabSpring { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes haM3WaveSlide { from { transform: translateX(0); } to { transform: translateX(-20px); } }
  @keyframes haFlowDownComet { 0% { left: 100%; opacity: 0; } 12% { opacity: var(--flow-down-op, 0.92); } 88% { opacity: var(--flow-down-op, 0.92); } 100% { left: -46px; opacity: 0; } }
  @keyframes haFlowUpComet { 0% { left: -46px; opacity: 0; } 12% { opacity: var(--flow-up-op, 0.90); } 88% { opacity: var(--flow-up-op, 0.90); } 100% { left: 100%; opacity: 0; } }
  @keyframes haFlowDownDash { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 40; } }
  @keyframes haFlowUpDash { from { stroke-dashoffset: 40; } to { stroke-dashoffset: 0; } }
  @keyframes haFlowDownChev { 0% { transform: translateX(170px); opacity: 0; } 14% { opacity: var(--flow-down-op, 0.95); } 86% { opacity: var(--flow-down-op, 0.95); } 100% { transform: translateX(-170px); opacity: 0; } }
  @keyframes haFlowUpChev { 0% { transform: translateX(-170px); opacity: 0; } 14% { opacity: var(--flow-up-op, 0.95); } 86% { opacity: var(--flow-up-op, 0.95); } 100% { transform: translateX(170px); opacity: 0; } }
  @keyframes haFlowSpecBar { 0%, 100% { transform: scaleY(calc(0.24 + var(--bar-min, 0.14) * var(--flow-amp, 0.7))); } 50% { transform: scaleY(calc(0.24 + var(--bar-max, 0.76) * var(--flow-amp, 0.7))); } }
  @keyframes haFlowDownBead { 0% { left: 104%; opacity: 0; } 15% { opacity: var(--flow-down-op, 0.95); } 85% { opacity: var(--flow-down-op, 0.95); } 100% { left: -8px; opacity: 0; } }
  @keyframes haFlowUpBead { 0% { left: -8px; opacity: 0; } 15% { opacity: var(--flow-up-op, 0.95); } 85% { opacity: var(--flow-up-op, 0.95); } 100% { left: 104%; opacity: 0; } }
  @keyframes haFlowDownWave { from { transform: translateX(0); } to { transform: translateX(-26px); } }
  @keyframes haFlowUpWave { from { transform: translateX(-26px); } to { transform: translateX(0); } }
  @keyframes haFlowLedPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.42; transform: scale(0.84); } }
  @keyframes haM3DotPing { 0%, 100% { transform: scale(0.92); opacity: 0.3; } 50% { transform: scale(1.55); opacity: 0.08; } }
  @keyframes haM3SpringIn { from { opacity: 0; transform: translateY(-6px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes haM3RippleGrow { from { transform: scale(0); opacity: var(--md-ripple-pressed-opacity); } to { transform: scale(2.5); opacity: var(--md-ripple-pressed-opacity); } }

  ha-card {
    position: relative;
    overflow: hidden;
    overflow-anchor: none;
    background: var(--md-sys-color-surface);
    color: var(--md-sys-color-on-surface);
    border-radius: var(--ha-card-border-radius, var(--md-sys-shape-corner-extra-large));
    padding: 15px;
    border: 1px solid var(--md-sys-color-outline-variant);
    box-shadow: 0 2px 12px -4px color-mix(in srgb, var(--md-sys-color-on-surface) 10%, transparent);
    box-sizing: border-box;
    font-variant-numeric: tabular-nums;
    font-family: "Roboto Flex", "Google Sans Flex", "Google Sans", var(--paper-font-body1_-_font-family, Roboto, "Segoe UI", "Liberation Sans", Arial, system-ui, sans-serif);
  }
  .compact { padding: 12px; }
  .hidden { display: none !important; }
  #tab-overview { display: flex; flex-direction: column; overflow-anchor: none; }
  .section { margin-top: 16px; position: relative; }
  .compact .section { margin-top: 12px; }
  .no-top-gap, ha-card.is-modular .section { margin-top: 0 !important; }
  .tab-bar.no-top-gap { margin-top: 0; }
  .clickable-card {
    cursor: pointer; position: relative; overflow: hidden;
    transition:
      transform 280ms var(--md-sys-motion-spring-fast-spatial),
      border-color 180ms ease,
      background-color 180ms ease;
  }
  .clickable-card:hover { border-color: var(--md-sys-color-primary) !important; transform: translateY(-2px); }
  .clickable-card:active { transform: scale(0.985); }
  .no-anim * { animation: none !important; transition: none !important; }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }

  button:focus-visible, a:focus-visible, [data-action]:focus-visible {
    outline: 3px solid var(--md-focus-ring-color);
    outline-offset: 2px;
  }

  .ui-ico { width: 15px; height: 15px; flex-shrink: 0; display: inline-block; vertical-align: -2px; }

  .m3-ripple {
    position: absolute;
    border-radius: 50%;
    background: currentColor;
    pointer-events: none;
    animation: haM3RippleGrow 320ms var(--md-sys-motion-spring-default-effects) forwards;
    transition: opacity 260ms var(--md-sys-motion-spring-fast-effects);
  }
  .m3-ripple.releasing { opacity: 0 !important; }

  .section-title {
    font-size: 13.5px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: var(--md-sys-color-on-surface);
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }
  .section-title > span:first-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .section-meta {
    font-size: 11px;
    font-weight: 700;
    padding: 4px 11px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
    max-width: 48%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex-shrink: 0;
  }
  [data-action="more-info"] { cursor: pointer; }
  .section-meta.clickable { cursor: pointer; transition: background-color 180ms ease, color 180ms ease, transform 220ms var(--md-sys-motion-spring-fast-spatial); }
  .section-meta.clickable:hover { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .section-meta.clickable:active { transform: scale(0.95); }

  .inline-toast {
    margin-top: 10px;
    padding: 9px 14px;
    border-radius: var(--md-sys-shape-corner-full);
    font-size: 12px;
    font-weight: 700;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    animation: haM3SpringIn 350ms var(--md-sys-motion-spring-fast-spatial);
  }

  /* Editorial M3 Expressive Hero Surface */
  .hero-card {
    position: relative;
    border-radius: 24px;
    padding: 15px 16px;
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--md-sys-color-primary) 15%, var(--md-sys-color-surface-container-low)) 0%,
      var(--md-sys-color-surface-container) 100%
    );
    border: 1px solid color-mix(in srgb, var(--md-sys-color-primary) 20%, var(--md-sys-color-outline-variant));
    color: var(--md-sys-color-on-surface);
    overflow: hidden;
  }
  ha-card.is-offline .hero-card {
    background: var(--md-sys-color-error-container);
    border-color: color-mix(in srgb, var(--md-sys-color-error) 35%, transparent);
    color: var(--md-sys-color-on-error-container);
  }
  .hero-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .hero-meta { flex: 1; min-width: 0; }
  .hero-eyebrow { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap; }
  .pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px;
    border-radius: var(--md-sys-shape-corner-full); font-size: 11px; font-weight: 800;
    background: var(--md-sys-color-surface-container-lowest);
    color: var(--md-sys-color-on-success-container);
  }
  .pill.warn { color: var(--md-sys-color-on-warning-container); }
  .pill.offline { color: var(--md-sys-color-on-error-container); }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--md-sys-color-success); }
  .pill.warn .dot { background: var(--md-sys-color-warning); }
  .pill.offline .dot { background: var(--md-sys-color-error); }
  .pill.online .dot { animation: haM3Pulse 2.4s ease-in-out infinite; }
  .pill.clickable { cursor: pointer; position: relative; overflow: hidden; border: none; font-family: inherit; transition: transform 250ms var(--md-sys-motion-spring-fast-spatial), filter 150ms ease; }
  .pill.clickable:hover { filter: brightness(1.06); }
  .pill.clickable:active { transform: scale(0.95); }

  .hdr-title {
    font-size: 20px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.15;
    color: var(--md-sys-color-on-surface);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .hdr-sub { margin-top: 6px; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  .hdr-chip {
    display: inline-flex; align-items: center; gap: 4px; border: none; font-family: inherit;
    padding: 3px 9px; border-radius: var(--md-sys-shape-corner-small); font-size: 10.5px; font-weight: 700;
    background: var(--md-sys-color-surface-container-lowest);
    color: var(--md-sys-color-on-surface-variant);
    white-space: nowrap;
  }
  .hdr-chip .ui-ico { width: 12px; height: 12px; flex-shrink: 0; opacity: 0.85; }
  .hdr-chip.pill-shape { border-radius: var(--md-sys-shape-corner-full); }
  .hdr-chip.clickable { cursor: pointer; position: relative; overflow: hidden; transition: transform 250ms var(--md-sys-motion-spring-fast-spatial), background-color 180ms ease, color 180ms ease; }
  .hdr-chip.clickable:hover { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .hdr-chip.clickable:active { transform: scale(0.95); }

  .ha-badge { width: 54px; height: 54px; flex-shrink: 0; overflow: visible; display: block; }
  .ha-badge-btn {
    border: none; background: transparent; padding: 0; margin: 0; flex-shrink: 0;
    border-radius: 50%; cursor: pointer; position: relative; overflow: visible;
    display: inline-flex; align-items: center; justify-content: center;
    transition: transform 250ms var(--md-sys-motion-spring-fast-spatial), filter 180ms ease;
  }
  .ha-badge-btn:hover { transform: scale(1.04); filter: brightness(1.06); }
  .ha-badge-btn:active { transform: scale(0.94); }
  .ha-cookie-bg { transform-origin: 31px 31px; animation: haM3CookieSpin 30s linear infinite; }

  .hero-banners {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }
  .hero-update-banner {
    padding: 6px 12px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-warning-container);
    color: var(--md-sys-color-on-warning-container);
    display: inline-flex; align-items: center; gap: 7px;
    font-size: 11.5px; font-weight: 700; cursor: pointer; border: none;
  }
  .hero-update-banner.err {
    background: var(--md-sys-color-error-container);
    color: var(--md-sys-color-on-error-container);
  }

  /* M3 Navigation Bar */
  .tab-bar {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px;
    margin-top: 14px; padding: 8px 6px;
    border-radius: 26px;
    background: var(--md-sys-color-surface-container);
  }
  .tab-btn {
    position: relative; overflow: hidden; min-width: 0;
    border: none; background: transparent; color: var(--md-sys-color-on-surface-variant);
    padding: 4px 2px; border-radius: 16px; cursor: pointer;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
    transition: transform 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .m3-nav-pill {
    width: 56px; height: 30px; border-radius: var(--md-sys-shape-corner-full);
    display: inline-flex; align-items: center; justify-content: center;
    color: var(--md-sys-color-on-surface-variant);
    transition:
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      transform 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .tab-btn:hover .m3-nav-pill {
    background: color-mix(in srgb, var(--md-sys-color-on-surface) var(--md-ripple-hover-opacity), transparent);
  }
  .tab-btn:active .m3-nav-pill { transform: scale(0.92); }
  .tab-btn.active .m3-nav-pill {
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    animation: haM3NavPillIn 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .m3-nav-lbl { font-size: 11.5px; font-weight: 700; line-height: 1.1; }
  .tab-btn.active .m3-nav-lbl { color: var(--md-sys-color-on-surface); font-weight: 800; }
  .tab-ico { width: 18px; height: 18px; flex-shrink: 0; }
  .tab-panel.tab-enter { animation: haM3TabSpring 480ms var(--md-sys-motion-spring-default-spatial); }

  /* Asymmetric Compute Bento */
  .bento-compute { display: grid; grid-template-columns: 1.02fr 1fr; gap: 10px; }
  .bento-hero-cpu {
    border-radius: 28px; padding: 12px 10px;
    background: var(--md-sys-color-surface-container-low);
    border: 1px solid var(--md-sys-color-outline-variant);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px;
    position: relative; min-width: 0; overflow: hidden;
  }
  .wavy-ring-wrap { position: relative; width: 104px; height: 104px; display: flex; align-items: center; justify-content: center; }
  .wavy-ring-svg { width: 104px; height: 104px; display: block; }
  .wavy-ring-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
  .wavy-ring-val { font-size: 25px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; color: var(--md-sys-color-on-surface); }
  .wavy-ring-lbl { font-size: 11px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); margin-top: 3px; }
  .cpu-meta-stack {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px;
    max-width: 100%;
  }
  .cpu-core-pill {
    padding: 3px 10px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container);
    font-size: 11px; font-weight: 700; line-height: 1.25;
    max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; box-sizing: border-box;
  }
  .cpu-telemetry-row {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 5px;
    max-width: 100%;
  }
  .cpu-meta-pill {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 9px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container);
    color: var(--md-sys-color-on-surface-variant);
    border: none; font-family: inherit;
    font-size: 10.5px; font-weight: 700; line-height: 1.25;
    white-space: nowrap;
  }
  .cpu-meta-pill .ui-ico { width: 12px; height: 12px; vertical-align: 0; color: var(--md-sys-color-primary); opacity: 0.9; }
  .cpu-meta-pill.warn { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }
  .cpu-meta-pill.warn .ui-ico { color: currentColor; opacity: 1; }
  .cpu-meta-pill.bad { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }
  .cpu-meta-pill.bad .ui-ico { color: currentColor; opacity: 1; }
  .cpu-meta-pill.clickable {
    cursor: pointer; position: relative; overflow: hidden;
    transition: transform 250ms var(--md-sys-motion-spring-fast-spatial), background-color 180ms ease, color 180ms ease, filter 150ms ease;
  }
  .cpu-meta-pill.clickable:hover { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .cpu-meta-pill.clickable:hover .ui-ico { color: currentColor; opacity: 1; }
  .cpu-meta-pill.warn.clickable:hover { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); filter: brightness(1.08); }
  .cpu-meta-pill.bad.clickable:hover { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); filter: brightness(1.08); }
  .cpu-meta-pill.clickable:active { transform: scale(0.95); }
  .compact .bento-hero-cpu { padding: 10px 8px; gap: 5px; }
  .compact .wavy-ring-wrap, .compact .wavy-ring-svg { width: 96px; height: 96px; }
  .compact .wavy-ring-val { font-size: 23px; }

  .bento-stack { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .bento-metric-card {
    flex: 1; border-radius: 24px; padding: 13px 15px;
    display: flex; flex-direction: column; justify-content: space-between; gap: 6px;
    min-width: 0; overflow: hidden; box-sizing: border-box;
  }
  .bento-metric-card.mem,
  .bento-metric-card.st {
    background: var(--md-sys-color-surface-container);
    color: var(--md-sys-color-on-surface-variant);
    border: 1px solid var(--md-sys-color-outline-variant);
  }
  .bento-metric-card.warn { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }
  .bento-metric-card.bad { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }
  .bento-metric-top { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; min-width: 0; }
  .bento-metric-title { font-size: 13px; font-weight: 800; color: var(--md-sys-color-on-surface); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bento-metric-sub { font-size: 11px; font-weight: 600; opacity: 0.92; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bento-metric-pct { font-size: 23px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; color: var(--md-sys-color-on-surface); flex-shrink: 0; }
  .bento-metric-card.warn .bento-metric-title,
  .bento-metric-card.warn .bento-metric-pct,
  .bento-metric-card.bad .bento-metric-title,
  .bento-metric-card.bad .bento-metric-pct { color: inherit; }

  .hw-chips { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
  .hw-chips.standalone { margin-top: 0; }
  .hw-chip {
    display: inline-flex; align-items: center; gap: 5px; padding: 5px 12px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container);
    color: var(--md-sys-color-on-surface);
    font-size: 11px; font-weight: 700;
    border: none; font-family: inherit;
  }
  .hw-chip .ui-ico { width: 13px; height: 13px; flex-shrink: 0; opacity: 0.88; }
  .hw-chip.clickable { cursor: pointer; position: relative; overflow: hidden; transition: transform 220ms var(--md-sys-motion-spring-fast-spatial), background-color 180ms ease, color 180ms ease; }
  .hw-chip.clickable:hover { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .hw-chip.clickable:active { transform: scale(0.95); }
  .kv-seg.clickable,
  .m3-seg-item.clickable-row {
    cursor: pointer; position: relative; overflow: hidden;
    transition: background-color 180ms ease, transform 220ms var(--md-sys-motion-spring-fast-spatial);
  }
  .kv-seg.clickable:hover,
  .m3-seg-item.clickable-row:hover { background: var(--md-sys-color-surface-container-high); }
  .kv-seg.clickable:active,
  .m3-seg-item.clickable-row:active { transform: scale(0.99); }
  .kv-seg-left.clickable { cursor: pointer; border-radius: 12px; }

  /* M3 Progress Bars */
  .m3-wavy-bar {
    display: flex; align-items: center; gap: 5px; width: 100%; height: 14px;
    color: var(--md-sys-color-primary);
  }
  .m3-wavy-bar.tone-primary { color: var(--md-sys-color-primary); }
  .m3-wavy-bar.tone-secondary { color: var(--md-sys-color-secondary); }
  .m3-wavy-bar.tone-tertiary { color: var(--md-sys-color-tertiary); }
  .m3-wavy-bar.tone-warn { color: var(--md-sys-color-warning); }
  .m3-wavy-bar.tone-bad { color: var(--md-sys-color-error); }
  .m3-wave-clip {
    display: block;
    position: relative; height: 14px; overflow: hidden; border-radius: 7px; flex: 0 0 auto;
    transition: width 500ms var(--md-sys-motion-spring-default-spatial);
  }
  .m3-wave-svg {
    display: block; width: 540px; max-width: none; height: 14px;
    animation: haM3WaveSlide 1.4s linear infinite;
  }
  .m3-flat-fill {
    margin-top: 4px; width: 100%; height: 6px; border-radius: var(--md-sys-shape-corner-full); background: currentColor;
  }
  .m3-track-rest {
    position: relative; flex: 1; min-width: 8px; height: 6px;
    border-radius: var(--md-sys-shape-corner-full);
    background: color-mix(in srgb, currentColor 22%, transparent);
    display: flex; align-items: center; justify-content: flex-end; padding-right: 1px;
  }
  .m3-stop-dot {
    width: 4px; height: 4px; border-radius: 50%; background: currentColor; flex-shrink: 0;
  }

  /* Unified Network Telemetry Bento */
  .net-shell {
    border-radius: 28px; padding: 14px;
    background: var(--md-sys-color-surface-container-low);
    border: 1px solid var(--md-sys-color-outline-variant);
  }
  .flow-bridge {
    display: flex; align-items: center; gap: 10px; margin-bottom: 10px; padding: 6px 10px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container);
    border: 1px solid var(--md-sys-color-outline-variant);
    min-height: 36px; box-sizing: border-box;
  }
  .flow-bridge.clickable {
    cursor: pointer; position: relative; overflow: hidden;
    transition: border-color 180ms ease, transform 220ms var(--md-sys-motion-spring-fast-spatial);
  }
  .flow-bridge.clickable:hover { border-color: var(--md-sys-color-primary); }
  .flow-bridge.clickable:active { transform: scale(0.99); }
  .flow-bridge.bridge-static * { animation: none !important; }
  .bridge-pill {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 3px 10px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container);
    font-size: 10.5px; font-weight: 800; flex-shrink: 0; white-space: nowrap;
  }
  .bridge-pill.alt {
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface);
  }
  .bridge-ico { width: 12px; height: 12px; vertical-align: 0; }
  .bridge-track { position: relative; flex: 1; height: 22px; min-width: 50px; overflow: hidden; display: flex; align-items: center; }
  .fade-mask {
    -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
  }

  .fiber-lanes {
    width: 100%; height: 18px;
    display: flex; flex-direction: column; justify-content: space-between; padding: 3px 0;
  }
  .fiber-rail {
    position: relative; width: 100%; height: 2px; border-radius: var(--md-sys-shape-corner-full);
    background: color-mix(in srgb, var(--md-sys-color-on-surface) 14%, transparent);
  }
  .fiber-comet {
    position: absolute; top: 50%; transform: translateY(-50%);
    height: 4px; border-radius: var(--md-sys-shape-corner-full);
    display: flex; align-items: center;
  }
  .fiber-comet.down {
    width: 44px; left: 14%; justify-content: flex-start;
    background: linear-gradient(270deg, transparent 0%, var(--md-sys-color-primary) 100%);
    animation: haFlowDownComet var(--flow-down-base, 2.2s) linear infinite;
  }
  .fiber-comet.down.lag { left: 58%; animation-delay: calc(var(--flow-down-base, 2.2s) * -0.5); }
  .fiber-comet.up {
    width: 40px; left: 32%; justify-content: flex-end;
    background: linear-gradient(90deg, transparent 0%, var(--md-sys-color-tertiary) 100%);
    animation: haFlowUpComet var(--flow-up-base, 2.2s) linear infinite;
  }
  .fiber-comet.up.lag { left: 74%; animation-delay: calc(var(--flow-up-base, 2.2s) * -0.5); }
  .comet-head { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
  .fiber-comet.down .comet-head { background: var(--md-sys-color-primary); box-shadow: 0 0 6px var(--md-sys-color-primary); }
  .fiber-comet.up .comet-head { background: var(--md-sys-color-tertiary); box-shadow: 0 0 6px var(--md-sys-color-tertiary); }
  .flow-bridge.is-down-idle .fiber-comet.down { opacity: 0.34; }
  .flow-bridge.is-up-idle .fiber-comet.up { opacity: 0.34; }

  .bridge-led {
    width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;
    background: var(--md-sys-color-success);
    box-shadow: 0 0 5px var(--md-sys-color-success);
    animation: haFlowLedPulse var(--flow-spec-base, 1.4s) ease-in-out infinite;
  }
  .flow-bridge.is-down-idle .bridge-led.down,
  .flow-bridge.is-up-idle .bridge-led.up {
    animation: none; opacity: 0.42; box-shadow: none;
  }
  .eth-svg { width: 100%; height: 22px; display: block; }
  .eth-dash.down { animation: haFlowDownDash var(--flow-down-base, 2.2s) linear infinite; }
  .eth-dash.up { animation: haFlowUpDash var(--flow-up-base, 2.2s) linear infinite; }
  .eth-chev.down { transform: translateX(-80px); animation: haFlowDownChev var(--flow-down-base, 2.2s) linear infinite; }
  .eth-chev.down.lag { transform: translateX(65px); animation-delay: calc(var(--flow-down-base, 2.2s) * -0.5); }
  .eth-chev.up { transform: translateX(-65px); animation: haFlowUpChev var(--flow-up-base, 2.2s) linear infinite; }
  .eth-chev.up.lag { transform: translateX(80px); animation-delay: calc(var(--flow-up-base, 2.2s) * -0.5); }

  .sp-wrap {
    width: 100%; height: 22px; padding: 0 4px; box-sizing: border-box;
    display: flex; align-items: center; justify-content: space-between; gap: 3px;
  }
  .sp-bar {
    flex: 1; max-width: 6px; height: 20px; border-radius: var(--md-sys-shape-corner-full);
    transform-origin: center; transform: scaleY(var(--bar-rest, 0.5));
    animation: haFlowSpecBar var(--flow-spec-base, 1.8s) ease-in-out var(--bar-delay, 0s) infinite;
  }
  .sp-bar.down { background: var(--md-sys-color-primary); }
  .sp-bar.up { background: var(--md-sys-color-tertiary); }

  .mid-track { position: relative; flex: 1; height: 22px; display: flex; align-items: center; min-width: 50px; overflow: hidden; }
  .mid-side { position: relative; flex: 1; height: 16px; display: flex; flex-direction: column; justify-content: space-between; padding: 3px 0; min-width: 20px; }
  .mid-pill {
    padding: 2px 9px; border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-lowest);
    border: 1px solid var(--md-sys-color-outline-variant);
    color: var(--md-sys-color-on-surface-variant);
    font-size: 10px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px;
    white-space: nowrap; flex-shrink: 0; margin: 0 4px; z-index: 2;
  }
  .mid-accent { color: var(--md-sys-color-primary); }
  .rail-bead {
    position: absolute; top: 50%; transform: translateY(-50%);
    width: 7px; height: 7px; border-radius: 50%;
  }
  .rail-bead.down {
    left: 28%; background: var(--md-sys-color-primary); box-shadow: 0 0 6px var(--md-sys-color-primary);
    animation: haFlowDownBead var(--flow-down-base, 2.2s) linear infinite;
  }
  .rail-bead.down.lag { left: 58%; animation-delay: calc(var(--flow-down-base, 2.2s) * -0.5); }
  .rail-bead.up {
    left: 64%; background: var(--md-sys-color-tertiary); box-shadow: 0 0 6px var(--md-sys-color-tertiary);
    animation: haFlowUpBead var(--flow-up-base, 2.2s) linear infinite;
  }
  .rail-bead.up.lag { left: 30%; animation-delay: calc(var(--flow-up-base, 2.2s) * -0.5); }

  .bridge-line { width: 540px; max-width: none; height: 20px; flex-shrink: 0; }
  .bridge-wave { animation: haFlowDownWave var(--flow-down-base, 2.2s) linear infinite; }
  .bridge-wave-rev { animation: haFlowUpWave var(--flow-up-base, 2.2s) linear infinite; }
  .wavy-cap {
    position: absolute; transform: translate(-50%, -50%);
    width: 22px; height: 4px; border-radius: var(--md-sys-shape-corner-full);
  }
  .wavy-cap.down {
    top: 7px; left: 24%; background: var(--md-sys-color-primary); opacity: 0.9;
    animation: haFlowDownBead var(--flow-down-base, 2.2s) linear infinite;
  }
  .wavy-cap.up {
    top: 15px; left: 68%; background: var(--md-sys-color-tertiary); opacity: 0.9;
    animation: haFlowUpBead var(--flow-up-base, 2.2s) linear infinite;
  }
  .spark-dot-halo { transform-box: fill-box; transform-origin: center; animation: haM3DotPing 2s ease-in-out infinite; }

  .traffic-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .flow-card {
    border-radius: 20px; padding: 12px 14px; display: flex; flex-direction: column; gap: 3px;
    overflow: hidden; min-width: 0; box-sizing: border-box;
  }
  .flow-card.down,
  .flow-card.up {
    background: var(--md-sys-color-surface-container);
    border: 1px solid var(--md-sys-color-outline-variant);
  }
  .flow-card.down .flow-lbl .ui-ico { color: var(--md-sys-color-primary); }
  .flow-card.up .flow-lbl .ui-ico { color: var(--md-sys-color-tertiary); }
  .flow-head { display: flex; align-items: center; justify-content: space-between; gap: 4px; min-width: 0; }
  .flow-lbl { font-size: 10.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; flex-shrink: 0; }
  .flow-val { font-size: 20px; font-weight: 800; line-height: 1.1; letter-spacing: -0.025em; color: var(--md-sys-color-on-surface); white-space: nowrap; }
  .flow-unit { font-size: 10.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); margin-left: 3px; }
  .flow-peak { font-size: 9.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant); opacity: 0.88; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  .spark { width: 100%; height: 38px; display: block; margin-top: 2px; }

  /* Shape-Shifting System Bays + Inspector */
  .faceplate-shell {
    border-radius: 28px; background: var(--md-sys-color-surface-container); padding: 12px;
  }
  .faceplate-bar {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 8px;
    padding: 2px 4px 10px 4px; font-size: 11.5px; font-weight: 700; color: var(--md-sys-color-on-surface-variant);
  }
  .faceplate-badge {
    padding: 3px 11px; border-radius: var(--md-sys-shape-corner-full); font-size: 10.5px; font-weight: 800;
    background: var(--md-sys-color-success-container); color: var(--md-sys-color-on-success-container);
    white-space: nowrap; flex-shrink: 0;
  }
  .faceplate-badge.clickable,
  .badge.clickable {
    cursor: pointer; position: relative; overflow: hidden;
    transition: filter 150ms ease, transform 250ms var(--md-sys-motion-spring-fast-spatial);
  }
  .faceplate-badge.clickable:hover,
  .badge.clickable:hover { filter: brightness(1.06); }
  .faceplate-badge.clickable:active,
  .badge.clickable:active { transform: scale(0.95); }
  .faceplate-badge.bad { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }
  .faceplate { display: grid; grid-template-columns: repeat(var(--bay-count, 4), minmax(0, 1fr)); gap: 8px; }
  .faceplate.cols-1 { grid-template-columns: 1fr; }
  .bay-tile {
    position: relative; overflow: hidden;
    display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 11px 6px;
    border-radius: 18px; cursor: pointer;
    background: var(--md-sys-color-surface-container-lowest);
    border: 1.5px solid transparent; min-width: 0;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      border-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .bay-tile:hover { transform: translateY(-3px); border-color: var(--md-sys-color-outline); }
  .bay-tile:active { transform: scale(0.95); border-radius: 12px; }
  .bay-tile.selected {
    border-radius: 28px;
    background: var(--md-sys-color-primary-container);
    border-color: var(--md-sys-color-primary);
  }
  .bay-tile.bad { background: var(--md-sys-color-error-container); border-color: var(--md-sys-color-error); }
  .bay-top { display: flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 800; max-width: 100%; }
  .bay-led { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .bay-size { font-size: 12px; font-weight: 800; color: var(--md-sys-color-on-surface); }
  .bay-meta { font-size: 10px; font-weight: 600; color: var(--md-sys-color-on-surface-variant); }
  .bay-inspector {
    margin-top: 10px; padding: 13px 15px; border-radius: 24px;
    background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container);
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    animation: haM3SpringIn 420ms var(--md-sys-motion-spring-default-spatial);
    font-size: 12px;
  }

  .m3-shape-badge {
    position: relative; width: 40px; height: 40px; flex-shrink: 0;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .m3-shape-badge.primary { color: var(--md-sys-color-primary-container); }
  .m3-shape-badge.secondary { color: var(--md-sys-color-secondary-container); }
  .m3-shape-badge.tertiary { color: var(--md-sys-color-tertiary-container); }
  .m3-shape-badge.warn { color: var(--md-sys-color-warning-container); }
  .m3-shape-badge.bad { color: var(--md-sys-color-error-container); }
  .m3-shape-badge.neutral { color: var(--md-sys-color-surface-container-highest); }
  .m3-shape-bg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .m3-shape-fg { position: relative; z-index: 1; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; color: var(--md-sys-color-on-surface); }
  .m3-shape-badge.primary .m3-shape-fg { color: var(--md-sys-color-on-primary-container); }
  .m3-shape-badge.secondary .m3-shape-fg { color: var(--md-sys-color-on-secondary-container); }
  .m3-shape-badge.tertiary .m3-shape-fg { color: var(--md-sys-color-on-tertiary-container); }
  .m3-shape-badge.warn .m3-shape-fg { color: var(--md-sys-color-on-warning-container); }
  .m3-shape-badge.bad .m3-shape-fg { color: var(--md-sys-color-on-error-container); }

  /* Quick Stat Bento Tiles */
  .stat-grid { display: grid; grid-template-columns: repeat(var(--stat-cols, 4), minmax(0, 1fr)); gap: 9px; }
  .stat-grid.cols-1 { grid-template-columns: 1fr; }
  .stat-tile {
    position: relative; overflow: hidden;
    border-radius: 22px; padding: 12px 8px; text-align: center; cursor: pointer;
    background: var(--md-sys-color-surface-container);
    color: var(--md-sys-color-on-surface-variant);
    border: 1px solid var(--md-sys-color-outline-variant);
    transition:
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-fast-effects),
      border-color 200ms var(--md-sys-motion-spring-fast-effects);
  }
  .stat-tile:hover {
    transform: translateY(-3px); border-radius: 28px;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    border-color: color-mix(in srgb, var(--md-sys-color-primary) 40%, transparent);
  }
  .stat-tile.has-update {
    background: var(--md-sys-color-warning-container);
    color: var(--md-sys-color-on-warning-container);
    border-color: color-mix(in srgb, var(--md-sys-color-warning) 30%, transparent);
  }
  .stat-tile.has-error {
    background: var(--md-sys-color-error-container);
    color: var(--md-sys-color-on-error-container);
    border-color: color-mix(in srgb, var(--md-sys-color-error) 35%, transparent);
  }
  .stat-tile:active { transform: scale(0.94); border-radius: 14px; }
  .stat-num { font-size: 21px; font-weight: 800; line-height: 1.15; letter-spacing: -0.025em; color: var(--md-sys-color-on-surface); }
  .stat-tile.has-update .stat-num,
  .stat-tile.has-error .stat-num { color: inherit; }
  .stat-lbl { font-size: 10.5px; font-weight: 700; opacity: 0.92; margin-top: 3px; }

  /* Segmented Lists & Connected Filter Chips */
  .m3-seg-list { display: flex; flex-direction: column; gap: 3px; }
  .int-err-bar {
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    padding: 10px 14px; border-radius: 20px; margin-bottom: 4px;
    background: var(--md-sys-color-error-container);
    color: var(--md-sys-color-on-error-container);
    font-size: 12px; font-weight: 600;
  }
  .int-err-bar > span { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
  .m3-seg-item {
    background: var(--md-sys-color-surface-container);
    padding: 10px 14px;
    border-radius: 6px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      margin 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .m3-seg-item:first-child,
  .int-err-bar + .m3-seg-item { border-top-left-radius: 24px; border-top-right-radius: 24px; }
  .m3-seg-item:last-child { border-bottom-left-radius: 24px; border-bottom-right-radius: 24px; }
  .m3-seg-item:only-child { border-radius: 24px; }
  .m3-seg-item.is-expanded {
    border-radius: 24px;
    margin: 5px 0;
    background: var(--md-sys-color-surface-container-high);
  }

  .toolbar { display: flex; flex-direction: column; gap: 9px; margin-bottom: 12px; }
  .search-wrap {
    width: 100%; box-sizing: border-box;
    display: flex; align-items: center; gap: 9px;
    padding: 0 16px; height: 44px;
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
    border: 1.5px solid transparent;
    transition: border-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .search-wrap:focus-within { border-color: var(--md-sys-color-primary); background: var(--md-sys-color-surface-container-highest); }
  .search-input {
    width: 100%; border: none; background: transparent; color: var(--md-sys-color-on-surface);
    padding: 8px 0; font-size: 13px; font-weight: 500; outline: none; font-family: inherit;
  }

  .filter-pills { display: flex; gap: 4px; flex-wrap: wrap; }
  .filter-pill {
    position: relative; overflow: hidden;
    padding: 7px 14px; border: none; border-radius: 8px;
    background: var(--md-sys-color-surface-container-high);
    color: var(--md-sys-color-on-surface-variant);
    font-size: 12px; font-weight: 700; cursor: pointer;
    display: inline-flex; align-items: center; gap: 5px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 150ms var(--md-sys-motion-spring-fast-effects),
      color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .filter-pill:first-child { border-top-left-radius: var(--md-sys-shape-corner-full); border-bottom-left-radius: var(--md-sys-shape-corner-full); }
  .filter-pill:last-child { border-top-right-radius: var(--md-sys-shape-corner-full); border-bottom-right-radius: var(--md-sys-shape-corner-full); }
  .filter-pill:active { transform: scale(0.94); }
  .filter-pill.active {
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-primary-filled);
    color: var(--md-sys-color-on-primary);
    padding-left: 13px; padding-right: 15px;
  }

  .app-list { max-height: 450px; overflow-y: auto; }
  .app-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .app-left { display: flex; align-items: center; gap: 11px; min-width: 0; flex: 1; cursor: pointer; }
  .app-meta { min-width: 0; flex: 1; }
  .app-title { font-size: 13.5px; font-weight: 800; display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--md-sys-color-on-surface); }
  .app-sub { font-size: 11px; color: var(--md-sys-color-on-surface-variant); margin-top: 3px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .app-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .app-detail {
    margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--md-sys-color-outline-variant);
    font-size: 11px; color: var(--md-sys-color-on-surface-variant);
    display: flex; flex-direction: column; gap: 8px;
    animation: haM3SpringIn 360ms var(--md-sys-motion-spring-default-spatial);
  }
  .app-detail-actions { display: flex; flex-wrap: wrap; gap: 6px; }

  .mini-btn {
    position: relative; overflow: hidden;
    padding: 6px 12px; border-radius: var(--md-filled-tonal-button-container-shape); border: none;
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface);
    font-size: 11px; font-weight: 700; cursor: pointer; text-decoration: none;
    display: inline-flex; align-items: center; gap: 5px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .mini-btn.icon-only { padding: 7px; border-radius: 50%; }
  .mini-btn:hover { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .mini-btn:active { border-radius: 10px; transform: scale(0.93); }
  .mini-btn.tonal { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
  .mini-btn.update { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }
  .mini-btn.err { background: var(--md-sys-color-error); color: #ffffff; }

  /* @material/web <md-switch> Anatomy (52x32px) */
  .tg-btn { cursor: pointer; border: none; background: transparent; padding: 0; display: inline-flex; align-items: center; }
  .tg-track {
    position: relative;
    width: var(--md-switch-track-width); height: var(--md-switch-track-height);
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-surface-container-highest);
    border: 2px solid var(--md-sys-color-outline);
    box-sizing: border-box; flex-shrink: 0;
    display: flex; align-items: center;
    transition:
      background-color 200ms var(--md-sys-motion-spring-default-effects),
      border-color 200ms var(--md-sys-motion-spring-default-effects);
  }
  .tg-thumb {
    width: 16px; height: 16px; border-radius: 50%;
    background: var(--md-sys-color-outline);
    color: var(--md-sys-color-surface);
    display: inline-flex; align-items: center; justify-content: center;
    transform: translateX(6px);
    transition:
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      width 350ms var(--md-sys-motion-spring-fast-spatial),
      height 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 150ms var(--md-sys-motion-spring-fast-effects);
  }
  .tg-ico { width: 13px; height: 13px; }
  .tg-btn.on .tg-track {
    background: var(--md-sys-color-primary-filled);
    border-color: var(--md-sys-color-primary-filled);
  }
  .tg-btn.on .tg-thumb {
    width: 24px; height: 24px;
    background: var(--md-sys-color-on-primary);
    color: var(--md-sys-color-primary-filled);
    transform: translateX(22px);
  }
  .tg-btn:active .tg-thumb { width: 28px; height: 28px; transform: translateX(0px); }
  .tg-btn.on:active .tg-thumb { width: 28px; height: 28px; transform: translateX(20px); }

  /* Storage, DB & System Containers */
  .group-section { margin-bottom: 14px; }
  .group-section:last-child { margin-bottom: 0; }
  .bar-head { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; font-size: 12px; font-weight: 700; margin-bottom: 7px; gap: 6px 10px; }
  .kv-seg { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px 10px; font-size: 12px; }
  .kv-seg > strong { text-align: right; overflow-wrap: anywhere; min-width: 0; }
  .kv-seg .badge { flex-shrink: 0; }
  .kv-seg-left { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1 1 auto; }
  .kv-sub { font-size: 11px; color: var(--md-sys-color-on-surface-variant); margin-top: 2px; }

  .badge {
    display: inline-flex; align-items: center; padding: 3px 10px;
    border-radius: var(--md-sys-shape-corner-full); font-size: 10.5px; font-weight: 700;
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface-variant);
  }
  .badge.ok { background: var(--md-sys-color-success-container); color: var(--md-sys-color-on-success-container); }
  .badge.warn { background: var(--md-sys-color-warning-container); color: var(--md-sys-color-on-warning-container); }
  .badge.bad { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }

  .log-snippet {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 10.5px;
    line-height: 1.35;
    padding: 7px 10px;
    border-radius: 10px;
    background: var(--md-sys-color-surface-container-low);
    color: var(--md-sys-color-on-error-container);
    overflow-wrap: anywhere;
  }

  .action-box { background: var(--md-sys-color-surface-container); border-radius: 24px; padding: 14px; }
  .action-groups { display: flex; flex-wrap: wrap; gap: 10px; }
  .pill-group { display: inline-flex; flex-wrap: wrap; gap: 3px; }
  .pill-btn {
    position: relative; overflow: hidden;
    cursor: pointer; border: none;
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
    border-radius: 10px; padding: 9px 14px; font-size: 12px; font-weight: 700;
    display: inline-flex; align-items: center; gap: 6px;
    transition:
      border-radius 350ms var(--md-sys-motion-spring-fast-spatial),
      transform 350ms var(--md-sys-motion-spring-fast-spatial),
      background-color 200ms var(--md-sys-motion-spring-default-effects);
  }
  .pill-btn:first-child { border-top-left-radius: var(--md-sys-shape-corner-full); border-bottom-left-radius: var(--md-sys-shape-corner-full); }
  .pill-btn:last-child { border-top-right-radius: var(--md-sys-shape-corner-full); border-bottom-right-radius: var(--md-sys-shape-corner-full); }
  .pill-btn:hover { filter: brightness(1.06); transform: translateY(-1px); }
  .pill-btn:active { border-radius: 12px; transform: scale(0.94); }
  .pill-btn.tonal-alt { background: var(--md-sys-color-surface-container-highest); color: var(--md-sys-color-on-surface); }
  .pill-btn.danger-tonal { background: var(--md-sys-color-error-container); color: var(--md-sys-color-on-error-container); }
  .pill-btn.spinning .spin-ico { display: inline-flex; animation: haM3Spin 0.7s linear infinite; }
  .pill-btn.danger-confirm {
    border-radius: var(--md-sys-shape-corner-full);
    background: var(--md-sys-color-error); color: #ffffff;
  }

  .m3-dialog-card {
    margin-top: 12px; padding: 16px; border-radius: 26px;
    background: var(--md-sys-color-error-container);
    color: var(--md-sys-color-on-error-container);
    animation: haM3SpringIn 400ms var(--md-sys-motion-spring-default-spatial);
  }
  .m3-dialog-head { display: flex; align-items: center; gap: 11px; margin-bottom: 8px; }
  .m3-dialog-title { font-size: 14px; font-weight: 800; color: var(--md-sys-color-on-surface); }
  .m3-dialog-desc { font-size: 12px; line-height: 1.4; opacity: 0.94; margin-bottom: 12px; }
  .m3-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
  .dlg-btn {
    position: relative; overflow: hidden; cursor: pointer; border: none;
    padding: 8px 15px; border-radius: var(--md-sys-shape-corner-full); font-size: 12px; font-weight: 800;
    display: inline-flex; align-items: center; gap: 5px;
    transition: transform 350ms var(--md-sys-motion-spring-fast-spatial);
  }
  .dlg-btn:active { transform: scale(0.94); }
  .dlg-btn.cancel { background: var(--md-sys-color-surface-container-lowest); color: var(--md-sys-color-on-surface); }
  .dlg-btn.confirm { background: var(--md-sys-color-error); color: #ffffff; }

  .empty-msg { font-size: 12px; color: var(--md-sys-color-on-surface-variant); padding: 16px; text-align: center; background: var(--md-sys-color-surface-container); border-radius: 24px; }

  @container hacard (max-width: 440px) {
    ha-card { padding: 13px; }
    .hero-card { padding: 13px 14px; border-radius: 22px; }
    .hdr-title { font-size: 18.5px; }
    .ha-badge { width: 48px; height: 48px; }
    .tab-bar { padding: 6px 5px; border-radius: 22px; }
    .tab-btn { padding: 4px 1px; }
    .m3-nav-pill { width: 44px; height: 28px; }
    .m3-nav-lbl { font-size: 10px; letter-spacing: -0.02em; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
    .bento-hero-cpu { padding: 11px 9px; border-radius: 24px; gap: 6px; }
    .wavy-ring-wrap, .wavy-ring-svg { width: 98px; height: 98px; }
    .wavy-ring-val { font-size: 22px; }
    .cpu-core-pill { font-size: 10px; padding: 3px 8px; }
    .cpu-meta-pill { font-size: 10px; padding: 3px 8px; }
    .bento-metric-card { padding: 11px 13px; border-radius: 20px; }
    .bento-metric-pct { font-size: 20px; }
    .flow-card { padding: 11px 12px; }
    .flow-val { font-size: 19px; }
    .bridge-pill { padding: 3px 8px; font-size: 10px; }
    .faceplate { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .faceplate.cols-1 { grid-template-columns: 1fr; }
    .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .stat-grid.cols-1 { grid-template-columns: 1fr; }
    .app-actions .btn-lbl { display: none; }
    .app-actions .mini-btn { padding: 7px; border-radius: 50%; }
    .pill-group { display: flex; width: 100%; gap: 6px; }
    .pill-btn { flex: 1 1 auto; justify-content: center; border-radius: var(--md-sys-shape-corner-full); }
  }
  @container hacard (max-width: 390px) {
    .section-title { flex-wrap: wrap; row-gap: 5px; }
    .section-title > span:first-child { white-space: normal; }
    .section-meta { max-width: 100%; }
  }
  @container hacard (max-width: 340px) {
    .bento-compute { grid-template-columns: 1fr; }
    .bento-hero-cpu { flex-direction: row; justify-content: space-between; padding: 12px 14px; }
    .cpu-meta-stack { align-items: flex-end; }
    .cpu-telemetry-row { justify-content: flex-end; }
    .bento-stack { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .bento-metric-card { padding: 11px 11px; }
    .bento-metric-pct { font-size: 18.5px; }
    .traffic-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 480px) {
    .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .stat-grid.cols-1 { grid-template-columns: 1fr; }
    .faceplate { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .faceplate.cols-1 { grid-template-columns: 1fr; }
  }
`;

class HomeAssistantSelfCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = { ...DEFAULT_CONFIG };
    this._configInitialized = false;
    this._hass = null;
    this._shellBuilt = false;
    this._activeTab = "overview";
    this._downHistory = [];
    this._upHistory = [];
    this._peakDown = 0;
    this._peakUp = 0;
    this._lastFlowStamp = "";
    this._hadPreviewTraffic = false;
    this._selectedBayId = null;
    this._autoFilter = "all";
    this._autoSearch = "";
    this._expandedItemId = null;
    this._restartCorePending = false;
    this._restartCoreTimer = null;
    this._rebootHostPending = false;
    this._rebootHostTimer = null;
    this._spinning = false;
    this._toastMsg = "";
    this._toastTimer = null;
    this._discovered = null;
    this._fp = {};
    this._optimistic = new Map();
    this._activeRipples = [];
  }

  static getConfigElement() {
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig(hass) {
    const devId = HomeAssistantSelfCard._findFirstDeviceId(hass);
    return {
      ...DEFAULT_CONFIG,
      header_items: [...DEFAULT_HEADER_ITEMS],
      cpu_items: [...DEFAULT_CPU_ITEMS],
      resource_chips: [...DEFAULT_RESOURCE_CHIPS],
      stat_items: [...DEFAULT_STAT_ITEMS],
      bay_items: [...DEFAULT_BAY_ITEMS],
      section_badges: [...DEFAULT_SECTION_BADGES],
      section_order: [...DEFAULT_SECTION_ORDER],
      device_id: devId || "",
    };
  }

  static _findFirstDeviceId(hass) {
    if (!hass) return "";
    if (hass.devices) {
      for (const dev of Object.values(hass.devices)) {
        const ids = dev.identifiers || [];
        if (ids.some((pair) => Array.isArray(pair) && pair[0] === DOMAIN) && !dev.via_device_id) {
          return dev.id;
        }
      }
    }
    const ents = hass.entities ? Object.values(hass.entities) : [];
    for (const e of ents) {
      if (e && e.platform === DOMAIN && e.device_id) return e.device_id;
    }
    if (hass.states && hass.entities) {
      for (const [id, st] of Object.entries(hass.states)) {
        const a = (st && st.attributes) || {};
        if (a.integration === DOMAIN || (a.entity_role === "system_info" && a.core_version !== undefined)) {
          const entry = hass.entities[id];
          if (entry && entry.device_id) return entry.device_id;
        }
      }
    }
    return "";
  }

  setConfig(config) {
    const prevCfg = this._config || {};
    const isFirst = !this._configInitialized;
    this._configInitialized = true;
    this._config = _normalizeConfig(config);
    if (this._config.default_tab && (isFirst || prevCfg.default_tab !== this._config.default_tab)) {
      this._activeTab = this._config.default_tab;
    }
    if (isFirst || prevCfg.device_id !== this._config.device_id) {
      this._fp = {};
    }
    this._render();
  }

  getCardSize() {
    const mode = this._config.card_mode || "full";
    if (mode === "header" || mode === "stats" || mode === "chips") return 2;
    if (mode === "bays") return 3;
    if (mode === "resources" || mode === "network") return 4;
    if (mode !== "full") return 5;
    return this._config.layout === "stacked" ? 9 : 6;
  }

  getGridOptions() {
    const mode = this._config.card_mode || "full";
    if (mode === "header") return { columns: 12, min_columns: 6, rows: 2, min_rows: 2 };
    if (mode === "stats" || mode === "chips") return { columns: 6, min_columns: 4, rows: 2, min_rows: 1 };
    if (mode === "bays") return { columns: 6, min_columns: 4, rows: 3, min_rows: 2 };
    if (mode === "resources" || mode === "network") return { columns: 6, min_columns: 4, rows: 4, min_rows: 3 };
    if (mode !== "full") return { columns: 12, min_columns: 6, rows: 5, min_rows: 3 };
    return { columns: 12, min_columns: 6, rows: 6, min_rows: 4 };
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  disconnectedCallback() {
    clearTimeout(this._restartCoreTimer);
    clearTimeout(this._rebootHostTimer);
    clearTimeout(this._toastTimer);
  }

  _setSectionHtml(domId, fpKey, fpVal, htmlBuilder) {
    if (this._fp[fpKey] === fpVal) return false;
    this._fp[fpKey] = fpVal;
    const el = this.shadowRoot.getElementById(domId);
    if (el) el.innerHTML = htmlBuilder();
    return true;
  }

  _startHoldRipple(target, ev) {
    if (
      this._config.animations === false
      || !target
      || !ev
      || typeof ev.clientX !== "number"
      || typeof target.getBoundingClientRect !== "function"
      || typeof target.appendChild !== "function"
      || typeof document === "undefined"
      || typeof document.createElement !== "function"
    ) {
      return;
    }
    const rect = target.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const size = Math.max(rect.width, rect.height);
    const rip = document.createElement("span");
    rip.className = "m3-ripple";
    rip.style.width = `${size}px`;
    rip.style.height = `${size}px`;
    rip.style.left = `${ev.clientX - rect.left - size / 2}px`;
    rip.style.top = `${ev.clientY - rect.top - size / 2}px`;
    target.appendChild(rip);
    this._activeRipples.push(rip);
    return rip;
  }

  _releaseRipples() {
    while (this._activeRipples.length > 0) {
      const rip = this._activeRipples.shift();
      if (!rip) continue;
      if (rip.classList) rip.classList.add("releasing");
      setTimeout(() => {
        if (rip.parentNode) rip.parentNode.removeChild(rip);
      }, 280);
    }
  }

  _isSwitchOn(st) {
    if (!st) return false;
    const opt = this._optimistic.get(st.entity_id);
    if (opt) {
      if (Date.now() - opt.ts > 4000 || st.state === opt.target) {
        this._optimistic.delete(st.entity_id);
      } else {
        return opt.target === "on";
      }
    }
    return st.state === "on";
  }

  _isAutomationEnabled(auto, data) {
    const liveState = this._hass && this._hass.states && this._hass.states[auto.entity_id];
    const sw = (data.automationSwitches || {})[auto.entity_id];
    const targetKey = sw ? sw.entity_id : auto.entity_id;
    const opt = this._optimistic.get(targetKey);
    const actualOn = liveState ? liveState.state === "on" : Boolean(auto.enabled);
    if (opt) {
      const targetBool = opt.target === "on";
      if (Date.now() - opt.ts > 4000 || actualOn === targetBool) {
        this._optimistic.delete(targetKey);
      } else {
        return targetBool;
      }
    }
    return actualOn;
  }

  _isAddonRunning(addon, sw) {
    if (sw) return this._isSwitchOn(sw);
    const opt = this._optimistic.get(`addon:${addon.slug}`);
    if (opt) {
      const targetBool = opt.target === "on";
      if (Date.now() - opt.ts > 4000 || Boolean(addon.running) === targetBool) {
        this._optimistic.delete(`addon:${addon.slug}`);
      } else {
        return targetBool;
      }
    }
    return Boolean(addon.running);
  }

  _showToast(msg) {
    this._toastMsg = msg;
    this._renderToast();
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._toastMsg = "";
      this._renderToast();
    }, 2600);
  }

  _ensureShell() {
    if (this._shellBuilt) return;
    this.shadowRoot.innerHTML = `
      <style>${CARD_CSS}</style>
      <ha-card id="card-root">
        <div id="sec-header"></div>
        <div id="sec-toast"></div>
        <div id="tab-bar" class="tab-bar"></div>

        <div id="tab-overview" class="tab-panel">
          <div id="sec-resources" class="section"></div>
          <div id="sec-network-wrap" class="section">
            <div class="section-title"><span>Traffic Jaringan & Event Bus</span><span id="net-iface-meta" class="section-meta">LAN</span></div>
            <div class="net-shell">
              <div id="net-bridge-slot" class="flow-bridge"></div>
              <div id="sec-network" class="traffic-grid"></div>
            </div>
          </div>
          <div id="sec-bays" class="section"></div>
          <div id="sec-stats" class="section"></div>
        </div>

        <div id="tab-chips" class="tab-panel section">
          <div id="sec-chips"></div>
        </div>

        <div id="tab-automations" class="tab-panel section">
          <div class="section-title">
            <span>Otomasi, Integrasi & Add-on</span>
            <span id="autos-count-lbl" class="section-meta"></span>
          </div>
          <div id="sec-autos-toolbar" class="toolbar">
            <div class="search-wrap">
              ${_uiIconSvg("probe")}
              <input id="auto-search" class="search-input" type="search" placeholder="Cari otomasi, integrasi, atau add-on..." />
            </div>
            <div class="filter-pills" id="auto-filters"></div>
          </div>
          <div id="sec-autos" class="app-list m3-seg-list"></div>
        </div>

        <div id="tab-storage" class="tab-panel section">
          <div id="sec-storage"></div>
        </div>

        <div id="tab-system" class="tab-panel section">
          <div id="sec-system"></div>
        </div>
      </ha-card>
    `;

    const root = this.shadowRoot;
    root.getElementById("auto-search").addEventListener("input", (ev) => {
      this._autoSearch = ev.target.value || "";
      this._fp.autosList = null;
      this._renderAutomationsList(this._discovered || PREVIEW_STATES);
    });
    root.addEventListener("pointerdown", (ev) => {
      const origin = ev.target && typeof ev.target.closest === "function"
        ? ev.target
        : (ev.target && ev.target.parentElement ? ev.target.parentElement : null);
      const target = origin && typeof origin.closest === "function" ? origin.closest("[data-action]") : null;
      if (target && !target.classList.contains("tg-btn")) {
        this._startHoldRipple(target, ev);
      }
    });
    const rel = () => this._releaseRipples();
    root.addEventListener("pointerup", rel);
    root.addEventListener("pointercancel", rel);
    root.addEventListener("click", (ev) => this._handleClick(ev));
    this._shellBuilt = true;
  }

  _discoverEntities() {
    const hass = this._hass;
    if (!hass || !hass.states) return PREVIEW_STATES;

    const states = hass.states;
    const devs = hass.devices ? Object.values(hass.devices) : [];
    const entityEntries = hass.entities ? Object.values(hass.entities) : [];
    const haSelfDevIds = new Set();
    const devEntryIdMap = new Map();
    for (const dev of devs) {
      const ids = dev.identifiers || [];
      const pair = ids.find((p) => Array.isArray(p) && p[0] === DOMAIN);
      if (pair && !dev.via_device_id) {
        haSelfDevIds.add(dev.id);
        if (pair[1]) devEntryIdMap.set(dev.id, String(pair[1]));
      }
    }
    if (haSelfDevIds.size === 0 && entityEntries.length > 0) {
      for (const e of entityEntries) {
        if (!e || !e.device_id) continue;
        const st = states[e.entity_id];
        const a = (st && st.attributes) || {};
        if (e.platform === DOMAIN || a.integration === DOMAIN || (a.entity_role === "system_info" && a.core_version !== undefined)) {
          haSelfDevIds.add(e.device_id);
          const eidVal = a.ha_self_entry_id || a.entry_id;
          if (eidVal && !devEntryIdMap.has(e.device_id)) devEntryIdMap.set(e.device_id, String(eidVal));
        }
      }
    }

    const firstDevId = HomeAssistantSelfCard._findFirstDeviceId(hass);
    const targetDevId = (this._config.device_id && (haSelfDevIds.size === 0 || haSelfDevIds.has(this._config.device_id)))
      ? this._config.device_id
      : firstDevId;

    let candidateIds = [];
    if (entityEntries.length > 0) {
      candidateIds = entityEntries
        .filter((e) => (
          targetDevId
            ? e.device_id === targetDevId
            : (haSelfDevIds.has(e.device_id) || e.platform === DOMAIN)
        ))
        .map((e) => e.entity_id)
        .filter((id) => Boolean(states[id]));
      if (candidateIds.length === 0 && targetDevId && firstDevId && targetDevId !== firstDevId) {
        candidateIds = entityEntries
          .filter((e) => e.device_id === firstDevId || e.platform === DOMAIN)
          .map((e) => e.entity_id)
          .filter((id) => Boolean(states[id]));
      }
    }

    if (candidateIds.length <= 2) {
      const targetEntryId = targetDevId ? (devEntryIdMap.get(targetDevId) || "") : "";
      const collected = new Set(candidateIds);

      for (const id of Object.keys(states)) {
        const a = (states[id] && states[id].attributes) || {};
        if (a.integration === DOMAIN) {
          if (!targetEntryId || !a.ha_self_entry_id || a.ha_self_entry_id === targetEntryId) {
            collected.add(id);
          }
        } else if (id.includes("ha_self")) {
          collected.add(id);
        }
      }

      // Backwards-compatible fallback (e.g. before HA Core restarts onto v1.0.1):
      // locate unique ha_self system_info entity, derive device object_id prefix,
      // and gather sibling entities sharing KNOWN_HA_SELF_ROLES.
      let sysInfoId = "";
      for (const id of Object.keys(states)) {
        const a = (states[id] && states[id].attributes) || {};
        if (a.entity_role === "system_info" && a.core_version !== undefined) {
          if (!targetEntryId || !a.entry_id || a.entry_id === targetEntryId) {
            sysInfoId = id;
            break;
          }
        }
      }
      if (sysInfoId) {
        collected.add(sysInfoId);
        const objId = sysInfoId.split(".", 2)[1] || "";
        const prefix = objId
          .replace(/_info_system$/, "_")
          .replace(/_system_info$/, "_");
        if (prefix && prefix !== objId) {
          for (const id of Object.keys(states)) {
            const a = (states[id] && states[id].attributes) || {};
            if (!KNOWN_HA_SELF_ROLES.has(a.entity_role)) continue;
            if (a.entity_role === "system_info" && a.core_version === undefined) continue;
            const curObj = id.split(".", 2)[1] || "";
            if (curObj.startsWith(prefix)) collected.add(id);
          }
        }
      }
      if (collected.size === 0) {
        let exclusiveDevId = "";
        for (const id of Object.keys(states)) {
          const a = (states[id] && states[id].attributes) || {};
          if (!_EXCLUSIVE_HA_SELF_ROLES.has(a.entity_role)) continue;
          collected.add(id);
          const entry = hass.entities && hass.entities[id];
          if (!exclusiveDevId && entry && entry.device_id) {
            exclusiveDevId = entry.device_id;
          }
        }
        if (exclusiveDevId && entityEntries.length > 0) {
          for (const e of entityEntries) {
            if (e && e.device_id === exclusiveDevId && states[e.entity_id]) {
              collected.add(e.entity_id);
            }
          }
        }
      }
      candidateIds = [...collected];
    }

    if (candidateIds.length === 0) return PREVIEW_STATES;

    const res = {
      _isPreview: false,
      systemInfo: null,
      systemOnline: null,
      healthProblem: null,
      integrationsProblem: null,
      safeMode: null,
      coreVersion: null,
      coreUpdate: null,
      uptime: null,
      cpuUsage: null,
      cpuTemp: null,
      memoryUsage: null,
      coreMemory: null,
      storageUsage: null,
      storageFree: null,
      dbSize: null,
      netDownload: null,
      netUpload: null,
      eventRate: null,
      entitiesTotal: null,
      entitiesUnavailable: null,
      automationsActive: null,
      integrationsLoaded: null,
      updatesPending: null,
      backupsTotal: null,
      logIssues: null,
      addonsRunning: null,
      autoHealSwitch: null,
      volumeSensors: {},
      addonSwitches: {},
      automationSwitches: {},
      refreshButton: null,
      reloadFailedButton: null,
      restartCoreButton: null,
      rebootHostButton: null,
    };

    for (const id of candidateIds) {
      const st = states[id];
      const a = st.attributes || {};
      const role = a.entity_role;
      const dom = id.split(".")[0];

      if (dom === "sensor") {
        if (role === "system_info" || a.entry_id !== undefined) res.systemInfo = st;
        else if (role === "core_version" || id.endsWith("_core_version")) res.coreVersion = st;
        else if (role === "uptime" || id.endsWith("_core_uptime")) res.uptime = st;
        else if (role === "cpu_usage" || id.endsWith("_cpu_usage")) res.cpuUsage = st;
        else if (role === "cpu_temperature" || id.endsWith("_cpu_temperature")) res.cpuTemp = st;
        else if (role === "memory_usage" || id.endsWith("_memory_usage")) res.memoryUsage = st;
        else if (role === "core_memory" || id.endsWith("_core_process")) res.coreMemory = st;
        else if (role === "storage_usage" || id.endsWith("_storage_usage")) res.storageUsage = st;
        else if (role === "storage_free" || id.endsWith("_storage_free_space")) res.storageFree = st;
        else if (role === "db_size" || id.endsWith("_recorder_size")) res.dbSize = st;
        else if (role === "net_download" || id.endsWith("_network_download")) res.netDownload = st;
        else if (role === "net_upload" || id.endsWith("_network_upload")) res.netUpload = st;
        else if (role === "event_rate" || id.endsWith("_bus_rate")) res.eventRate = st;
        else if (role === "entities_total" || id.endsWith("_entities_total")) res.entitiesTotal = st;
        else if (role === "entities_unavailable" || id.endsWith("_entities_unavailable")) res.entitiesUnavailable = st;
        else if (role === "automations_active" || id.endsWith("_automations_active")) res.automationsActive = st;
        else if (role === "integrations_loaded" || id.endsWith("_integrations_loaded")) res.integrationsLoaded = st;
        else if (role === "updates_pending" || id.endsWith("_updates_pending")) res.updatesPending = st;
        else if (role === "backups_total" || id.endsWith("_backups_total")) res.backupsTotal = st;
        else if (role === "log_issues" || id.endsWith("_warnings_errors")) res.logIssues = st;
        else if (role === "addons_running" || id.endsWith("_add_ons_running")) res.addonsRunning = st;
        else if (role === "volume_usage" && a.volume_id) res.volumeSensors[String(a.volume_id)] = st;
      } else if (dom === "binary_sensor") {
        if (role === "system_online" || id.endsWith("_system_running")) res.systemOnline = st;
        else if (role === "health_problem" || id.endsWith("_health_problem")) res.healthProblem = st;
        else if (role === "integrations_problem" || id.endsWith("_integrations_problem")) res.integrationsProblem = st;
        else if (role === "safe_mode" || id.endsWith("_safe_mode")) res.safeMode = st;
        else if (role === "core_update" || id.endsWith("_update_available")) res.coreUpdate = st;
      } else if (dom === "switch") {
        if (role === "auto_heal" || id.endsWith("_auto_heal_integrations")) res.autoHealSwitch = st;
        else if (role === "addon_switch" && a.slug) res.addonSwitches[a.slug] = st;
        else if (role === "automation_switch" && a.target_entity_id) res.automationSwitches[a.target_entity_id] = st;
      } else if (dom === "button") {
        if (role === "refresh" || id.endsWith("_refresh_data")) res.refreshButton = st;
        else if (role === "reload_failed" || id.endsWith("_reload_failed_integrations")) res.reloadFailedButton = st;
        else if (role === "restart_core" || id.endsWith("_restart_home_assistant")) res.restartCoreButton = st;
        else if (role === "reboot_host" || id.endsWith("_reboot_host")) res.rebootHostButton = st;
      }
    }

    return res;
  }

  _recordTraffic(downVal, upVal, downTs, upTs) {
    const stamp = `${downVal}:${upVal}:${downTs}:${upTs}`;
    if (this._lastFlowStamp === stamp && this._downHistory.length > 0) return;
    this._lastFlowStamp = stamp;
    if (downVal !== null) {
      this._downHistory.push(downVal);
      if (this._downHistory.length > 24) this._downHistory.shift();
      this._peakDown = Math.max(this._peakDown, downVal);
    }
    if (upVal !== null) {
      this._upHistory.push(upVal);
      if (this._upHistory.length > 24) this._upHistory.shift();
      this._peakUp = Math.max(this._peakUp, upVal);
    }
  }

  _activeSectionBadges() {
    return new Set(
      Array.isArray(this._config.section_badges)
        ? this._config.section_badges
        : DEFAULT_SECTION_BADGES
    );
  }

  _entryId() {
    const d = this._discovered;
    return (d && d.systemInfo && d.systemInfo.attributes && d.systemInfo.attributes.entry_id) || "";
  }

  _resolveThemeState() {
    const colorTheme = COLOR_THEMES[this._config.color_theme] ? this._config.color_theme : "auto";
    const themeMode = ["auto", "dark", "light"].includes(this._config.theme_mode) ? this._config.theme_mode : "auto";
    let isDark = false;
    if (themeMode === "dark") {
      isDark = true;
    } else if (themeMode === "light") {
      isDark = false;
    } else if (this._hass && this._hass.themes && typeof this._hass.themes.darkMode === "boolean") {
      isDark = this._hass.themes.darkMode;
    } else {
      let lum = null;
      if (typeof getComputedStyle === "function") {
        try {
          const cs = getComputedStyle(this);
          const bg = cs.getPropertyValue("--ha-card-background") || cs.getPropertyValue("--card-background-color");
          lum = _parseColorLuminance(bg);
        } catch (_err) {
          lum = null;
        }
      }
      if (lum !== null) {
        isDark = lum < 140;
      } else if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        isDark = Boolean(window.matchMedia("(prefers-color-scheme: dark)").matches);
      }
    }
    return { colorTheme, themeMode, isDark, explicit: themeMode !== "auto" };
  }

  _render() {
    this._ensureShell();
    const wasPreview = this._discovered ? Boolean(this._discovered._isPreview) : null;
    const data = this._discoverEntities();
    if (wasPreview !== null && wasPreview !== Boolean(data._isPreview)) {
      this._fp = {};
    }
    this._discovered = data;

    const root = this.shadowRoot;
    const card = root.getElementById("card-root");
    const online = data.systemOnline ? data.systemOnline.state === "on" : true;
    const th = this._resolveThemeState();
    const classes = [`mode-${th.isDark ? "dark" : "light"}`, `theme-${th.colorTheme}`];
    if (th.explicit) classes.push("mode-explicit");
    if (this._config.compact) classes.push("compact");
    if (!online) classes.push("is-offline");
    if (this._config.animations === false) classes.push("no-anim");
    const nextClass = classes.join(" ");
    if (card.className !== nextClass) card.className = nextClass;
    if (card.dataset) {
      card.dataset.colorTheme = th.colorTheme;
      card.dataset.themeMode = th.isDark ? "dark" : "light";
      card.dataset.explicitMode = th.explicit ? "true" : "false";
    }

    this._renderHeader(data);
    this._renderToast();
    this._renderTabBar();
    this._renderResources(data);
    this._renderChipsCard(data);
    this._renderNetwork(data);
    this._renderBays(data);
    this._renderStats(data);
    this._renderAutomationsSection(data);
    this._renderStorageTab(data);
    this._renderSystemTab(data);
    this._applyLayoutVisibility(false);
  }

  _visibleTabs() {
    const tabs = [];
    const hasOverview = (
      this._config.show_resources !== false
      || this._config.show_network !== false
      || this._config.show_storage !== false
      || this._config.show_stats !== false
    );
    if (hasOverview || (
      this._config.show_automations === false
      && this._config.show_storage_tab === false
      && this._config.show_system_tab === false
    )) {
      tabs.push(["overview", "Ringkasan"]);
    }
    if (this._config.show_automations !== false) tabs.push(["automations", "Otomasi"]);
    if (this._config.show_storage_tab !== false) tabs.push(["storage", "Storage & DB"]);
    if (this._config.show_system_tab !== false) tabs.push(["system", "Sistem"]);
    return tabs;
  }

  _applyLayoutVisibility(animateEnter = false) {
    const root = this.shadowRoot;
    const cardRoot = root.getElementById("card-root");
    const cardMode = CARD_MODES[this._config.card_mode] ? this._config.card_mode : "full";
    const isModular = cardMode !== "full";
    const isStacked = this._config.layout === "stacked";

    if (cardRoot && cardRoot.classList) {
      cardRoot.classList.toggle("is-modular", isModular);
    }

    const headerEl = root.getElementById("sec-header");
    const showHeader = isModular ? (cardMode === "header") : (this._config.show_header !== false);
    if (headerEl) headerEl.classList.toggle("hidden", !showHeader);

    const visibleTabs = this._visibleTabs();
    const validTabIds = visibleTabs.map(([id]) => id);
    if (!isModular && !isStacked && validTabIds.length > 0 && !validTabIds.includes(this._activeTab)) {
      this._activeTab = validTabIds[0];
      this._renderTabBar();
    }

    const tabBar = root.getElementById("tab-bar");
    const hideTabBar = isModular || isStacked || visibleTabs.length <= 1;
    tabBar.classList.toggle("hidden", hideTabBar);
    tabBar.classList.toggle("no-top-gap", !showHeader);

    const panels = {
      overview: root.getElementById("tab-overview"),
      automations: root.getElementById("tab-automations"),
      storage: root.getElementById("tab-storage"),
      system: root.getElementById("tab-system"),
      chips: root.getElementById("tab-chips"),
    };
    const isOverviewModular = isModular && _VALID_SECTIONS.has(cardMode);
    for (const [k, el] of Object.entries(panels)) {
      if (!el) continue;
      let show;
      if (isModular) {
        show = (k === "overview" && isOverviewModular) || (cardMode === k);
      } else if (k === "chips") {
        show = false;
      } else if (isStacked) {
        show = validTabIds.includes(k);
      } else {
        show = validTabIds.includes(k) && this._activeTab === k;
      }
      const wasHidden = el.classList.contains("hidden");
      el.classList.toggle("hidden", !show);
      if (show && (animateEnter || wasHidden) && !isStacked && !isModular) {
        el.classList.remove("tab-enter");
        if (el.offsetWidth !== undefined) void el.offsetWidth;
        el.classList.add("tab-enter");
      }
      if (isModular && cardMode === k) {
        el.classList.add("no-top-gap");
      } else if (!isModular && !showHeader && hideTabBar && show && k === validTabIds[0]) {
        el.classList.add("no-top-gap");
      } else {
        el.classList.remove("no-top-gap");
      }
    }

    const orderList = Array.isArray(this._config.section_order)
      ? this._config.section_order
      : DEFAULT_SECTION_ORDER;
    if (isOverviewModular) {
      for (const [k, domId] of Object.entries(_SECTION_DOM_IDS)) {
        const secEl = root.getElementById(domId);
        if (!secEl) continue;
        const active = k === cardMode;
        secEl.classList.toggle("hidden", !active);
        secEl.classList.toggle("no-top-gap", active);
      }
    } else {
      let firstVisibleFound = false;
      const flushTop = !showHeader && hideTabBar;
      orderList.forEach((k, idx) => {
        const domId = _SECTION_DOM_IDS[k];
        const secEl = domId ? root.getElementById(domId) : null;
        if (!secEl) return;
        if (secEl.style) {
          secEl.style.order = String(idx);
          if (typeof secEl.style.setProperty === "function") {
            secEl.style.setProperty("order", String(idx));
          }
        }
        const isVis = !secEl.classList.contains("hidden");
        const dropGap = flushTop && isVis && !firstVisibleFound;
        if (isVis && !firstVisibleFound) firstVisibleFound = true;
        secEl.classList.toggle("no-top-gap", dropGap);
      });
    }
  }

  _renderToast() {
    const html = this._toastMsg ? `<div class="inline-toast">${_esc(this._toastMsg)}</div>` : "";
    this._setSectionHtml("sec-toast", "toast", this._toastMsg, () => html);
  }

  _renderHeader(data) {
    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const intAttrs = (data.integrationsLoaded && data.integrationsLoaded.attributes) || {};
    const cpuAttrs = (data.cpuUsage && data.cpuUsage.attributes) || {};
    const memAttrs = (data.memoryUsage && data.memoryUsage.attributes) || {};
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const uptimeAttrs = (data.uptime && data.uptime.attributes) || {};
    const logAttrs = (data.logIssues && data.logIssues.attributes) || (stAttrs.logs || {});
    const addonsAttrs = (data.addonsRunning && data.addonsRunning.attributes) || {};
    const addonsList = Array.isArray(infoAttrs.addons) ? infoAttrs.addons : [];

    const title = this._config.title || infoAttrs.location_name || "Home Assistant";
    const online = data.systemOnline ? data.systemOnline.state === "on" : true;
    const safeMode = (data.safeMode && data.safeMode.state === "on") || Boolean(infoAttrs.safe_mode);
    const coreVer = (data.coreVersion && data.coreVersion.state && data.coreVersion.state !== "unknown")
      ? data.coreVersion.state
      : (infoAttrs.core_version || "");
    const pendingUpd = _num(data.updatesPending && data.updatesPending.state, 0) || 0;
    const hasUpdate = (data.coreUpdate && data.coreUpdate.state === "on") || Boolean(infoAttrs.update_available) || pendingUpd > 0;
    const intLoaded = _num(data.integrationsLoaded && data.integrationsLoaded.state, _num(intAttrs.loaded, 0)) || 0;
    const intTotal = _num(intAttrs.total, (intAttrs.integrations || []).length) || 0;
    const intError = _num(intAttrs.error, 0) || 0;

    const showStatus = this._config.show_header_status !== false;
    const showIcon = this._config.show_header_icon !== false;
    const showBanners = Boolean(this._config.show_header_banners);
    const headerItems = Array.isArray(this._config.header_items)
      ? this._config.header_items
      : DEFAULT_HEADER_ITEMS;

    const cleanVal = (v) => {
      const s = v !== undefined && v !== null ? String(v).trim() : "";
      return s && !["unknown", "unavailable", "none", "null"].includes(s.toLowerCase()) ? s : "";
    };

    const installType = cleanVal(infoAttrs.installation_type || (data.systemInfo && data.systemInfo.state));
    const verChip = coreVer && coreVer !== "Unknown"
      ? (String(coreVer).startsWith("v") ? coreVer : `v${coreVer}`)
      : "";
    const uptimeStr = data.uptime ? _fmtDuration(data.uptime.state) : null;
    const hostUptimeStr = _fmtDuration(uptimeAttrs.host_uptime_sec ?? infoAttrs.host_uptime_sec);
    const osVer = cleanVal(infoAttrs.os_version);
    const pyVer = cleanVal(infoAttrs.python_version);
    const hostname = cleanVal(infoAttrs.hostname);
    const cpuPct = data.cpuUsage ? _num(data.cpuUsage.state) : null;
    const cpuTemp = data.cpuTemp ? _num(data.cpuTemp.state) : _num(cpuAttrs.temperature);
    const memPct = data.memoryUsage ? _num(data.memoryUsage.state) : null;
    const stPct = data.storageUsage ? _num(data.storageUsage.state) : null;
    const stFree = data.storageFree ? _num(data.storageFree.state) : _num(stAttrs.free_gb);
    const dbSize = data.dbSize ? _num(data.dbSize.state) : _num((stAttrs.recorder || {}).db_size_mb);
    const downVal = _toMbps(data.netDownload);
    const upVal = _toMbps(data.netUpload);
    const speedUnit = SPEED_UNITS[this._config.speed_unit] ? this._config.speed_unit : "mbps";
    const evtRate = data.eventRate ? _num(data.eventRate.state) : null;
    const totalEnt = data.entitiesTotal ? _num(data.entitiesTotal.state) : null;
    const bkpCount = data.backupsTotal ? _num(data.backupsTotal.state) : _num((stAttrs.backups || {}).count);
    const logErrs = _num(logAttrs.errors, 0) || 0;
    const logWarns = _num(logAttrs.warnings, 0) || 0;
    const addonsRun = data.addonsRunning
      ? _num(data.addonsRunning.state, _num(addonsAttrs.running, 0))
      : (addonsList.length ? addonsList.filter((a) => a.running).length : null);
    const addonsTotal = _num(addonsAttrs.total, addonsList.length || null);

    const isTabbedFull = (this._config.card_mode || "full") === "full" && this._config.layout !== "stacked";
    const onlineMore = _moreInfoAttrs(data.systemOnline, "Klik untuk riwayat status Home Assistant");
    const cookieMore = _moreInfoAttrs(data.systemOnline || data.systemInfo, "Klik untuk detail Status Home Assistant");
    const sysMore = _moreInfoAttrs(data.systemInfo, "Klik untuk detail System Info");
    const verMore = _moreInfoAttrs(data.coreVersion || data.systemInfo, "Klik untuk riwayat Core Version");
    const uptimeMore = _moreInfoAttrs(data.uptime, "Klik untuk grafik Uptime Core");
    const cpuMore = _moreInfoAttrs(data.cpuUsage, "Klik untuk grafik CPU");
    const tempMore = _moreInfoAttrs(data.cpuTemp || data.cpuUsage, "Klik untuk grafik Suhu CPU");
    const memMore = _moreInfoAttrs(data.memoryUsage, "Klik untuk grafik Memori");
    const stMore = _moreInfoAttrs(data.storageUsage, "Klik untuk grafik Storage");
    const freeMore = _moreInfoAttrs(data.storageFree || data.storageUsage, "Klik untuk grafik Ruang Storage Bebas");
    const dbMore = _moreInfoAttrs(data.dbSize, "Klik untuk grafik Ukuran Recorder DB");
    const trafficMore = _moreInfoAttrs(data.netDownload || data.netUpload, "Klik untuk grafik Traffic Jaringan");
    const evtMore = _moreInfoAttrs(data.eventRate, "Klik untuk grafik Event Bus");
    const entMore = _moreInfoAttrs(data.entitiesTotal, "Klik untuk riwayat Total Entitas");
    const intMore = _moreInfoAttrs(data.integrationsLoaded || data.integrationsProblem, "Klik untuk riwayat Integrasi");
    const updMore = _moreInfoAttrs(data.updatesPending || data.coreUpdate, "Klik untuk riwayat Update Pending");
    const addonMore = _moreInfoAttrs(data.addonsRunning || data.systemInfo, "Klik untuk riwayat Add-on Supervisor");
    const bkpMore = _moreInfoAttrs(data.backupsTotal, "Klik untuk riwayat Jumlah Backup");
    const logMore = _moreInfoAttrs(data.logIssues, "Klik untuk riwayat Log Warning & Error");

    const renderedChips = [];
    const chipTokens = [];
    for (const key of headerItems) {
      if (key === "install_type" && installType) {
        chipTokens.push(`inst:${installType}`);
        renderedChips.push(`<span class="hdr-chip${sysMore ? " clickable" : ""}" ${sysMore}>${_esc(installType)}</span>`);
      } else if (key === "core_version" && verChip) {
        chipTokens.push(`ver:${verChip}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${verMore ? " clickable" : ""}" ${verMore}>${_esc(verChip)}</span>`);
      } else if (key === "uptime" && uptimeStr) {
        chipTokens.push(`up:${uptimeStr}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${uptimeMore ? " clickable" : ""}" ${uptimeMore}>${_uiIconSvg("clock")}<span>${_esc(uptimeStr)}</span></span>`);
      } else if (key === "host_uptime" && hostUptimeStr) {
        chipTokens.push(`hup:${hostUptimeStr}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${uptimeMore ? " clickable" : ""}" ${uptimeMore}>${_uiIconSvg("host")}<span>Host ${_esc(hostUptimeStr)}</span></span>`);
      } else if (key === "os_version" && osVer) {
        chipTokens.push(`os:${osVer}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${sysMore ? " clickable" : ""}" ${sysMore}>${_uiIconSvg("shield")}<span>HAOS ${_esc(osVer)}</span></span>`);
      } else if (key === "python" && pyVer) {
        chipTokens.push(`py:${pyVer}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${sysMore ? " clickable" : ""}" ${sysMore}>${_uiIconSvg("code")}<span>Py ${_esc(pyVer)}</span></span>`);
      } else if (key === "hostname" && hostname) {
        chipTokens.push(`host:${hostname}`);
        renderedChips.push(
          `<button type="button" class="hdr-chip pill-shape clickable" data-action="copy-text" data-value="${_esc(hostname)}" data-label="Hostname" title="Klik untuk salin Hostname">${_uiIconSvg("host")}<span>${_esc(hostname)}</span>${_uiIconSvg("copy")}</button>`
        );
      } else if (key === "cpu" && cpuPct !== null) {
        const p = Math.round(cpuPct);
        chipTokens.push(`cpu:${p}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${cpuMore ? " clickable" : ""}" ${cpuMore}>${_uiIconSvg("cpu")}<span>CPU ${_esc(p)}%</span></span>`);
      } else if (key === "cpu_temp" && cpuTemp !== null) {
        chipTokens.push(`tmp:${cpuTemp}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${tempMore ? " clickable" : ""}" ${tempMore}>${_uiIconSvg("temp")}<span>${_esc(cpuTemp)}°C</span></span>`);
      } else if (key === "memory" && memPct !== null) {
        const p = Math.round(memPct);
        chipTokens.push(`mem:${p}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${memMore ? " clickable" : ""}" ${memMore}>${_uiIconSvg("memory")}<span>RAM ${_esc(p)}%</span></span>`);
      } else if (key === "storage" && stPct !== null) {
        const p = Math.round(stPct);
        chipTokens.push(`st:${p}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${stMore ? " clickable" : ""}" ${stMore}>${_uiIconSvg("disk")}<span>Disk ${_esc(p)}%</span></span>`);
      } else if (key === "storage_free" && stFree !== null) {
        const fTxt = _fmtGb(stFree);
        chipTokens.push(`sf:${fTxt}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${freeMore ? " clickable" : ""}" ${freeMore}>${_uiIconSvg("disk")}<span>Bebas ${_esc(fTxt)}</span></span>`);
      } else if (key === "db_size" && dbSize !== null && dbSize > 0) {
        const txt = dbSize >= 100 ? Math.round(dbSize) : dbSize.toFixed(1);
        chipTokens.push(`db:${txt}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${dbMore ? " clickable" : ""}" ${dbMore}>${_uiIconSvg("db")}<span>DB ${_esc(txt)} MB</span></span>`);
      } else if (key === "traffic" && (downVal !== null || upVal !== null)) {
        const dFmt = _formatTrafficRate(downVal ?? 0, speedUnit, 1);
        const uFmt = _formatTrafficRate(upVal ?? 0, speedUnit, 1);
        const sameUnit = dFmt.unitText === uFmt.unitText;
        chipTokens.push(`tr:${speedUnit}:${dFmt.valueText}/${uFmt.valueText}`);
        renderedChips.push(
          `<span class="hdr-chip pill-shape${trafficMore ? " clickable" : ""}" ${trafficMore}>${_uiIconSvg("down")}<span>${_esc(dFmt.valueText)}${sameUnit ? "" : ` ${_esc(dFmt.unitText)}`}</span>${_uiIconSvg("up")}<span>${_esc(uFmt.valueText)} ${_esc(uFmt.unitText)}</span></span>`
        );
      } else if (key === "events" && evtRate !== null) {
        const er = Math.round(evtRate);
        chipTokens.push(`evt:${er}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${evtMore ? " clickable" : ""}" ${evtMore}>${_uiIconSvg("pulse")}<span>${_esc(er)} evt/mnt</span></span>`);
      } else if (key === "entities" && totalEnt !== null) {
        const te = Math.round(totalEnt);
        chipTokens.push(`ent:${te}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${entMore ? " clickable" : ""}" ${entMore}>${_uiIconSvg("puzzle")}<span>${_esc(te)} Entitas</span></span>`);
      } else if (key === "integrations" && intTotal > 0) {
        chipTokens.push(`int:${intLoaded}/${intTotal}/${intError}`);
        renderedChips.push(
          `<button type="button" class="hdr-chip pill-shape${intMore ? " clickable" : ""}" ${intMore}>${_uiIconSvg("puzzle")}<span>${_esc(intLoaded)}/${_esc(intTotal)} Integrasi</span></button>`
        );
      } else if (key === "updates" && pendingUpd !== null) {
        chipTokens.push(`upd:${pendingUpd}`);
        renderedChips.push(
          `<button type="button" class="hdr-chip pill-shape${updMore ? " clickable" : ""}" ${updMore}>${_uiIconSvg("update")}<span>${_esc(pendingUpd)} Update</span></button>`
        );
      } else if (key === "addons" && (data.addonsRunning || addonsTotal > 0)) {
        const aTxt = addonsTotal ? `${addonsRun ?? 0}/${addonsTotal}` : `${addonsRun ?? 0}`;
        chipTokens.push(`add:${aTxt}`);
        renderedChips.push(
          `<button type="button" class="hdr-chip pill-shape${addonMore ? " clickable" : ""}" ${addonMore}>${_uiIconSvg("puzzle")}<span>${_esc(aTxt)} Add-on</span></button>`
        );
      } else if (key === "backups" && bkpCount !== null) {
        const bc = Math.round(bkpCount);
        chipTokens.push(`bkp:${bc}`);
        renderedChips.push(
          `<button type="button" class="hdr-chip pill-shape${bkpMore ? " clickable" : ""}" ${bkpMore}>${_uiIconSvg("archive")}<span>${_esc(bc)} Backup</span></button>`
        );
      } else if (key === "logs" && (data.logIssues || logErrs > 0 || logWarns > 0)) {
        chipTokens.push(`log:${logErrs}/${logWarns}`);
        renderedChips.push(`<span class="hdr-chip pill-shape${logMore ? " clickable" : ""}" ${logMore}>${_uiIconSvg("warning")}<span>Log ${logErrs}/${logWarns}</span></span>`);
      }
    }

    const pillCls = !online ? "offline" : (safeMode ? "warn" : "online");
    const pillLbl = !online ? "Offline" : (safeMode ? "Safe Mode" : "Running");
    const chipsHtml = renderedChips.join("");
    const hasEyebrow = showStatus || infoAttrs.mode === "remote";
    const updBannerAttr = (isTabbedFull && this._config.show_system_tab !== false) || !updMore
      ? 'data-action="jump-tab" data-tab="system"'
      : updMore;
    const intBannerAttr = (isTabbedFull && this._config.show_automations !== false) || !intMore
      ? 'data-action="jump-autos" data-filter="integrations"'
      : intMore;
    const entityFp = [
      (data.systemInfo && data.systemInfo.entity_id) || "",
      (data.systemOnline && data.systemOnline.entity_id) || "",
      (data.cpuUsage && data.cpuUsage.entity_id) || "",
      (data.memoryUsage && data.memoryUsage.entity_id) || "",
      (data.storageUsage && data.storageUsage.entity_id) || "",
      (data.integrationsLoaded && data.integrationsLoaded.entity_id) || "",
      (data.updatesPending && data.updatesPending.entity_id) || "",
      (data.addonsRunning && data.addonsRunning.entity_id) || "",
    ].join(",");

    const fp = `${title}|${online}|${safeMode}|${hasUpdate}|${pendingUpd}|${intError}|${showStatus}|${showIcon}|${showBanners}|${this._config.card_mode || "full"}|${this._config.layout}|${chipTokens.join(",")}|${Boolean(data._isPreview)}|${entityFp}`;
    this._setSectionHtml("sec-header", "header", fp, () => `
      <div class="hero-card">
        <div class="hero-top">
          <div class="hero-meta">
            ${hasEyebrow ? `
              <div class="hero-eyebrow">
                ${showStatus ? `
                  <span class="pill ${pillCls}${onlineMore ? " clickable" : ""}" ${onlineMore}>
                    <span class="dot"></span>${pillLbl}
                  </span>
                ` : ""}
                ${infoAttrs.mode === "remote" ? `<span class="hdr-chip pill-shape">Remote API</span>` : ""}
              </div>
            ` : ""}
            <div class="hdr-title">${_esc(title)}</div>
            ${chipsHtml ? `<div class="hdr-sub">${chipsHtml}</div>` : ""}
          </div>
          ${showIcon ? `<button type="button" class="ha-badge-btn${cookieMore ? " clickable" : ""}" ${cookieMore} aria-label="Detail Status Home Assistant">${_haCookieSvg(online, safeMode)}</button>` : ""}
        </div>
        ${showBanners && (hasUpdate || intError > 0) ? `
          <div class="hero-banners">
            ${hasUpdate ? `
              <button class="hero-update-banner" ${updBannerAttr}>
                ${_uiIconSvg("update")}
                <span>${pendingUpd > 0 ? `${pendingUpd} Update Tersedia` : "Update Home Assistant Tersedia"}</span>
              </button>
            ` : ""}
            ${intError > 0 ? `
              <button class="hero-update-banner err" ${intBannerAttr}>
                ${_uiIconSvg("warning")}
                <span>${intError} Integrasi Bermasalah</span>
              </button>
            ` : ""}
          </div>
        ` : ""}
      </div>
    `);
  }

  _renderTabBar() {
    const tabs = this._visibleTabs();
    const fp = `${this._activeTab}|${this._config.layout}|${tabs.map((t) => t[0]).join(",")}`;
    this._setSectionHtml("tab-bar", "tabBar", fp, () =>
      `<style>.tab-bar{grid-template-columns:repeat(${Math.max(1, tabs.length)}, minmax(0, 1fr));}</style>`
      + tabs.map(([id, lbl]) => `
        <button class="tab-btn ${this._activeTab === id ? "active" : ""}" data-action="tab" data-tab="${id}">
          <span class="m3-nav-pill">${_tabIconSvg(id)}</span>
          <span class="m3-nav-lbl">${lbl}</span>
        </button>
      `).join("")
    );
  }

  _buildResourceChips(data) {
    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const cpuAttrs = (data.cpuUsage && data.cpuUsage.attributes) || {};
    const memAttrs = (data.memoryUsage && data.memoryUsage.attributes) || {};
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const entAttrs = (data.entitiesTotal && data.entitiesTotal.attributes) || {};
    const intAttrs = (data.integrationsLoaded && data.integrationsLoaded.attributes) || {};
    const uptimeAttrs = (data.uptime && data.uptime.attributes) || {};
    const logAttrs = (data.logIssues && data.logIssues.attributes) || (stAttrs.logs || {});
    const addonsAttrs = (data.addonsRunning && data.addonsRunning.attributes) || {};
    const addonsList = Array.isArray(infoAttrs.addons) ? infoAttrs.addons : [];

    const cpuPct = data.cpuUsage ? _num(data.cpuUsage.state) : null;
    const cpuTemp = data.cpuTemp ? _num(data.cpuTemp.state) : _num(cpuAttrs.temperature);
    const memPct = data.memoryUsage ? _num(data.memoryUsage.state) : null;
    const coreRss = data.coreMemory ? _num(data.coreMemory.state) : _num(memAttrs.core_rss_mb);
    const stPct = data.storageUsage ? _num(data.storageUsage.state) : null;
    const stFree = data.storageFree ? _num(data.storageFree.state) : _num(stAttrs.free_gb);
    const dbSize = data.dbSize ? _num(data.dbSize.state) : _num((stAttrs.recorder || {}).db_size_mb);
    const downVal = _toMbps(data.netDownload);
    const upVal = _toMbps(data.netUpload);
    const speedUnit = SPEED_UNITS[this._config.speed_unit] ? this._config.speed_unit : "mbps";
    const evtRate = data.eventRate ? _num(data.eventRate.state) : null;
    const totalEnt = data.entitiesTotal ? _num(data.entitiesTotal.state) : null;
    const uptimeStr = data.uptime ? _fmtDuration(data.uptime.state) : null;
    const hostUptimeStr = _fmtDuration(uptimeAttrs.host_uptime_sec ?? infoAttrs.host_uptime_sec);
    const intLoaded = _num(data.integrationsLoaded && data.integrationsLoaded.state, _num(intAttrs.loaded, 0)) || 0;
    const intTotal = _num(intAttrs.total, (intAttrs.integrations || []).length) || 0;
    const bkpCount = data.backupsTotal ? _num(data.backupsTotal.state) : _num((stAttrs.backups || {}).count);
    const pendingUpd = _num(data.updatesPending && data.updatesPending.state, null);
    const addonsRun = data.addonsRunning
      ? _num(data.addonsRunning.state, _num(addonsAttrs.running, 0))
      : (addonsList.length ? addonsList.filter((a) => a.running).length : null);
    const addonsTotal = _num(addonsAttrs.total, addonsList.length || null);
    const logErrs = _num(logAttrs.errors, 0) || 0;
    const logWarns = _num(logAttrs.warnings, 0) || 0;
    const hostname = infoAttrs.hostname ? String(infoAttrs.hostname).trim() : "";

    const selectedKeys = Array.isArray(this._config.resource_chips)
      ? this._config.resource_chips
      : DEFAULT_RESOURCE_CHIPS;

    const tokens = [];
    const parts = [];
    const pushPill = (key, ico, txt, entObj, hint) => {
      const attr = _moreInfoAttrs(entObj, hint);
      const eid = (entObj && entObj.entity_id) || "";
      tokens.push(`${key}:${txt}:${eid}`);
      parts.push(`<span class="hw-chip${attr ? " clickable" : ""}" ${attr}>${_uiIconSvg(ico)}<span>${_esc(txt)}</span></span>`);
    };

    for (const key of selectedKeys) {
      if (key === "cpu_temp" && cpuTemp !== null) {
        pushPill(key, "temp", `CPU: ${cpuTemp}°C`, data.cpuTemp || data.cpuUsage, "Klik untuk grafik Suhu CPU");
      } else if (key === "core_memory" && coreRss !== null && coreRss > 0) {
        pushPill(key, "host", `Core: ${Math.round(coreRss)} MB`, data.coreMemory || data.memoryUsage, "Klik untuk grafik Memori Proses Core");
      } else if (key === "db_size" && dbSize !== null && dbSize > 0) {
        const txt = dbSize >= 100 ? Math.round(dbSize) : dbSize.toFixed(1);
        pushPill(key, "db", `DB: ${txt} MB`, data.dbSize || data.storageUsage, "Klik untuk grafik Ukuran Recorder DB");
      } else if (key === "event_rate" && evtRate !== null) {
        pushPill(key, "pulse", `Event: ${Math.round(evtRate)}/mnt`, data.eventRate, "Klik untuk grafik Event Bus");
      } else if (key === "entities" && totalEnt !== null) {
        pushPill(key, "puzzle", `Entitas: ${Math.round(totalEnt)}${entAttrs.devices_total ? ` (${entAttrs.devices_total} Dev)` : ""}`, data.entitiesTotal, "Klik untuk riwayat Total Entitas");
      } else if (key === "log_issues" && (data.logIssues || logErrs > 0 || logWarns > 0)) {
        pushPill(key, "warning", `Log: ${logErrs} Err / ${logWarns} Warn`, data.logIssues, "Klik untuk riwayat Log Isu");
      } else if (key === "cpu" && cpuPct !== null) {
        pushPill(key, "cpu", `CPU: ${Math.round(cpuPct)}%`, data.cpuUsage, "Klik untuk grafik riwayat CPU");
      } else if (key === "cpu_load" && cpuAttrs.load_1m !== null && cpuAttrs.load_1m !== undefined) {
        pushPill(key, "cpu", `Load: ${cpuAttrs.load_1m}`, data.cpuUsage, "Klik untuk grafik Beban CPU");
      } else if (key === "memory" && memPct !== null) {
        pushPill(key, "memory", `RAM: ${Math.round(memPct)}%`, data.memoryUsage, "Klik untuk grafik Memori");
      } else if (key === "storage" && stPct !== null) {
        pushPill(key, "disk", `Storage: ${Math.round(stPct)}%`, data.storageUsage, "Klik untuk grafik Storage");
      } else if (key === "storage_free" && stFree !== null) {
        pushPill(key, "disk", `Bebas: ${_fmtGb(stFree)}`, data.storageFree || data.storageUsage, "Klik untuk grafik Ruang Storage Bebas");
      } else if (key === "traffic" && (downVal !== null || upVal !== null)) {
        const dFmt = _formatTrafficRate(downVal ?? 0, speedUnit, 1);
        const uFmt = _formatTrafficRate(upVal ?? 0, speedUnit, 1);
        const trTxt = dFmt.unitText === uFmt.unitText
          ? `↓${dFmt.valueText} ↑${uFmt.valueText} ${uFmt.unitText}`
          : `↓${dFmt.valueText} ${dFmt.unitText} ↑${uFmt.valueText} ${uFmt.unitText}`;
        pushPill(key, "globe", trTxt, data.netDownload || data.netUpload, "Klik untuk grafik Traffic Jaringan");
      } else if (key === "uptime" && uptimeStr) {
        pushPill(key, "clock", `Uptime: ${uptimeStr}`, data.uptime, "Klik untuk grafik Uptime Core");
      } else if (key === "host_uptime" && hostUptimeStr) {
        pushPill(key, "host", `Host: ${hostUptimeStr}`, data.uptime, "Klik untuk grafik Uptime Host");
      } else if (key === "integrations" && intTotal > 0) {
        pushPill(key, "puzzle", `Integrasi: ${intLoaded}/${intTotal}`, data.integrationsLoaded || data.integrationsProblem, "Klik untuk riwayat Integrasi");
      } else if (key === "backups" && bkpCount !== null) {
        pushPill(key, "archive", `Backup: ${Math.round(bkpCount)}`, data.backupsTotal || data.storageUsage, "Klik untuk riwayat Jumlah Backup");
      } else if (key === "updates" && pendingUpd !== null) {
        pushPill(key, "update", `Update: ${pendingUpd}`, data.updatesPending || data.coreUpdate, "Klik untuk riwayat Update Pending");
      } else if (key === "addons" && (data.addonsRunning || addonsTotal > 0)) {
        const aTxt = addonsTotal ? `${addonsRun ?? 0}/${addonsTotal}` : `${addonsRun ?? 0}`;
        pushPill(key, "puzzle", `Add-on: ${aTxt}`, data.addonsRunning || data.systemInfo, "Klik untuk riwayat Add-on Supervisor");
      } else if (key === "hostname" && hostname && !["unknown", "unavailable", "none", "null"].includes(hostname.toLowerCase())) {
        tokens.push(`hostname:${hostname}`);
        parts.push(`<button type="button" class="hw-chip clickable" data-action="copy-text" data-value="${_esc(hostname)}" data-label="Hostname" title="Klik untuk salin Hostname">${_uiIconSvg("host")}<span>${_esc(hostname)}</span>${_uiIconSvg("copy")}</button>`);
      }
    }

    return { tokens, html: parts.join("") };
  }

  _renderChipsCard(data) {
    if (this._config.card_mode !== "chips") return;
    const chipRes = this._buildResourceChips(data);
    const fp = `${Boolean(data._isPreview)}|${chipRes.tokens.join(",")}`;
    this._setSectionHtml("sec-chips", "chipsCard", fp, () =>
      chipRes.html
        ? `<div class="hw-chips standalone">${chipRes.html}</div>`
        : `<div class="empty-msg">Belum ada chip sensor yang dipilih di pengaturan card.</div>`
    );
  }

  _renderResources(data) {
    const el = this.shadowRoot.getElementById("sec-resources");
    const isForced = this._config.card_mode === "resources";
    if (!isForced && this._config.show_resources === false) {
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");

    const cpuPct = data.cpuUsage ? _num(data.cpuUsage.state) : null;
    const memPct = data.memoryUsage ? _num(data.memoryUsage.state) : null;
    const stPct = data.storageUsage ? _num(data.storageUsage.state) : null;

    const memAttrs = (data.memoryUsage && data.memoryUsage.attributes) || {};
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const cpuAttrs = (data.cpuUsage && data.cpuUsage.attributes) || {};

    const memSub = _fmtGbPair(memAttrs.used_gb, memAttrs.total_gb);
    const stSub = _fmtGbPair(stAttrs.used_gb, stAttrs.total_gb);
    const cpuSub = cpuAttrs.cores ? `${cpuAttrs.cores} Core` : "";
    const cpuTemp = data.cpuTemp ? _num(data.cpuTemp.state) : _num(cpuAttrs.temperature);
    const load1m = _num(cpuAttrs.load_1m);
    const load5m = _num(cpuAttrs.load_5m);
    const load15m = _num(cpuAttrs.load_15m);
    const loadAvgText = (load1m !== null && load5m !== null && load15m !== null)
      ? `${load1m} / ${load5m} / ${load15m}`
      : (load1m !== null ? `${load1m}` : "");

    const headerItems = Array.isArray(this._config.header_items) ? this._config.header_items : DEFAULT_HEADER_ITEMS;
    const cpuItems = Array.isArray(this._config.cpu_items) ? this._config.cpu_items : DEFAULT_CPU_ITEMS;
    const resItems = Array.isArray(this._config.resource_chips) ? this._config.resource_chips : DEFAULT_RESOURCE_CHIPS;
    const badges = this._activeSectionBadges();
    const uptimeStr = data.uptime ? _fmtDuration(data.uptime.state) : null;
    const showUptimeMeta = badges.has("resources_uptime")
      && uptimeStr
      && !resItems.includes("uptime")
      && (isForced || this._config.show_header === false || !headerItems.includes("uptime"));
    const upMore = _moreInfoAttrs(data.uptime, "Klik untuk grafik Uptime Core");

    const cpuMore = _moreInfoAttrs(data.cpuUsage, "Klik untuk grafik riwayat CPU");
    const cpuTempMore = _moreInfoAttrs(data.cpuTemp || data.cpuUsage, "Klik untuk grafik Suhu CPU");
    const cpuLoadMore = _moreInfoAttrs(data.cpuUsage, "Klik untuk grafik Beban CPU");
    const memMore = _moreInfoAttrs(data.memoryUsage, "Klik untuk grafik riwayat Memori");
    const stMore = _moreInfoAttrs(data.storageUsage, "Klik untuk grafik riwayat Storage");

    const cpuMetaTokens = [];
    let corePillHtml = "";
    const telemetryParts = [];
    let coresIdx = -1;
    let firstTelemetryIdx = -1;

    cpuItems.forEach((key, idx) => {
      if (key === "cores" && cpuSub) {
        coresIdx = idx;
        cpuMetaTokens.push(`cores:${cpuSub}`);
        corePillHtml = `<span class="cpu-core-pill">${_esc(cpuSub)}</span>`;
      } else if (key === "temp" && cpuTemp !== null) {
        if (firstTelemetryIdx === -1) firstTelemetryIdx = idx;
        const tempTone = cpuTemp >= 80 ? "bad" : (cpuTemp >= 70 ? "warn" : "");
        cpuMetaTokens.push(`temp:${cpuTemp}:${tempTone}`);
        telemetryParts.push(
          `<button type="button" class="cpu-meta-pill${tempTone ? ` ${tempTone}` : ""}${cpuTempMore ? " clickable" : ""}" ${cpuTempMore}>${_uiIconSvg("temp")}<span>${_esc(cpuTemp)}°C</span></button>`
        );
      } else if (key === "load" && load1m !== null) {
        if (firstTelemetryIdx === -1) firstTelemetryIdx = idx;
        cpuMetaTokens.push(`load:${load1m}`);
        telemetryParts.push(
          `<button type="button" class="cpu-meta-pill${cpuLoadMore ? " clickable" : ""}" ${cpuLoadMore}>${_uiIconSvg("cpu")}<span>Load ${_esc(load1m)}</span></button>`
        );
      } else if (key === "load_avg" && loadAvgText) {
        if (firstTelemetryIdx === -1) firstTelemetryIdx = idx;
        cpuMetaTokens.push(`load_avg:${loadAvgText}`);
        telemetryParts.push(
          `<button type="button" class="cpu-meta-pill${cpuLoadMore ? " clickable" : ""}" ${cpuLoadMore}>${_uiIconSvg("pulse")}<span>${_esc(loadAvgText)}</span></button>`
        );
      }
    });

    const telemetryRowHtml = telemetryParts.length
      ? `<div class="cpu-telemetry-row">${telemetryParts.join("")}</div>`
      : "";
    const cpuInnerMeta = (corePillHtml && telemetryRowHtml)
      ? (coresIdx <= firstTelemetryIdx ? `${corePillHtml}${telemetryRowHtml}` : `${telemetryRowHtml}${corePillHtml}`)
      : `${corePillHtml}${telemetryRowHtml}`;
    const cpuMetaHtml = cpuInnerMeta ? `<div class="cpu-meta-stack">${cpuInnerMeta}</div>` : "";

    const chipRes = this._buildResourceChips(data);
    const entityFp = [
      (data.cpuUsage && data.cpuUsage.entity_id) || "",
      (data.cpuTemp && data.cpuTemp.entity_id) || "",
      (data.memoryUsage && data.memoryUsage.entity_id) || "",
      (data.storageUsage && data.storageUsage.entity_id) || "",
      (data.uptime && data.uptime.entity_id) || "",
      Boolean(data._isPreview),
    ].join(",");

    const fp = `${cpuPct}|${memPct}|${stPct}|${memSub}|${stSub}|${cpuSub}|${cpuMetaTokens.join(",")}|${showUptimeMeta ? uptimeStr : ""}|${entityFp}|${chipRes.tokens.join(",")}`;
    this._setSectionHtml("sec-resources", "resources", fp, () => {
      const cpuTone = cpuPct !== null && cpuPct > 85 ? "bad" : (cpuPct !== null && cpuPct > 70 ? "warn" : "primary");
      const memTone = memPct !== null && memPct > 85 ? "bad" : (memPct !== null && memPct > 75 ? "warn" : "primary");
      const stTone = stPct !== null && stPct > 90 ? "bad" : (stPct !== null && stPct > 75 ? "warn" : "tertiary");
      const memCardCls = memTone === "bad" ? "bad" : (memTone === "warn" ? "warn" : "mem");
      const stCardCls = stTone === "bad" ? "bad" : (stTone === "warn" ? "warn" : "st");
      return `
        <div class="section-title">
          <span>Sumber Daya Home Assistant</span>
          ${showUptimeMeta ? `<span class="section-meta${upMore ? " clickable" : ""}" ${upMore}>Uptime ${_esc(uptimeStr)}</span>` : ""}
        </div>
        <div class="bento-compute">
          <div class="bento-hero-cpu${cpuMore ? " clickable-card" : ""}" ${cpuMore}>
            ${_wavyCircularGaugeSvg(cpuPct, "CPU", cpuSub, cpuTone)}
            ${cpuMetaHtml}
          </div>
          <div class="bento-stack">
            <div class="bento-metric-card ${memCardCls}${memMore ? " clickable-card" : ""}" ${memMore}>
              <div class="bento-metric-top">
                <div class="bento-metric-title">Memori</div>
                <div class="bento-metric-pct">${memPct !== null ? `${Math.round(memPct)}%` : "--"}</div>
              </div>
              ${memSub ? `<div class="bento-metric-sub">${_esc(memSub)}</div>` : ""}
              ${_m3ProgressBarHtml(memPct ?? 0, memTone, false)}
            </div>
            <div class="bento-metric-card ${stCardCls}${stMore ? " clickable-card" : ""}" ${stMore}>
              <div class="bento-metric-top">
                <div class="bento-metric-title">Storage</div>
                <div class="bento-metric-pct">${stPct !== null ? `${Math.round(stPct)}%` : "--"}</div>
              </div>
              ${stSub ? `<div class="bento-metric-sub">${_esc(stSub)}</div>` : ""}
              ${_m3ProgressBarHtml(stPct ?? 0, stTone, true)}
            </div>
          </div>
        </div>
        ${chipRes.html ? `<div class="hw-chips">${chipRes.html}</div>` : ""}
      `;
    });
  }

  _syncNetworkBridgeMotion(bridgeSlot, netStyle, speedMode, downVal, upVal, ifaces, speedUnit = "mbps") {
    if (!bridgeSlot) return;
    const effectiveMode = this._config.animations === false ? "off" : speedMode;
    const downM = _calcFlowMetrics(downVal, effectiveMode);
    const upM = _calcFlowMetrics(upVal, effectiveMode);

    const classes = ["flow-bridge", `style-${netStyle}`];
    if (effectiveMode === "off") classes.push("bridge-static");
    if (downM.idle) classes.push("is-down-idle");
    if (upM.idle) classes.push("is-up-idle");
    if (downM.idle && upM.idle) classes.push("is-idle");
    const nextCls = classes.join(" ");
    if (bridgeSlot.className !== nextCls) bridgeSlot.className = nextCls;

    if (bridgeSlot.dataset) {
      bridgeSlot.dataset.netStyle = netStyle;
      bridgeSlot.dataset.speedMode = effectiveMode;
      bridgeSlot.dataset.downRate = downM.rate.toFixed(2);
      bridgeSlot.dataset.upRate = upM.rate.toFixed(2);
    }

    if (bridgeSlot.style && typeof bridgeSlot.style.setProperty === "function") {
      const combAmp = Math.max(downM.amp, upM.amp).toFixed(2);
      bridgeSlot.style.setProperty("--flow-amp", combAmp);
      bridgeSlot.style.setProperty("--flow-down-op", String(downM.op));
      bridgeSlot.style.setProperty("--flow-up-op", String(upM.op));

      if (typeof bridgeSlot.getAnimations === "function" && effectiveMode !== "off") {
        bridgeSlot.style.setProperty("--flow-down-base", "2.20s");
        bridgeSlot.style.setProperty("--flow-up-base", "2.20s");
        bridgeSlot.style.setProperty("--flow-spec-base", "1.80s");
        const combRate = Math.max(downM.rate, upM.rate);
        for (const anim of bridgeSlot.getAnimations({ subtree: true })) {
          const name = String(anim.animationName || "");
          try {
            if (name.startsWith("haFlowDown")) {
              anim.playbackRate = downM.rate;
            } else if (name.startsWith("haFlowUp")) {
              anim.playbackRate = upM.rate;
            } else if (name.startsWith("haFlowSpec") || name.startsWith("haFlowLed")) {
              anim.playbackRate = combRate;
            }
          } catch (_err) {
            // Defensive guard across partial Web Animations implementations
          }
        }
      } else {
        bridgeSlot.style.setProperty("--flow-down-base", downM.dur);
        bridgeSlot.style.setProperty("--flow-up-base", upM.dur);
        const combDur = Math.min(parseFloat(downM.dur), parseFloat(upM.dur));
        bridgeSlot.style.setProperty("--flow-spec-base", `${Math.max(0.45, combDur).toFixed(2)}s`);
      }
    }

    if (netStyle === "rail" && typeof bridgeSlot.querySelector === "function") {
      const pillVal = bridgeSlot.querySelector(".mid-pill-val");
      if (pillVal) {
        const shortIface = String(ifaces || "LAN").split(",")[0].trim() || "LAN";
        const total = (downVal || 0) + (upVal || 0);
        const label = (downVal === null && upVal === null)
          ? shortIface
          : (total < 0.05
              ? `${shortIface} • Idle`
              : `${shortIface} • ${_formatTrafficRate(total, speedUnit, 1).compactText}`);
        if (pillVal.textContent !== label) pillVal.textContent = label;
      }
    }
  }

  _renderNetwork(data) {
    const wrap = this.shadowRoot.getElementById("sec-network-wrap");
    if (!wrap) return;
    const isForced = this._config.card_mode === "network";
    if (!isForced && this._config.show_network === false) {
      wrap.classList.add("hidden");
      return;
    }
    wrap.classList.remove("hidden");

    if (data._isPreview) {
      this._hadPreviewTraffic = true;
    } else if (this._hadPreviewTraffic) {
      this._hadPreviewTraffic = false;
      this._downHistory = [];
      this._upHistory = [];
      this._peakDown = 0;
      this._peakUp = 0;
      this._lastFlowStamp = "";
    }

    const downVal = _toMbps(data.netDownload);
    const upVal = _toMbps(data.netUpload);
    const downTs = data.netDownload ? (data.netDownload.last_reported || data.netDownload.last_updated || "") : "";
    const upTs = data.netUpload ? (data.netUpload.last_reported || data.netUpload.last_updated || "") : "";
    this._recordTraffic(downVal, upVal, downTs, upTs);

    const rawIfaces = data.netDownload && data.netDownload.attributes && data.netDownload.attributes.interfaces;
    const ifaceList = Array.isArray(rawIfaces) ? rawIfaces.filter(Boolean) : [];
    const ifacesFull = ifaceList.length ? ifaceList.join(", ") : "LAN";
    const ifaceShort = ifaceList.length > 1
      ? `${ifaceList[0]} (+${ifaceList.length - 1})`
      : ifacesFull;
    const evtRate = data.eventRate ? _num(data.eventRate.state) : null;
    const metaText = evtRate !== null ? `${ifaceShort} • ${Math.round(evtRate)} evt/mnt` : ifaceShort;
    const metaEl = this.shadowRoot.getElementById("net-iface-meta");
    const showNetMeta = this._activeSectionBadges().has("network_meta");
    if (metaEl) {
      metaEl.classList.toggle("hidden", !showNetMeta);
      if (metaEl.textContent !== metaText) metaEl.textContent = metaText;
      const metaEntity = (data.eventRate && data.eventRate.entity_id) || (data.netDownload && data.netDownload.entity_id) || "";
      if (metaEntity) {
        metaEl.dataset.action = "more-info";
        metaEl.dataset.entity = metaEntity;
        metaEl.classList.add("clickable");
        metaEl.title = `${ifacesFull} — Klik untuk grafik riwayat`;
      } else {
        delete metaEl.dataset.action;
        delete metaEl.dataset.entity;
        metaEl.classList.remove("clickable");
        metaEl.title = ifacesFull;
      }
    }

    const netStyle = NETWORK_STYLES[this._config.network_style] ? this._config.network_style : "fiber";
    const speedMode = NETWORK_SPEED_MODES[this._config.network_speed_mode] ? this._config.network_speed_mode : "realtime";
    const speedUnit = SPEED_UNITS[this._config.speed_unit] ? this._config.speed_unit : "mbps";
    const netMoreEnt = (data.netDownload && data.netDownload.entity_id) || (data.netUpload && data.netUpload.entity_id) || "";
    const bridgeSlot = this.shadowRoot.getElementById("net-bridge-slot");
    if (bridgeSlot) {
      if (netStyle === "none") {
        bridgeSlot.classList.add("hidden");
      } else {
        bridgeSlot.classList.remove("hidden");
        this._setSectionHtml("net-bridge-slot", "netBridge", netStyle, () => _networkBridgeHtml(netStyle));
        this._syncNetworkBridgeMotion(bridgeSlot, netStyle, speedMode, downVal, upVal, ifacesFull, speedUnit);
        if (bridgeSlot.dataset) {
          if (netMoreEnt) {
            bridgeSlot.dataset.action = "more-info";
            bridgeSlot.dataset.entity = netMoreEnt;
            bridgeSlot.title = "Klik untuk grafik riwayat Traffic Jaringan";
            bridgeSlot.classList.add("clickable");
          } else {
            delete bridgeSlot.dataset.action;
            delete bridgeSlot.dataset.entity;
            bridgeSlot.classList.remove("clickable");
          }
        }
      }
    }

    const downFmt = _formatTrafficRate(downVal, speedUnit, 2);
    const upFmt = _formatTrafficRate(upVal, speedUnit, 2);
    const peakDownText = _formatPeakRate(this._peakDown, speedUnit);
    const peakUpText = _formatPeakRate(this._peakUp, speedUnit);
    const downMore = _moreInfoAttrs(data.netDownload, "Klik untuk grafik riwayat Download");
    const upMore = _moreInfoAttrs(data.netUpload, "Klik untuk grafik riwayat Upload");
    const entityFp = `${(data.netDownload && data.netDownload.entity_id) || ""}|${(data.netUpload && data.netUpload.entity_id) || ""}|${Boolean(data._isPreview)}`;
    const fp = `${speedUnit}|${downVal}|${upVal}|${this._peakDown}|${this._peakUp}|${this._downHistory.join(",")}|${this._upHistory.join(",")}|${entityFp}`;
    this._setSectionHtml("sec-network", "network", fp, () => `
      <div class="flow-card down${downMore ? " clickable-card" : ""}" ${downMore}>
        <div class="flow-head"><span class="flow-lbl">${_uiIconSvg("down")} Download</span><span class="flow-peak">Peak ${_esc(peakDownText)}</span></div>
        <div class="flow-val">${_esc(downFmt.valueText)}<span class="flow-unit">${_esc(downFmt.unitText)}</span></div>
        ${_smoothSparkSvg(this._downHistory, "var(--md-sys-color-primary)", "haDownGrad")}
      </div>
      <div class="flow-card up${upMore ? " clickable-card" : ""}" ${upMore}>
        <div class="flow-head"><span class="flow-lbl">${_uiIconSvg("up")} Upload</span><span class="flow-peak">Peak ${_esc(peakUpText)}</span></div>
        <div class="flow-val">${_esc(upFmt.valueText)}<span class="flow-unit">${_esc(upFmt.unitText)}</span></div>
        ${_smoothSparkSvg(this._upHistory, "var(--md-sys-color-tertiary)", "haUpGrad")}
      </div>
    `);
  }

  _renderBays(data) {
    const el = this.shadowRoot.getElementById("sec-bays");
    const isForced = this._config.card_mode === "bays";
    if (!isForced && this._config.show_storage === false) {
      el.classList.add("hidden");
      return;
    }
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const rawBays = Array.isArray(stAttrs.system_bays) ? stAttrs.system_bays : [];
    const bayItems = Array.isArray(this._config.bay_items) ? this._config.bay_items : DEFAULT_BAY_ITEMS;
    const bayMap = new Map(rawBays.map((b) => [b.id, b]));
    const bays = bayItems.map((id) => bayMap.get(id)).filter(Boolean);
    if (!bays.length) {
      if (isForced) {
        el.classList.remove("hidden");
        this._setSectionHtml("sec-bays", "bays", `empty|${bayItems.join(",")}`, () => `<div class="empty-msg">Belum ada modul Slot Sistem HA yang dipilih atau tersedia.</div>`);
      } else {
        this._fp.bays = `hidden|${bayItems.join(",")}`;
        el.classList.add("hidden");
      }
      return;
    }
    el.classList.remove("hidden");

    const allHealthy = bays.every((b) => b.healthy !== false);
    const selected = bays.find((b) => b.id === this._selectedBayId) || null;
    const bayIcon = (id) => {
      if (id === "recorder_db") return "db";
      if (id === "integrations_core") return "puzzle";
      if (id === "backups_logs") return "archive";
      return "disk";
    };
    const bayEntity = (id) => {
      if (id === "recorder_db") return data.dbSize && data.dbSize.entity_id;
      if (id === "integrations_core") return data.integrationsLoaded && data.integrationsLoaded.entity_id;
      if (id === "backups_logs") return data.backupsTotal && data.backupsTotal.entity_id;
      return data.storageUsage && data.storageUsage.entity_id;
    };
    const selEntityId = selected ? bayEntity(selected.id) : "";
    const showHint = this._activeSectionBadges().has("bays_hint");
    const healthMore = _moreInfoAttrs(data.healthProblem || data.storageUsage, "Klik untuk riwayat Kesehatan Sistem HA");
    const selMore = selEntityId ? _moreInfoAttrs({ entity_id: selEntityId }, "Klik untuk grafik & riwayat Modul") : "";

    const fp = `${JSON.stringify(bays)}|${bayItems.join(",")}|${this._selectedBayId}|${allHealthy}|${showHint}|${healthMore}|${selEntityId}|${Boolean(data._isPreview)}`;
    this._setSectionHtml("sec-bays", "bays", fp, () => `
      <div class="section-title">
        <span>Slot Sistem HA</span>
        ${showHint ? `<span class="section-meta">Klik modul untuk detail</span>` : ""}
      </div>
      <div class="faceplate-shell">
        <div class="faceplate-bar">
          <span>Subsistem Runtime (${bays.length} Modul)</span>
          <span class="faceplate-badge ${allHealthy ? "" : "bad"}${healthMore ? " clickable" : ""}" ${healthMore}>${allHealthy ? "Semua Sehat" : "Periksa Modul"}</span>
        </div>
        <div class="faceplate${bays.length === 1 ? " cols-1" : ""}" style="--bay-count:${Math.min(Math.max(bays.length, 1), 4)}">
          ${bays.map((b) => {
            const ok = b.healthy !== false;
            const sel = this._selectedBayId === b.id;
            const ledColor = !ok ? "var(--md-sys-color-error)" : "var(--md-sys-color-success)";
            const shapeKey = sel
              ? "cookie12_40"
              : (b.id === "recorder_db" || b.id === "integrations_core" ? "clover4_40" : "squircle_40");
            const toneClass = !ok ? "bad" : (sel ? "primary" : "neutral");
            return `
              <div class="bay-tile ${ok ? "" : "bad"} ${sel ? "selected" : ""}" data-action="inspect-bay" data-bay-id="${_esc(b.id)}">
                <div class="bay-top">
                  <span class="bay-led" style="background:${ledColor}"></span>
                  <span>${_esc(b.name)}</span>
                </div>
                ${_shapeIconBadgeHtml(shapeKey, _uiIconSvg(bayIcon(b.id)), toneClass)}
                <div class="bay-size">${_esc(b.metric || "--")}</div>
                <div class="bay-meta">${_esc(b.meta || b.kind || "")}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      ${selected ? `
        <div class="bay-inspector">
          <div>
            <strong>${_esc(selected.name)} (${_esc(selected.kind || "SYSTEM")})</strong>
            <div style="font-size:11px;margin-top:2px;opacity:0.92">${_esc(selected.detail || selected.meta || "")}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span class="badge ${selected.healthy !== false ? "ok" : "bad"}${selMore ? " clickable" : ""}" ${selMore}>${selected.healthy !== false ? "Sehat" : "Perhatian"}</span>
            ${selEntityId ? `<button class="mini-btn tonal" data-action="more-info" data-entity="${_esc(selEntityId)}">${_uiIconSvg("open")} Detail HA</button>` : ""}
          </div>
        </div>
      ` : ""}
    `);
  }

  _renderStats(data) {
    const el = this.shadowRoot.getElementById("sec-stats");
    const isForced = this._config.card_mode === "stats";
    if (!isForced && this._config.show_stats === false) {
      if (el) el.classList.add("hidden");
      return;
    }

    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const autoAttrs = (data.automationsActive && data.automationsActive.attributes) || {};
    const intAttrs = (data.integrationsLoaded && data.integrationsLoaded.attributes) || {};
    const entAttrs = (data.entitiesTotal && data.entitiesTotal.attributes) || {};
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const logAttrs = (data.logIssues && data.logIssues.attributes) || (stAttrs.logs || {});
    const addonsAttrs = (data.addonsRunning && data.addonsRunning.attributes) || {};
    const addonsList = Array.isArray(infoAttrs.addons) ? infoAttrs.addons : [];

    const autoOn = _num(data.automationsActive && data.automationsActive.state, _num(autoAttrs.enabled, 0)) || 0;
    const autoTotal = _num(autoAttrs.total, (autoAttrs.automations || []).length) || 0;
    const intLoaded = _num(data.integrationsLoaded && data.integrationsLoaded.state, _num(intAttrs.loaded, 0)) || 0;
    const intTotal = _num(intAttrs.total, (intAttrs.integrations || []).length) || 0;
    const intError = _num(intAttrs.error, 0) || 0;
    const unavail = _num(data.entitiesUnavailable && data.entitiesUnavailable.state, _num(entAttrs.unavailable, 0)) || 0;
    const updates = _num(data.updatesPending && data.updatesPending.state, 0) || 0;
    const backups = _num(data.backupsTotal && data.backupsTotal.state, _num((stAttrs.backups || {}).count, 0)) || 0;
    const addonsRun = data.addonsRunning
      ? (_num(data.addonsRunning.state, _num(addonsAttrs.running, 0)) || 0)
      : addonsList.filter((a) => a.running).length;
    const addonsTotal = _num(addonsAttrs.total, addonsList.length) || 0;
    const logErrs = _num(logAttrs.errors, 0) || 0;
    const logWarns = _num(logAttrs.warnings, 0) || 0;
    const logTotal = _num(data.logIssues && data.logIssues.state, logErrs + logWarns) || 0;

    const isTabbedFull = (this._config.card_mode || "full") === "full" && this._config.layout !== "stacked";
    const canJumpAutos = isTabbedFull && this._config.show_automations !== false;
    const canJumpStorage = isTabbedFull && this._config.show_storage_tab !== false;
    const canJumpSystem = isTabbedFull && this._config.show_system_tab !== false;

    const tileAttr = (shouldJump, jumpAttrs, entityObj, hint) => (
      shouldJump || !(entityObj && entityObj.entity_id)
        ? jumpAttrs
        : _moreInfoAttrs(entityObj, hint)
    );

    const statItems = Array.isArray(this._config.stat_items) ? this._config.stat_items : DEFAULT_STAT_ITEMS;
    const tileDefs = {
      automations: {
        num: `${autoOn}/${autoTotal}`,
        lbl: "Otomasi Aktif",
        act: tileAttr(canJumpAutos, 'data-action="jump-autos" data-filter="all"', data.automationsActive, "Klik untuk riwayat Otomasi Aktif"),
        cls: "",
      },
      integrations: {
        num: `${intLoaded}/${intTotal}`,
        lbl: intError > 0 ? `Integrasi (${intError} Err)` : "Integrasi",
        act: tileAttr(canJumpAutos, 'data-action="jump-autos" data-filter="integrations"', data.integrationsLoaded || data.integrationsProblem, "Klik untuk riwayat Integrasi HA"),
        cls: intError > 0 ? "has-error" : "",
      },
      unavailable: {
        num: `${unavail}`,
        lbl: "Entitas Unavail",
        act: tileAttr(canJumpStorage, 'data-action="jump-tab" data-tab="storage"', data.entitiesUnavailable || data.entitiesTotal, "Klik untuk riwayat Entitas Unavailable"),
        cls: unavail > 0 ? "has-update" : "",
      },
      updates: {
        num: `${updates}`,
        lbl: "Update Pending",
        act: tileAttr(canJumpSystem, 'data-action="jump-tab" data-tab="system"', data.updatesPending || data.coreUpdate, "Klik untuk riwayat Update Pending"),
        cls: updates > 0 ? "has-update" : "",
      },
      backups: {
        num: `${backups}`,
        lbl: "Backup",
        act: tileAttr(canJumpStorage, 'data-action="jump-tab" data-tab="storage"', data.backupsTotal || data.storageUsage, "Klik untuk riwayat Jumlah Backup"),
        cls: "",
      },
      addons: {
        num: addonsTotal > 0 ? `${addonsRun}/${addonsTotal}` : `${addonsRun}`,
        lbl: "Add-on Aktif",
        act: tileAttr(canJumpAutos && (Boolean(infoAttrs.addons_available) || addonsTotal > 0), 'data-action="jump-autos" data-filter="addons"', data.addonsRunning || data.systemInfo, "Klik untuk riwayat Add-on Supervisor"),
        cls: "",
      },
      logs: {
        num: `${logTotal}`,
        lbl: logErrs > 0 ? `Log (${logErrs} Err)` : "Log Isu",
        act: tileAttr(canJumpStorage, 'data-action="jump-tab" data-tab="storage"', data.logIssues || data.storageUsage, "Klik untuk riwayat Log Isu"),
        cls: logErrs > 0 ? "has-error" : (logWarns > 0 ? "has-update" : ""),
      },
    };
    const tiles = statItems.map((k) => tileDefs[k]).filter(Boolean);

    if (!tiles.length) {
      if (isForced) {
        if (el) el.classList.remove("hidden");
        this._setSectionHtml("sec-stats", "stats", "empty|mod", () =>
          `<div class="empty-msg">Belum ada tile ringkasan yang dipilih di pengaturan card.</div>`
        );
      } else {
        this._fp.stats = "empty|full";
        if (el) el.classList.add("hidden");
      }
      return;
    }

    if (el) el.classList.remove("hidden");
    const entityFp = [
      (data.automationsActive && data.automationsActive.entity_id) || "",
      (data.integrationsLoaded && data.integrationsLoaded.entity_id) || "",
      (data.entitiesUnavailable && data.entitiesUnavailable.entity_id) || "",
      (data.updatesPending && data.updatesPending.entity_id) || "",
      (data.backupsTotal && data.backupsTotal.entity_id) || "",
      (data.addonsRunning && data.addonsRunning.entity_id) || "",
      (data.logIssues && data.logIssues.entity_id) || "",
      Boolean(data._isPreview),
    ].join(",");
    const fp = `${this._config.card_mode || "full"}|${this._config.layout}|${this._config.show_automations !== false}|${this._config.show_storage_tab !== false}|${this._config.show_system_tab !== false}|${statItems.join(",")}|${autoOn}|${autoTotal}|${intLoaded}|${intTotal}|${intError}|${unavail}|${updates}|${backups}|${addonsRun}|${addonsTotal}|${logTotal}|${entityFp}`;
    this._setSectionHtml("sec-stats", "stats", fp, () => `
      <div class="stat-grid${tiles.length === 1 ? " cols-1" : ""}" style="--stat-cols:${Math.min(tiles.length, 4)}">
        ${tiles.map((t) => `
          <div class="stat-tile ${t.cls} ${t.act ? "clickable-card" : ""}" ${t.act}>
            <div class="stat-num">${_esc(t.num)}</div>
            <div class="stat-lbl">${_esc(t.lbl)}</div>
          </div>
        `).join("")}
      </div>
    `);
  }

  _renderAutomationsSection(data) {
    const el = this.shadowRoot.getElementById("sec-autos");
    const isForced = this._config.card_mode === "automations";
    if (!isForced && this._config.show_automations === false) {
      this._fp.autosList = "hidden";
      el.innerHTML = `<div class="empty-msg">Daftar otomasi & integrasi disembunyikan di konfigurasi card.</div>`;
      return;
    }

    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const addons = Array.isArray(infoAttrs.addons) ? infoAttrs.addons : [];
    const hasAddons = Boolean(infoAttrs.addons_available) || addons.length > 0;

    const filterDef = [
      ["all", "Semua"],
      ["enabled", "Aktif"],
      ["disabled", "Nonaktif"],
      ["integrations", "Integrasi"],
    ];
    if (hasAddons) {
      filterDef.push(["addons", "Add-ons"]);
    }
    if (this._autoFilter === "addons" && !hasAddons) {
      this._autoFilter = "all";
    }

    this._setSectionHtml("auto-filters", "autoFilters", `${this._autoFilter}|${hasAddons}`, () =>
      filterDef.map(([id, lbl]) => {
        const active = this._autoFilter === id;
        return `
          <button class="filter-pill ${active ? "active" : ""}" data-action="filter-autos" data-filter="${id}">
            ${active ? _uiIconSvg("check") : ""}
            <span>${lbl}</span>
          </button>
        `;
      }).join("")
    );

    this._renderAutomationsList(data);
  }

  _renderAutomationsList(data) {
    const maxItems = Math.max(1, Number(this._config.max_items || this._config.max_apps || 12));
    const q = this._autoSearch.trim().toLowerCase();
    const countLbl = this.shadowRoot.getElementById("autos-count-lbl");

    if (this._autoFilter === "integrations") {
      const intAttrs = (data.integrationsLoaded && data.integrationsLoaded.attributes) || {};
      const rawInts = Array.isArray(intAttrs.integrations) ? intAttrs.integrations : [];
      const sortedInts = [...rawInts].sort((a, b) => {
        const aFail = a.state && a.state !== "loaded" ? 0 : 1;
        const bFail = b.state && b.state !== "loaded" ? 0 : 1;
        if (aFail !== bFail) return aFail - bFail;
        const aCustom = a.is_custom ? 0 : 1;
        const bCustom = b.is_custom ? 0 : 1;
        if (aCustom !== bCustom) return aCustom - bCustom;
        return String(a.title || a.domain || "").localeCompare(String(b.title || b.domain || ""));
      });
      const failedItems = sortedInts.filter((i) => i.state && i.state !== "loaded");
      const filtered = sortedInts.filter((item) => {
        if (!q) return true;
        return `${item.title || ""} ${item.domain || ""} ${item.state || ""}`.toLowerCase().includes(q);
      });
      const shown = filtered.slice(0, maxItems);
      if (countLbl) countLbl.textContent = `${shown.length} / ${filtered.length} integrasi`;

      const fp = `int|${JSON.stringify(shown)}|${failedItems.length}|${q}|${this._expandedItemId}`;
      this._setSectionHtml("sec-autos", "autosList", fp, () => {
        const errBarHtml = (!q && failedItems.length > 0) ? `
          <div class="int-err-bar">
            <span>${_uiIconSvg("warning")} <strong>${failedItems.length} integrasi</strong> bermasalah</span>
            <button class="mini-btn err" data-action="reload-failed">${_uiIconSvg("refresh")} Reload Semua</button>
          </div>
        ` : "";
        if (!shown.length) return `${errBarHtml}<div class="empty-msg">Tidak ada integrasi yang cocok dengan pencarian.</div>`;
        return errBarHtml + shown.map((item) => {
          const ok = item.state === "loaded";
          const expanded = this._expandedItemId === item.entry_id;
          return `
            <div class="m3-seg-item app-row ${expanded ? "is-expanded" : ""}">
              <div class="app-top">
                <div class="app-left" data-action="expand-item" data-item-id="${_esc(item.entry_id)}">
                  ${_shapeIconBadgeHtml(ok ? "clover4_40" : "squircle_40", _uiIconSvg("puzzle"), ok ? "primary" : "bad")}
                  <div class="app-meta">
                    <div class="app-title">
                      <span>${_esc(item.title || item.domain)}</span>
                      ${item.is_custom ? `<span class="badge warn">Custom</span>` : ""}
                    </div>
                    <div class="app-sub">
                      <span class="badge ${ok ? "ok" : "bad"}">${_esc(item.state || "unknown")}</span>
                      <span>${_esc(item.domain)}</span>
                    </div>
                  </div>
                </div>
                <div class="app-actions">
                  <button class="mini-btn tonal" data-action="reload-integration" data-entry-id="${_esc(item.entry_id)}" title="Reload Integrasi">
                    ${_uiIconSvg("refresh")}<span class="btn-lbl">Reload</span>
                  </button>
                </div>
              </div>
              ${expanded ? `
                <div class="app-detail">
                  <div>Domain: <strong>${_esc(item.domain)}</strong> • Entry ID: <code>${_esc(item.entry_id)}</code> • Tipe: ${item.is_custom ? "Custom Component" : "Built-in Core"}</div>
                  ${data.integrationsLoaded ? `
                    <div class="app-detail-actions">
                      <button class="mini-btn tonal" data-action="more-info" data-entity="${_esc(data.integrationsLoaded.entity_id)}">${_uiIconSvg("open")} Riwayat Integrasi</button>
                    </div>
                  ` : ""}
                </div>
              ` : ""}
            </div>
          `;
        }).join("");
      });
      return;
    }

    if (this._autoFilter === "addons") {
      const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
      const rawAddons = Array.isArray(infoAttrs.addons) ? infoAttrs.addons : [];
      const filtered = rawAddons.filter((a) => {
        if (!q) return true;
        return `${a.name || ""} ${a.slug || ""} ${a.version || ""}`.toLowerCase().includes(q);
      });
      const shown = filtered.slice(0, maxItems);
      if (countLbl) countLbl.textContent = `${shown.length} / ${filtered.length} add-on`;

      const fp = `addons|${JSON.stringify(shown)}|${q}|${this._expandedItemId}|${[...this._optimistic.entries()].map(([k, v]) => `${k}:${v.target}`).join(",")}`;
      this._setSectionHtml("sec-autos", "autosList", fp, () => {
        if (!shown.length) return `<div class="empty-msg">Tidak ada add-on Supervisor yang cocok.</div>`;
        return shown.map((addon) => {
          const sw = (data.addonSwitches || {})[addon.slug];
          const running = this._isAddonRunning(addon, sw);
          const expanded = this._expandedItemId === addon.slug;
          const swEntity = sw ? sw.entity_id : "";
          const addonMoreEnt = swEntity || (data.addonsRunning && data.addonsRunning.entity_id) || "";
          return `
            <div class="m3-seg-item app-row ${expanded ? "is-expanded" : ""}">
              <div class="app-top">
                <div class="app-left" data-action="expand-item" data-item-id="${_esc(addon.slug)}">
                  ${_shapeIconBadgeHtml(running ? "clover4_40" : "squircle_40", _uiIconSvg("puzzle"), running ? "primary" : "neutral")}
                  <div class="app-meta">
                    <div class="app-title">
                      <span>${_esc(addon.name || addon.slug)}</span>
                      ${addon.update_available ? `<span class="badge warn">Update</span>` : ""}
                    </div>
                    <div class="app-sub">
                      <span class="badge ${running ? "ok" : ""}">${running ? "Berjalan" : "Berhenti"}</span>
                      ${addon.version ? `<span>v${_esc(addon.version)}</span>` : ""}
                    </div>
                  </div>
                </div>
                <div class="app-actions">
                  ${addon.update_available ? `<button class="mini-btn icon-only update" data-action="addon-action" data-slug="${_esc(addon.slug)}" data-addon-cmd="update" title="Update Add-on">${_uiIconSvg("update")}</button>` : ""}
                  <button class="mini-btn icon-only" data-action="addon-action" data-slug="${_esc(addon.slug)}" data-addon-cmd="restart" title="Restart Add-on">${_uiIconSvg("restart")}</button>
                  ${_m3SwitchHtml(running, `data-action="toggle-addon" data-slug="${_esc(addon.slug)}" data-entity="${_esc(swEntity)}" data-running="${running ? "1" : "0"}" aria-label="Toggle ${_esc(addon.name || addon.slug)}"`)}
                </div>
              </div>
              ${expanded ? `
                <div class="app-detail">
                  <div>Slug: <strong>${_esc(addon.slug)}</strong> • Versi: ${_esc(addon.version || "-")}${addon.version_latest ? ` (Terbaru: ${_esc(addon.version_latest)})` : ""}</div>
                  ${addonMoreEnt ? `
                    <div class="app-detail-actions">
                      <button class="mini-btn tonal" data-action="more-info" data-entity="${_esc(addonMoreEnt)}">${_uiIconSvg("open")} Detail HA</button>
                    </div>
                  ` : ""}
                </div>
              ` : ""}
            </div>
          `;
        }).join("");
      });
      return;
    }

    const autoAttrs = (data.automationsActive && data.automationsActive.attributes) || {};
    const rawAutos = Array.isArray(autoAttrs.automations) ? autoAttrs.automations : [];
    const filtered = rawAutos.filter((auto) => {
      const enabled = this._isAutomationEnabled(auto, data);
      if (this._autoFilter === "enabled" && !enabled) return false;
      if (this._autoFilter === "disabled" && enabled) return false;
      if (q) {
        const hay = `${auto.name || ""} ${auto.entity_id || ""} ${auto.mode || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const shown = filtered.slice(0, maxItems);
    if (countLbl) countLbl.textContent = `${shown.length} / ${filtered.length} tampil`;

    const fp = `auto|${maxItems}|${JSON.stringify(shown)}|${this._autoFilter}|${q}|${this._expandedItemId}|${[...this._optimistic.entries()].map(([k, v]) => `${k}:${v.target}`).join(",")}`;
    this._setSectionHtml("sec-autos", "autosList", fp, () => {
      if (!shown.length) {
        return `<div class="empty-msg">Tidak ada otomasi yang cocok dengan filter.</div>`;
      }
      return shown.map((auto) => {
        const enabled = this._isAutomationEnabled(auto, data);
        const expanded = this._expandedItemId === auto.entity_id;
        const sw = (data.automationSwitches || {})[auto.entity_id];
        const swEntity = sw ? sw.entity_id : "";

        return `
          <div class="m3-seg-item app-row ${enabled ? "running" : ""} ${expanded ? "is-expanded" : ""}">
            <div class="app-top">
              <div class="app-left" data-action="expand-item" data-item-id="${_esc(auto.entity_id)}">
                ${_shapeIconBadgeHtml(enabled ? "clover4_40" : "squircle_40", _uiIconSvg("robot"), enabled ? "primary" : "neutral")}
                <div class="app-meta">
                  <div class="app-title"><span>${_esc(auto.name || auto.entity_id)}</span></div>
                  <div class="app-sub">
                    <span class="badge ${enabled ? "ok" : ""}">${enabled ? "Aktif" : "Nonaktif"}</span>
                    <span>${_esc(_fmtShortDate(auto.last_triggered))}</span>
                    ${auto.mode ? `<span>Mode: ${_esc(auto.mode)}</span>` : ""}
                  </div>
                </div>
              </div>
              <div class="app-actions">
                <button class="mini-btn tonal" data-action="trigger-automation" data-entity="${_esc(auto.entity_id)}" title="Jalankan Otomasi Sekarang">
                  ${_uiIconSvg("play")}<span class="btn-lbl">Jalankan</span>
                </button>
                ${_m3SwitchHtml(enabled, `data-action="toggle-automation" data-entity="${_esc(auto.entity_id)}" data-switch-entity="${_esc(swEntity)}" data-enabled="${enabled ? "1" : "0"}" aria-label="Toggle ${_esc(auto.name || auto.entity_id)}"`)}
              </div>
            </div>
            ${expanded ? `
              <div class="app-detail">
                <div>Entity: <strong>${_esc(auto.entity_id)}</strong> • Terakhir Jalan: ${_esc(_fmtShortDate(auto.last_triggered))}</div>
                <div class="app-detail-actions">
                  <button class="mini-btn tonal" data-action="more-info" data-entity="${_esc(auto.entity_id)}">${_uiIconSvg("open")} Detail &amp; Trace</button>
                </div>
              </div>
            ` : ""}
          </div>
        `;
      }).join("");
    });
  }

  _renderStorageTab(data) {
    const stAttrs = (data.storageUsage && data.storageUsage.attributes) || {};
    const volumes = Array.isArray(stAttrs.volumes) ? stAttrs.volumes : [];
    const recorder = stAttrs.recorder || {};
    const backups = stAttrs.backups || {};
    const backupItems = Array.isArray(backups.items) ? backups.items : [];
    const logs = stAttrs.logs || ((data.logIssues && data.logIssues.attributes) || {});
    const recentErrors = Array.isArray(logs.recent_errors) ? logs.recent_errors : [];
    const entAttrs = (data.entitiesTotal && data.entitiesTotal.attributes) || {};
    const unavailList = Array.isArray(entAttrs.unavailable_list) ? entAttrs.unavailable_list : [];

    const volIds = volumes.map((v) => ((data.volumeSensors && data.volumeSensors[v.id]) || {}).entity_id || "").join(",");
    const entityFp = [
      volIds,
      (data.storageUsage && data.storageUsage.entity_id) || "",
      (data.dbSize && data.dbSize.entity_id) || "",
      (data.backupsTotal && data.backupsTotal.entity_id) || "",
      (data.entitiesUnavailable && data.entitiesUnavailable.entity_id) || "",
      (data.logIssues && data.logIssues.entity_id) || "",
      Boolean(data._isPreview),
    ].join(",");

    const fp = `${JSON.stringify(volumes)}|${JSON.stringify(recorder)}|${JSON.stringify(backups)}|${JSON.stringify(logs)}|${JSON.stringify(unavailList)}|${entityFp}`;
    this._setSectionHtml("sec-storage", "storageTab", fp, () => {
      const volHtml = volumes.length
        ? `<div class="m3-seg-list">${volumes.map((v) => {
            const pct = Math.max(0, Math.min(100, _num(v.used_pct, 0)));
            const tone = pct > 90 ? "bad" : (pct > 75 ? "warn" : "primary");
            const volEnt = (data.volumeSensors && data.volumeSensors[v.id]) || data.storageUsage;
            const volMore = _moreInfoAttrs(volEnt, `Klik untuk grafik penggunaan volume ${v.name || v.mount_point || ""}`);
            return `
              <div class="m3-seg-item${volMore ? " clickable-row" : ""}" ${volMore}>
                <div class="bar-head">
                  <span>${_esc(v.name || v.mount_point)} <span style="color:var(--md-sys-color-on-surface-variant);font-weight:600">(${_esc(v.mount_point)}${v.fs_type ? ` • ${_esc(v.fs_type)}` : ""})</span></span>
                  <span>${_esc(_fmtGb(v.used_gb))} / ${_esc(_fmtGb(v.total_gb))} • <strong>${pct.toFixed(1)}%</strong></span>
                </div>
                ${_m3ProgressBarHtml(pct, tone, true)}
              </div>
            `;
          }).join("")}</div>`
        : `<div class="empty-msg">Data partisi volume lokal tidak tersedia pada mode ini.</div>`;

      const dbMb = _num(recorder.db_size_mb, 0) || 0;
      const walMb = _num(recorder.wal_size_mb, 0) || 0;
      const dbMore = _moreInfoAttrs(data.dbSize, "Klik untuk grafik Ukuran Recorder DB");
      const bkpMore = _moreInfoAttrs(data.backupsTotal || data.storageUsage, "Klik untuk riwayat Backup Home Assistant");
      const unavailMore = _moreInfoAttrs(data.entitiesUnavailable || data.entitiesTotal, "Klik untuk riwayat Entitas Unavailable");
      const logMore = _moreInfoAttrs(data.logIssues, "Klik untuk riwayat Log Warning & Error");
      const stMore = _moreInfoAttrs(data.storageUsage, "Klik untuk grafik Storage");

      return `
        <div class="group-section">
          <div class="section-title">
            <span>Partisi Storage Home Assistant</span>
            <span class="section-meta${stMore ? " clickable" : ""}" ${stMore}>${volumes.length} Volume</span>
          </div>
          ${volHtml}
        </div>

        <div class="group-section">
          <div class="section-title">
            <span>Recorder Database</span>
            <button class="mini-btn tonal" data-action="purge-recorder">${_uiIconSvg("refresh")} Purge & Repack</button>
          </div>
          <div class="m3-seg-list">
            <div class="m3-seg-item kv-seg${dbMore ? " clickable clickable-row" : ""}" ${dbMore}>
              <div class="kv-seg-left">
                ${_shapeIconBadgeHtml("clover4_40", _uiIconSvg("db"), "primary")}
                <div>
                  <strong>${_esc(recorder.engine || "SQLite")} (${recorder.db_found ? "Terdeteksi" : "Eksternal / Tidak ditemukan"})</strong>
                  <div class="kv-sub">Ukuran DB: ${dbMb.toFixed(2)} MB • WAL/SHM: ${walMb.toFixed(2)} MB</div>
                </div>
              </div>
              <span class="badge ${dbMb > 4096 ? "warn" : "ok"}">${dbMb.toFixed(1)} MB</span>
            </div>
          </div>
        </div>

        <div class="group-section">
          <div class="section-title">
            <span${bkpMore ? ` class="clickable" ${bkpMore}` : ""}>Backup Home Assistant (${_num(backups.count, 0)})</span>
            <div style="display:inline-flex;align-items:center;gap:6px;flex-shrink:0">
              ${bkpMore ? `<span class="section-meta clickable" ${bkpMore}>Riwayat</span>` : ""}
              <button class="mini-btn tonal" data-action="create-backup">${_uiIconSvg("archive")} Buat Backup</button>
            </div>
          </div>
          ${backupItems.length ? `<div class="m3-seg-list">${backupItems.slice(0, 5).map((b) => `
            <div class="m3-seg-item kv-seg${bkpMore ? " clickable clickable-row" : ""}" ${bkpMore}>
              <div class="kv-seg-left">
                ${_shapeIconBadgeHtml("squircle_40", _uiIconSvg("archive"), "primary")}
                <div>
                  <strong>${_esc(b.name || b.slug)}</strong>
                  <div class="kv-sub">${_esc(_fmtShortDate(b.date))} • ${_esc(b.type || "full")}</div>
                </div>
              </div>
              <span class="badge">${_num(b.size_mb, 0)?.toFixed(1) || "0.0"} MB</span>
            </div>
          `).join("")}</div>` : `<div class="empty-msg">Belum ada arsip backup yang terdeteksi.</div>`}
        </div>

        <div class="group-section">
          <div class="section-title">
            <span>Kesehatan Entitas & System Log</span>
            <button class="mini-btn" data-action="clear-log">${_uiIconSvg("broom")} Bersihkan Log</button>
          </div>
          <div class="m3-seg-list">
            <div class="m3-seg-item kv-seg${unavailMore ? " clickable clickable-row" : ""}" ${unavailMore}>
              <span>Entitas Unavailable / Unknown</span>
              <span class="badge ${unavailList.length ? "warn" : "ok"}">${unavailList.length} Unavail • ${_num(entAttrs.unknown, 0)} Unknown</span>
            </div>
            <div class="m3-seg-item kv-seg${logMore ? " clickable clickable-row" : ""}" ${logMore}>
              <span>Log Error & Warning</span>
              <span class="badge ${_num(logs.errors, 0) > 0 ? "bad" : (_num(logs.warnings, 0) > 0 ? "warn" : "ok")}">${_num(logs.errors, 0)} Error • ${_num(logs.warnings, 0)} Warning (${_num(logs.log_size_mb, 0)} MB)</span>
            </div>
            ${unavailList.length ? `
              <div class="m3-seg-item">
                <div class="kv-sub" style="margin-bottom:5px">Entitas Unavailable:</div>
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  ${unavailList.slice(0, 8).map((eid) => `<span class="badge warn clickable" data-action="more-info" data-entity="${_esc(eid)}" title="Klik untuk detail entitas">${_esc(eid)}</span>`).join("")}
                </div>
              </div>
            ` : ""}
            ${recentErrors.length ? `
              <div class="m3-seg-item" style="display:flex;flex-direction:column;gap:6px">
                <div class="kv-sub">Cuplikan Error Terbaru (Tersensor Otomatis):</div>
                ${recentErrors.slice(-3).map((line) => `<div class="log-snippet">${_esc(line)}</div>`).join("")}
              </div>
            ` : ""}
          </div>
        </div>
      `;
    });
  }

  _renderSystemTab(data) {
    const infoAttrs = (data.systemInfo && data.systemInfo.attributes) || {};
    const entAttrs = (data.entitiesTotal && data.entitiesTotal.attributes) || {};
    const updAttrs = (data.updatesPending && data.updatesPending.attributes) || {};
    const updatesList = Array.isArray(updAttrs.updates) ? updAttrs.updates : [];
    const autoHealOn = data.autoHealSwitch ? this._isSwitchOn(data.autoHealSwitch) : false;
    const baseUrl = _safeUrl(infoAttrs.base_url);
    const hasSup = Boolean(infoAttrs.supervisor_available);

    const sysMore = _moreInfoAttrs(data.systemInfo, "Klik untuk detail System Info Home Assistant");
    const verMore = _moreInfoAttrs(data.coreVersion || data.systemInfo, "Klik untuk detail Versi Core");
    const entMore = _moreInfoAttrs(data.entitiesTotal, "Klik untuk riwayat Total Entitas");
    const updMore = _moreInfoAttrs(data.updatesPending || data.coreUpdate, "Klik untuk riwayat Update Pending");
    const healthMore = _moreInfoAttrs(data.healthProblem || data.systemInfo, "Klik untuk riwayat Kesehatan Supervisor");
    const autoHealMore = _moreInfoAttrs(data.autoHealSwitch, "Klik untuk riwayat Auto-Heal Integrasi");

    const hostRows = [
      ["Nama Instance", infoAttrs.location_name || "Home Assistant", sysMore],
      ["Tipe Instalasi", infoAttrs.installation_type || "-", sysMore],
      ["Versi Core", `${infoAttrs.core_version || "-"}${infoAttrs.latest_core_version && infoAttrs.latest_core_version !== infoAttrs.core_version ? ` → ${infoAttrs.latest_core_version}` : ""}`, verMore],
    ];
    if (infoAttrs.os_version) hostRows.push(["Versi HAOS", infoAttrs.os_version, sysMore]);
    if (infoAttrs.supervisor_version) hostRows.push(["Supervisor", infoAttrs.supervisor_version, sysMore]);
    if (infoAttrs.python_version) hostRows.push(["Python Runtime", infoAttrs.python_version, sysMore]);
    if (infoAttrs.arch) hostRows.push(["Arsitektur", infoAttrs.arch, sysMore]);
    if (infoAttrs.hostname) hostRows.push(["Hostname", infoAttrs.hostname, `data-action="copy-text" data-value="${_esc(infoAttrs.hostname)}" data-label="Hostname" title="Klik untuk salin Hostname"`]);
    if (infoAttrs.kernel_version) hostRows.push(["Kernel Linux", infoAttrs.kernel_version, sysMore]);
    if (infoAttrs.timezone) hostRows.push(["Zona Waktu", infoAttrs.timezone, sysMore]);
    hostRows.push(["Perangkat / Area / Entitas", `${_num(entAttrs.devices_total, 0)} Perangkat • ${_num(entAttrs.areas_total, 0)} Area • ${_num(data.entitiesTotal && data.entitiesTotal.state, 0)} Entitas`, entMore]);

    const powerAlert = this._restartCorePending
      ? {
          action: "restart-core",
          title: "Konfirmasi Restart Home Assistant?",
          desc: "Home Assistant Core akan dimuat ulang. Semua otomasi dan antarmuka dashboard akan terputus sebentar (~20-60 detik).",
          confirmLabel: "Ya, Restart Sekarang",
        }
      : (this._rebootHostPending
          ? {
              action: "reboot-host",
              title: "Konfirmasi Reboot Host OS?",
              desc: "Seluruh sistem host Home Assistant OS beserta semua Add-on akan di-reboot ulang.",
              confirmLabel: "Ya, Reboot Host Sekarang",
            }
          : null);

    const entityFp = [
      (data.systemInfo && data.systemInfo.entity_id) || "",
      (data.coreVersion && data.coreVersion.entity_id) || "",
      (data.entitiesTotal && data.entitiesTotal.entity_id) || "",
      (data.updatesPending && data.updatesPending.entity_id) || "",
      (data.healthProblem && data.healthProblem.entity_id) || "",
      (data.autoHealSwitch && data.autoHealSwitch.entity_id) || "",
      Boolean(data._isPreview),
    ].join(",");

    const fp = `${JSON.stringify(infoAttrs)}|${JSON.stringify(updatesList)}|${autoHealOn}|${this._spinning}|${this._restartCorePending}|${this._rebootHostPending}|${entityFp}`;
    this._setSectionHtml("sec-system", "systemTab", fp, () => `
      <div class="group-section">
        <div class="section-title">
          <span>Informasi Runtime Home Assistant</span>
          ${baseUrl ? `<a class="mini-btn tonal" href="${_esc(baseUrl)}" target="_blank" rel="noopener noreferrer">Buka Instance ${_uiIconSvg("open")}</a>` : ""}
        </div>
        <div class="m3-seg-list">
          ${hostRows.map(([k, v, extraAttr]) => `
            <div class="m3-seg-item kv-seg${extraAttr ? " clickable clickable-row" : ""}" ${extraAttr}>
              <span style="color:var(--md-sys-color-on-surface-variant)">${_esc(k)}</span>
              <strong>${_esc(v)}</strong>
            </div>
          `).join("")}
        </div>
      </div>

      ${updatesList.length ? `
        <div class="group-section">
          <div class="section-title">
            <span>Pembaruan Tersedia</span>
            <span class="section-meta${updMore ? " clickable" : ""}" ${updMore}>${updatesList.length} Update</span>
          </div>
          <div class="m3-seg-list">
            ${updatesList.slice(0, 8).map((u) => `
              <div class="m3-seg-item kv-seg clickable clickable-row" data-action="more-info" data-entity="${_esc(u.entity_id)}">
                <div>
                  <strong>${_esc(u.title)}</strong>
                  <div class="kv-sub">${_esc(u.installed || "-")} → ${_esc(u.latest || "-")}</div>
                </div>
                <span class="badge warn">Update</span>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      ${hasSup ? `
        <div class="group-section">
          <div class="section-title">
            <span>Supervisor Health</span>
            <span class="badge ${infoAttrs.healthy !== false && infoAttrs.supported !== false ? "ok" : "warn"}${healthMore ? " clickable" : ""}" ${healthMore}>${infoAttrs.healthy !== false ? "Healthy" : "Unhealthy"} • ${infoAttrs.supported !== false ? "Supported" : "Unsupported"}</span>
          </div>
        </div>
      ` : ""}

      <div class="group-section">
        <div class="section-title"><span>Auto-Heal & Quick Reload</span></div>
        <div class="m3-seg-list" style="margin-bottom:10px">
          <div class="m3-seg-item kv-seg">
            <div class="kv-seg-left${autoHealMore ? " clickable" : ""}" ${autoHealMore}>
              ${_shapeIconBadgeHtml("squircle_40", _uiIconSvg("shield"), autoHealOn ? "primary" : "neutral")}
              <div>
                <strong>Auto-Heal Integrasi Gagal</strong>
                <div class="kv-sub">Otomatis muat ulang integrasi berstatus retry/error (jeda 10 menit)</div>
              </div>
            </div>
            ${data.autoHealSwitch ? _m3SwitchHtml(autoHealOn, `data-action="toggle-switch" data-entity="${_esc(data.autoHealSwitch.entity_id)}"`) : ""}
          </div>
        </div>
        <div class="action-box">
          <div class="action-groups">
            <div class="pill-group">
              <button class="pill-btn ${this._spinning ? "spinning" : ""}" data-action="refresh">
                <span class="spin-ico">${_uiIconSvg("refresh")}</span> Segarkan Data
              </button>
              <button class="pill-btn tonal-alt" data-action="deep-probe">${_uiIconSvg("probe")} Deep Health Probe</button>
              <button class="pill-btn tonal-alt" data-action="check-config">${_uiIconSvg("check")} Cek Config</button>
            </div>
            <div class="pill-group">
              <button class="pill-btn tonal-alt" data-action="reload-domain" data-domain="automation">${_uiIconSvg("refresh")} Reload Otomasi</button>
              <button class="pill-btn tonal-alt" data-action="reload-domain" data-domain="script">${_uiIconSvg("refresh")} Reload Script</button>
            </div>
            <div class="pill-group">
              <button class="pill-btn danger-tonal ${this._restartCorePending ? "danger-confirm" : ""}" data-action="restart-core">
                ${_uiIconSvg("restart")} Restart Home Assistant
              </button>
              ${hasSup ? `
                <button class="pill-btn danger-tonal ${this._rebootHostPending ? "danger-confirm" : ""}" data-action="reboot-host">
                  ${_uiIconSvg("power")} Reboot Host
                </button>
              ` : ""}
            </div>
          </div>
          ${powerAlert ? `
            <div class="m3-dialog-card">
              <div class="m3-dialog-head">
                ${_shapeIconBadgeHtml("cookie12_40", _uiIconSvg("warning"), "bad")}
                <div class="m3-dialog-title">${_esc(powerAlert.title)}</div>
              </div>
              <div class="m3-dialog-desc">${_esc(powerAlert.desc)}</div>
              <div class="m3-dialog-actions">
                <button class="dlg-btn cancel" data-action="cancel-power">${_uiIconSvg("close")} Batal</button>
                <button class="dlg-btn confirm" data-action="${powerAlert.action}">${_esc(powerAlert.confirmLabel)}</button>
              </div>
            </div>
          ` : ""}
        </div>
      </div>
    `);
  }

  _openMoreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", {
      detail: { entityId },
      bubbles: true,
      composed: true,
    }));
  }

  _copyText(val, label = "Teks") {
    const text = String(val || "").trim();
    if (!text) return;
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    this._showToast(`${label} disalin: ${text}`);
  }

  _callService(domain, service, data) {
    if (this._hass && typeof this._hass.callService === "function") {
      this._hass.callService(domain, service, data);
    }
  }

  _handleClick(ev) {
    const origin = ev.target && typeof ev.target.closest === "function"
      ? ev.target
      : (ev.target && ev.target.parentElement ? ev.target.parentElement : null);
    const target = origin && typeof origin.closest === "function" ? origin.closest("[data-action]") : null;
    if (!target) return;
    const action = target.dataset.action;
    const data = this._discovered || PREVIEW_STATES;
    const eid = this._entryId();
    const basePayload = eid && eid !== "preview" ? { entry_id: eid } : {};

    if (action === "copy-text" && target.dataset.value) {
      this._copyText(target.dataset.value, target.dataset.label || "Teks");
      return;
    }

    if (action === "more-info" && target.dataset.entity) {
      const entityId = target.dataset.entity;
      const existsInHass = Boolean(this._hass && this._hass.states && this._hass.states[entityId]);
      if (!data._isPreview || existsInHass) {
        this._openMoreInfo(entityId);
      } else {
        this._showToast("Mode Pratinjau — hubungkan integrasi Home Assistant Self agar detail & riwayat tampil");
      }
      return;
    }

    if (action === "tab" && target.dataset.tab) {
      this._activeTab = target.dataset.tab;
      this._renderTabBar();
      this._applyLayoutVisibility(true);
      return;
    }

    if (action === "jump-tab" && target.dataset.tab) {
      this._activeTab = target.dataset.tab;
      this._renderTabBar();
      this._applyLayoutVisibility(true);
      return;
    }

    if (action === "jump-autos") {
      this._autoFilter = target.dataset.filter || "all";
      this._activeTab = "automations";
      this._renderTabBar();
      this._renderAutomationsSection(data);
      this._applyLayoutVisibility(true);
      return;
    }

    if (action === "filter-autos") {
      this._autoFilter = target.dataset.filter || "all";
      this._renderAutomationsSection(data);
      return;
    }

    if (action === "expand-item" && target.dataset.itemId) {
      const id = target.dataset.itemId;
      this._expandedItemId = this._expandedItemId === id ? null : id;
      this._renderAutomationsList(data);
      return;
    }

    if (action === "inspect-bay" && target.dataset.bayId) {
      const id = target.dataset.bayId;
      this._selectedBayId = this._selectedBayId === id ? null : id;
      this._renderBays(data);
      return;
    }

    if (action === "cancel-power") {
      this._restartCorePending = false;
      this._rebootHostPending = false;
      clearTimeout(this._restartCoreTimer);
      clearTimeout(this._rebootHostTimer);
      this._renderSystemTab(data);
      return;
    }

    if (action === "refresh") {
      this._spinning = true;
      this._renderSystemTab(data);
      setTimeout(() => {
        this._spinning = false;
        this._renderSystemTab(this._discovered || data);
      }, 900);
      if (data.refreshButton) {
        this._callService("button", "press", { entity_id: data.refreshButton.entity_id });
      }
      this._showToast("Menyegarkan data Home Assistant...");
      return;
    }

    if (action === "restart-core") {
      if (!this._restartCorePending) {
        this._rebootHostPending = false;
        clearTimeout(this._rebootHostTimer);
        this._restartCorePending = true;
        this._renderSystemTab(data);
        clearTimeout(this._restartCoreTimer);
        this._restartCoreTimer = setTimeout(() => {
          this._restartCorePending = false;
          this._renderSystemTab(this._discovered || data);
        }, 6000);
        return;
      }
      this._restartCorePending = false;
      clearTimeout(this._restartCoreTimer);
      this._renderSystemTab(data);
      if (data.restartCoreButton) {
        this._callService("button", "press", { entity_id: data.restartCoreButton.entity_id });
      } else {
        this._callService(DOMAIN, "restart_core", basePayload);
      }
      this._showToast("Perintah restart Home Assistant Core dikirim");
      return;
    }

    if (action === "reboot-host") {
      if (!this._rebootHostPending) {
        this._restartCorePending = false;
        clearTimeout(this._restartCoreTimer);
        this._rebootHostPending = true;
        this._renderSystemTab(data);
        clearTimeout(this._rebootHostTimer);
        this._rebootHostTimer = setTimeout(() => {
          this._rebootHostPending = false;
          this._renderSystemTab(this._discovered || data);
        }, 6000);
        return;
      }
      this._rebootHostPending = false;
      clearTimeout(this._rebootHostTimer);
      this._renderSystemTab(data);
      if (data.rebootHostButton) {
        this._callService("button", "press", { entity_id: data.rebootHostButton.entity_id });
      } else {
        this._callService(DOMAIN, "reboot_host", basePayload);
      }
      this._showToast("Perintah reboot host dikirim ke Supervisor");
      return;
    }

    if (action === "toggle-switch" && target.dataset.entity) {
      const entityId = target.dataset.entity;
      const curState = this._hass && this._hass.states && this._hass.states[entityId];
      const nextTarget = curState && curState.state === "on" ? "off" : "on";
      this._optimistic.set(entityId, { target: nextTarget, ts: Date.now() });
      this._renderSystemTab(data);
      this._callService("switch", "toggle", { entity_id: entityId });
      return;
    }

    if (action === "toggle-automation" && target.dataset.entity) {
      const autoEntity = target.dataset.entity;
      const swEntity = target.dataset.switchEntity || "";
      const wasEnabled = target.dataset.enabled === "1";
      const nextTarget = wasEnabled ? "off" : "on";
      this._optimistic.set(swEntity || autoEntity, { target: nextTarget, ts: Date.now() });
      this._renderAutomationsList(data);
      if (swEntity) {
        this._callService("switch", "toggle", { entity_id: swEntity });
      } else {
        this._callService(DOMAIN, "toggle_automation", { ...basePayload, entity_id: autoEntity, enable: !wasEnabled });
      }
      this._showToast(`${wasEnabled ? "Menonaktifkan" : "Mengaktifkan"} ${autoEntity}...`);
      return;
    }

    if (action === "trigger-automation" && target.dataset.entity) {
      const autoEntity = target.dataset.entity;
      this._callService(DOMAIN, "trigger_automation", { ...basePayload, entity_id: autoEntity });
      this._showToast(`Menjalankan ${autoEntity}...`);
      return;
    }

    if (action === "reload-integration" && target.dataset.entryId) {
      this._callService(DOMAIN, "reload_integration", { ...basePayload, target_entry_id: target.dataset.entryId });
      this._showToast("Memuat ulang integrasi...");
      return;
    }

    if (action === "reload-failed") {
      if (data.reloadFailedButton) {
        this._callService("button", "press", { entity_id: data.reloadFailedButton.entity_id });
      } else {
        const intAttrs = (data.integrationsLoaded && data.integrationsLoaded.attributes) || {};
        const rawInts = Array.isArray(intAttrs.integrations) ? intAttrs.integrations : [];
        const failed = rawInts.filter((i) => i.state && i.state !== "loaded" && i.entry_id);
        for (const item of failed.slice(0, 8)) {
          this._callService(DOMAIN, "reload_integration", { ...basePayload, target_entry_id: item.entry_id });
        }
      }
      this._showToast("Memuat ulang integrasi yang bermasalah...");
      return;
    }

    if (action === "toggle-addon" && target.dataset.slug) {
      const slug = target.dataset.slug;
      const swEntity = target.dataset.entity || "";
      const wasRunning = target.dataset.running === "1";
      const nextTarget = wasRunning ? "off" : "on";
      this._optimistic.set(swEntity || `addon:${slug}`, { target: nextTarget, ts: Date.now() });
      this._renderAutomationsList(data);
      if (swEntity) {
        this._callService("switch", "toggle", { entity_id: swEntity });
      } else {
        this._callService(DOMAIN, "addon_action", { ...basePayload, slug, action: wasRunning ? "stop" : "start" });
      }
      this._showToast(`${wasRunning ? "Menghentikan" : "Menyalakan"} add-on ${slug}...`);
      return;
    }

    if (action === "addon-action" && target.dataset.slug && target.dataset.addonCmd) {
      this._callService(DOMAIN, "addon_action", { ...basePayload, slug: target.dataset.slug, action: target.dataset.addonCmd });
      this._showToast(`Mengirim perintah ${target.dataset.addonCmd} ke ${target.dataset.slug}...`);
      return;
    }

    if (action === "purge-recorder") {
      this._callService(DOMAIN, "purge_recorder", { ...basePayload, repack: true });
      this._showToast("Purge & repack Recorder DB dijalankan...");
      return;
    }

    if (action === "create-backup") {
      this._callService(DOMAIN, "create_backup", basePayload);
      this._showToast("Membuat backup Home Assistant...");
      return;
    }

    if (action === "clear-log") {
      this._callService(DOMAIN, "clear_error_log", basePayload);
      this._showToast("Membersihkan system log...");
      return;
    }

    if (action === "check-config") {
      this._callService(DOMAIN, "check_config", basePayload);
      this._showToast("Memeriksa validitas konfigurasi YAML...");
      return;
    }

    if (action === "reload-domain" && target.dataset.domain) {
      this._callService(DOMAIN, "reload_domain", { ...basePayload, domain: target.dataset.domain });
      this._showToast(`Memuat ulang domain ${target.dataset.domain}...`);
      return;
    }

    if (action === "deep-probe") {
      this._callService(DOMAIN, "deep_probe", basePayload);
      this._showToast("Deep Health Probe dikirim — cek menu Notifications HA");
    }
  }
}

function _cleanDeviceLabel(rawName, fallbackModel = "Home Assistant") {
  const raw = String(rawName || "").trim();
  if (!raw) return fallbackModel;
  const hostMatch = raw.match(/(\s*\([^)]+\))\s*$/);
  const hostSuffix = hostMatch ? hostMatch[1].trimStart() : "";
  const base = hostMatch ? raw.slice(0, hostMatch.index).trim() : raw;
  const low = base.toLowerCase();
  const dirty = (
    !base
    || /[\r\n]/.test(base)
    || low.includes("cat:")
    || low.includes("no such file")
    || low.includes("/proc/")
    || low.includes("/sys/")
    || low.includes("permission denied")
    || low.includes("command not found")
  );
  if (dirty) {
    const fb = String(fallbackModel || "Home Assistant").trim() || "Home Assistant";
    return hostSuffix ? `${fb} ${hostSuffix}` : fb;
  }
  return raw;
}

const _EDITOR_CHECKS = [
  ["show_header", "Tampilkan Banner Header HA"],
  ["show_header_status", "Badge Running/Offline Header"],
  ["show_header_icon", "Emblem Ikon Cookie Header"],
  ["show_header_banners", "Banner Alert Update/Error Header"],
  ["show_automations", "Tab Otomasi, Integrasi & Add-on"],
  ["show_storage_tab", "Tab Storage, Recorder DB & Log"],
  ["show_system_tab", "Tab Sistem, Auto-Heal & Aksi"],
  ["animations", "Animasi Spring M3"],
  ["compact", "Mode Ringkas (Compact)"],
];

class HomeAssistantSelfCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = { ...DEFAULT_CONFIG };
    this._hass = null;
    this._built = false;
    this._devicesFp = null;
    this._dragSec = null;
    this._dragChip = null;
    this._scrollSnap = null;
    this._scrollSnapTs = 0;
    this._scrollTimers = [];
    this._cancelScrollLock = null;
    this._titleTimer = null;
  }

  disconnectedCallback() {
    if (this._titleTimer) {
      clearTimeout(this._titleTimer);
      this._titleTimer = null;
    }
    this._cancelPendingScrollRestore();
  }

  setConfig(config) {
    this._config = _normalizeConfig(config);
    this._ensureShell();
    this._sync();
  }

  set hass(hass) {
    this._hass = hass;
    this._ensureShell();
    this._sync();
  }

  _getScrollAncestors() {
    const out = [];
    let cur = this.parentElement || (typeof this.getRootNode === "function" ? this.getRootNode().host : null) || null;
    let hops = 0;
    while (cur && hops < 24) {
      const sh = Number(cur.scrollHeight);
      const ch = Number(cur.clientHeight);
      const st = Number(cur.scrollTop);
      if (Number.isFinite(sh) && Number.isFinite(ch) && sh > ch + 1 && Number.isFinite(st)) {
        const isDocScroller = typeof document !== "undefined" && cur === document.scrollingElement;
        let isScrollable = st > 0 || isDocScroller;
        if (!isScrollable) {
          if (typeof getComputedStyle === "function" && typeof window !== "undefined") {
            try {
              const oy = getComputedStyle(cur).overflowY;
              if (oy === "auto" || oy === "scroll" || oy === "overlay") isScrollable = true;
            } catch (_err) {
              isScrollable = true;
            }
          } else {
            isScrollable = true;
          }
        }
        if (isScrollable) {
          out.push({ el: cur, top: st });
        }
      }
      if (cur.parentElement) {
        cur = cur.parentElement;
      } else if (typeof cur.getRootNode === "function") {
        const rootNode = cur.getRootNode();
        cur = rootNode && rootNode.host ? rootNode.host : null;
      } else {
        cur = null;
      }
      hops += 1;
    }
    return out;
  }

  _captureScrollPositions() {
    const list = this._getScrollAncestors();
    if (list.length > 0) {
      this._scrollSnap = list;
      this._scrollSnapTs = Date.now();
    }
  }

  _cancelPendingScrollRestore() {
    if (Array.isArray(this._scrollTimers)) {
      for (const entry of this._scrollTimers) {
        if (entry.kind === "raf" && typeof cancelAnimationFrame === "function") {
          cancelAnimationFrame(entry.id);
        } else if (entry.kind === "timeout") {
          clearTimeout(entry.id);
        }
      }
    }
    this._scrollTimers = [];
    if (typeof this._cancelScrollLock === "function") {
      this._cancelScrollLock();
      this._cancelScrollLock = null;
    }
  }

  _scheduleScrollRestore() {
    const snap = Array.isArray(this._scrollSnap) && this._scrollSnap.length > 0 ? this._scrollSnap : null;
    if (!snap) return;
    this._cancelPendingScrollRestore();

    const applySnap = () => {
      for (const item of snap) {
        if (item.el && Number.isFinite(item.top) && Math.abs((Number(item.el.scrollTop) || 0) - item.top) > 1) {
          item.el.scrollTop = item.top;
        }
      }
    };

    applySnap();
    Promise.resolve().then(applySnap);

    const onUserScroll = () => {
      this._cancelPendingScrollRestore();
      this._scrollSnap = null;
    };
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("wheel", onUserScroll, { passive: true, once: true });
      window.addEventListener("touchmove", onUserScroll, { passive: true, once: true });
      this._cancelScrollLock = () => {
        window.removeEventListener("wheel", onUserScroll);
        window.removeEventListener("touchmove", onUserScroll);
      };
    }

    if (typeof requestAnimationFrame === "function") {
      const r1 = requestAnimationFrame(() => {
        applySnap();
        const r2 = requestAnimationFrame(() => applySnap());
        this._scrollTimers.push({ kind: "raf", id: r2 });
      });
      this._scrollTimers.push({ kind: "raf", id: r1 });
    }
    const t1 = setTimeout(() => {
      applySnap();
      this._cancelPendingScrollRestore();
    }, 90);
    this._scrollTimers.push({ kind: "timeout", id: t1 });
  }

  _emit(updated) {
    if (!this._scrollSnap || (Date.now() - (this._scrollSnapTs || 0)) > 400) {
      this._captureScrollPositions();
    }
    this._config = updated;
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config: updated },
      bubbles: true,
      composed: true,
    }));
    this._scheduleScrollRestore();
  }

  _moveSection(secKey, dir) {
    const cur = Array.isArray(this._config.section_order) && this._config.section_order.length
      ? [...this._config.section_order]
      : [...DEFAULT_SECTION_ORDER];
    const idx = cur.indexOf(secKey);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= cur.length) return;
    cur.splice(idx, 1);
    cur.splice(targetIdx, 0, secKey);
    this._emit({ ...this._config, section_order: cur });
    this._sync();
  }

  _reorderSection(dragKey, dropKey) {
    if (!dragKey || !dropKey || dragKey === dropKey) return;
    const cur = Array.isArray(this._config.section_order) && this._config.section_order.length
      ? [...this._config.section_order]
      : [...DEFAULT_SECTION_ORDER];
    const fromIdx = cur.indexOf(dragKey);
    const toIdx = cur.indexOf(dropKey);
    if (fromIdx < 0 || toIdx < 0) return;
    cur.splice(fromIdx, 1);
    cur.splice(toIdx, 0, dragKey);
    this._emit({ ...this._config, section_order: cur });
    this._sync();
  }

  _reorderChipList(configKey, defaultList, dragKey, dropKey) {
    if (!dragKey || !dropKey || dragKey === dropKey) return;
    const cur = Array.isArray(this._config[configKey])
      ? [...this._config[configKey]]
      : [...defaultList];
    const fromIdx = cur.indexOf(dragKey);
    const toIdx = cur.indexOf(dropKey);
    if (fromIdx < 0 || toIdx < 0) return;
    cur.splice(fromIdx, 1);
    cur.splice(toIdx, 0, dragKey);
    this._emit({ ...this._config, [configKey]: cur });
    this._sync();
  }

  _bindChipGroup(defs, prefix, configKey, defaultList, allowDrag = true) {
    const root = this.shadowRoot;
    const resetBtn = root.getElementById(`${prefix}-reset`);
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        this._emit({ ...this._config, [configKey]: [...defaultList] });
        this._sync();
      });
    }
    const clearBtn = root.getElementById(`${prefix}-clear`);
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        this._emit({ ...this._config, [configKey]: [] });
        this._sync();
      });
    }
    for (const [k] of defs) {
      const chipBtn = root.getElementById(`${prefix}-chip-${k}`);
      if (!chipBtn) continue;
      chipBtn.addEventListener("click", () => {
        const cur = Array.isArray(this._config[configKey])
          ? [...this._config[configKey]]
          : [...defaultList];
        const next = cur.includes(k) ? cur.filter((item) => item !== k) : [...cur, k];
        this._emit({ ...this._config, [configKey]: next });
        this._sync();
      });
      if (!allowDrag) continue;
      chipBtn.addEventListener("dragstart", (e) => {
        this._dragChip = { group: configKey, key: k };
        chipBtn.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", k);
        }
      });
      chipBtn.addEventListener("dragover", (e) => {
        if (!this._dragChip || this._dragChip.group !== configKey || this._dragChip.key === k) return;
        if (typeof e.preventDefault === "function") e.preventDefault();
        chipBtn.classList.add("drag-over");
      });
      chipBtn.addEventListener("dragleave", () => chipBtn.classList.remove("drag-over"));
      chipBtn.addEventListener("drop", (e) => {
        if (typeof e.preventDefault === "function") e.preventDefault();
        chipBtn.classList.remove("drag-over");
        if (!this._dragChip || this._dragChip.group !== configKey) return;
        const dragKey = this._dragChip.key;
        this._dragChip = null;
        this._reorderChipList(configKey, defaultList, dragKey, k);
      });
      chipBtn.addEventListener("dragend", () => {
        this._dragChip = null;
        chipBtn.classList.remove("is-dragging");
      });
    }
  }

  _syncChipGroup(defs, prefix, list, checkSvg, reorderActiveFirst = true) {
    const root = this.shadowRoot;
    const activeItems = new Set(list);
    defs.forEach(([k], defIdx) => {
      const selected = activeItems.has(k);
      const chipBtn = root.getElementById(`${prefix}-chip-${k}`);
      if (chipBtn) {
        chipBtn.classList.toggle("is-selected", selected);
        if (reorderActiveFirst && chipBtn.style) {
          const ordStr = String(selected ? list.indexOf(k) : (99 + defIdx));
          if (chipBtn.style.order !== ordStr) {
            chipBtn.style.order = ordStr;
            if (typeof chipBtn.style.setProperty === "function") chipBtn.style.setProperty("order", ordStr);
          }
        }
      }
      const chipIco = root.getElementById(`${prefix}-chip-ico-${k}`);
      if (chipIco && chipIco.innerHTML !== (selected ? checkSvg : "")) {
        chipIco.innerHTML = selected ? checkSvg : "";
      }
    });
  }

  _devices() {
    const list = [];
    const seen = new Set();
    const pushDev = (id, rawName, rawModel) => {
      if (!id || seen.has(id)) return;
      seen.add(id);
      const cleanModel = _cleanDeviceLabel(rawModel || "", "Home Assistant").replace(/\s*\([^)]+\)\s*$/, "") || "Home Assistant";
      list.push({
        id,
        name: _cleanDeviceLabel(rawName || rawModel || id, cleanModel),
      });
    };
    if (this._hass && this._hass.devices) {
      for (const dev of Object.values(this._hass.devices)) {
        const ids = dev.identifiers || [];
        if (ids.some((pair) => Array.isArray(pair) && pair[0] === DOMAIN) && !dev.via_device_id) {
          pushDev(dev.id, dev.name, dev.model);
        }
      }
    }
    if (list.length === 0 && this._hass && this._hass.entities) {
      const states = this._hass.states || {};
      const devs = this._hass.devices || {};
      for (const e of Object.values(this._hass.entities)) {
        if (!e || !e.device_id || seen.has(e.device_id)) continue;
        const st = states[e.entity_id];
        const a = (st && st.attributes) || {};
        if (e.platform === DOMAIN || a.integration === DOMAIN || (a.entity_role === "system_info" && a.core_version !== undefined)) {
          const dev = devs[e.device_id] || {};
          const fallbackName = a.location_name ? `${a.location_name} (${a.mode === "remote" ? "Remote" : "Local"})` : "";
          pushDev(e.device_id, dev.name || fallbackName, dev.model || a.installation_type);
        }
      }
    }
    return list;
  }

  _ensureShell() {
    if (this._built) return;
    this._built = true;

    const chipPickers = [
      {
        prefix: "hdr",
        gridId: "ed-header-chips",
        title: "Chip Info Header",
        sub: "Klik untuk pilih & seret (drag & drop) untuk mengatur urutan chip pada header",
        defs: HEADER_CHIP_DEFS,
        draggable: true,
      },
      {
        prefix: "cpu",
        gridId: "ed-cpu-chips",
        title: "Chip Gauge CPU",
        sub: "Pilih & seret (drag & drop) info yang menyatu di dalam kotak Gauge CPU",
        defs: CPU_CHIP_DEFS,
        draggable: true,
      },
      {
        prefix: "res",
        gridId: "ed-resource-chips",
        title: "Chip Sensor & Sumber Daya",
        sub: "Pilih & seret (drag & drop) chip pill di bawah Sumber Daya atau mode Modular Chip",
        defs: RESOURCE_CHIP_DEFS,
        draggable: true,
      },
      {
        prefix: "stat",
        gridId: "ed-stat-chips",
        title: "Tile Ringkasan Cepat",
        sub: "Pilih & seret (drag & drop) tile yang ditampilkan pada Ringkasan Stat",
        defs: STAT_ITEM_DEFS,
        draggable: true,
      },
      {
        prefix: "bay",
        gridId: "ed-bay-chips",
        title: "Modul Slot Sistem HA",
        sub: "Pilih & seret (drag & drop) modul subsistem pada Slot Sistem HA",
        defs: BAY_ITEM_DEFS,
        draggable: true,
      },
      {
        prefix: "badge",
        gridId: "ed-section-badges",
        title: "Badge Judul Bagian",
        sub: "Pilih pill info kanan pada judul Sumber Daya, Traffic & Slot HA",
        defs: SECTION_BADGE_DEFS,
        draggable: false,
      },
    ];

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          overflow-anchor: none;
          --md-ed-primary: var(--primary-color, #038fc7);
          --md-ed-primary-filled: var(--md-ed-primary);
          --md-ed-surface: var(--ha-card-background, var(--card-background-color, #ffffff));
          --md-ed-text: var(--primary-text-color, #1d1b20);
          --md-ed-muted: var(--secondary-text-color, #49454f);
          --md-ed-container: color-mix(in srgb, var(--md-ed-surface) 92%, var(--md-ed-text) 8%);
          --md-ed-container-high: color-mix(in srgb, var(--md-ed-surface) 86%, var(--md-ed-text) 14%);
          --md-ed-outline: color-mix(in srgb, var(--md-ed-text) 38%, transparent);
        }
        .ed {
          display: flex; flex-direction: column; gap: 9px; padding: 4px 0;
          overflow-anchor: none;
          font-family: "Roboto Flex", "Google Sans", Roboto, "Liberation Sans", Arial, system-ui, sans-serif;
          color: var(--md-ed-text);
        }
        .ed-field {
          background: var(--md-ed-container);
          border-radius: 14px 14px 4px 4px;
          padding: 7px 11px 5px 11px;
          border-bottom: 1.5px solid var(--md-ed-outline);
          transition: border-color 150ms ease, background-color 150ms ease;
          min-width: 0;
        }
        .ed-field:focus-within {
          background: var(--md-ed-container-high);
          border-bottom: 2px solid var(--md-ed-primary);
        }
        .ed-field label {
          display: block; font-size: 11px; font-weight: 700; color: var(--md-ed-muted);
          margin-bottom: 3px; letter-spacing: 0.01em;
        }
        .ed-field label.ed-lbl-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
        .ed-swatch-dot {
          width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; display: inline-block;
          background: var(--md-ed-primary);
          border: 1px solid color-mix(in srgb, var(--md-ed-text) 25%, transparent);
        }
        .ed-field:focus-within label { color: var(--md-ed-primary); }
        .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        input[type="text"], input[type="number"], select {
          width: 100%; min-width: 0; box-sizing: border-box; border: none; background: transparent;
          color: var(--md-ed-text); font-size: 13px; font-weight: 600; font-family: inherit;
          outline: none; padding: 2px 0;
        }
        .ed-sec-head {
          display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px;
        }
        .ed-sec-head .ed-sec-lbl { margin-top: 0; }
        .ed-sec-btns { display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0; }
        .ed-mini-link {
          border: 1px solid var(--md-ed-outline); background: var(--md-ed-surface);
          color: var(--md-ed-muted); border-radius: 9999px;
          padding: 2px 8px; font-size: 10.5px; font-weight: 700; font-family: inherit;
          cursor: pointer; transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
        }
        .ed-mini-link:hover {
          background: var(--md-ed-container-high); color: var(--md-ed-primary); border-color: var(--md-ed-primary);
        }
        .ed-sec-lbl {
          font-size: 12px; font-weight: 800; color: var(--md-ed-text); margin-top: 2px;
        }
        .ed-sec-sub {
          font-size: 11px; font-weight: 500; color: var(--md-ed-muted);
          margin-top: -5px; margin-bottom: 2px; line-height: 1.35;
        }
        .ed-chip-grid {
          display: flex; flex-wrap: wrap; gap: 5px; overflow-anchor: none;
        }
        .ed-chip {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 5px 10px; border-radius: 9999px;
          border: 1px solid var(--md-ed-outline);
          background: var(--md-ed-surface);
          color: var(--md-ed-text);
          font-family: inherit; font-size: 11.5px; font-weight: 600;
          cursor: pointer; user-select: none;
          transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, transform 150ms ease;
        }
        .ed-chip:hover { background: var(--md-ed-container); }
        .ed-chip:active { transform: scale(0.95); }
        .ed-chip.is-selected {
          background: color-mix(in srgb, var(--md-ed-primary) 20%, var(--md-ed-surface));
          border-color: var(--md-ed-primary);
          color: var(--md-ed-text);
          font-weight: 700;
        }
        .ed-chip-ico {
          display: inline-flex; align-items: center; justify-content: center;
          width: 0; overflow: hidden; color: var(--md-ed-primary);
          transition: width 150ms ease;
        }
        .ed-chip.is-selected .ed-chip-ico { width: 13px; }
        .checks { display: flex; flex-direction: column; gap: 3px; overflow-anchor: none; }
        .chk {
          position: relative; overflow: hidden;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          font-size: 12.5px; font-weight: 600; cursor: pointer;
          padding: 8px 12px; border-radius: 6px;
          background: var(--md-ed-container); color: var(--md-ed-text);
        }
        .chk:first-child { border-top-left-radius: 22px; border-top-right-radius: 22px; }
        .chk:last-child { border-bottom-left-radius: 22px; border-bottom-right-radius: 22px; }
        .chk input[type="checkbox"],
        .sec-sw-wrap input[type="checkbox"] {
          position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none;
        }
        .ed-sw-track {
          position: relative; width: 46px; height: 28px; border-radius: 9999px; flex-shrink: 0;
          background: var(--md-ed-container-high); border: 2px solid var(--md-ed-outline);
          box-sizing: border-box; display: inline-flex; align-items: center;
          transition: background-color 180ms ease, border-color 180ms ease;
        }
        .ed-sw-thumb {
          width: 14px; height: 14px; border-radius: 50%; background: var(--md-ed-outline);
          color: #ffffff; display: inline-flex; align-items: center; justify-content: center;
          transform: translateX(5px);
          transition: transform 320ms cubic-bezier(0.42, 1.67, 0.21, 0.90), width 250ms ease, height 250ms ease;
        }
        .chk.is-checked .ed-sw-track,
        .sec-sw-wrap.is-checked .ed-sw-track { background: var(--md-ed-primary-filled); border-color: var(--md-ed-primary-filled); }
        .chk.is-checked .ed-sw-thumb,
        .sec-sw-wrap.is-checked .ed-sw-thumb {
          width: 20px; height: 20px; background: #ffffff;
          color: var(--md-ed-primary);
          transform: translateX(20px);
        }
        .ed-sec-list { display: flex; flex-direction: column; gap: 3px; overflow-anchor: none; }
        .sec-sort-row {
          display: flex; align-items: center; gap: 8px;
          padding: 6px 10px; border-radius: 6px;
          background: var(--md-ed-container); color: var(--md-ed-text);
          font-size: 12.5px; font-weight: 600;
          transition: background-color 150ms ease, opacity 150ms ease;
        }
        .sec-sort-row.is-first { border-top-left-radius: 22px; border-top-right-radius: 22px; }
        .sec-sort-row.is-last { border-bottom-left-radius: 22px; border-bottom-right-radius: 22px; }
        .sec-sort-row.is-dragging { opacity: 0.45; }
        .sec-sort-row.drag-over { outline: 2px dashed var(--md-ed-primary); outline-offset: -2px; background: var(--md-ed-container-high); }
        .sec-drag-handle { display: inline-flex; align-items: center; color: var(--md-ed-muted); cursor: grab; flex-shrink: 0; }
        .sec-drag-handle .ui-ico { width: 16px; height: 16px; }
        .sec-sort-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .sec-sort-actions { display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0; }
        .sec-move-btn {
          width: 26px; height: 26px; border-radius: 9999px; border: 1px solid var(--md-ed-outline);
          background: var(--md-ed-surface); color: var(--md-ed-text); font-size: 12px; font-weight: 800;
          display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0;
          transition: background-color 150ms ease, border-color 150ms ease;
        }
        .sec-move-btn:hover:not(:disabled) { border-color: var(--md-ed-primary); background: var(--md-ed-container-high); }
        .sec-move-btn:disabled { opacity: 0.3; cursor: default; }
        .sec-sw-wrap { display: inline-flex; align-items: center; cursor: pointer; position: relative; overflow: hidden; }
        .ed-chip.is-dragging { opacity: 0.45; }
        .ed-chip.drag-over { outline: 2px dashed var(--md-ed-primary); outline-offset: 1px; }
        .ed-mod-hint {
          font-size: 11px; color: var(--md-ed-primary); font-weight: 700;
          background: color-mix(in srgb, var(--md-ed-primary) 12%, var(--md-ed-surface));
          padding: 8px 12px; border-radius: 12px; line-height: 1.35;
        }
        .ed-mod-hint.hidden { display: none; }
      </style>
      <div class="ed">
        <div class="ed-field">
          <label for="ed-title">Judul Card (Opsional)</label>
          <input id="ed-title" type="text" placeholder="Otomatis dari nama instance HA" />
        </div>
        <div class="ed-field">
          <label for="ed-dev">Instance Home Assistant</label>
          <select id="ed-dev">
            <option value="">Otomatis (Instance Pertama)</option>
          </select>
        </div>
        <div class="ed-field">
          <label for="ed-card-mode">Mode Card (Lengkap / Modular per Bagian)</label>
          <select id="ed-card-mode">
            ${Object.entries(CARD_MODES).map(([k, lbl]) => `<option value="${_esc(k)}">${_esc(lbl)}</option>`).join("")}
          </select>
        </div>
        <div id="ed-mod-hint" class="ed-mod-hint hidden">
          Mode modular aktif: tambahkan beberapa card dengan mode berbeda lalu seret bebas (drag &amp; drop) pada Dashboard Home Assistant.
        </div>
        <div class="grid-2">
          <div class="ed-field">
            <label for="ed-layout">Mode Tampilan</label>
            <select id="ed-layout">
              <option value="tabbed">Tabbed</option>
              <option value="stacked">Stacked</option>
            </select>
          </div>
          <div class="ed-field">
            <label for="ed-tab">Tab Awal</label>
            <select id="ed-tab">
              <option value="overview">Ringkasan</option>
              <option value="automations">Otomasi</option>
              <option value="storage">Storage & DB</option>
              <option value="system">Sistem</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="ed-field">
            <label for="ed-color-theme" class="ed-lbl-row">
              <span>Tema Warna</span>
              <span class="ed-swatch-dot" id="ed-swatch-dot"></span>
            </label>
            <select id="ed-color-theme">
              ${Object.entries(COLOR_THEMES).map(([k, v]) => `<option value="${_esc(k)}">${_esc(v.label)}</option>`).join("")}
            </select>
          </div>
          <div class="ed-field">
            <label for="ed-theme-mode">Mode Tema</label>
            <select id="ed-theme-mode">
              <option value="auto">Otomatis</option>
              <option value="dark">Gelap</option>
              <option value="light">Terang</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="ed-field">
            <label for="ed-net-style">Gaya Jaringan</label>
            <select id="ed-net-style">
              ${Object.entries(NETWORK_STYLES).map(([k, lbl]) => `<option value="${_esc(k)}">${_esc(lbl)}</option>`).join("")}
            </select>
          </div>
          <div class="ed-field">
            <label for="ed-net-speed">Animasi Trafik</label>
            <select id="ed-net-speed">
              ${Object.entries(NETWORK_SPEED_MODES).map(([k, lbl]) => `<option value="${_esc(k)}">${_esc(lbl)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="ed-field">
            <label for="ed-speed-unit">Satuan Kecepatan</label>
            <select id="ed-speed-unit">
              ${Object.entries(SPEED_UNITS).map(([k, lbl]) => `<option value="${_esc(k)}">${_esc(lbl)}</option>`).join("")}
            </select>
          </div>
          <div class="ed-field">
            <label for="ed-max">Maksimal Item Ditampilkan</label>
            <input id="ed-max" type="number" min="1" max="80" />
          </div>
        </div>
        ${chipPickers.map((g) => `
          <div class="ed-sec-head">
            <div class="ed-sec-lbl">${_esc(g.title)}</div>
            <div class="ed-sec-btns">
              <button type="button" class="ed-mini-link" id="${g.prefix}-reset">Default</button>
              <button type="button" class="ed-mini-link" id="${g.prefix}-clear">Kosongkan</button>
            </div>
          </div>
          <div class="ed-sec-sub">${_esc(g.sub)}</div>
          <div class="ed-chip-grid" id="${g.gridId}">
            ${g.defs.map(([k, lbl]) => `
              <button type="button" class="ed-chip" id="${g.prefix}-chip-${k}" data-${g.prefix}-item="${k}"${g.draggable ? ' draggable="true"' : ""}>
                <span class="ed-chip-ico" id="${g.prefix}-chip-ico-${k}"></span>
                <span>${_esc(lbl)}</span>
              </button>
            `).join("")}
          </div>
        `).join("")}
        <div class="ed-sec-lbl">Susunan &amp; Tampilkan Bagian Ringkasan</div>
        <div class="ed-sec-sub">Seret baris (drag &amp; drop) atau klik ↑ / ↓ untuk pindah posisi, lalu toggle tampil/sembunyi</div>
        <div class="ed-sec-list" id="ed-section-list">
          ${OVERVIEW_SECTIONS.map(([k, showKey, lbl]) => `
            <div class="sec-sort-row" id="sec-row-${k}" data-sec-key="${k}" draggable="true">
              <span class="sec-drag-handle" title="Seret untuk urutkan">${_uiIconSvg("drag")}</span>
              <span class="sec-sort-label">${_esc(lbl)}</span>
              <div class="sec-sort-actions">
                <button type="button" class="sec-move-btn" id="sec-up-${k}" data-move-sec="${k}" data-dir="-1" title="Geser naik" aria-label="Geser naik">&#8593;</button>
                <button type="button" class="sec-move-btn" id="sec-down-${k}" data-move-sec="${k}" data-dir="1" title="Geser turun" aria-label="Geser turun">&#8595;</button>
                <label class="sec-sw-wrap" id="chk-row-${showKey}">
                  <input id="chk-inp-${showKey}" type="checkbox" data-key="${showKey}" />
                  <span class="ed-sw-track">
                    <span class="ed-sw-thumb" id="chk-thumb-${showKey}"></span>
                  </span>
                </label>
              </div>
            </div>
          `).join("")}
        </div>
        <div class="ed-sec-lbl">Opsi Global, Header &amp; Animasi M3</div>
        <div class="checks">
          ${_EDITOR_CHECKS.map(([k, lbl]) => `
            <label class="chk" id="chk-row-${k}">
              <span>${lbl}</span>
              <input id="chk-inp-${k}" type="checkbox" data-key="${k}" />
              <span class="ed-sw-track">
                <span class="ed-sw-thumb" id="chk-thumb-${k}"></span>
              </span>
            </label>
          `).join("")}
        </div>
      </div>
    `;

    const root = this.shadowRoot;
    root.addEventListener("pointerdown", () => this._captureScrollPositions());
    for (const id of ["ed-title", "ed-max"]) {
      const inp = root.getElementById(id);
      if (inp) {
        for (const evName of ["keydown", "keyup", "keypress"]) {
          inp.addEventListener(evName, (e) => {
            if (e.key !== "Escape" && typeof e.stopPropagation === "function") {
              e.stopPropagation();
            }
          });
        }
      }
    }

    const titleEl = root.getElementById("ed-title");
    titleEl.addEventListener("input", () => {
      if (this._titleTimer) clearTimeout(this._titleTimer);
      this._titleTimer = setTimeout(() => {
        this._titleTimer = null;
        if ((this._config.title || "") !== titleEl.value) {
          this._emit({ ...this._config, title: titleEl.value });
        }
      }, 200);
    });
    titleEl.addEventListener("change", (e) => {
      if (this._titleTimer) {
        clearTimeout(this._titleTimer);
        this._titleTimer = null;
      }
      if ((this._config.title || "") !== e.target.value) {
        this._emit({ ...this._config, title: e.target.value });
      }
    });
    root.getElementById("ed-dev").addEventListener("change", (e) => {
      this._emit({ ...this._config, device_id: e.target ? e.target.value : "" });
    });
    root.getElementById("ed-card-mode").addEventListener("change", (e) => {
      this._emit({ ...this._config, card_mode: e.target ? e.target.value : "full" });
      this._sync();
    });
    root.getElementById("ed-layout").addEventListener("change", (e) => {
      this._emit({ ...this._config, layout: e.target ? e.target.value : "tabbed" });
    });
    root.getElementById("ed-tab").addEventListener("change", (e) => {
      this._emit({ ...this._config, default_tab: e.target ? e.target.value : "overview" });
    });
    root.getElementById("ed-color-theme").addEventListener("change", (e) => {
      this._emit({ ...this._config, color_theme: e.target ? e.target.value : "auto" });
      this._sync();
    });
    root.getElementById("ed-theme-mode").addEventListener("change", (e) => {
      this._emit({ ...this._config, theme_mode: e.target ? e.target.value : "auto" });
      this._sync();
    });
    root.getElementById("ed-net-style").addEventListener("change", (e) => {
      this._emit({ ...this._config, network_style: e.target ? e.target.value : "fiber" });
      this._sync();
    });
    root.getElementById("ed-net-speed").addEventListener("change", (e) => {
      this._emit({ ...this._config, network_speed_mode: e.target ? e.target.value : "realtime" });
      this._sync();
    });
    root.getElementById("ed-speed-unit").addEventListener("change", (e) => {
      this._emit({ ...this._config, speed_unit: e.target ? e.target.value : "mbps" });
      this._sync();
    });

    const maxEl = root.getElementById("ed-max");
    maxEl.addEventListener("input", (e) => {
      const raw = e.target ? e.target.value : maxEl.value;
      if (raw === "" || raw === null || raw === undefined) return;
      const n = Number(raw);
      if (Number.isFinite(n)) {
        this._emit({ ...this._config, max_items: Math.max(1, n) });
      }
    });
    maxEl.addEventListener("change", (e) => {
      const raw = e.target ? e.target.value : maxEl.value;
      const n = Number(raw);
      this._emit({ ...this._config, max_items: Math.max(1, Number.isFinite(n) && raw !== "" ? n : 12) });
    });

    root.querySelectorAll("input[type='checkbox']").forEach((el) => {
      el.addEventListener("change", (e) => {
        const key = e.target.dataset.key;
        this._emit({ ...this._config, [key]: Boolean(e.target.checked) });
        this._sync();
      });
    });

    this._bindChipGroup(HEADER_CHIP_DEFS, "hdr", "header_items", DEFAULT_HEADER_ITEMS, true);
    this._bindChipGroup(CPU_CHIP_DEFS, "cpu", "cpu_items", DEFAULT_CPU_ITEMS, true);
    this._bindChipGroup(RESOURCE_CHIP_DEFS, "res", "resource_chips", DEFAULT_RESOURCE_CHIPS, true);
    this._bindChipGroup(STAT_ITEM_DEFS, "stat", "stat_items", DEFAULT_STAT_ITEMS, true);
    this._bindChipGroup(BAY_ITEM_DEFS, "bay", "bay_items", DEFAULT_BAY_ITEMS, true);
    this._bindChipGroup(SECTION_BADGE_DEFS, "badge", "section_badges", DEFAULT_SECTION_BADGES, false);

    for (const [k] of OVERVIEW_SECTIONS) {
      const upBtn = root.getElementById(`sec-up-${k}`);
      if (upBtn) upBtn.addEventListener("click", () => this._moveSection(k, -1));
      const dnBtn = root.getElementById(`sec-down-${k}`);
      if (dnBtn) dnBtn.addEventListener("click", () => this._moveSection(k, 1));
      const row = root.getElementById(`sec-row-${k}`);
      if (!row) continue;
      row.addEventListener("dragstart", (e) => {
        if (e.target && e.target.closest && e.target.closest("button, label, input")) {
          if (typeof e.preventDefault === "function") e.preventDefault();
          return;
        }
        this._dragSec = k;
        row.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", k);
        }
      });
      row.addEventListener("dragover", (e) => {
        if (!this._dragSec || this._dragSec === k) return;
        if (typeof e.preventDefault === "function") e.preventDefault();
        row.classList.add("drag-over");
      });
      row.addEventListener("dragleave", () => row.classList.remove("drag-over"));
      row.addEventListener("drop", (e) => {
        if (typeof e.preventDefault === "function") e.preventDefault();
        row.classList.remove("drag-over");
        const dragKey = this._dragSec;
        this._dragSec = null;
        this._reorderSection(dragKey, k);
      });
      row.addEventListener("dragend", () => {
        this._dragSec = null;
        row.classList.remove("is-dragging");
      });
    }
  }

  _sync() {
    const root = this.shadowRoot;
    if (!root || !this._built) return;
    const c = this._config || DEFAULT_CONFIG;
    const active = root.activeElement || null;

    const titleEl = root.getElementById("ed-title");
    if (titleEl && active !== titleEl) {
      const nextTitle = c.title || "";
      if (titleEl.value !== nextTitle) titleEl.value = nextTitle;
    }

    const devEl = root.getElementById("ed-dev");
    if (devEl) {
      const devs = this._devices();
      const devsFp = JSON.stringify(devs);
      if (devsFp !== this._devicesFp && active !== devEl) {
        this._devicesFp = devsFp;
        devEl.innerHTML = `<option value="">Otomatis (Instance Pertama)</option>${
          devs.map((d) => `<option value="${_esc(d.id)}" ${c.device_id === d.id ? "selected" : ""}>${_esc(d.name)}</option>`).join("")
        }`;
      }
      const nextDev = c.device_id || "";
      if (active !== devEl && devEl.value !== nextDev) devEl.value = nextDev;
    }

    const cardModeEl = root.getElementById("ed-card-mode");
    const nextCardMode = CARD_MODES[c.card_mode] ? c.card_mode : "full";
    if (cardModeEl && active !== cardModeEl && cardModeEl.value !== nextCardMode) {
      cardModeEl.value = nextCardMode;
    }
    const modHintEl = root.getElementById("ed-mod-hint");
    if (modHintEl) modHintEl.classList.toggle("hidden", nextCardMode === "full");

    const layoutEl = root.getElementById("ed-layout");
    if (layoutEl && active !== layoutEl) {
      const nextLayout = c.layout === "stacked" ? "stacked" : "tabbed";
      if (layoutEl.value !== nextLayout) layoutEl.value = nextLayout;
    }

    const tabEl = root.getElementById("ed-tab");
    if (tabEl && active !== tabEl) {
      const nextTab = ["overview", "automations", "storage", "system"].includes(c.default_tab) ? c.default_tab : "overview";
      if (tabEl.value !== nextTab) tabEl.value = nextTab;
    }

    const colorEl = root.getElementById("ed-color-theme");
    const nextColor = COLOR_THEMES[c.color_theme] ? c.color_theme : "auto";
    if (colorEl && active !== colorEl && colorEl.value !== nextColor) {
      colorEl.value = nextColor;
    }
    const swatchEl = root.getElementById("ed-swatch-dot");
    if (swatchEl && swatchEl.style) {
      swatchEl.style.background = (COLOR_THEMES[nextColor] && COLOR_THEMES[nextColor].swatch) || "var(--md-ed-primary)";
    }

    const modeEl = root.getElementById("ed-theme-mode");
    if (modeEl && active !== modeEl) {
      const nextMode = ["auto", "dark", "light"].includes(c.theme_mode) ? c.theme_mode : "auto";
      if (modeEl.value !== nextMode) modeEl.value = nextMode;
    }

    const netStyleEl = root.getElementById("ed-net-style");
    if (netStyleEl && active !== netStyleEl) {
      const nextNetStyle = NETWORK_STYLES[c.network_style] ? c.network_style : "fiber";
      if (netStyleEl.value !== nextNetStyle) netStyleEl.value = nextNetStyle;
    }

    const netSpeedEl = root.getElementById("ed-net-speed");
    if (netSpeedEl && active !== netSpeedEl) {
      const nextNetSpeed = NETWORK_SPEED_MODES[c.network_speed_mode] ? c.network_speed_mode : "realtime";
      if (netSpeedEl.value !== nextNetSpeed) netSpeedEl.value = nextNetSpeed;
    }

    const speedUnitEl = root.getElementById("ed-speed-unit");
    if (speedUnitEl && active !== speedUnitEl) {
      const nextSpeedUnit = SPEED_UNITS[c.speed_unit] ? c.speed_unit : "mbps";
      if (speedUnitEl.value !== nextSpeedUnit) speedUnitEl.value = nextSpeedUnit;
    }

    const maxEl = root.getElementById("ed-max");
    if (maxEl && active !== maxEl) {
      const nextMax = String(Math.max(1, Number(c.max_items || c.max_apps || 12)));
      if (maxEl.value !== nextMax) maxEl.value = nextMax;
    }

    const checkSvg = '<svg width="12" height="12" viewBox="0 0 24 24"><path d="M9.55 17.65 4.9 13l1.4-1.4 3.25 3.25 7.45-7.45 1.4 1.4-8.85 8.85Z" fill="currentColor"/></svg>';
    const hdrList = Array.isArray(c.header_items) ? c.header_items : DEFAULT_HEADER_ITEMS;
    const cpuList = Array.isArray(c.cpu_items) ? c.cpu_items : DEFAULT_CPU_ITEMS;
    const resList = Array.isArray(c.resource_chips) ? c.resource_chips : DEFAULT_RESOURCE_CHIPS;
    const statList = Array.isArray(c.stat_items) ? c.stat_items : DEFAULT_STAT_ITEMS;
    const bayList = Array.isArray(c.bay_items) ? c.bay_items : DEFAULT_BAY_ITEMS;
    const badgeList = Array.isArray(c.section_badges) ? c.section_badges : DEFAULT_SECTION_BADGES;
    this._syncChipGroup(HEADER_CHIP_DEFS, "hdr", hdrList, checkSvg, true);
    this._syncChipGroup(CPU_CHIP_DEFS, "cpu", cpuList, checkSvg, true);
    this._syncChipGroup(RESOURCE_CHIP_DEFS, "res", resList, checkSvg, true);
    this._syncChipGroup(STAT_ITEM_DEFS, "stat", statList, checkSvg, true);
    this._syncChipGroup(BAY_ITEM_DEFS, "bay", bayList, checkSvg, true);
    this._syncChipGroup(SECTION_BADGE_DEFS, "badge", badgeList, checkSvg, false);

    const secOrder = Array.isArray(c.section_order) && c.section_order.length
      ? c.section_order
      : DEFAULT_SECTION_ORDER;
    secOrder.forEach((secKey, idx) => {
      const row = root.getElementById(`sec-row-${secKey}`);
      const ordStr = String(idx);
      if (row) {
        row.classList.toggle("is-first", idx === 0);
        row.classList.toggle("is-last", idx === secOrder.length - 1);
        if (row.style && row.style.order !== ordStr) {
          row.style.order = ordStr;
          if (typeof row.style.setProperty === "function") row.style.setProperty("order", ordStr);
        }
      }
      const upBtn = root.getElementById(`sec-up-${secKey}`);
      const dnBtn = root.getElementById(`sec-down-${secKey}`);
      const upDis = idx === 0;
      const dnDis = idx === secOrder.length - 1;
      if (upBtn && active === upBtn && upDis && dnBtn && !dnDis && typeof dnBtn.focus === "function") {
        dnBtn.focus({ preventScroll: true });
      }
      if (dnBtn && active === dnBtn && dnDis && upBtn && !upDis && typeof upBtn.focus === "function") {
        upBtn.focus({ preventScroll: true });
      }
      if (upBtn && upBtn.disabled !== upDis) upBtn.disabled = upDis;
      if (dnBtn && dnBtn.disabled !== dnDis) dnBtn.disabled = dnDis;
    });

    const allToggleKeys = [
      ..._EDITOR_CHECKS.map(([k]) => k),
      ...OVERVIEW_SECTIONS.map(([, showKey]) => showKey),
    ];
    for (const k of allToggleKeys) {
      const checked = (k === "compact" || k === "show_header_banners") ? Boolean(c[k]) : (c[k] !== false);
      const inp = root.getElementById(`chk-inp-${k}`);
      if (inp && inp.checked !== checked) inp.checked = checked;
      const row = root.getElementById(`chk-row-${k}`);
      if (row) row.classList.toggle("is-checked", checked);
      const thumb = root.getElementById(`chk-thumb-${k}`);
      if (thumb && thumb.innerHTML !== (checked ? checkSvg : "")) {
        thumb.innerHTML = checked ? checkSvg : "";
      }
    }
  }
}

if (typeof customElements !== "undefined") {
  if (!customElements.get(CARD_TAG)) {
    customElements.define(CARD_TAG, HomeAssistantSelfCard);
  }
  if (!customElements.get(EDITOR_TAG)) {
    customElements.define(EDITOR_TAG, HomeAssistantSelfCardEditor);
  }
}

if (typeof window !== "undefined") {
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === CARD_TAG)) {
    window.customCards.push({
      type: CARD_TAG,
      name: "Home Assistant Command Center Card",
      description: "Dashboard pemantauan & kontrol Home Assistant (Material Design 3 Expressive): CPU/RAM/Storage, Traffic Realtime, Otomasi, Integrasi, Recorder DB & Backup.",
      preview: true,
    });
  }
  console.info(
    `%c HA-SELF-CARD %c v${CARD_VERSION} M3 Expressive `,
    "color:#fff;background:#038fc7;font-weight:700;border-radius:6px 0 0 6px;padding:2px 4px",
    "color:#063954;background:#d3f1fd;font-weight:700;border-radius:0 6px 6px 0;padding:2px 6px"
  );
}
})();
