"""Unit tests for LocalSystemProbe, redaction, SupervisorClient, and RemoteHAClient."""
from __future__ import annotations

from pathlib import Path
import os
import tempfile
import unittest

from tests.ha_stubs import install_ha_stubs

install_ha_stubs()

from custom_components.ha_self.api import (  # noqa: E402
    HASelfAuthError,
    HASelfConnectionError,
    LocalSystemProbe,
    RemoteHAClient,
    SupervisorClient,
    is_corrupted_title,
    normalize_remote_url,
    redact_sensitive,
    sanitize_hardware_model,
)


class _FakeResp:
    def __init__(self, status: int, json_body: object = None, text_body: str = "") -> None:
        self.status = status
        self._json = json_body
        self._text = text_body

    async def __aenter__(self) -> _FakeResp:
        return self

    async def __aexit__(self, *args: object) -> None:
        return None

    async def json(self, content_type: object = None) -> object:
        return self._json

    async def text(self) -> str:
        return self._text


class _FakeSession:
    def __init__(self, routes: dict[tuple[str, str], _FakeResp]) -> None:
        self.routes = routes
        self.calls: list[tuple[str, str, dict[str, object] | None]] = []

    def request(
        self, method: str, url: str, *, headers: object = None, json: object = None, timeout: object = None
    ) -> _FakeResp:
        self.calls.append((method, url, json if isinstance(json, dict) else None))
        return self.routes.get((method, url), _FakeResp(404, {"message": "Not Found"}))

    def get(
        self, url: str, *, headers: object = None, ssl: object = None, timeout: object = None
    ) -> _FakeResp:
        return self.request("GET", url)

    def post(
        self, url: str, *, headers: object = None, json: object = None, ssl: object = None, timeout: object = None
    ) -> _FakeResp:
        return self.request("POST", url, json=json)


