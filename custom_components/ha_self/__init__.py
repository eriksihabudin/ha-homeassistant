"""Home Assistant Self integration entry point and Home Assistant services."""
from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv, device_registry as dr
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import RemoteHAClient, SupervisorClient, is_corrupted_title, sanitize_hardware_model
from .const import (
    CONF_HOST,
    CONF_MODE,
    CONF_NAME,
    CONF_PORT,
    CONF_TOKEN,
    CONF_USE_SSL,
    CONF_VERIFY_SSL,
    DEFAULT_MODEL,
    DEFAULT_PORT,
    DEFAULT_USE_SSL,
    DEFAULT_VERIFY_SSL,
    DOMAIN,
    MODE_LOCAL,
    MODE_REMOTE,
    PLATFORMS,
    SERVICE_ADDON_ACTION,
    SERVICE_CHECK_CONFIG,
    SERVICE_CLEAR_ERROR_LOG,
    SERVICE_CREATE_BACKUP,
    SERVICE_DEEP_PROBE,
    SERVICE_PURGE_RECORDER,
    SERVICE_REBOOT_HOST,
    SERVICE_RELOAD_DOMAIN,
    SERVICE_RELOAD_INTEGRATION,
    SERVICE_RESTART_CORE,
    SERVICE_TOGGLE_AUTOMATION,
    SERVICE_TRIGGER_AUTOMATION,
)
from .coordinator import HASelfCoordinator
from .frontend import (
    async_register_frontend,
    async_register_static_path,
    async_unregister_extra_js,
)

_LOGGER = logging.getLogger(__name__)

_SERVICE_NAMES = (
    SERVICE_TOGGLE_AUTOMATION,
    SERVICE_TRIGGER_AUTOMATION,
    SERVICE_RELOAD_INTEGRATION,
    SERVICE_RELOAD_DOMAIN,
    SERVICE_ADDON_ACTION,
    SERVICE_CREATE_BACKUP,
    SERVICE_PURGE_RECORDER,
    SERVICE_CLEAR_ERROR_LOG,
    SERVICE_CHECK_CONFIG,
    SERVICE_RESTART_CORE,
    SERVICE_REBOOT_HOST,
    SERVICE_DEEP_PROBE,
)


def _pick_coordinator(hass: HomeAssistant, entry_id: str | None = None) -> HASelfCoordinator:
    entries = hass.config_entries.async_entries(DOMAIN)
    loaded = [e for e in entries if getattr(e, "runtime_data", None) is not None]
    if not loaded:
        raise HomeAssistantError("No active Home Assistant Self integration entry found")
    if entry_id:
        for entry in loaded:
            if entry.entry_id == entry_id:
                return entry.runtime_data
        raise HomeAssistantError(f"Home Assistant Self entry {entry_id} not loaded")
    return loaded[0].runtime_data


async def _async_register_services(hass: HomeAssistant) -> None:
    if hass.services.has_service(DOMAIN, SERVICE_DEEP_PROBE):
        return

    async def handle_toggle_automation(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_toggle_automation(call.data["entity_id"], call.data.get("enable"))

    async def handle_trigger_automation(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_trigger_automation(call.data["entity_id"])

    async def handle_reload_integration(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_reload_integration(call.data["target_entry_id"])

    async def handle_reload_domain(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_reload_domain(call.data["domain"])

    async def handle_addon_action(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_addon_action(call.data["slug"], call.data["action"])

    async def handle_create_backup(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_create_backup(call.data.get("name"))

    async def handle_purge_recorder(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_purge_recorder(
            keep_days=call.data.get("keep_days"),
            repack=bool(call.data.get("repack", True)),
        )

    async def handle_clear_error_log(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_clear_error_log()

    async def handle_check_config(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_check_config()

    async def handle_restart_core(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_restart_core()

    async def handle_reboot_host(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_reboot_host()

    async def handle_deep_probe(call: ServiceCall) -> None:
        coord = _pick_coordinator(hass, call.data.get("entry_id"))
        await coord.async_deep_probe(hass)

    entry_schema = vol.Schema({vol.Optional("entry_id"): cv.string})
    toggle_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Required("entity_id"): cv.string,
            vol.Optional("enable"): cv.boolean,
        }
    )
    entity_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Required("entity_id"): cv.string,
        }
    )
    reload_int_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Required("target_entry_id"): cv.string,
        }
    )
    reload_dom_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Required("domain"): cv.string,
        }
    )
    addon_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Required("slug"): cv.string,
            vol.Required("action"): vol.In(["start", "stop", "restart", "update"]),
        }
    )
    backup_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Optional("name"): cv.string,
        }
    )
    purge_schema = vol.Schema(
        {
            vol.Optional("entry_id"): cv.string,
            vol.Optional("keep_days"): vol.All(vol.Coerce(int), vol.Range(min=0, max=3650)),
            vol.Optional("repack", default=True): cv.boolean,
        }
    )

    hass.services.async_register(DOMAIN, SERVICE_TOGGLE_AUTOMATION, handle_toggle_automation, schema=toggle_schema)
    hass.services.async_register(DOMAIN, SERVICE_TRIGGER_AUTOMATION, handle_trigger_automation, schema=entity_schema)
    hass.services.async_register(DOMAIN, SERVICE_RELOAD_INTEGRATION, handle_reload_integration, schema=reload_int_schema)
    hass.services.async_register(DOMAIN, SERVICE_RELOAD_DOMAIN, handle_reload_domain, schema=reload_dom_schema)
    hass.services.async_register(DOMAIN, SERVICE_ADDON_ACTION, handle_addon_action, schema=addon_schema)
    hass.services.async_register(DOMAIN, SERVICE_CREATE_BACKUP, handle_create_backup, schema=backup_schema)
    hass.services.async_register(DOMAIN, SERVICE_PURGE_RECORDER, handle_purge_recorder, schema=purge_schema)
    hass.services.async_register(DOMAIN, SERVICE_CLEAR_ERROR_LOG, handle_clear_error_log, schema=entry_schema)
    hass.services.async_register(DOMAIN, SERVICE_CHECK_CONFIG, handle_check_config, schema=entry_schema)
    hass.services.async_register(DOMAIN, SERVICE_RESTART_CORE, handle_restart_core, schema=entry_schema)
    hass.services.async_register(DOMAIN, SERVICE_REBOOT_HOST, handle_reboot_host, schema=entry_schema)
    hass.services.async_register(DOMAIN, SERVICE_DEEP_PROBE, handle_deep_probe, schema=entry_schema)


