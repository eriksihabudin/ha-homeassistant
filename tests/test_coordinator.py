"""Unit tests for HASelfCoordinator local & remote refreshes, event bus, auto-heal & actions."""
from __future__ import annotations

from pathlib import Path
import tempfile
import unittest

from tests.ha_stubs import install_ha_stubs

install_ha_stubs()

from homeassistant.components import persistent_notification as pn  # noqa: E402
from homeassistant.config_entries import ConfigEntry  # noqa: E402
from homeassistant.const import EVENT_STATE_CHANGED  # noqa: E402
from homeassistant.core import HomeAssistant  # noqa: E402
from homeassistant.exceptions import ConfigEntryAuthFailed  # noqa: E402

from custom_components.ha_self.api import (  # noqa: E402
    HASelfAuthError,
    LocalSystemProbe,
)
from custom_components.ha_self.const import (  # noqa: E402
    CONF_AUTO_HEAL,
    CONF_HOST,
    CONF_MODE,
    CONF_NAME,
    CONF_PORT,
    CONF_TOKEN,
    MODE_LOCAL,
    MODE_REMOTE,
)
from custom_components.ha_self.coordinator import HASelfCoordinator  # noqa: E402


class _FakeRemoteClient:
    def __init__(self, fail_auth: bool = False) -> None:
        self.display_host = "192.168.1.50:8123"
        self.fail_auth = fail_auth
        self.service_calls: list[tuple[str, str, dict[str, object] | None]] = []

    async def fetch_snapshot(self) -> dict[str, object]:
        if self.fail_auth:
            raise HASelfAuthError("expired")
        return {
            "online": True,
            "mode": MODE_REMOTE,
            "system": {
                "location_name": "Remote Office",
                "hostname": self.display_host,
                "installation_type": "Home Assistant Remote",
                "core_version": "2026.12.1",
                "latest_core_version": "2026.12.1",
                "safe_mode": False,
                "healthy": True,
                "supported": True,
                "supervisor_available": False,
                "update_available": False,
            },
            "cpu": {"percent": 15.0},
            "memory": {"used_pct": 30.0},
            "network": {"download_mbps": 1.2, "upload_mbps": 0.4, "interfaces": []},
            "events": {"events_per_min": 0, "events_per_sec": 0.0},
            "storage": {
                "summary": {"used_gb": 20.0, "total_gb": 100.0, "free_gb": 80.0, "used_pct": 20.0, "healthy": True},
                "volumes": [],
                "recorder": {"engine": "SQLite", "db_found": False, "db_size_mb": 0.0, "wal_size_mb": 0.0},
                "logs": {"log_size_mb": 0.0, "warnings": 0, "errors": 0, "issues_total": 0, "recent_errors": []},
                "backups": {"count": 0, "total_size_gb": 0.0, "items": []},
            },
            "entities": {"total": 10, "unavailable": 0, "unknown": 0, "domains": {}, "unavailable_list": []},
            "automations": {"total": 1, "enabled": 1, "disabled": 0, "items": []},
            "integrations": {"total": 0, "loaded": 0, "error": 0, "custom_count": 0, "items": []},
            "updates": {"total": 0, "core_update": False, "os_update": False, "items": []},
            "addons": {"available": False, "total": 0, "running": 0, "upgradable": 0, "items": []},
        }

    async def call_service(self, domain: str, service: str, data: dict[str, object] | None = None) -> None:
        self.service_calls.append((domain, service, data))