class TestApiAndProbes(unittest.IsolatedAsyncioTestCase):
    def test_redaction_and_sanitizers(self) -> None:
        payload = {
            "token": "abc123",
            "nested": {
                "webhook_id": "hook_xyz",
                "latitude": -6.2,
                "longitude": 106.8,
                "mac": "AA:BB:CC:DD:EE:FF",
            },
            "log_line": "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload123.sig456 failed from http://192.168.1.50:8123",
        }
        red = redact_sensitive(payload, redact_ips=True)
        self.assertEqual(red["token"], "***REDACTED***")
        self.assertEqual(red["nested"]["webhook_id"], "***REDACTED***")
        self.assertEqual(red["nested"]["latitude"], "***REDACTED***")
        self.assertEqual(red["nested"]["mac"], "***REDACTED***")
        self.assertNotIn("eyJhbGciOi", red["log_line"])
        self.assertNotIn("192.168.1.50", red["log_line"])

        self.assertEqual(sanitize_hardware_model("cat: /proc/device-tree: No such file"), "")
        self.assertEqual(sanitize_hardware_model("To Be Filled By O.E.M."), "")
        self.assertEqual(sanitize_hardware_model("94"), "")
        self.assertEqual(sanitize_hardware_model("Raspberry Pi 5"), "Raspberry Pi 5")
        self.assertTrue(is_corrupted_title("cat: /sys/class/dmi: No such file or directory"))

        disp, url = normalize_remote_url("192.168.1.50", 8123, use_ssl=False)
        self.assertEqual(disp, "192.168.1.50:8123")
        self.assertEqual(url, "http://192.168.1.50:8123")

    def test_local_system_probe_synthetic_proc_and_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            proc = root / "proc"
            sysfs = root / "sys"
            cfg = root / "config"
            bkp = cfg / "backups"
            (proc / "self").mkdir(parents=True)
            (proc / "net").mkdir(parents=True)
            (sysfs / "class" / "thermal" / "thermal_zone0").mkdir(parents=True)
            cfg.mkdir(parents=True)
            bkp.mkdir(parents=True)

            (proc / "stat").write_text("cpu  1000 0 200 8800 0 0 0 0\n")
            (proc / "meminfo").write_text(
                "MemTotal:       8388608 kB\n"
                "MemAvailable:   4194304 kB\n"
                "SwapTotal:      1048576 kB\n"
                "SwapFree:       1048576 kB\n"
            )
            (proc / "self" / "status").write_text("Name:\tpython3\nVmRSS:\t262144 kB\n")
            (proc / "net" / "dev").write_text(
                "Inter-|   Receive\n"
                " face |bytes packets errs drop fifo frame compressed multicast|bytes packets\n"
                "    lo: 1000 10 0 0 0 0 0 0 1000 10\n"
                "docker0: 5000 10 0 0 0 0 0 0 5000 10\n"
                "  eth0: 1000000 100 0 0 0 0 0 0 500000 50\n"
            )
            (proc / "uptime").write_text("86400.5 12345.0\n")
            (proc / "cpuinfo").write_text("model name\t: Test Quad-Core ARM\n")
            (proc / "mounts").write_text(f"/dev/sda1 {cfg} ext4 rw 0 0\n")
            (sysfs / "class" / "thermal" / "thermal_zone0" / "type").write_text("x86_pkg_temp\n")
            (sysfs / "class" / "thermal" / "thermal_zone0" / "temp").write_text("46500\n")

            (cfg / "home-assistant_v2.db").write_bytes(b"x" * (2 * 1024 * 1024))
            (cfg / "home-assistant_v2.db-wal").write_bytes(b"y" * (512 * 1024))
            (cfg / "home-assistant.log").write_text(
                "2026-12-16 10:00:00 WARNING (MainThread) [test] slow component\n"
                "2026-12-16 10:00:01 ERROR (MainThread) [test] Bearer secretToken123 failed\n"
            )
            (bkp / "backup_01.tar").write_bytes(b"z" * (1024 * 1024))

            probe = LocalSystemProbe(proc_root=proc, sys_root=sysfs)
            first = probe.collect_sync(str(cfg), include_slow=True, backup_dirs=(str(bkp),))

            self.assertEqual(first["memory"]["total_gb"], 8.0)
            self.assertEqual(first["memory"]["used_pct"], 50.0)
            self.assertEqual(first["memory"]["core_rss_mb"], 256.0)
            self.assertEqual(first["cpu"]["temperature"], 46.5)
            self.assertEqual(first["cpu"]["model"], "Test Quad-Core ARM")
            self.assertEqual(first["host_uptime_sec"], 86400)
            self.assertEqual([i["name"] for i in first["network"]["interfaces"]], ["eth0"])
            self.assertTrue(first["recorder"]["db_found"])
            self.assertEqual(first["recorder"]["db_size_mb"], 2.0)
            self.assertEqual(first["recorder"]["wal_size_mb"], 0.5)
            self.assertEqual(first["logs"]["warnings"], 1)
            self.assertEqual(first["logs"]["errors"], 1)
            self.assertNotIn("secretToken123", first["logs"]["recent_errors"][0])
            self.assertEqual(first["backups"]["count"], 1)

            # Update CPU & network counters for second delta sample
            (proc / "stat").write_text("cpu  1400 0 300 9100 0 0 0 0\n")
            (proc / "net" / "dev").write_text(
                "Inter-|   Receive\n"
                " face |bytes\n"
                "  eth0: 3500000 100 0 0 0 0 0 0 1500000 50\n"
            )
            probe._prev_net_ts = (probe._prev_net_ts or 0) - 2.0
            second = probe.collect_sync(str(cfg), include_slow=False)
            self.assertAlmostEqual(second["cpu"]["percent"], 62.5, places=1)
            self.assertGreater(second["network"]["download_mbps"], 5.0)
            self.assertGreater(second["network"]["upload_mbps"], 2.0)

    def test_probe_x86_cpu_model_core_uptime_and_vlan_dedup(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            proc = root / "proc"
            sysfs = root / "sys"
            cfg = root / "config"
            (proc / "self").mkdir(parents=True)
            (proc / "net").mkdir(parents=True)
            sysfs.mkdir(parents=True)
            cfg.mkdir(parents=True)

            # x86_64 cpuinfo puts numeric `model : 94` before `model name`
            (proc / "cpuinfo").write_text(
                "processor\t: 0\n"
                "vendor_id\t: GenuineIntel\n"
                "cpu family\t: 6\n"
                "model\t\t: 94\n"
                "model name\t: Generic x86_64 Processor\n"
            )
            (proc / "meminfo").write_text("MemTotal: 4194304 kB\nMemAvailable: 2097152 kB\n")
            (proc / "uptime").write_text("10000.0 5000.0\n")
            try:
                clk_tck = int(os.sysconf("SC_CLK_TCK"))
            except (AttributeError, ValueError, OSError):
                clk_tck = 100
            start_ticks = 9000 * clk_tck
            fields = ["S"] + ["0"] * 18 + [str(start_ticks), "0", "0"]
            (proc / "self" / "stat").write_text(f"42 (python3 test) {' '.join(fields)}\n")
            (proc / "net" / "dev").write_text(
                "Inter-|   Receive\n"
                " face |bytes packets errs drop fifo frame compressed multicast|bytes packets\n"
                "    lo: 1000 0 0 0 0 0 0 0 1000 0\n"
                "  eth0: 2000000 100 0 0 0 0 0 0 500000 50\n"
                "eth0.20: 1500000 80 0 0 0 0 0 0 400000 40\n"
                "eth0.30: 500000 20 0 0 0 0 0 0 100000 10\n"
                " wlan0: 100000 10 0 0 0 0 0 0 50000 5\n"
            )

            probe = LocalSystemProbe(proc_root=proc, sys_root=sysfs)
            res = probe.collect_sync(str(cfg), include_slow=False)
            self.assertEqual(res["cpu"]["model"], "Generic x86_64 Processor")
            self.assertEqual(res["host_uptime_sec"], 10000)
            self.assertEqual(res["core_uptime_sec"], 1000)
            self.assertEqual([i["name"] for i in res["network"]["interfaces"]], ["eth0", "wlan0"])

    async def test_supervisor_and_remote_clients(self) -> None:
        sup_routes = {
            ("GET", "http://supervisor/core/info"): _FakeResp(
                200, {"result": "ok", "data": {"version": "2026.12.1", "version_latest": "2026.12.2", "update_available": True}}
            ),
            ("GET", "http://supervisor/host/info"): _FakeResp(
                200, {"result": "ok", "data": {"hostname": "ha-node", "operating_system": "Home Assistant OS 14.2", "kernel": "6.12"}}
            ),
            ("GET", "http://supervisor/os/info"): _FakeResp(
                200, {"result": "ok", "data": {"version": "14.2", "board": "generic-x86-64"}}
            ),
            ("GET", "http://supervisor/supervisor/info"): _FakeResp(
                200, {"result": "ok", "data": {"version": "2026.11.0", "healthy": True, "supported": True}}
            ),
            ("GET", "http://supervisor/addons"): _FakeResp(
                200, {"result": "ok", "data": {"addons": [{"slug": "core_mosquitto", "name": "Mosquitto", "state": "started", "version": "6.4.1"}]}}
            ),
            ("GET", "http://supervisor/resolution/info"): _FakeResp(403, {"result": "error"}),
            ("GET", "http://supervisor/backups"): _FakeResp(200, {"result": "ok", "data": {"backups": []}}),
            ("POST", "http://supervisor/addons/core_mosquitto/restart"): _FakeResp(200, {"result": "ok"}),
        }
        sup_session = _FakeSession(sup_routes)
        sup = SupervisorClient(sup_session, token="sup_tok")  # type: ignore[arg-type]
        self.assertTrue(sup.is_available)
        ov = await sup.async_fetch_overview(include_slow=True)
        self.assertTrue(ov["available"])
        self.assertEqual(ov["core_version"], "2026.12.1")
        self.assertEqual(len(ov["addons"]), 1)
        await sup.async_addon_action("core_mosquitto", "restart")
        self.assertEqual(sup_session.calls[-1][1], "http://supervisor/addons/core_mosquitto/restart")

        # Remote HA Client
        rem_routes = {
            ("GET", "http://192.168.1.50:8123/api/"): _FakeResp(200, {"message": "API running."}),
            ("GET", "http://192.168.1.50:8123/api/config"): _FakeResp(
                200, {"location_name": "Remote Home", "version": "2026.12.0", "time_zone": "UTC", "safe_mode": False}
            ),
            ("GET", "http://192.168.1.50:8123/api/states"): _FakeResp(
                200,
                [
                    {"entity_id": "automation.porch", "state": "on", "attributes": {"friendly_name": "Porch Light"}},
                    {"entity_id": "sensor.bad", "state": "unavailable", "attributes": {}},
                    {"entity_id": "sensor.processor_use", "state": "22.5", "attributes": {}},
                ],
            ),
            ("GET", "http://192.168.1.50:8123/api/error_log"): _FakeResp(200, text_body="2026-12-16 ERROR bad\n"),
            ("POST", "http://192.168.1.50:8123/api/services/automation/trigger"): _FakeResp(200, []),
        }
        rem = RemoteHAClient("192.168.1.50", 8123, "llat_secret", _FakeSession(rem_routes))  # type: ignore[arg-type]
        val = await rem.validate()
        self.assertEqual(val["location_name"], "Remote Home")
        snap = await rem.fetch_snapshot()
        self.assertEqual(snap["cpu"]["percent"], 22.5)
        self.assertEqual(snap["entities"]["unavailable"], 1)
        self.assertEqual(snap["automations"]["enabled"], 1)
        self.assertEqual(snap["storage"]["logs"]["errors"], 1)

        bad_rem = RemoteHAClient(
            "192.168.1.50",
            8123,
            "bad",
            _FakeSession({("GET", "http://192.168.1.50:8123/api/"): _FakeResp(401)}),  # type: ignore[arg-type]
        )
        with self.assertRaises(HASelfAuthError):
            await bad_rem.validate()

        offline_rem = RemoteHAClient("192.168.1.50", 8123, "tok", _FakeSession({}))  # type: ignore[arg-type]
        with self.assertRaises(HASelfConnectionError):
            await offline_rem.validate()


if __name__ == "__main__":
    unittest.main()
