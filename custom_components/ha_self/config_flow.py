"""Config flow, reauth, reconfigure, and options flow for Home Assistant Self."""
from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import HomeAssistant, callback
from homeassistant.data_entry_flow import FlowResult
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import HASelfAuthError, HASelfConnectionError, RemoteHAClient
from .const import (
    CONF_ENABLE_ADDON_SWITCHES,
    CONF_ENABLE_AUTOMATION_SWITCHES,
    CONF_ENABLE_STORAGE_SENSORS,
    CONF_HOST,
    CONF_MODE,
    CONF_NAME,
    CONF_PORT,
    CONF_SCAN_INTERVAL,
    CONF_TOKEN,
    CONF_USE_SSL,
    CONF_VERIFY_SSL,
    DEFAULT_ENABLE_ADDON_SWITCHES,
    DEFAULT_ENABLE_AUTOMATION_SWITCHES,
    DEFAULT_ENABLE_STORAGE_SENSORS,
    DEFAULT_HOST,
    DEFAULT_NAME,
    DEFAULT_PORT,
    DEFAULT_SCAN_INTERVAL,
    DEFAULT_USE_SSL,
    DEFAULT_VERIFY_SSL,
    DOMAIN,
    MAX_PORT,
    MAX_SCAN_INTERVAL,
    MIN_PORT,
    MIN_SCAN_INTERVAL,
    MODE_LOCAL,
    MODE_REMOTE,
)

_LOGGER = logging.getLogger(__name__)


async def _validate_remote(hass: HomeAssistant, data: dict[str, Any]) -> dict[str, Any]:
    """Verify remote Home Assistant REST API reachability and token validity."""
    verify_ssl = bool(data.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL))
    session = async_get_clientsession(hass, verify_ssl=verify_ssl)
    client = RemoteHAClient(
        host=data[CONF_HOST],
        port=int(data.get(CONF_PORT, DEFAULT_PORT)),
        token=data[CONF_TOKEN],
        session=session,
        use_ssl=bool(data.get(CONF_USE_SSL, DEFAULT_USE_SSL)),
        verify_ssl=verify_ssl,
    )
    return await client.validate()


def _remote_schema(defaults: dict[str, Any] | None = None) -> vol.Schema:
    d = defaults or {}
    return vol.Schema(
        {
            vol.Required(CONF_HOST, default=d.get(CONF_HOST, DEFAULT_HOST)): str,
            vol.Required(CONF_PORT, default=int(d.get(CONF_PORT, DEFAULT_PORT))): vol.All(
                vol.Coerce(int), vol.Range(min=MIN_PORT, max=MAX_PORT)
            ),
            vol.Required(CONF_TOKEN, default=d.get(CONF_TOKEN, "")): str,
            vol.Optional(CONF_USE_SSL, default=bool(d.get(CONF_USE_SSL, DEFAULT_USE_SSL))): bool,
            vol.Optional(
                CONF_VERIFY_SSL, default=bool(d.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL))
            ): bool,
            vol.Optional(CONF_NAME, default=d.get(CONF_NAME, "")): str,
        }
    )


class HASelfConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle config flow for Home Assistant Self."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        """Choose between local self-monitoring (1-click) or remote HA REST API."""
        if user_input is not None:
            mode = user_input.get(CONF_MODE, MODE_LOCAL)
            custom_name = str(user_input.get(CONF_NAME) or "").strip()
            if mode == MODE_REMOTE:
                self._pending_name = custom_name
                return await self.async_step_remote()

            await self.async_set_unique_id("ha_self_local")
            self._abort_if_unique_id_configured()
            loc_name = custom_name or getattr(getattr(self.hass, "config", None), "location_name", None) or DEFAULT_NAME
            return self.async_create_entry(
                title=f"{loc_name} (Local)",
                data={CONF_MODE: MODE_LOCAL, CONF_NAME: loc_name},
            )

        schema = vol.Schema(
            {
                vol.Required(CONF_MODE, default=MODE_LOCAL): vol.In(
                    {
                        MODE_LOCAL: "Home Assistant Lokal (Instance Ini)",
                        MODE_REMOTE: "Home Assistant Remote (REST API)",
                    }
                ),
                vol.Optional(CONF_NAME, default=""): str,
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)

    async def async_step_remote(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        """Configure connection to a remote Home Assistant instance."""
        errors: dict[str, str] = {}
        if user_input is not None:
            cleaned = {
                CONF_MODE: MODE_REMOTE,
                CONF_HOST: user_input[CONF_HOST].strip(),
                CONF_PORT: int(user_input.get(CONF_PORT, DEFAULT_PORT)),
                CONF_TOKEN: user_input[CONF_TOKEN].strip(),
                CONF_USE_SSL: bool(user_input.get(CONF_USE_SSL, DEFAULT_USE_SSL)),
                CONF_VERIFY_SSL: bool(user_input.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL)),
                CONF_NAME: str(user_input.get(CONF_NAME) or getattr(self, "_pending_name", "")).strip(),
            }
            try:
                info = await _validate_remote(self.hass, cleaned)
            except HASelfAuthError:
                errors["base"] = "invalid_auth"
            except HASelfConnectionError:
                errors["base"] = "cannot_connect"
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Unexpected error connecting to remote Home Assistant")
                errors["base"] = "unknown"
            else:
                unique_id = f"remote_{cleaned[CONF_HOST].lower()}_{cleaned[CONF_PORT]}"
                await self.async_set_unique_id(unique_id)
                self._abort_if_unique_id_configured()
                label = cleaned[CONF_NAME] or info.get("location_name") or DEFAULT_NAME
                return self.async_create_entry(
                    title=f"{label} ({info['display_host']})",
                    data=cleaned,
                )

        defaults = {CONF_NAME: getattr(self, "_pending_name", "")}
        if user_input:
            defaults.update(user_input)
        return self.async_show_form(
            step_id="remote",
            data_schema=_remote_schema(defaults),
            errors=errors,
        )

    async def async_step_reauth(self, entry_data: dict[str, Any]) -> FlowResult:
        """Handle re-authentication when remote access token expires."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Confirm updated Long-Lived Access Token."""
        errors: dict[str, str] = {}
        entry = self._get_reauth_entry()

        if user_input is not None:
            updated = {**entry.data, CONF_TOKEN: user_input[CONF_TOKEN].strip()}
            try:
                await _validate_remote(self.hass, updated)
            except HASelfAuthError:
                errors["base"] = "invalid_auth"
            except HASelfConnectionError:
                errors["base"] = "cannot_connect"
            except Exception:  # noqa: BLE001
                errors["base"] = "unknown"
            else:
                return self.async_update_reload_and_abort(entry, data=updated)

        schema = vol.Schema({vol.Required(CONF_TOKEN): str})
        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=schema,
            errors=errors,
            description_placeholders={"host": entry.data.get(CONF_HOST, "")},
        )

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Reconfigure display name (local) or host/token/SSL (remote)."""
        errors: dict[str, str] = {}
        entry = self._get_reconfigure_entry()
        mode = entry.data.get(CONF_MODE, MODE_LOCAL)

        if mode == MODE_LOCAL:
            if user_input is not None:
                new_name = str(user_input.get(CONF_NAME) or "").strip() or DEFAULT_NAME
                updated = {**entry.data, CONF_NAME: new_name}
                return self.async_update_reload_and_abort(entry, data=updated)
            local_schema = vol.Schema(
                {vol.Required(CONF_NAME, default=entry.data.get(CONF_NAME, DEFAULT_NAME)): str}
            )
            return self.async_show_form(step_id="reconfigure", data_schema=local_schema)

        if user_input is not None:
            updated = {
                **entry.data,
                CONF_MODE: MODE_REMOTE,
                CONF_HOST: user_input[CONF_HOST].strip(),
                CONF_PORT: int(user_input.get(CONF_PORT, DEFAULT_PORT)),
                CONF_TOKEN: user_input[CONF_TOKEN].strip(),
                CONF_USE_SSL: bool(user_input.get(CONF_USE_SSL, DEFAULT_USE_SSL)),
                CONF_VERIFY_SSL: bool(user_input.get(CONF_VERIFY_SSL, DEFAULT_VERIFY_SSL)),
                CONF_NAME: str(user_input.get(CONF_NAME) or "").strip(),
            }
            try:
                await _validate_remote(self.hass, updated)
            except HASelfAuthError:
                errors["base"] = "invalid_auth"
            except HASelfConnectionError:
                errors["base"] = "cannot_connect"
            except Exception:  # noqa: BLE001
                errors["base"] = "unknown"
            else:
                return self.async_update_reload_and_abort(entry, data=updated)

        return self.async_show_form(
            step_id="reconfigure",
            data_schema=_remote_schema(user_input or dict(entry.data)),
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> HASelfOptionsFlowHandler:
        """Return the options flow handler."""
        return HASelfOptionsFlowHandler()


class HASelfOptionsFlowHandler(config_entries.OptionsFlow):
    """Handle options flow for polling interval and optional entity groups."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        if user_input is not None:
            return self.async_create_entry(title="", data=user_input)

        opts = self.config_entry.options
        schema = vol.Schema(
            {
                vol.Required(
                    CONF_SCAN_INTERVAL,
                    default=int(opts.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL)),
                ): vol.All(vol.Coerce(int), vol.Range(min=MIN_SCAN_INTERVAL, max=MAX_SCAN_INTERVAL)),
                vol.Required(
                    CONF_ENABLE_ADDON_SWITCHES,
                    default=bool(opts.get(CONF_ENABLE_ADDON_SWITCHES, DEFAULT_ENABLE_ADDON_SWITCHES)),
                ): bool,
                vol.Required(
                    CONF_ENABLE_AUTOMATION_SWITCHES,
                    default=bool(
                        opts.get(CONF_ENABLE_AUTOMATION_SWITCHES, DEFAULT_ENABLE_AUTOMATION_SWITCHES)
                    ),
                ): bool,
                vol.Required(
                    CONF_ENABLE_STORAGE_SENSORS,
                    default=bool(opts.get(CONF_ENABLE_STORAGE_SENSORS, DEFAULT_ENABLE_STORAGE_SENSORS)),
                ): bool,
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