class _FakeSupClient:
    is_available = True

    def __init__(self) -> None:
        self.actions: list[tuple[str, ...]] = []

    async def async_fetch_overview(self, *, include_slow: bool = True) -> dict[str, object]:
        return {
            "available": True,
            "core_version": "2026.12.1",
            "latest_core_version": "2026.12.1",
            "core_update": False,
            "hostname": "haos-test",
            "operating_system": "Home Assistant OS 14.2",
            "kernel": "6.12.1",
            "os_version": "14.2",
            "supervisor_version": "2026.11.0",
            "board": "generic-x86-64",
            "healthy": True,
            "supported": True,
            "addons": [
                {"slug": "core_mosquitto", "name": "Mosquitto", "version": "6.4.1", "running": True, "state": "started"}
            ],
            "backups": [{"slug": "b1", "name": "Daily", "size_mb": 200.0, "date": "2026-12-16T01:00:00Z", "type": "full"}],
        }

    async def async_addon_action(self, slug: str, action: str) -> None:
        self.actions.append(("addon", slug, action))

    async def async_create_backup(self, name: str | None = None) -> None:
        self.actions.append(("backup", name or ""))

    async def async_restart_core(self) -> None:
        self.actions.append(("restart_core",))

    async def async_reboot_host(self) -> None:
        self.actions.append(("reboot_host",))


