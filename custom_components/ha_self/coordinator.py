"""DataUpdateCoordinator and pure HA introspection helpers for Home Assistant Self."""
from __future__ import annotations

from collections import deque
from datetime import timedelta
import json
import logging
import os
import re
import time
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_STATE_CHANGED, __version__ as HA_VERSION
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryAuthFailed, HomeAssistantError
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import (
    HASelfAuthError,
    HASelfConnectionError,
    LocalSystemProbe,
    RemoteHAClient,
    SupervisorClient,
    is_corrupted_title,
    redact_sensitive,
    redact_string_secrets,
    sanitize_hardware_model,
)
from .const import (
    AUTO_HEAL_COOLDOWN_SECONDS,
    CONF_AUTO_HEAL,
    CONF_MODE,
    CONF_NAME,
    CONF_SCAN_INTERVAL,
    DEFAULT_AUTO_HEAL,
    DEFAULT_MODEL,
    DEFAULT_NAME,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    MODE_LOCAL,
    MODE_REMOTE,
    SLOW_POLL_CYCLES,
)

_LOGGER = logging.getLogger(__name__)

_DOMAIN_RELOAD_SERVICES: dict[str, tuple[str, str]] = {
    "automation": ("automation", "reload"),
    "script": ("script", "reload"),
    "scene": ("scene", "reload"),
    "template": ("template", "reload"),
    "group": ("group", "reload"),
    "input_boolean": ("input_boolean", "reload"),
    "input_number": ("input_number", "reload"),
    "input_select": ("input_select", "reload"),
    "input_text": ("input_text", "reload"),
    "rest": ("rest", "reload"),
    "command_line": ("command_line", "reload"),
    "core": ("homeassistant", "reload_core_config"),
    "all": ("homeassistant", "reload_all"),
}


def slugify_id(value: str) -> str:
    """Convert an arbitrary identifier into a stable lowercase slug."""
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "_", str(value or "").strip().lower()).strip("_")
    return cleaned or "unknown"


def _build_system_bays(
    summary: dict[str, Any],
    volumes: list[dict[str, Any]],
    recorder: dict[str, Any],
    integrations: dict[str, Any],
    backups: dict[str, Any],
    logs: dict[str, Any],
) -> list[dict[str, Any]]:
    """Build 4 clickable overview bay items matching the M3 Expressive bay inspector."""
    primary_vol = volumes[0] if volumes else {}
    fs_type = str(primary_vol.get("fs_type") or "ext4")
    used_gb = summary.get("used_gb", 0.0)
    total_gb = summary.get("total_gb", 0.0)
    free_gb = summary.get("free_gb", 0.0)
    used_pct = summary.get("used_pct", 0.0)

    db_mb = recorder.get("db_size_mb", 0.0)
    wal_mb = recorder.get("wal_size_mb", 0.0)

    int_loaded = integrations.get("loaded", 0)
    int_total = integrations.get("total", 0)
    int_err = integrations.get("error", 0)

    bkp_count = backups.get("count", 0)
    log_errs = logs.get("errors", 0)
    log_warns = logs.get("warnings", 0)

    return [
        {
            "id": "config_storage",
            "name": "Storage",
            "kind": "STORAGE",
            "metric": f"{used_pct:.0f}%",
            "meta": fs_type,
            "healthy": bool(summary.get("healthy", True)),
            "detail": f"Terpakai {used_gb:.1f} GB dari {total_gb:.1f} GB • Bebas {free_gb:.1f} GB ({fs_type})",
        },
        {
            "id": "recorder_db",
            "name": "Recorder",
            "kind": "SQLITE",
            "metric": f"{db_mb:.0f} MB" if db_mb >= 10 else f"{db_mb:.1f} MB",
            "meta": f"WAL {wal_mb:.1f} MB",
            "healthy": db_mb < 8192.0,
            "detail": f"Database {recorder.get('engine', 'SQLite')} {db_mb:.2f} MB • WAL {wal_mb:.2f} MB",
        },
        {
            "id": "integrations_core",
            "name": "Integrasi",
            "kind": "ENTRIES",
            "metric": f"{int_loaded}/{int_total}",
            "meta": f"{int_err} gagal" if int_err else "Semua OK",
            "healthy": int_err == 0,
            "detail": f"{int_loaded} integrasi aktif dari {int_total} total ({integrations.get('custom_count', 0)} custom)",
        },
        {
            "id": "backups_logs",
            "name": "Backup",
            "kind": "ARCHIVE",
            "metric": f"{bkp_count} File",
            "meta": f"{log_errs} err" if log_errs else f"{log_warns} warn",
            "healthy": log_errs == 0,
            "detail": f"{bkp_count} backup lokal ({backups.get('total_size_gb', 0.0):.2f} GB) • Log: {log_errs} error, {log_warns} warning",
        },
    ]


class HASelfCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Coordinator gathering local or remote Home Assistant runtime & host telemetry."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        *,
        remote_client: RemoteHAClient | None = None,
        supervisor_client: SupervisorClient | None = None,
        local_probe: LocalSystemProbe | None = None,
    ) -> None:
        scan_interval = int(entry.options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL))
        super().__init__(
            hass,
            _LOGGER,
            name=f"{DOMAIN}_{entry.entry_id}",
            update_interval=timedelta(seconds=scan_interval),
        )
        self.entry = entry
        self.mode: str = entry.data.get(CONF_MODE, MODE_LOCAL)
        self.remote_client = remote_client
        self.supervisor_client = supervisor_client
        self.local_probe = local_probe or LocalSystemProbe()

        self._poll_count = 0
        self._slow_cache: dict[str, Any] = {}
        self._event_timestamps: deque[float] = deque()
        self._unsub_bus: Any = None
        self._auto_heal_enabled: bool = bool(entry.options.get(CONF_AUTO_HEAL, DEFAULT_AUTO_HEAL))
        self._last_auto_heal_ts: float = 0.0

        if self.mode == MODE_LOCAL and hasattr(hass, "bus") and hasattr(hass.bus, "async_listen"):
            self._unsub_bus = hass.bus.async_listen(EVENT_STATE_CHANGED, self._on_state_changed)

    @callback
    def _on_state_changed(self, _event: Event) -> None:
        now = time.monotonic()
        self._event_timestamps.append(now)
        cutoff = now - 60.0
        while self._event_timestamps and self._event_timestamps[0] < cutoff:
            self._event_timestamps.popleft()

    def _compute_event_rate(self) -> dict[str, Any]:
        now = time.monotonic()
        cutoff = now - 60.0
        while self._event_timestamps and self._event_timestamps[0] < cutoff:
            self._event_timestamps.popleft()
        per_min = len(self._event_timestamps)
        return {
            "events_per_min": per_min,
            "events_per_sec": round(per_min / 60.0, 2),
        }

    def async_shutdown_listeners(self) -> None:
        """Unsubscribe from HA event bus listeners on unload."""
        if callable(self._unsub_bus):
            try:
                self._unsub_bus()
            except Exception:  # pragma: no cover - defensive
                pass
            self._unsub_bus = None

    def invalidate_slow_cache(self) -> None:
        """Force the next update cycle to re-scan logs, backups, DB, and add-ons."""
        self._poll_count = 0
        self._slow_cache.clear()

    async def _run_executor(self, func: Any, *args: Any) -> Any:
        if hasattr(self.hass, "async_add_executor_job"):
            return await self.hass.async_add_executor_job(func, *args)
        return func(*args)

    def _extract_in_memory_system_log(self) -> dict[str, Any]:
        """Inspect HA's in-memory system_log buffer when home-assistant.log on disk is empty."""
        warnings = 0
        errors = 0
        recent_errors: list[str] = []
        hass_data = getattr(self.hass, "data", None)
        if not isinstance(hass_data, dict):
            return {"warnings": 0, "errors": 0, "recent_errors": []}

        handler = hass_data.get("system_log")
        if handler is None:
            for k, v in hass_data.items():
                if (
                    k == "system_log"
                    or getattr(k, "name", None) == "system_log"
                    or getattr(k, "value", None) == "system_log"
                    or "system_log" in str(k)
                ) and hasattr(v, "records"):
                    handler = v
                    break

        records_obj = getattr(handler, "records", None) if handler is not None else None
        if records_obj is None:
            return {"warnings": 0, "errors": 0, "recent_errors": []}

        try:
            if callable(getattr(records_obj, "to_list", None)):
                raw_items = list(records_obj.to_list())
            elif isinstance(records_obj, dict):
                raw_items = list(records_obj.values())
            else:
                raw_items = list(records_obj)
        except Exception:  # pragma: no cover - defensive
            return {"warnings": 0, "errors": 0, "recent_errors": []}

        for item in raw_items:
            if isinstance(item, dict):
                lvl = str(item.get("level", "")).upper()
                cnt = max(1, int(item.get("count", 1) or 1))
                msg = item.get("message", "")
                name = str(item.get("name", "") or "")
            else:
                lvl = str(getattr(item, "level", "")).upper()
                cnt = max(1, int(getattr(item, "count", 1) or 1))
                msg = getattr(item, "message", "")
                name = str(getattr(item, "name", "") or "")

            if isinstance(msg, (list, tuple, deque)):
                msg_str = str(msg[0]) if msg else ""
            else:
                msg_str = str(msg or "")

            if lvl in ("WARNING", "WARN", "30"):
                warnings += cnt
            elif lvl in ("ERROR", "CRITICAL", "FATAL", "40", "50"):
                errors += cnt
                snippet = f"[{name}] {msg_str}".strip() if name else msg_str.strip()
                if snippet:
                    recent_errors.append(redact_string_secrets(snippet[:220], redact_ips=True))

        return {
            "warnings": warnings,
            "errors": errors,
            "recent_errors": recent_errors[-5:],
        }

    def _introspect_local_hass(self) -> dict[str, Any]:
        """Collect in-memory entities, automations, integrations, devices, and updates."""
        all_states: list[Any] = []
        if hasattr(self.hass, "states") and hasattr(self.hass.states, "async_all"):
            all_states = list(self.hass.states.async_all())

        domains: dict[str, int] = {}
        unavailable_list: list[str] = []
        unknown_count = 0
        automations: list[dict[str, Any]] = []
        updates: list[dict[str, Any]] = []
        scripts_total = 0
        scenes_total = 0

        for st in all_states:
            eid = str(getattr(st, "entity_id", "") or "")
            val = str(getattr(st, "state", "") or "")
            attrs = dict(getattr(st, "attributes", None) or {})
            dom = eid.split(".", 1)[0] if "." in eid else "unknown"
            domains[dom] = domains.get(dom, 0) + 1

            if val == "unavailable":
                unavailable_list.append(eid)
            elif val == "unknown":
                unknown_count += 1

            if dom == "automation":
                automations.append(
                    {
                        "entity_id": eid,
                        "name": str(attrs.get("friendly_name") or eid),
                        "enabled": val == "on",
                        "state": val,
                        "last_triggered": str(attrs.get("last_triggered") or "") or None,
                        "mode": str(attrs.get("mode") or "single"),
                    }
                )
            elif dom == "script":
                scripts_total += 1
            elif dom == "scene":
                scenes_total += 1
            elif dom == "update" and val == "on":
                updates.append(
                    {
                        "entity_id": eid,
                        "title": str(attrs.get("title") or attrs.get("friendly_name") or eid),
                        "installed": str(attrs.get("installed_version") or ""),
                        "latest": str(attrs.get("latest_version") or ""),
                    }
                )

        # Config entries / integrations
        custom_domains: set[str] = set()
        cc_data = self.hass.data.get("custom_components") if hasattr(self.hass, "data") else None
        if isinstance(cc_data, dict):
            custom_domains = {str(k) for k in cc_data.keys()}

        entries: list[Any] = []
        if hasattr(self.hass, "config_entries") and hasattr(self.hass.config_entries, "async_entries"):
            try:
                entries = list(self.hass.config_entries.async_entries())
            except TypeError:
                entries = []

        int_items: list[dict[str, Any]] = []
        loaded_count = 0
        error_count = 0
        custom_count = 0
        failed_entry_ids: list[str] = []

        for e in entries:
            e_dom = str(getattr(e, "domain", "unknown"))
            raw_state = getattr(e, "state", "loaded")
            state_str = str(getattr(raw_state, "value", raw_state)).lower()
            if "." in state_str:
                state_str = state_str.rsplit(".", 1)[-1]
            is_loaded = state_str == "loaded"
            is_err = state_str in ("setup_error", "setup_retry", "failed_unload", "migration_error")
            if is_loaded:
                loaded_count += 1
            if is_err:
                error_count += 1
                eid_str = str(getattr(e, "entry_id", "") or "")
                if eid_str and eid_str != self.entry.entry_id:
                    failed_entry_ids.append(eid_str)
            is_custom = e_dom in custom_domains
            if is_custom:
                custom_count += 1
            int_items.append(
                {
                    "entry_id": str(getattr(e, "entry_id", "")),
                    "domain": e_dom,
                    "title": str(getattr(e, "title", e_dom)),
                    "state": state_str,
                    "is_custom": is_custom,
                }
            )

        devices_total = 0
        areas_total = 0
        try:
            from homeassistant.helpers import device_registry as dr

            dev_reg = dr.async_get(self.hass)
            devices_total = len(getattr(dev_reg, "devices", {}) or {})
        except Exception:
            pass
        try:
            from homeassistant.helpers import area_registry as ar

            area_reg = ar.async_get(self.hass)
            areas_total = len(getattr(area_reg, "areas", {}) or {})
        except Exception:
            pass

        return {
            "entities": {
                "total": len(all_states),
                "unavailable": len(unavailable_list),
                "unknown": unknown_count,
                "devices_total": devices_total,
                "areas_total": areas_total,
                "domains": domains,
                "unavailable_list": unavailable_list[:20],
            },
            "automations": {
                "total": len(automations),
                "enabled": sum(1 for a in automations if a["enabled"]),
                "disabled": sum(1 for a in automations if not a["enabled"]),
                "scripts_total": scripts_total,
                "scenes_total": scenes_total,
                "items": automations[:60],
            },
            "integrations": {
                "total": len(int_items),
                "loaded": loaded_count,
                "error": error_count,
                "custom_count": custom_count,
                "items": int_items[:80],
                "_failed_entry_ids": failed_entry_ids,
            },
            "updates": {
                "total": len(updates),
                "core_update": any("core" in u["entity_id"] for u in updates),
                "os_update": any("operating_system" in u["entity_id"] for u in updates),
                "items": updates[:20],
            },
        }

    async def _async_maybe_auto_heal(self, failed_entry_ids: list[str]) -> None:
        if not self._auto_heal_enabled or not failed_entry_ids:
            return
        now = time.monotonic()
        if (now - self._last_auto_heal_ts) < AUTO_HEAL_COOLDOWN_SECONDS:
            return
        self._last_auto_heal_ts = now
        for eid in failed_entry_ids[:3]:
            try:
                _LOGGER.info("Auto-heal reloading failed config entry %s", eid)
                await self.hass.config_entries.async_reload(eid)
            except Exception as err:  # pragma: no cover - defensive
                _LOGGER.debug("Auto-heal reload failed for %s: %s", eid, err)

    async def _async_update_data(self) -> dict[str, Any]:
        """Fetch latest telemetry from local host/HA or remote HA REST API."""
        include_slow = (self._poll_count % SLOW_POLL_CYCLES == 0) or not self._slow_cache
        self._poll_count += 1

        if self.mode == MODE_REMOTE:
            if not self.remote_client:
                raise UpdateFailed("Remote HA client is not configured")
            try:
                snapshot = await self.remote_client.fetch_snapshot()
            except HASelfAuthError as err:
                raise ConfigEntryAuthFailed(str(err)) from err
            except HASelfConnectionError as err:
                raise UpdateFailed(str(err)) from err

            st = snapshot.get("storage", {})
            st["system_bays"] = _build_system_bays(
                st.get("summary", {}),
                st.get("volumes", []),
                st.get("recorder", {}),
                snapshot.get("integrations", {}),
                st.get("backups", {}),
                st.get("logs", {}),
            )
            snapshot["auto_heal_enabled"] = self._auto_heal_enabled
            return snapshot

        # Local Mode
        cfg = getattr(self.hass, "config", None)
        config_dir = str(getattr(cfg, "config_dir", "/config") or "/config")
        location_name = str(getattr(cfg, "location_name", None) or self.entry.data.get(CONF_NAME) or DEFAULT_NAME)
        timezone = str(getattr(cfg, "time_zone", "UTC") or "UTC")
        safe_mode = bool(getattr(cfg, "safe_mode", False))
        recovery_mode = bool(getattr(cfg, "recovery_mode", False))
        internal_url = getattr(cfg, "internal_url", None)

        local_sys = await self._run_executor(
            lambda: self.local_probe.collect_sync(config_dir, include_slow=include_slow)
        )

        sup_data: dict[str, Any] = {"available": False}
        if self.supervisor_client and self.supervisor_client.is_available:
            sup_data = await self.supervisor_client.async_fetch_overview(include_slow=include_slow)
            if include_slow:
                self._slow_cache["supervisor"] = sup_data
        elif not include_slow and "supervisor" in self._slow_cache:
            sup_data = self._slow_cache["supervisor"]

        if include_slow:
            self._slow_cache["recorder"] = local_sys.get("recorder", {})
            self._slow_cache["logs"] = local_sys.get("logs", {})
            self._slow_cache["backups"] = local_sys.get("backups", {})

        recorder = local_sys.get("recorder") or self._slow_cache.get("recorder", {})
        logs = dict(local_sys.get("logs") or self._slow_cache.get("logs", {}))
        logs.setdefault("log_size_mb", 0.0)
        mem_logs = self._extract_in_memory_system_log()
        if mem_logs["warnings"] > 0 or mem_logs["errors"] > 0:
            merged_w = max(int(logs.get("warnings", 0)), int(mem_logs["warnings"]))
            merged_e = max(int(logs.get("errors", 0)), int(mem_logs["errors"]))
            merged_recent = list(logs.get("recent_errors") or []) or list(mem_logs["recent_errors"])
            logs["warnings"] = merged_w
            logs["errors"] = merged_e
            logs["issues_total"] = merged_w + merged_e
            logs["recent_errors"] = merged_recent[-5:]
        backups = dict(local_sys.get("backups") or self._slow_cache.get("backups", {}))

        if sup_data.get("available") and sup_data.get("backups"):
            sup_bkps = sup_data["backups"]
            backups = {
                "count": len(sup_bkps),
                "total_size_gb": round(sum(b.get("size_mb", 0.0) for b in sup_bkps) / 1024.0, 2),
                "latest_name": sup_bkps[0].get("name") if sup_bkps else None,
                "latest_date": sup_bkps[0].get("date") if sup_bkps else None,
                "items": sup_bkps[:10],
            }

        ha_intro = self._introspect_local_hass()
        failed_entry_ids = ha_intro["integrations"].pop("_failed_entry_ids", [])
        await self._async_maybe_auto_heal(failed_entry_ids)

        sup_avail = bool(sup_data.get("available"))
        os_str = str(sup_data.get("operating_system") or "")
        if sup_avail:
            install_type = (
                "Home Assistant OS"
                if ("home assistant os" in os_str.lower() or sup_data.get("os_version"))
                else "Home Assistant Supervised"
            )
        elif local_sys.get("in_container") or os.environ.get("HASSIO"):
            install_type = "Home Assistant Container"
        else:
            install_type = "Home Assistant Core"

        core_ver = str(sup_data.get("core_version") or HA_VERSION or "Unknown")
        latest_core = str(sup_data.get("latest_core_version") or core_ver)
        core_update_flag = bool(sup_data.get("core_update")) or bool(ha_intro["updates"]["core_update"])
        os_update_flag = bool(sup_data.get("os_update")) or bool(ha_intro["updates"]["os_update"])
        any_update = core_update_flag or os_update_flag or ha_intro["updates"]["total"] > 0

        addons_items = list(sup_data.get("addons") or [])
        addons_payload = {
            "available": sup_avail and len(addons_items) > 0,
            "total": len(addons_items),
            "running": sum(1 for a in addons_items if a.get("running")),
            "upgradable": sum(1 for a in addons_items if a.get("update_available")),
            "items": addons_items,
        }

        storage_summary = local_sys.get("storage_summary", {})
        volumes = local_sys.get("volumes", [])
        system_bays = _build_system_bays(
            storage_summary,
            volumes,
            recorder,
            ha_intro["integrations"],
            backups,
            logs,
        )

        model = (
            sanitize_hardware_model(sup_data.get("board"))
            or sanitize_hardware_model(sup_data.get("chassis"))
            or install_type
            or DEFAULT_MODEL
        )
        hostname = sanitize_hardware_model(sup_data.get("hostname")) or local_sys.get("hostname") or "homeassistant"
        kernel = str(sup_data.get("kernel") or local_sys.get("kernel_version") or "")
        healthy = bool(sup_data.get("healthy", True)) and not safe_mode
        supported = bool(sup_data.get("supported", True))

        return {
            "online": True,
            "mode": MODE_LOCAL,
            "system": {
                "location_name": location_name,
                "hostname": hostname,
                "installation_type": install_type,
                "model": model,
                "arch": local_sys.get("arch"),
                "core_version": core_ver,
                "latest_core_version": latest_core,
                "os_version": sup_data.get("os_version"),
                "supervisor_version": sup_data.get("supervisor_version"),
                "python_version": local_sys.get("python_version"),
                "kernel_version": kernel or None,
                "timezone": timezone,
                "safe_mode": safe_mode,
                "recovery_mode": recovery_mode,
                "supervisor_available": sup_avail,
                "healthy": healthy,
                "supported": supported,
                "unsupported_reasons": list(sup_data.get("unsupported_reasons") or []),
                "unhealthy_reasons": list(sup_data.get("unhealthy_reasons") or []),
                "uptime_sec": local_sys.get("core_uptime_sec"),
                "host_uptime_sec": local_sys.get("host_uptime_sec"),
                "update_available": any_update,
                "base_url": str(internal_url) if internal_url else None,
            },
            "cpu": local_sys.get("cpu", {}),
            "memory": local_sys.get("memory", {}),
            "network": local_sys.get("network", {}),
            "events": self._compute_event_rate(),
            "storage": {
                "summary": storage_summary,
                "volumes": volumes,
                "recorder": recorder,
                "logs": logs,
                "backups": backups,
                "system_bays": system_bays,
            },
            "entities": ha_intro["entities"],
            "automations": ha_intro["automations"],
            "integrations": ha_intro["integrations"],
            "updates": {
                **ha_intro["updates"],
                "core_update": core_update_flag,
                "os_update": os_update_flag,
            },
            "addons": addons_payload,
            "auto_heal_enabled": self._auto_heal_enabled,
        }

    async def _async_call_target_service(
        self, domain: str, service: str, data: dict[str, Any] | None = None
    ) -> None:
        if self.mode == MODE_REMOTE:
            if not self.remote_client:
                raise HomeAssistantError("Remote client not configured")
            await self.remote_client.call_service(domain, service, data)
            return

        if not self.hass.services.has_service(domain, service):
            raise HomeAssistantError(f"Service {domain}.{service} is not available")
        await self.hass.services.async_call(domain, service, data or {})

    async def async_toggle_automation(self, entity_id: str, enable: bool | None = None) -> None:
        """Enable, disable, or toggle an automation."""
        if enable is None:
            service = "toggle"
        else:
            service = "turn_on" if enable else "turn_off"
        await self._async_call_target_service("automation", service, {"entity_id": entity_id})
        await self.async_request_refresh()

    async def async_trigger_automation(self, entity_id: str) -> None:
        """Trigger an automation immediately."""
        await self._async_call_target_service("automation", "trigger", {"entity_id": entity_id})

    async def async_reload_integration(self, entry_id: str) -> None:
        """Reload a specific config entry."""
        if self.mode == MODE_REMOTE:
            await self._async_call_target_service(
                "homeassistant", "reload_config_entry", {"entry_id": entry_id}
            )
        else:
            await self.hass.config_entries.async_reload(entry_id)
        await self.async_request_refresh()

    async def async_reload_failed_integrations(self) -> int:
        """Reload all currently failed config entries."""
        items = (self.data or {}).get("integrations", {}).get("items", [])
        failed = [
            item["entry_id"]
            for item in items
            if item.get("state") in ("setup_error", "setup_retry", "failed_unload", "migration_error")
            and item.get("entry_id")
            and item.get("entry_id") != self.entry.entry_id
        ]
        for eid in failed:
            await self.hass.config_entries.async_reload(eid)
        await self.async_request_refresh()
        return len(failed)

    async def async_reload_domain(self, target: str) -> None:
        """Reload a standard Home Assistant YAML domain (`automation`, `script`, `scene`, `all`, etc.)."""
        dom_key = str(target or "").strip().lower()
        pair = _DOMAIN_RELOAD_SERVICES.get(dom_key)
        if not pair:
            raise HomeAssistantError(f"Unsupported reload target: {target}")
        await self._async_call_target_service(pair[0], pair[1])
        await self.async_request_refresh()

    async def async_addon_action(self, slug: str, action: str) -> None:
        """Perform Supervisor add-on lifecycle action (`start`, `stop`, `restart`, `update`)."""
        if not self.supervisor_client or not self.supervisor_client.is_available:
            raise HomeAssistantError("Supervisor API is not available on this installation")
        await self.supervisor_client.async_addon_action(slug, action)
        self.invalidate_slow_cache()
        await self.async_request_refresh()

    async def async_create_backup(self, name: str | None = None) -> None:
        """Create a Home Assistant backup via Supervisor or HA backup integration."""
        if self.mode == MODE_LOCAL and self.supervisor_client and self.supervisor_client.is_available:
            await self.supervisor_client.async_create_backup(name=name)
        elif self.hass.services.has_service("backup", "create") or self.mode == MODE_REMOTE:
            await self._async_call_target_service("backup", "create", {"name": name} if name else {})
        else:
            raise HomeAssistantError("Backup integration or Supervisor is not available")
        self.invalidate_slow_cache()
        await self.async_request_refresh()

    async def async_purge_recorder(self, keep_days: int | None = None, repack: bool = True) -> None:
        """Invoke `recorder.purge` to trim and repack SQLite history."""
        payload: dict[str, Any] = {"repack": bool(repack)}
        if keep_days is not None:
            payload["keep_days"] = int(keep_days)
        await self._async_call_target_service("recorder", "purge", payload)
        self.invalidate_slow_cache()
        await self.async_request_refresh()

    async def async_clear_error_log(self) -> None:
        """Invoke `system_log.clear` to clear in-memory system log entries."""
        await self._async_call_target_service("system_log", "clear")
        self.invalidate_slow_cache()
        await self.async_request_refresh()

    async def async_check_config(self) -> None:
        """Invoke `homeassistant.check_config`."""
        await self._async_call_target_service("homeassistant", "check_config")

    async def async_restart_core(self) -> None:
        """Restart Home Assistant Core."""
        if self.mode == MODE_LOCAL and self.supervisor_client and self.supervisor_client.is_available:
            await self.supervisor_client.async_restart_core()
            return
        await self._async_call_target_service("homeassistant", "restart")

    async def async_reboot_host(self) -> None:
        """Reboot the OS host via Supervisor."""
        if not self.supervisor_client or not self.supervisor_client.is_available:
            raise HomeAssistantError("Host reboot requires Home Assistant Supervisor")
        await self.supervisor_client.async_reboot_host()

    async def async_set_auto_heal(self, enabled: bool) -> None:
        """Enable or disable automatic reload of failed integrations."""
        self._auto_heal_enabled = bool(enabled)
        new_opts = {**dict(self.entry.options), CONF_AUTO_HEAL: self._auto_heal_enabled}
        self.hass.config_entries.async_update_entry(self.entry, options=new_opts)
        if self.data is not None:
            self.data = {**self.data, "auto_heal_enabled": self._auto_heal_enabled}
        self.async_set_updated_data(self.data or {})

    async def async_deep_probe(self, hass: HomeAssistant) -> dict[str, Any]:
        """Run a redacted health & telemetry diagnostic probe and post a persistent notification."""
        self.invalidate_slow_cache()
        await self.async_request_refresh()
        snapshot = redact_sensitive(self.data or {}, redact_ips=True)
        sys_info = snapshot.get("system", {})
        storage = snapshot.get("storage", {})
        entities = snapshot.get("entities", {})
        integrations = snapshot.get("integrations", {})

        summary_lines = [
            f"Mode: {snapshot.get('mode', self.mode)}",
            f"Installation: {sys_info.get('installation_type', 'Home Assistant')}",
            f"Core Version: {sys_info.get('core_version', 'Unknown')} (Python {sys_info.get('python_version', '-')})",
            f"Supervisor: {'Available' if sys_info.get('supervisor_available') else 'Not Present'}",
            f"Entities: {entities.get('total', 0)} total, {entities.get('unavailable', 0)} unavailable, {entities.get('unknown', 0)} unknown",
            f"Integrations: {integrations.get('loaded', 0)}/{integrations.get('total', 0)} loaded ({integrations.get('error', 0)} error)",
            f"Recorder DB: {storage.get('recorder', {}).get('db_size_mb', 0)} MB (WAL {storage.get('recorder', {}).get('wal_size_mb', 0)} MB)",
            f"Logs: {storage.get('logs', {}).get('errors', 0)} errors, {storage.get('logs', {}).get('warnings', 0)} warnings",
            "",
            "```json",
            json.dumps(
                {
                    "system": sys_info,
                    "cpu": snapshot.get("cpu"),
                    "memory": snapshot.get("memory"),
                    "network": snapshot.get("network"),
                    "events": snapshot.get("events"),
                    "storage": {
                        "summary": storage.get("summary"),
                        "recorder": storage.get("recorder"),
                        "logs": storage.get("logs"),
                        "backups_count": storage.get("backups", {}).get("count"),
                    },
                    "entities": {
                        "total": entities.get("total"),
                        "unavailable": entities.get("unavailable"),
                        "unknown": entities.get("unknown"),
                    },
                },
                indent=2,
                ensure_ascii=False,
            ),
            "```",
        ]
        report = "\n".join(summary_lines)
        persistent_notification.async_create(
            hass,
            report,
            title="Home Assistant Self: Deep Health Probe",
            notification_id=f"{DOMAIN}_deep_probe_{self.entry.entry_id}",
        )
        return snapshot
