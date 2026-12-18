"""Unit tests for Home Assistant Self entities, config flow, services & diagnostics."""
from __future__ import annotations

import unittest

from tests.ha_stubs import install_ha_stubs

install_ha_stubs()

from homeassistant.components.sensor import SensorStateClass  # noqa: E402
from homeassistant.config_entries import ConfigEntry  # noqa: E402
from homeassistant.core import HomeAssistant  # noqa: E402

from custom_components.ha_self import (  # noqa: E402
    async_setup_entry,
    async_unload_entry,
)
from custom_components.ha_self.binary_sensor import (  # noqa: E402
    async_setup_entry as async_setup_binary_sensors,
)
from custom_components.ha_self.button import (  # noqa: E402
    async_setup_entry as async_setup_buttons,
)
from custom_components.ha_self.config_flow import HASelfConfigFlow  # noqa: E402
from custom_components.ha_self.const import (  # noqa: E402
    CONF_ENABLE_AUTOMATION_SWITCHES,
    CONF_HOST,
    CONF_MODE,
    CONF_NAME,
    CONF_PORT,
    CONF_TOKEN,
    DOMAIN,
    MODE_LOCAL,
    MODE_REMOTE,
    SERVICE_DEEP_PROBE,
    SERVICE_TOGGLE_AUTOMATION,
)
from custom_components.ha_self.diagnostics import async_get_config_entry_diagnostics  # noqa: E402
from custom_components.ha_self.entity import build_ha_self_device_info  # noqa: E402
from custom_components.ha_self.sensor import async_setup_entry as async_setup_sensors  # noqa: E402
from custom_components.ha_self.switch import async_setup_entry as async_setup_switches  # noqa: E402


def _sample_data(*, with_temp: bool = True, with_sup: bool = True) -> dict[str, object]:
    return {
        "online": True,
        "mode": MODE_LOCAL,
        "system": {
            "location_name": "Rumah Pintar",
            "hostname": "homeassistant",
            "installation_type": "Home Assistant OS" if with_sup else "Home Assistant Container",
            "model": "Home Assistant OS",
            "arch": "x86_64",
            "core_version": "2026.12.1",
            "latest_core_version": "2026.12.2",
            "os_version": "14.2" if with_sup else None,
            "supervisor_version": "2026.11.0" if with_sup else None,
            "python_version": "3.13.2",
            "kernel_version": "6.12.1",
            "timezone": "Asia/Jakarta",
            "safe_mode": False,
            "recovery_mode": False,
            "supervisor_available": with_sup,
            "healthy": True,
            "supported": True,
            "unsupported_reasons": [],
            "unhealthy_reasons": [],
            "uptime_sec": 3600,
            "host_uptime_sec": 7200,
            "update_available": True,
            "base_url": "http://192.168.1.50:8123",
        },
        "cpu": {
            "percent": 21.5,
            "cores": 4,
            "load_1m": 0.42,
            "load_5m": 0.35,
            "load_15m": 0.30,
            "model": "Intel N100",
            "temperature": 45.0 if with_temp else None,
        },
        "memory": {
            "used_pct": 42.0,
            "used_gb": 3.36,
            "total_gb": 8.0,
            "available_gb": 4.64,
            "core_rss_mb": 310.5,
            "swap_used_pct": 1.0,
        },
        "network": {
            "download_mbps": 12.4,
            "upload_mbps": 3.2,
            "rx_bytes_per_sec": 1550000.0,
            "tx_bytes_per_sec": 400000.0,
            "interfaces": [{"name": "eth0"}],
        },
        "events": {"events_per_min": 96, "events_per_sec": 1.6},
        "storage": {
            "summary": {"used_gb": 32.0, "total_gb": 128.0, "free_gb": 96.0, "used_pct": 25.0, "healthy": True},
            "volumes": [
                {"id": "config", "name": "Config", "mount_point": "/config", "fs_type": "ext4", "used_gb": 32.0, "total_gb": 128.0, "free_gb": 96.0, "used_pct": 25.0, "healthy": True}
            ],
            "recorder": {"engine": "SQLite", "db_found": True, "db_size_mb": 128.4, "wal_size_mb": 4.2},
            "logs": {"log_size_mb": 0.8, "warnings": 2, "errors": 1, "issues_total": 3, "recent_errors": ["err1"]},
            "backups": {"count": 2, "total_size_gb": 1.5, "latest_name": "Daily", "latest_date": "2026-12-16T00:00:00Z", "items": []},
            "system_bays": [{"id": "config_storage", "name": "Storage", "metric": "25%", "healthy": True}],
        },
        "entities": {"total": 200, "unavailable": 1, "unknown": 2, "devices_total": 30, "areas_total": 6, "domains": {"sensor": 100}, "unavailable_list": ["sensor.bad"]},
        "automations": {
            "total": 2,
            "enabled": 1,
            "disabled": 1,
            "scripts_total": 3,
            "scenes_total": 2,
            "items": [{"entity_id": "automation.porch", "name": "Porch", "enabled": True, "state": "on"}],
        },
        "integrations": {"total": 10, "loaded": 9, "error": 1, "custom_count": 2, "items": [{"entry_id": "x1", "domain": "mqtt", "title": "MQTT", "state": "setup_error"}]},
        "updates": {"total": 1, "core_update": True, "os_update": False, "items": [{"entity_id": "update.core", "title": "Core", "installed": "2026.12.1", "latest": "2026.12.2"}]},
        "addons": {
            "available": with_sup,
            "total": 1 if with_sup else 0,
            "running": 1 if with_sup else 0,
            "upgradable": 0,
            "items": [{"slug": "core_mosquitto", "name": "Mosquitto", "version": "6.4.1", "running": True, "state": "started"}] if with_sup else [],
        },
        "auto_heal_enabled": False,
    }


