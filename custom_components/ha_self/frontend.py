"""Frontend static path and Lovelace resource registration for Home Assistant Self Card."""
from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import HomeAssistant

from .const import DOMAIN, VERSION

_LOGGER = logging.getLogger(__name__)

CARD_URL_BASE = "/ha_self"
CARD_FILENAME = "homeassistant-card.js"
CARD_VERSION = VERSION
CARD_URL = f"{CARD_URL_BASE}/{CARD_FILENAME}"
CARD_VERSIONED_URL = f"{CARD_URL}?v={CARD_VERSION}"


def _resolve_lovelace_data(hass: HomeAssistant) -> Any:
    """Resolve Lovelace data across HA 2024 (str key) and HA 2025/2026 (HassKey)."""
    try:
        from homeassistant.components.lovelace.const import LOVELACE_DATA

        data = hass.data.get(LOVELACE_DATA)
        if data is not None:
            return data
    except ImportError:
        pass
    return hass.data.get("lovelace")


def _extract_resources(lovelace_data: Any) -> tuple[Any, str | None]:
    if lovelace_data is None:
        return None, None
    if isinstance(lovelace_data, dict):
        return (
            lovelace_data.get("resources"),
            lovelace_data.get("resource_mode") or lovelace_data.get("mode"),
        )
    return (
        getattr(lovelace_data, "resources", None),
        getattr(lovelace_data, "resource_mode", None) or getattr(lovelace_data, "mode", None),
    )


async def async_register_static_path(hass: HomeAssistant) -> None:
    """Serve frontend static assets idempotently."""
    state = hass.data.setdefault(DOMAIN, {})
    if state.get("static_registered") or getattr(hass, "http", None) is None:
        return

    frontend_dir = Path(__file__).parent / "frontend"
    if hasattr(hass.http, "async_register_static_paths"):
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(
                    url_path=CARD_URL_BASE,
                    path=str(frontend_dir),
                    cache_headers=False,
                )
            ]
        )
    elif hasattr(hass.http, "register_static_path"):
        hass.http.register_static_path(CARD_URL_BASE, str(frontend_dir), False)
    state["static_registered"] = True


async def async_ensure_lovelace_resource(hass: HomeAssistant) -> str:
    """Ensure the Lovelace storage resource points at the current versioned card URL."""
    lovelace_data = _resolve_lovelace_data(hass)
    resources, mode = _extract_resources(lovelace_data)
    if resources is None or mode == "yaml":
        return "yaml_mode"

    try:
        from homeassistant.components.lovelace.resources import ResourceStorageCollection

        is_storage = isinstance(resources, ResourceStorageCollection)
    except ImportError:
        is_storage = hasattr(resources, "async_create_item")

    if not is_storage:
        return "yaml_mode"

    if not getattr(resources, "loaded", True) and hasattr(resources, "async_load"):
        await resources.async_load()
        resources.loaded = True

    mine = [
        item
        for item in resources.async_items()
        if str(item.get("url", "")).startswith(CARD_URL)
    ]
    if not mine:
        await resources.async_create_item({"res_type": "module", "url": CARD_VERSIONED_URL})
        return "created"

    first, *extra = mine
    for dup in extra:
        if "id" in dup and hasattr(resources, "async_delete_item"):
            await resources.async_delete_item(dup["id"])

    if first.get("url") != CARD_VERSIONED_URL or first.get("type") != "module":
        await resources.async_update_item(
            first["id"], {"res_type": "module", "url": CARD_VERSIONED_URL}
        )
        return "updated"

    return "unchanged"


def _add_extra_js(hass: HomeAssistant) -> None:
    state = hass.data.setdefault(DOMAIN, {})
    if state.get("extra_js_registered"):
        return
    try:
        frontend.add_extra_js_url(hass, CARD_VERSIONED_URL)
        state["extra_js_registered"] = True
    except (KeyError, ImportError, AttributeError) as err:
        _LOGGER.debug("Could not register extra JS URL %s: %s", CARD_VERSIONED_URL, err)


async def _ensure_all_resources(hass: HomeAssistant, _event: Any = None) -> str:
    _add_extra_js(hass)
    outcome = "skipped"
    try:
        outcome = await async_ensure_lovelace_resource(hass)
    except Exception as err:  # noqa: BLE001
        _LOGGER.warning("Failed updating Lovelace storage resource for HA Self card: %s", err)
    _LOGGER.info(
        "Home Assistant Self Card v%s registered (resource=%s, url=%s)",
        CARD_VERSION,
        outcome,
        CARD_VERSIONED_URL,
    )
    return outcome


async def async_register_frontend(hass: HomeAssistant) -> dict[str, Any]:
    """Register static path, extra JS module URL, and Lovelace storage resource."""
    await async_register_static_path(hass)
    _add_extra_js(hass)

    state = hass.data.setdefault(DOMAIN, {})
    outcome = state.get("resource_outcome")

    if not state.get("resource_registered"):
        if getattr(hass, "is_running", True):
            outcome = await _ensure_all_resources(hass)
            if outcome != "skipped":
                state["resource_registered"] = True
        elif hasattr(hass, "bus") and hasattr(hass.bus, "async_listen_once"):
            async def _on_started(event: Any) -> None:
                res_outcome = await _ensure_all_resources(hass, event)
                state["resource_outcome"] = res_outcome
                if res_outcome != "skipped":
                    state["resource_registered"] = True

            hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, _on_started)
            outcome = "scheduled"
            state["resource_registered"] = True
        else:
            outcome = await _ensure_all_resources(hass)
            if outcome != "skipped":
                state["resource_registered"] = True
        state["resource_outcome"] = outcome

    return {"url": CARD_VERSIONED_URL, "outcome": outcome}


def async_unregister_extra_js(hass: HomeAssistant) -> None:
    """Remove extra JS module URL when the last config entry unloads."""
    state = hass.data.setdefault(DOMAIN, {})
    if not state.get("extra_js_registered"):
        return
    try:
        if hasattr(frontend, "remove_extra_js_url"):
            frontend.remove_extra_js_url(hass, CARD_VERSIONED_URL)
    except (KeyError, ImportError, AttributeError) as err:
        _LOGGER.debug("Could not remove extra JS URL %s: %s", CARD_VERSIONED_URL, err)
    finally:
        state["extra_js_registered"] = False