class TestHASelfCoordinator(unittest.IsolatedAsyncioTestCase):
    async def test_local_refresh_event_rate_executor_and_actions(self) -> None:
        pn.notifications.clear()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            proc = root / "proc"
            sysfs = root / "sys"
            cfg = root / "config"
            (proc / "self").mkdir(parents=True)
            (proc / "net").mkdir(parents=True)
            (sysfs / "class" / "thermal" / "thermal_zone0").mkdir(parents=True)
            cfg.mkdir(parents=True)
            (proc / "stat").write_text("cpu  1000 0 200 8800 0 0 0 0\n")
            (proc / "meminfo").write_text("MemTotal: 4194304 kB\nMemAvailable: 2097152 kB\n")
            (proc / "self" / "status").write_text("VmRSS:\t131072 kB\n")
            (proc / "net" / "dev").write_text("Inter-|\n face |bytes\n  eth0: 1000 0 0 0 0 0 0 0 500 0\n")
            (proc / "uptime").write_text("3600.0 100.0\n")
            (sysfs / "class" / "thermal" / "thermal_zone0" / "type").write_text("cpu-thermal\n")
            (sysfs / "class" / "thermal" / "thermal_zone0" / "temp").write_text("44000\n")

            hass = HomeAssistant()
            hass.config.config_dir = str(cfg)
            hass.states.async_set("automation.test_auto", "on", {"friendly_name": "Test Auto", "mode": "single"})
            hass.states.async_set("sensor.broken", "unavailable", {})
            hass.states.async_set("update.core_upd", "on", {"title": "Home Assistant Core", "installed_version": "2026.12.0", "latest_version": "2026.12.1"})

            entry = ConfigEntry(
                entry_id="ha_local",
                data={CONF_MODE: MODE_LOCAL, CONF_NAME: "Home Lab"},
                options={CONF_AUTO_HEAL: True},
            )
            failed_entry = ConfigEntry(entry_id="broken_int", domain="mqtt", title="MQTT", state="setup_retry")
            hass.config_entries.entries.extend([entry, failed_entry])

            # Register mock target services
            for dom, srv in [
                ("automation", "turn_off"),
                ("automation", "trigger"),
                ("automation", "reload"),
                ("recorder", "purge"),
                ("system_log", "clear"),
                ("homeassistant", "check_config"),
            ]:
                hass.services.async_register(dom, srv, lambda call: None)

            async def _noop(call):
                return None

            for dom, srv in [
                ("automation", "turn_off"),
                ("automation", "trigger"),
                ("automation", "reload"),
                ("recorder", "purge"),
                ("system_log", "clear"),
                ("homeassistant", "check_config"),
            ]:
                hass.services.async_register(dom, srv, _noop)

            sup = _FakeSupClient()
            coord = HASelfCoordinator(
                hass,
                entry,
                supervisor_client=sup,  # type: ignore[arg-type]
                local_probe=LocalSystemProbe(proc_root=proc, sys_root=sysfs),
            )

            # Fire state_changed events to verify sliding-window rate counter
            hass.bus.fire(EVENT_STATE_CHANGED, {"entity_id": "sensor.x"})
            hass.bus.fire(EVENT_STATE_CHANGED, {"entity_id": "sensor.y"})

            await coord.async_config_entry_first_refresh()
            self.assertGreaterEqual(hass.executor_calls, 1)
            self.assertEqual(coord.data["system"]["installation_type"], "Home Assistant OS")
            self.assertEqual(coord.data["events"]["events_per_min"], 2)
            self.assertEqual(coord.data["entities"]["unavailable"], 1)
            self.assertEqual(coord.data["automations"]["enabled"], 1)
            self.assertEqual(coord.data["integrations"]["error"], 1)
            self.assertEqual(len(coord.data["storage"]["system_bays"]), 4)
            # Auto-heal reloaded broken_int automatically on first refresh
            self.assertIn("broken_int", hass.config_entries.reloaded)

            await coord.async_toggle_automation("automation.test_auto", False)
            await coord.async_trigger_automation("automation.test_auto")
            await coord.async_reload_domain("automation")
            await coord.async_purge_recorder(keep_days=7, repack=True)
            await coord.async_clear_error_log()
            await coord.async_check_config()
            await coord.async_addon_action("core_mosquitto", "restart")
            await coord.async_create_backup("pre-upgrade")
            await coord.async_restart_core()
            await coord.async_reboot_host()

            self.assertIn(("addon", "core_mosquitto", "restart"), sup.actions)
            self.assertIn(("backup", "pre-upgrade"), sup.actions)
            self.assertIn(("restart_core",), sup.actions)
            self.assertIn(("reboot_host",), sup.actions)

            # Deep probe redacts internal_url / IP literals and posts notification
            probe_snap = await coord.async_deep_probe(hass)
            self.assertEqual(len(pn.notifications), 1)
            self.assertNotIn("192.168.1.50", pn.notifications[0]["message"])
            self.assertIsInstance(probe_snap, dict)

            coord.async_shutdown_listeners()
            self.assertEqual(hass.bus.listeners.get(EVENT_STATE_CHANGED, []), [])

            # Verify in-memory system_log fallback when home-assistant.log on disk is empty
            hass.data["system_log"] = type(
                "_SysLogHandler",
                (),
                {
                    "records": [
                        type("_Rec", (), {"level": "WARNING", "count": 2, "name": "test.warn", "message": ["slow"]})(),
                        {"level": "ERROR", "count": 1, "name": "test.err", "message": ["Auth failed http://192.168.1.50"]},
                    ]
                },
            )()
            coord.invalidate_slow_cache()
            await coord.async_config_entry_first_refresh()
            self.assertEqual(coord.data["storage"]["logs"]["warnings"], 2)
            self.assertEqual(coord.data["storage"]["logs"]["errors"], 1)
            self.assertEqual(coord.data["storage"]["logs"]["issues_total"], 3)
            self.assertNotIn("192.168.1.50", coord.data["storage"]["logs"]["recent_errors"][0])

    async def test_remote_refresh_and_auth_error(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(
            entry_id="ha_remote",
            data={CONF_MODE: MODE_REMOTE, CONF_HOST: "192.168.1.50", CONF_PORT: 8123, CONF_TOKEN: "tok"},
        )
        rem = _FakeRemoteClient(fail_auth=False)
        coord = HASelfCoordinator(hass, entry, remote_client=rem)  # type: ignore[arg-type]
        await coord.async_config_entry_first_refresh()
        self.assertEqual(coord.data["mode"], MODE_REMOTE)
        self.assertEqual(coord.data["cpu"]["percent"], 15.0)

        await coord.async_trigger_automation("automation.remote_one")
        self.assertEqual(rem.service_calls[-1], ("automation", "trigger", {"entity_id": "automation.remote_one"}))

        rem.fail_auth = True
        with self.assertRaises(ConfigEntryAuthFailed):
            await coord._async_update_data()


if __name__ == "__main__":
    unittest.main()
