"""Unit tests for HA 2026 LOVELACE_DATA frontend registration."""
from __future__ import annotations

from pathlib import Path
import unittest

from tests.ha_stubs import install_ha_stubs

install_ha_stubs()

from homeassistant.components import frontend as ha_frontend  # noqa: E402
from homeassistant.components.lovelace.const import LOVELACE_DATA  # noqa: E402
from homeassistant.components.lovelace.resources import ResourceStorageCollection  # noqa: E402
from homeassistant.core import HomeAssistant  # noqa: E402

from custom_components.ha_self import async_setup  # noqa: E402
from custom_components.ha_self.frontend import (  # noqa: E402
    CARD_URL,
    CARD_VERSIONED_URL,
    async_register_frontend,
    async_unregister_extra_js,
)


class TestHASelfFrontend(unittest.IsolatedAsyncioTestCase):
    async def test_hasskey_lovelace_data_and_dual_registration(self) -> None:
        ha_frontend.extra_js_urls.clear()
        hass = HomeAssistant()
        res = ResourceStorageCollection()
        hass.data[LOVELACE_DATA] = type("LovelaceData", (), {"mode": "storage", "resources": res})()

        ok = await async_setup(hass, {})
        self.assertTrue(ok)
        self.assertEqual(len(hass.http.static_paths), 1)
        self.assertEqual(hass.http.static_paths[0].url_path, "/ha_self")
        self.assertTrue(Path(hass.http.static_paths[0].path, "homeassistant-card.js").exists())

        out = await async_register_frontend(hass)
        self.assertEqual(out["outcome"], "created")
        self.assertTrue(res.loaded)
        self.assertEqual(res.created, [{"res_type": "module", "url": CARD_VERSIONED_URL}])
        self.assertEqual(ha_frontend.extra_js_urls, [CARD_VERSIONED_URL])

        out2 = await async_register_frontend(hass)
        self.assertEqual(out2["outcome"], "created")
        self.assertEqual(len(res.created), 1)

        async_unregister_extra_js(hass)
        self.assertEqual(ha_frontend.extra_js_urls, [])

    async def test_storage_resource_upgrades_old_version_and_deduplicates(self) -> None:
        ha_frontend.extra_js_urls.clear()
        hass = HomeAssistant()
        res = ResourceStorageCollection(
            [
                {"id": "res_old", "type": "module", "url": f"{CARD_URL}?v=0.9.0"},
                {"id": "res_dup", "type": "module", "url": f"{CARD_URL}?v=0.8.0"},
            ]
        )
        hass.data[LOVELACE_DATA] = type("LL", (), {"mode": "storage", "resources": res})()

        out = await async_register_frontend(hass)
        self.assertEqual(out["outcome"], "updated")
        self.assertEqual(res.deleted, ["res_dup"])
        self.assertEqual(res.updated, [("res_old", {"res_type": "module", "url": CARD_VERSIONED_URL})])

    async def test_yaml_mode_falls_back_to_extra_js_url(self) -> None:
        ha_frontend.extra_js_urls.clear()
        hass = HomeAssistant()
        hass.data[LOVELACE_DATA] = type("LL", (), {"resource_mode": "yaml", "resources": None})()

        out = await async_register_frontend(hass)
        self.assertEqual(out["outcome"], "yaml_mode")
        self.assertEqual(ha_frontend.extra_js_urls, [CARD_VERSIONED_URL])


if __name__ == "__main__":
    unittest.main()
