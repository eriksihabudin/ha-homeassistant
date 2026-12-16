#!/usr/bin/env python3
"""Standalone CLI diagnostic tester for Home Assistant Self telemetry & remote REST API.

Uses only the Python standard library (zero external dependencies) and redacts secrets.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import platform
import re
import socket
import ssl
import sys
import time
from typing import Any
import urllib.error
import urllib.request

_SENSITIVE_KEYS = {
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
    "mac",
    "serial",
}

_BEARER_RE = re.compile(r"(?i)\b(Bearer\s+)[A-Za-z0-9\-._~+/]+=*")
_JWT_RE = re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b")


def redact(obj: Any) -> Any:
    """Redact sensitive tokens, coordinates, MACs, and JWTs from CLI output."""
    if isinstance(obj, dict):
        return {
            k: ("***REDACTED***" if str(k).lower() in _SENSITIVE_KEYS else redact(v))
            for k, v in obj.items()
        }
    if isinstance(obj, list):
        return [redact(x) for x in obj]
    if isinstance(obj, str):
        cleaned = _BEARER_RE.sub(r"\1***REDACTED***", obj)
        return _JWT_RE.sub("***REDACTED_JWT***", cleaned)
    return obj


def probe_local(config_dir: str) -> dict[str, Any]:
    """Collect a zero-dependency local Linux/HA runtime summary."""
    proc = Path("/proc")
    sys_dir = Path("/sys")

    def read_text(path: Path) -> str:
        try:
            return path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            return ""

    # CPU snapshot
    def cpu_snap() -> tuple[int, int] | None:
        for line in read_text(proc / "stat").splitlines():
            if line.startswith("cpu "):
                nums = [int(x) for x in line.split()[1:]]
                idle = nums[3] + (nums[4] if len(nums) > 4 else 0)
                return sum(nums), idle
        return None

    c1 = cpu_snap()
    cpu_pct = 0.0
    if c1 is not None:
        time.sleep(0.05)
        c2 = cpu_snap()
        if c2 is not None and (c2[0] - c1[0]) > 0:
            cpu_pct = round(((c2[0] - c1[0]) - (c2[1] - c1[1])) / (c2[0] - c1[0]) * 100.0, 1)

    # Memory
    mem: dict[str, int] = {}
    for line in read_text(proc / "meminfo").splitlines():
        if ":" in line:
            k, rest = line.split(":", 1)
            parts = rest.strip().split()
            if parts:
                mem[k.strip()] = int(parts[0]) * 1024
    total_b = mem.get("MemTotal", 0)
    avail_b = mem.get("MemAvailable", mem.get("MemFree", 0))
    used_b = max(0, total_b - avail_b)

    # Storage
    cfg_path = Path(config_dir)
    target_path = cfg_path if cfg_path.exists() else Path("/")
    vfs = os.statvfs(target_path)
    st_total = vfs.f_blocks * vfs.f_frsize
    st_free = vfs.f_bavail * vfs.f_frsize
    st_used = max(0, st_total - (vfs.f_bfree * vfs.f_frsize))

    # Thermal
    cpu_temp: float | None = None
    thermal_dir = sys_dir / "class" / "thermal"
    if thermal_dir.is_dir():
        for zone in sorted(thermal_dir.glob("thermal_zone*")):
            raw = read_text(zone / "temp").strip()
            if raw:
                val = float(raw)
                t_c = val / 1000.0 if val > 200 else val
                if 5.0 <= t_c <= 125.0:
                    cpu_temp = round(t_c, 1)
                    break

    db_file = cfg_path / "home-assistant_v2.db"
    return {
        "hostname": socket.gethostname(),
        "arch": platform.machine(),
        "kernel": platform.release(),
        "python": platform.python_version(),
        "cpu_cores": os.cpu_count() or 1,
        "cpu_percent": cpu_pct,
        "cpu_temp_c": cpu_temp,
        "memory_used_gb": round(used_b / (1024**3), 2),
        "memory_total_gb": round(total_b / (1024**3), 2),
        "storage_path": str(target_path),
        "storage_used_gb": round(st_used / (1024**3), 2),
        "storage_total_gb": round(st_total / (1024**3), 2),
        "storage_free_gb": round(st_free / (1024**3), 2),
        "recorder_db_found": db_file.is_file(),
        "recorder_db_mb": round(db_file.stat().st_size / (1024**2), 2) if db_file.is_file() else 0.0,
    }


def probe_remote(host: str, port: int, token: str, use_ssl: bool, verify_ssl: bool) -> dict[str, Any]:
    scheme = "https" if use_ssl else "http"
    url = f"{scheme}://{host}:{port}/api/config"
    ctx = None
    if use_ssl and not verify_ssl:
        ctx = ssl._create_unverified_context()
    req = urllib.request.Request(
        url,
        headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=8, context=ctx) as resp:
            payload = json.loads(resp.read().decode("utf-8", errors="replace"))
            return {"status": resp.status, "config": redact(payload)}
    except urllib.error.HTTPError as err:
        return {"status": err.code, "error": str(err)}
    except urllib.error.URLError as err:
        return {"status": 0, "error": str(err)}


def main() -> int:
    parser = argparse.ArgumentParser(description="Test local HA Self telemetry or remote HA REST API")
    parser.add_argument("--config-dir", default="/config", help="Path to Home Assistant config directory")
    parser.add_argument("--host", help="Optional remote Home Assistant host/IP")
    parser.add_argument("--port", type=int, default=8123, help="Remote HA port (default 8123)")
    parser.add_argument("--token", default="", help="Remote HA Long-Lived Access Token")
    parser.add_argument("--ssl", action="store_true", help="Use HTTPS for remote HA")
    parser.add_argument("--verify-ssl", action="store_true", help="Verify TLS certificates")
    parser.add_argument("--json-summary", action="store_true", help="Print formatted JSON summary")
    args = parser.parse_args()

    result: dict[str, Any] = {"local_probe": probe_local(args.config_dir)}
    if args.host:
        result["remote_probe"] = probe_remote(
            args.host, args.port, args.token, args.ssl, args.verify_ssl
        )

    if args.json_summary:
        print(json.dumps(redact(result), indent=2, ensure_ascii=False))
    else:
        lp = result["local_probe"]
        print(
            f"Local Host: {lp['hostname']} ({lp['arch']}, kernel {lp['kernel']})\n"
            f"CPU: {lp['cpu_percent']}% ({lp['cpu_cores']} cores)"
            + (f", Temp {lp['cpu_temp_c']} C" if lp["cpu_temp_c"] is not None else "")
            + f"\nRAM: {lp['memory_used_gb']} / {lp['memory_total_gb']} GB\n"
            f"Storage ({lp['storage_path']}): {lp['storage_used_gb']} / {lp['storage_total_gb']} GB "
            f"(Free {lp['storage_free_gb']} GB)"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
