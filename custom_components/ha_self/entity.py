"""Shared entity base class and DeviceInfo helpers for Home Assistant Self."""
from __future__ import annotations

from typing import Any
from urllib.parse import urlsplit

from homeassistant.config_entries import ConfigEntry
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .api import is_corrupted_title
from .const import CONF_HOST, CONF_MODE, CONF_NAME, DEFAULT_MODEL, DOMAIN, MANUFACTURER, MODE_REMOTE
from .coordinator import HASelfCoordinator


def _valid_configuration_url(raw_url: Any) -> str | None:
    """Return a valid http/https/homeassistant URL accepted by HA's device registry."""
    if not isinstance(raw_url, str):
        return None
    candidate = raw_url.strip()
    if not candidate:
        return None
    try:
        parsed = urlsplit(candidate)
    except ValueError:
        return None
    if parsed.scheme.lower() in ("http", "https", "homeassistant") and parsed.hostname:
        return candidate
    return None


def build_ha_self_device_info(coordinator: HASelfCoordinator, entry: ConfigEntry) -> DeviceInfo:
    """Build Home Assistant DeviceInfo for this local or remote HA instance."""
    sys_info = (coordinator.data or {}).get("system", {}) if coordinator.data else {}
    mode = entry.data.get(CONF_MODE, coordinator.mode)
    model = sys_info.get("installation_type") or sys_info.get("model") or DEFAULT_MODEL
    core_ver = sys_info.get("core_version")
    arch = sys_info.get("arch") or None
    raw_title = (entry.title or "").strip()

    if not raw_title or is_corrupted_title(raw_title):
        loc = sys_info.get("location_name") or entry.data.get(CONF_NAME) or DEFAULT_MODEL
        if mode == MODE_REMOTE and entry.data.get(CONF_HOST):
            dev_name = f"{loc} ({entry.data[CONF_HOST]})"
        else:
            dev_name = f"{loc} (Local)"
    else:
        dev_name = raw_title

    config_url = _valid_configuration_url(sys_info.get("base_url"))
    if config_url is None and mode != MODE_REMOTE:
        config_url = "homeassistant://config/dashboard"

    kwargs: dict[str, object] = {
        "identifiers": {(DOMAIN, entry.entry_id)},
        "manufacturer": MANUFACTURER,
        "name": dev_name,
        "model": str(model) if model else DEFAULT_MODEL,
        "sw_version": str(core_ver) if core_ver and core_ver != "Unknown" else None,
        "hw_version": str(arch) if arch else None,
        "configuration_url": config_url,
    }
    return DeviceInfo(**kwargs)


class HASelfDeviceEntity(CoordinatorEntity[HASelfCoordinator]):
    """Base entity attached to the Home Assistant Self device."""

    _attr_has_entity_name = True

    def __init_subclass__(cls, **kwargs: Any) -> None:
        """Ensure every ha_self entity exposes integration metadata in state attributes."""
        super().__init_subclass__(**kwargs)
        prop = cls.__dict__.get("extra_state_attributes")
        if (
            isinstance(prop, property)
            and prop.fget is not None
            and not getattr(prop.fget, "_ha_self_wrapped", False)
        ):
            orig_fget = prop.fget

            def _wrapped_extra_state_attributes(self_ent: HASelfDeviceEntity) -> dict[str, Any]:
                attrs = dict(orig_fget(self_ent) or {})
                attrs.setdefault("integration", DOMAIN)
                if hasattr(self_ent, "entry"):
                    attrs.setdefault("ha_self_entry_id", self_ent.entry.entry_id)
                return attrs

            _wrapped_extra_state_attributes._ha_self_wrapped = True  # type: ignore[attr-defined]
            cls.extra_state_attributes = property(_wrapped_extra_state_attributes)  # type: ignore[assignment]

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry, suffix: str) -> None:
        super().__init__(coordinator)
        self.entry = entry
        self._attr_unique_id = f"{entry.entry_id}_{suffix}"

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Include common integration metadata alongside class-level attributes."""
        attrs = dict(getattr(self, "_attr_extra_state_attributes", None) or {})
        attrs.setdefault("integration", DOMAIN)
        if hasattr(self, "entry"):
            attrs.setdefault("ha_self_entry_id", self.entry.entry_id)
        return attrs

    @property
    def device_info(self) -> DeviceInfo:
        """Return dynamic DeviceInfo so Core/OS updates reflect automatically."""
        return build_ha_self_device_info(self.coordinator, self.entry)