class _FakeCoordinator:
    def __init__(self, data: dict[str, object]) -> None:
        self.data = data
        self.mode = MODE_LOCAL
        self._listeners: list[object] = []
        self.actions: list[tuple[object, ...]] = []

    def async_add_listener(self, fn: object) -> object:
        self._listeners.append(fn)
        return lambda: None

    def invalidate_slow_cache(self) -> None:
        self.actions.append(("invalidate",))

    async def async_request_refresh(self) -> None:
        self.actions.append(("refresh",))

    async def async_set_auto_heal(self, enabled: bool) -> None:
        self.actions.append(("auto_heal", enabled))

    async def async_addon_action(self, slug: str, action: str) -> None:
        self.actions.append(("addon", slug, action))

    async def async_toggle_automation(self, entity_id: str, enable: bool) -> None:
        self.actions.append(("auto", entity_id, enable))

    async def async_restart_core(self) -> None:
        self.actions.append(("restart_core",))

    async def async_reboot_host(self) -> None:
        self.actions.append(("reboot_host",))


class TestEntitiesConfigFlowAndDiagnostics(unittest.IsolatedAsyncioTestCase):
    async def test_platforms_and_conditional_entities(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(
            entry_id="ha_e1",
            data={CONF_MODE: MODE_LOCAL, CONF_NAME: "Rumah Pintar"},
            options={CONF_ENABLE_AUTOMATION_SWITCHES: True},
        )
        coord = _FakeCoordinator(_sample_data(with_temp=False, with_sup=False))
        entry.runtime_data = coord

        sensors = []
        await async_setup_sensors(hass, entry, sensors.extend)
        names_no_opt = {e.name if hasattr(e, "name") else e._attr_name for e in sensors}
        self.assertIn("CPU: Usage", names_no_opt)
        self.assertIn("Database: Recorder Size", names_no_opt)
        self.assertIn("Events: Bus Rate", names_no_opt)
        self.assertIn("Volume: Config", names_no_opt)
        self.assertNotIn("CPU: Temperature", names_no_opt)
        self.assertNotIn("Add-ons: Running", names_no_opt)

        sensor_map = {e._attr_name: e for e in sensors if hasattr(e, "_attr_name")}
        for net_name, expected_val in (("Network: Download", 12.4), ("Network: Upload", 3.2)):
            ent = sensor_map[net_name]
            self.assertEqual(ent._attr_native_unit_of_measurement, "Mb/s")
            self.assertIsNone(getattr(ent, "_attr_device_class", None))
            self.assertEqual(ent._attr_state_class, SensorStateClass.MEASUREMENT)
            self.assertEqual(ent._attr_suggested_display_precision, 2)
            self.assertEqual(ent.native_value, expected_val)

        # Now provide temp & Supervisor add-on and trigger listener
        coord.data = _sample_data(with_temp=True, with_sup=True)
        for fn in coord._listeners:
            fn()  # type: ignore[operator]
        names_with_opt = {e.name if hasattr(e, "name") else e._attr_name for e in sensors}
        self.assertIn("CPU: Temperature", names_with_opt)
        self.assertIn("Add-ons: Running", names_with_opt)

        bsensors = []
        await async_setup_binary_sensors(hass, entry, bsensors.extend)
        bs_map = {e._attr_name: e for e in bsensors}
        self.assertTrue(bs_map["System: Running"].is_on)
        self.assertTrue(bs_map["Integrations: Problem"].is_on)
        self.assertTrue(bs_map["System: Update Available"].is_on)
        self.assertFalse(bs_map["System: Safe Mode"].is_on)

        switches = []
        await async_setup_switches(hass, entry, switches.extend)
        sw_names = {e.name if hasattr(e, "name") else e._attr_name for e in switches}
        self.assertIn("System: Auto-Heal Integrations", sw_names)
        self.assertIn("Add-on: Mosquitto", sw_names)
        self.assertIn("Automation: Porch", sw_names)

        buttons = []
        await async_setup_buttons(hass, entry, buttons.extend)
        btn_names = {e._attr_name for e in buttons}
        self.assertIn("System: Restart Home Assistant", btn_names)
        self.assertIn("System: Reboot Host", btn_names)
        self.assertIn("Maintenance: Create Backup", btn_names)

        # Verify universal integration & ha_self_entry_id metadata for entity discovery
        self.assertEqual(sensors[0].extra_state_attributes["integration"], DOMAIN)
        self.assertEqual(sensors[0].extra_state_attributes["ha_self_entry_id"], "ha_e1")
        self.assertEqual(bsensors[0].extra_state_attributes["integration"], DOMAIN)
        self.assertEqual(switches[0].extra_state_attributes["integration"], DOMAIN)
        self.assertEqual(buttons[0].extra_state_attributes["integration"], DOMAIN)
        self.assertEqual(buttons[0].extra_state_attributes["entity_role"], "refresh")

    async def test_config_flow_and_diagnostics_redaction(self) -> None:
        hass = HomeAssistant()
        flow = HASelfConfigFlow()
        flow.hass = hass

        form = await flow.async_step_user()
        self.assertEqual(form["type"], "form")

        local_res = await flow.async_step_user({CONF_MODE: MODE_LOCAL, CONF_NAME: "Studio HA"})
        self.assertEqual(local_res["type"], "create_entry")
        self.assertEqual(local_res["title"], "Studio HA (Local)")

        opt_flow = HASelfConfigFlow.async_get_options_flow(ConfigEntry())
        opt_flow.config_entry = ConfigEntry()
        opt_res = await opt_flow.async_step_init({"scan_interval": 20})
        self.assertEqual(opt_res["type"], "create_entry")

        # Diagnostics redaction
        entry = ConfigEntry(
            entry_id="diag1",
            data={CONF_MODE: MODE_REMOTE, CONF_HOST: "192.168.1.50", CONF_PORT: 8123, CONF_TOKEN: "secret_llat"},
        )
        entry.runtime_data = _FakeCoordinator(_sample_data())
        diag = await async_get_config_entry_diagnostics(hass, entry)
        self.assertEqual(diag["entry"][CONF_TOKEN], "**REDACTED**")
        self.assertNotIn("192.168.1.50", str(diag["ha_self_data"]))

    async def test_component_setup_and_unload_cleanup(self) -> None:
        hass = HomeAssistant()
        entry = ConfigEntry(entry_id="e_setup", domain=DOMAIN, data={CONF_MODE: MODE_LOCAL})
        hass.config_entries.entries.append(entry)

        ok = await async_setup_entry(hass, entry)
        self.assertTrue(ok)
        self.assertTrue(hass.services.has_service(DOMAIN, SERVICE_DEEP_PROBE))
        self.assertTrue(hass.services.has_service(DOMAIN, SERVICE_TOGGLE_AUTOMATION))

        unloaded = await async_unload_entry(hass, entry)
        self.assertTrue(unloaded)
        self.assertFalse(hass.services.has_service(DOMAIN, SERVICE_DEEP_PROBE))

    def test_device_info_configuration_url_validation(self) -> None:
        local_entry = ConfigEntry(entry_id="e_local", title="", data={CONF_MODE: MODE_LOCAL, CONF_NAME: "Rumah Pintar"})

        # Local mode with None base_url must yield valid homeassistant:// scheme (never "/config/dashboard")
        data_none = _sample_data()
        data_none["system"]["base_url"] = None  # type: ignore[index]
        info_none = build_ha_self_device_info(_FakeCoordinator(data_none), local_entry)  # type: ignore[arg-type]
        self.assertEqual(info_none["configuration_url"], "homeassistant://config/dashboard")

        # Relative, unsupported, or malformed base_url falls back to homeassistant://config/dashboard in local mode
        for bad_url in ("/config/dashboard", "http:///bad", "ftp://example.com", "", "   "):
            data_bad = _sample_data()
            data_bad["system"]["base_url"] = bad_url  # type: ignore[index]
            info_bad = build_ha_self_device_info(_FakeCoordinator(data_bad), local_entry)  # type: ignore[arg-type]
            self.assertEqual(info_bad["configuration_url"], "homeassistant://config/dashboard", msg=bad_url)

        # Valid http/https URL is preserved in local mode
        for good_url in ("http://192.168.1.50:8123", "https://ha.example.local"):
            data_good = _sample_data()
            data_good["system"]["base_url"] = good_url  # type: ignore[index]
            info_good = build_ha_self_device_info(_FakeCoordinator(data_good), local_entry)  # type: ignore[arg-type]
            self.assertEqual(info_good["configuration_url"], good_url)

        # Remote mode with None base_url produces None, while valid URL is preserved
        remote_entry = ConfigEntry(
            entry_id="e_remote",
            title="",
            data={CONF_MODE: MODE_REMOTE, CONF_HOST: "192.168.1.50"},
        )
        remote_none = _FakeCoordinator(data_none)
        remote_none.mode = MODE_REMOTE
        self.assertIsNone(build_ha_self_device_info(remote_none, remote_entry)["configuration_url"])  # type: ignore[arg-type]

        data_remote_ok = _sample_data()
        data_remote_ok["system"]["base_url"] = "https://remote.local:8123"  # type: ignore[index]
        remote_ok = _FakeCoordinator(data_remote_ok)
        remote_ok.mode = MODE_REMOTE
        self.assertEqual(
            build_ha_self_device_info(remote_ok, remote_entry)["configuration_url"],  # type: ignore[arg-type]
            "https://remote.local:8123",
        )


if __name__ == "__main__":
    unittest.main()
