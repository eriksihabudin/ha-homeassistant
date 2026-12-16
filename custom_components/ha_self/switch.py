"""Switch platform for Home Assistant Self auto-heal, add-on, and automation controls."""
from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import (
    CONF_ENABLE_ADDON_SWITCHES,
    CONF_ENABLE_AUTOMATION_SWITCHES,
    DEFAULT_ENABLE_ADDON_SWITCHES,
    DEFAULT_ENABLE_AUTOMATION_SWITCHES,
)
from .coordinator import HASelfCoordinator, slugify_id
from .entity import HASelfDeviceEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Home Assistant Self switch entities."""
    coordinator: HASelfCoordinator = entry.runtime_data
    enable_addons = bool(entry.options.get(CONF_ENABLE_ADDON_SWITCHES, DEFAULT_ENABLE_ADDON_SWITCHES))
    enable_automations = bool(
        entry.options.get(CONF_ENABLE_AUTOMATION_SWITCHES, DEFAULT_ENABLE_AUTOMATION_SWITCHES)
    )

    async_add_entities([HASelfAutoHealSwitch(coordinator, entry)])

    seen_addons: set[str] = set()
    seen_automations: set[str] = set()

    @callback
    def _add_dynamic() -> None:
        data = coordinator.data or {}
        new_entities: list[SwitchEntity] = []

        if enable_addons:
            for addon in (data.get("addons") or {}).get("items", []):
                slug = addon.get("slug")
                if slug and slug not in seen_addons:
                    seen_addons.add(slug)
                    new_entities.append(HASelfAddonSwitch(coordinator, entry, slug))

        if enable_automations:
            for auto in (data.get("automations") or {}).get("items", []):
                eid = auto.get("entity_id")
                if eid and eid not in seen_automations:
                    seen_automations.add(eid)
                    new_entities.append(HASelfAutomationMirrorSwitch(coordinator, entry, eid))

        if new_entities:
            async_add_entities(new_entities)

    _add_dynamic()
    entry.async_on_unload(coordinator.async_add_listener(_add_dynamic))


class HASelfAutoHealSwitch(HASelfDeviceEntity, SwitchEntity):
    """Automatically reload integrations in setup_retry/setup_error with cooldown."""

    _attr_name = "System: Auto-Heal Integrations"
    _attr_icon = "mdi:auto-fix"
    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "auto_heal")

    @property
    def is_on(self) -> bool:
        return bool((self.coordinator.data or {}).get("auto_heal_enabled", False))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "auto_heal"}

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_auto_heal(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_auto_heal(False)


class HASelfAddonSwitch(HASelfDeviceEntity, SwitchEntity):
    """Switch to start or stop a Supervisor add-on."""

    _attr_icon = "mdi:puzzle-outline"

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry, slug: str) -> None:
        super().__init__(coordinator, entry, f"addon_{slugify_id(slug)}")
        self._slug = slug

    def _addon(self) -> dict[str, Any]:
        for addon in (self.coordinator.data or {}).get("addons", {}).get("items", []):
            if addon.get("slug") == self._slug:
                return addon
        return {}

    @property
    def name(self) -> str:
        addon = self._addon()
        return f"Add-on: {addon.get('name') or self._slug}"

    @property
    def is_on(self) -> bool:
        return bool(self._addon().get("running"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        addon = self._addon()
        return {
            "entity_role": "addon_switch",
            "slug": self._slug,
            "version": addon.get("version"),
            "version_latest": addon.get("version_latest"),
            "update_available": addon.get("update_available"),
            "state": addon.get("state"),
        }

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_addon_action(self._slug, "start")

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_addon_action(self._slug, "stop")


class HASelfAutomationMirrorSwitch(HASelfDeviceEntity, SwitchEntity):
    """Optional mirror switch to toggle an automation (especially useful in Remote mode)."""

    _attr_icon = "mdi:robot-outline"

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry, entity_id: str) -> None:
        super().__init__(coordinator, entry, f"automation_{slugify_id(entity_id)}")
        self._target_entity_id = entity_id

    def _auto(self) -> dict[str, Any]:
        for item in (self.coordinator.data or {}).get("automations", {}).get("items", []):
            if item.get("entity_id") == self._target_entity_id:
                return item
        return {}

    @property
    def name(self) -> str:
        auto = self._auto()
        return f"Automation: {auto.get('name') or self._target_entity_id}"

    @property
    def is_on(self) -> bool:
        return bool(self._auto().get("enabled"))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        auto = self._auto()
        return {
            "entity_role": "automation_switch",
            "target_entity_id": self._target_entity_id,
            "last_triggered": auto.get("last_triggered"),
        }

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_toggle_automation(self._target_entity_id, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_toggle_automation(self._target_entity_id, False)
