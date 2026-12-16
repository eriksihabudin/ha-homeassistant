"""Button platform for Home Assistant Self maintenance, reload, diagnostic, and power actions."""
from __future__ import annotations

from homeassistant.components.button import ButtonDeviceClass, ButtonEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .coordinator import HASelfCoordinator
from .entity import HASelfDeviceEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Home Assistant Self action buttons."""
    coordinator: HASelfCoordinator = entry.runtime_data
    async_add_entities(
        [
            HASelfRefreshButton(coordinator, entry),
            HASelfDeepProbeButton(coordinator, entry),
            HASelfReloadAutomationsButton(coordinator, entry),
            HASelfReloadFailedButton(coordinator, entry),
            HASelfCreateBackupButton(coordinator, entry),
            HASelfPurgeRecorderButton(coordinator, entry),
            HASelfClearLogButton(coordinator, entry),
            HASelfRestartCoreButton(coordinator, entry),
        ]
    )

    reboot_added = False

    @callback
    def _add_dynamic() -> None:
        nonlocal reboot_added
        sys_info = (coordinator.data or {}).get("system", {})
        if not reboot_added and sys_info.get("supervisor_available"):
            reboot_added = True
            async_add_entities([HASelfRebootHostButton(coordinator, entry)])

    _add_dynamic()
    entry.async_on_unload(coordinator.async_add_listener(_add_dynamic))


class HASelfRefreshButton(HASelfDeviceEntity, ButtonEntity):
    """Trigger immediate refresh of all Home Assistant Self telemetry."""

    _attr_name = "Debug: Refresh Data"
    _attr_icon = "mdi:refresh"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_extra_state_attributes = {"entity_role": "refresh"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "refresh_button")

    async def async_press(self) -> None:
        self.coordinator.invalidate_slow_cache()
        await self.coordinator.async_request_refresh()


class HASelfDeepProbeButton(HASelfDeviceEntity, ButtonEntity):
    """Diagnostic button to sweep HA telemetry & send redacted report to notifications."""

    _attr_name = "Debug: Deep Health Probe"
    _attr_icon = "mdi:magnify-scan"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_extra_state_attributes = {"entity_role": "deep_probe"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "deep_probe_button")

    async def async_press(self) -> None:
        await self.coordinator.async_deep_probe(self.hass)


class HASelfReloadAutomationsButton(HASelfDeviceEntity, ButtonEntity):
    """Reload Home Assistant automations."""

    _attr_name = "Quick: Reload Automations"
    _attr_icon = "mdi:reload"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_extra_state_attributes = {"entity_role": "reload_automations"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "reload_automations_button")

    async def async_press(self) -> None:
        await self.coordinator.async_reload_domain("automation")


class HASelfReloadFailedButton(HASelfDeviceEntity, ButtonEntity):
    """Reload all integrations currently in setup_error or setup_retry."""

    _attr_name = "Quick: Reload Failed Integrations"
    _attr_icon = "mdi:puzzle-edit"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_extra_state_attributes = {"entity_role": "reload_failed"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "reload_failed_button")

    async def async_press(self) -> None:
        await self.coordinator.async_reload_failed_integrations()


class HASelfCreateBackupButton(HASelfDeviceEntity, ButtonEntity):
    """Create a Home Assistant backup."""

    _attr_name = "Maintenance: Create Backup"
    _attr_icon = "mdi:archive-plus"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_extra_state_attributes = {"entity_role": "create_backup"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "create_backup_button")

    async def async_press(self) -> None:
        await self.coordinator.async_create_backup()


class HASelfPurgeRecorderButton(HASelfDeviceEntity, ButtonEntity):
    """Purge and repack the Home Assistant Recorder database."""

    _attr_name = "Maintenance: Purge Recorder DB"
    _attr_icon = "mdi:database-refresh"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_extra_state_attributes = {"entity_role": "purge_recorder"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "purge_recorder_button")

    async def async_press(self) -> None:
        await self.coordinator.async_purge_recorder(repack=True)


class HASelfClearLogButton(HASelfDeviceEntity, ButtonEntity):
    """Clear in-memory system log entries."""

    _attr_name = "Maintenance: Clear Error Log"
    _attr_icon = "mdi:broom"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_extra_state_attributes = {"entity_role": "clear_log"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "clear_log_button")

    async def async_press(self) -> None:
        await self.coordinator.async_clear_error_log()


class HASelfRestartCoreButton(HASelfDeviceEntity, ButtonEntity):
    """Restart Home Assistant Core."""

    _attr_name = "System: Restart Home Assistant"
    _attr_device_class = ButtonDeviceClass.RESTART
    _attr_icon = "mdi:restart"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_extra_state_attributes = {"entity_role": "restart_core"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "restart_core_button")

    async def async_press(self) -> None:
        await self.coordinator.async_restart_core()


class HASelfRebootHostButton(HASelfDeviceEntity, ButtonEntity):
    """Reboot the Home Assistant OS host (Supervisor only)."""

    _attr_name = "System: Reboot Host"
    _attr_device_class = ButtonDeviceClass.RESTART
    _attr_icon = "mdi:server-network"
    _attr_entity_category = EntityCategory.CONFIG
    _attr_extra_state_attributes = {"entity_role": "reboot_host"}

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "reboot_host_button")

    async def async_press(self) -> None:
        await self.coordinator.async_reboot_host()
