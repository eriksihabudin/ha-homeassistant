"""Diagnostics support for Home Assistant Self."""
from __future__ import annotations

from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .api import redact_sensitive
from .const import CONF_TOKEN

TO_REDACT = {
    CONF_TOKEN,
    "token",
    "access_token",
    "refresh_token",
    "supervisor_token",
    "password",
    "secret",
    "api_key",
    "webhook_id",
    "latitude",
    "longitude",
    "elevation",
    "serial",
    "serial_number",
    "mac",
    "internal_url",
    "external_url",
}


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: ConfigEntry
) -> dict[str, Any]:
    """Return diagnostics for a config entry with sensitive fields redacted."""
    coordinator = getattr(entry, "runtime_data", None)
    data = coordinator.data if coordinator else {}
    return {
        "entry": async_redact_data(dict(entry.data), TO_REDACT),
        "options": dict(entry.options),
        "ha_self_data": redact_sensitive(async_redact_data(data, TO_REDACT), redact_ips=True),
    }
