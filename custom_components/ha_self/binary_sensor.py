"""Binary sensor platform for Home Assistant Self health, status, and update flags."""
from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .coordinator import HASelfCoordinator
from .entity import HASelfDeviceEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Home Assistant Self binary sensors."""
    coordinator: HASelfCoordinator = entry.runtime_data
    async_add_entities(
        [
            HASelfRunningBinarySensor(coordinator, entry),
            HASelfHealthProblemBinarySensor(coordinator, entry),
            HASelfIntegrationsProblemBinarySensor(coordinator, entry),
            HASelfSafeModeBinarySensor(coordinator, entry),
            HASelfCoreUpdateBinarySensor(coordinator, entry),
        ]
    )


class HASelfRunningBinarySensor(HASelfDeviceEntity, BinarySensorEntity):
    """Home Assistant instance reachability / running status."""

    _attr_name = "System: Running"
    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "system_running")

    @property
    def is_on(self) -> bool:
        return bool((self.coordinator.data or {}).get("online"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return {
            "entity_role": "system_online",
            "mode": (self.coordinator.data or {}).get("mode", self.coordinator.mode),
            "base_url": sys_info.get("base_url"),
        }


class HASelfHealthProblemBinarySensor(HASelfDeviceEntity, BinarySensorEntity):
    """True when storage is critical, Supervisor is unhealthy, or safe mode is active."""

    _attr_name = "System: Health Problem"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "health_problem")

    @property
    def is_on(self) -> bool:
        data = self.coordinator.data or {}
        sys_info = data.get("system", {})
        st_healthy = (data.get("storage") or {}).get("summary", {}).get("healthy", True)
        return not (
            bool(sys_info.get("healthy", True))
            and bool(st_healthy)
            and not bool(sys_info.get("safe_mode", False))
        )

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return {
            "entity_role": "health_problem",
            "healthy": sys_info.get("healthy", True),
            "supported": sys_info.get("supported", True),
            "unhealthy_reasons": sys_info.get("unhealthy_reasons", []),
            "unsupported_reasons": sys_info.get("unsupported_reasons", []),
        }


class HASelfIntegrationsProblemBinarySensor(HASelfDeviceEntity, BinarySensorEntity):
    """True when one or more integrations fail setup or retry."""

    _attr_name = "Integrations: Problem"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "integrations_problem")

    @property
    def is_on(self) -> bool:
        return int((self.coordinator.data or {}).get("integrations", {}).get("error", 0)) > 0

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        items = (self.coordinator.data or {}).get("integrations", {}).get("items", [])
        failed = [
            {"domain": i.get("domain"), "title": i.get("title"), "state": i.get("state")}
            for i in items
            if i.get("state") in ("setup_error", "setup_retry", "failed_unload", "migration_error")
        ]
        return {"entity_role": "integrations_problem", "failed": failed}


class HASelfSafeModeBinarySensor(HASelfDeviceEntity, BinarySensorEntity):
    """True when Home Assistant is running in Safe Mode or Recovery Mode."""

    _attr_name = "System: Safe Mode"
    _attr_device_class = BinarySensorDeviceClass.PROBLEM
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "safe_mode")

    @property
    def is_on(self) -> bool:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return bool(sys_info.get("safe_mode", False) or sys_info.get("recovery_mode", False))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return {
            "entity_role": "safe_mode",
            "recovery_mode": bool(sys_info.get("recovery_mode", False)),
        }


class HASelfCoreUpdateBinarySensor(HASelfDeviceEntity, BinarySensorEntity):
    """True when a Home Assistant Core, OS, or component update is available."""

    _attr_name = "System: Update Available"
    _attr_device_class = BinarySensorDeviceClass.UPDATE
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "core_update")

    @property
    def is_on(self) -> bool:
        return bool((self.coordinator.data or {}).get("system", {}).get("update_available"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data or {}
        sys_info = data.get("system", {})
        upd = data.get("updates", {})
        return {
            "entity_role": "core_update",
            "installed_version": sys_info.get("core_version"),
            "latest_version": sys_info.get("latest_core_version"),
            "pending_total": upd.get("total", 0),
        }