async def async_setup(hass: HomeAssistant, config: dict[str, Any]) -> bool:
    """Set up the Home Assistant Self component and serve its bundled card static path."""
    await async_register_static_path(hass)
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Home Assistant Self from a config entry."""
    await async_register_frontend(hass)
    mode = entry.data.get(CONF_MODE, MODE_LOCAL)

    remote_client: RemoteHAClient | None = None
    supervisor_client: SupervisorClient | None = None

    if mode == MODE_REMOTE:
        verify_ssl = bool(entry.data.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL))
        session = async_get_clientsession(hass, verify_ssl=verify_ssl)
        remote_client = RemoteHAClient(
            host=entry.data[CONF_HOST],
            port=int(entry.data.get(CONF_PORT, DEFAULT_PORT)),
            token=entry.data[CONF_TOKEN],
            session=session,
            use_ssl=bool(entry.data.get(CONF_USE_SSL, DEFAULT_USE_SSL)),
            verify_ssl=verify_ssl,
        )
    else:
        session = async_get_clientsession(hass, verify_ssl=False)
        supervisor_client = SupervisorClient(session)

    coordinator = HASelfCoordinator(
        hass,
        entry,
        remote_client=remote_client,
        supervisor_client=supervisor_client,
    )
    await coordinator.async_config_entry_first_refresh()

    if is_corrupted_title(entry.title):
        sys_info = (coordinator.data or {}).get("system", {}) if coordinator.data else {}
        clean_label = sanitize_hardware_model(sys_info.get("location_name")) or entry.data.get(CONF_NAME) or DEFAULT_MODEL
        clean_title = (
            f"{clean_label} ({remote_client.display_host})"
            if remote_client
            else f"{clean_label} (Local)"
        )
        hass.config_entries.async_update_entry(entry, title=clean_title)
        try:
            dev_reg = dr.async_get(hass)
            device = dev_reg.async_get_device(identifiers={(DOMAIN, entry.entry_id)})
            if device is not None and is_corrupted_title(device.name):
                dev_reg.async_update_device(device.id, name=clean_title)
        except Exception:  # pragma: no cover
            pass

    entry.runtime_data = coordinator
    entry.async_on_unload(coordinator.async_shutdown_listeners)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await _async_register_services(hass)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a Home Assistant Self config entry."""
    coordinator = getattr(entry, "runtime_data", None)
    if coordinator is not None:
        coordinator.async_shutdown_listeners()

    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unload_ok:
        remaining = [
            e
            for e in hass.config_entries.async_entries(DOMAIN)
            if e.entry_id != entry.entry_id and getattr(e, "runtime_data", None) is not None
        ]
        if not remaining:
            async_unregister_extra_js(hass)
            for name in _SERVICE_NAMES:
                if hass.services.has_service(DOMAIN, name):
                    hass.services.async_remove(DOMAIN, name)
    return unload_ok
