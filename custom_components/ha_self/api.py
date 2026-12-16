"""Local Linux/HA telemetry collector, Supervisor client, and Remote HA REST client."""
from __future__ import annotations

import asyncio
from datetime import UTC, datetime
import logging
import os
from pathlib import Path
import platform
import re
import socket
import time
from typing import TYPE_CHECKING, Any
from urllib.parse import urlsplit

try:
    import aiohttp
except ImportError:  # pragma: no cover - fallback when running standalone without HA
    aiohttp = None  # type: ignore[assignment]

    class _FallbackClientError(Exception):
        pass

    class _FallbackClientTimeout:
        def __init__(self, total: float | None = None) -> None:
            self.total = total

    _CLIENT_ERROR: tuple[type[BaseException], ...] = (_FallbackClientError,)
    _TIMEOUT_FACTORY = _FallbackClientTimeout
else:
    _CLIENT_ERROR = (aiohttp.ClientError,)
    _TIMEOUT_FACTORY = aiohttp.ClientTimeout

if TYPE_CHECKING:
    import aiohttp as aiohttp_types

from .const import DEFAULT_PORT, SUPERVISOR_URL

_LOGGER = logging.getLogger(__name__)

_BYTES_PER_GB = 1024**3
_BYTES_PER_MB = 1024**2
_LOG_TAIL_BYTES = 65536

_VIRTUAL_IFACE_PREFIXES = (
    "lo",
    "docker",
    "veth",
    "br-",
    "virbr",
    "tun",
    "tap",
    "wg",
    "zt",
    "tailscale",
    "hassio",
    "cni",
    "flannel",
    "kube",
)

_SENSITIVE_KEYS = {
    "token",
    "access_token",
    "refresh_token",
    "supervisor_token",
    "password",
    "pass",
    "pwd",
    "secret",
    "api_key",
    "webhook_id",
    "latitude",
    "longitude",
    "elevation",
    "mac",
    "serial",
    "serial_num",
    "serial_number",
    "internal_url",
    "external_url",
    "private_key",
    "authorization",
    "cookie",
    "session",
    "sid",
}

_SENSITIVE_KEY_PARTS = (
    "password",
    "token",
    "secret",
    "api_key",
    "webhook_id",
    "private_key",
)

_BEARER_RE = re.compile(r"(?i)\b(Bearer\s+)[A-Za-z0-9\-._~+/]+=*")
_JWT_RE = re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b")
_MAC_RE = re.compile(r"\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b")
_URL_IP_RE = re.compile(r"(https?://)(\d{1,3}(?:\.\d{1,3}){3})(:\d+)?")
_RAW_IPV4_RE = re.compile(r"\b\d{1,3}(?:\.\d{1,3}){3}\b")

_PREFERRED_THERMAL_TYPES = (
    "x86_pkg_temp",
    "cpu-thermal",
    "cpu_thermal",
    "soc_thermal",
    "k10temp",
    "coretemp",
    "acpitz",
)


class HASelfError(Exception):
    """Base error for Home Assistant Self integration."""


class HASelfAuthError(HASelfError):
    """Raised when remote credentials/token are invalid."""


class HASelfConnectionError(HASelfError):
    """Raised when Supervisor or Remote HA API cannot be reached."""


def redact_string_secrets(text: str, *, redact_ips: bool = False) -> str:
    """Redact Bearer tokens, JWTs, MAC addresses, and optional IPv4 literals in strings."""
    cleaned = _BEARER_RE.sub(r"\1***REDACTED***", str(text))
    cleaned = _JWT_RE.sub("***REDACTED_JWT***", cleaned)
    cleaned = _MAC_RE.sub("**REDACTED_MAC**", cleaned)
    if redact_ips:
        cleaned = _URL_IP_RE.sub(r"\1***REDACTED_HOST***\3", cleaned)
        cleaned = _RAW_IPV4_RE.sub("***REDACTED_IP***", cleaned)
    return cleaned


def redact_sensitive(obj: Any, *, redact_ips: bool = False) -> Any:
    """Recursively redact sensitive keys and string secrets."""
    if isinstance(obj, dict):
        out: dict[str, Any] = {}
        for key, val in obj.items():
            key_low = str(key).lower()
            if key_low in _SENSITIVE_KEYS or any(part in key_low for part in _SENSITIVE_KEY_PARTS):
                out[key] = "***REDACTED***"
            else:
                out[key] = redact_sensitive(val, redact_ips=redact_ips)
        return out
    if isinstance(obj, list):
        return [redact_sensitive(item, redact_ips=redact_ips) for item in obj]
    if isinstance(obj, tuple):
        return [redact_sensitive(item, redact_ips=redact_ips) for item in obj]
    if isinstance(obj, str):
        return redact_string_secrets(obj, redact_ips=redact_ips)
    return obj


def sanitize_hardware_model(value: Any) -> str:
    """Validate and clean a hardware/device model string."""
    if not isinstance(value, str):
        return ""
    text = value.strip()
    if not text or "\n" in text or "\r" in text or text.isdigit():
        return ""
    low = text.lower()
    if any(
        err in low
        for err in (
            "cat:",
            "no such file",
            "/proc/",
            "/sys/",
            "permission denied",
            "command not found",
            "error:",
            "not found",
        )
    ):
        return ""
    if low in (
        "unknown",
        "none",
        "n/a",
        "default string",
        "to be filled by o.e.m.",
        "system product name",
    ):
        return ""
    return text


def is_corrupted_title(value: Any) -> bool:
    """Return True if a stored title contains shell stderr noise."""
    if not isinstance(value, str):
        return False
    text = value.strip()
    if not text:
        return False
    if "\n" in text or "\r" in text:
        return True
    low = text.lower()
    return any(
        err in low
        for err in (
            "cat:",
            "no such file",
            "/proc/",
            "/sys/",
            "permission denied",
            "command not found",
        )
    )


def _safe_float(value: Any, default: float = 0.0) -> float:
    if value is None or value == "":
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _safe_int(value: Any, default: int = 0) -> int:
    if value is None or value == "":
        return default
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return default


def _is_virtual_iface(name: str) -> bool:
    low = name.strip().lower()
    return any(low == prefix or low.startswith(prefix) for prefix in _VIRTUAL_IFACE_PREFIXES)


def normalize_remote_url(
    host: str,
    port: int | None = None,
    use_ssl: bool = False,
) -> tuple[str, str]:
    """Normalize remote HA host, port, and scheme into `(display_host, base_url)`."""
    raw = str(host or "").strip().rstrip("/")
    if not raw:
        raise HASelfConnectionError("Host cannot be empty")

    scheme = "https" if use_ssl else "http"
    if raw.startswith(("http://", "https://")):
        parsed = urlsplit(raw)
        scheme = parsed.scheme.lower()
        hostname = parsed.hostname or raw
        eff_port = parsed.port if parsed.port is not None else (int(port) if port else DEFAULT_PORT)
    else:
        parsed = urlsplit(f"{scheme}://{raw}")
        hostname = parsed.hostname or raw
        eff_port = parsed.port if parsed.port is not None else (int(port) if port else DEFAULT_PORT)

    netloc_host = f"[{hostname}]" if ":" in hostname and not hostname.startswith("[") else hostname
    if (scheme == "http" and eff_port == 80) or (scheme == "https" and eff_port == 443):
        base_url = f"{scheme}://{netloc_host}"
        display_host = hostname
    else:
        base_url = f"{scheme}://{netloc_host}:{eff_port}"
        display_host = f"{hostname}:{eff_port}"
    return display_host, base_url


class LocalSystemProbe:
    """Synchronous Linux/container system telemetry collector (run in executor only)."""

    def __init__(
        self,
        proc_root: Path | str = "/proc",
        sys_root: Path | str = "/sys",
    ) -> None:
        self._proc = Path(proc_root)
        self._sys = Path(sys_root)
        self._prev_cpu: tuple[int, int] | None = None
        self._prev_net: dict[str, tuple[int, int]] | None = None
        self._prev_net_ts: float | None = None
        self._start_monotonic = time.monotonic()

    def _read_text(self, path: Path) -> str:
        try:
            return path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            return ""

    def _parse_cpu_sample(self) -> tuple[int, int] | None:
        text = self._read_text(self._proc / "stat")
        for line in text.splitlines():
            if line.startswith("cpu "):
                parts = line.split()
                nums = [_safe_int(x) for x in parts[1:]]
                if len(nums) >= 4:
                    idle = nums[3] + (nums[4] if len(nums) > 4 else 0)
                    total = sum(nums)
                    return total, idle
                break
        return None

    def _collect_cpu(self) -> dict[str, Any]:
        cores = os.cpu_count() or 1
        load_1m, load_5m, load_15m = 0.0, 0.0, 0.0
        try:
            l1, l5, l15 = os.getloadavg()
            load_1m, load_5m, load_15m = round(l1, 2), round(l5, 2), round(l15, 2)
        except OSError:
            pass

        sample = self._parse_cpu_sample()
        cpu_pct = 0.0
        if sample is not None:
            if self._prev_cpu is None:
                time.sleep(0.04)
                second = self._parse_cpu_sample()
                if second is not None:
                    d_total = second[0] - sample[0]
                    d_idle = second[1] - sample[1]
                    if d_total > 0:
                        cpu_pct = round(max(0.0, min(100.0, ((d_total - d_idle) / d_total) * 100.0)), 1)
                    else:
                        cpu_pct = round(min(100.0, (load_1m / max(1, cores)) * 100.0), 1)
                    sample = second
                else:
                    cpu_pct = round(min(100.0, (load_1m / max(1, cores)) * 100.0), 1)
            else:
                d_total = sample[0] - self._prev_cpu[0]
                d_idle = sample[1] - self._prev_cpu[1]
                if d_total > 0:
                    cpu_pct = round(max(0.0, min(100.0, ((d_total - d_idle) / d_total) * 100.0)), 1)
                else:
                    cpu_pct = round(min(100.0, (load_1m / max(1, cores)) * 100.0), 1)
            self._prev_cpu = sample
        else:
            cpu_pct = round(min(100.0, (load_1m / max(1, cores)) * 100.0), 1)

        cpu_model = ""
        fallback_model = ""
        cpuinfo = self._read_text(self._proc / "cpuinfo")
        for line in cpuinfo.splitlines():
            if ":" not in line:
                continue
            key_raw, val_raw = line.split(":", 1)
            key = key_raw.strip().lower()
            if key == "model name":
                cand = sanitize_hardware_model(val_raw)
                if cand:
                    cpu_model = cand
                    break
            elif not fallback_model and key in ("hardware", "model", "processor"):
                cand = sanitize_hardware_model(val_raw)
                if cand:
                    fallback_model = cand
        if not cpu_model:
            cpu_model = fallback_model

        return {
            "percent": cpu_pct,
            "cores": cores,
            "load_1m": load_1m,
            "load_5m": load_5m,
            "load_15m": load_15m,
            "model": cpu_model or None,
            "temperature": self._read_cpu_temperature(),
        }

    def _read_cpu_temperature(self) -> float | None:
        thermal_dir = self._sys / "class" / "thermal"
        candidates: list[tuple[int, float]] = []
        if thermal_dir.is_dir():
            for zone in sorted(thermal_dir.glob("thermal_zone*")):
                t_raw = self._read_text(zone / "temp").strip()
                if not t_raw:
                    continue
                val = _safe_float(t_raw, -1.0)
                temp_c = val / 1000.0 if val > 200 else val
                if 5.0 <= temp_c <= 125.0:
                    z_type = self._read_text(zone / "type").strip().lower()
                    priority = 0
                    for idx, pref in enumerate(_PREFERRED_THERMAL_TYPES):
                        if pref in z_type:
                            priority = 100 - idx
                            break
                    candidates.append((priority, round(temp_c, 1)))

        hwmon_dir = self._sys / "class" / "hwmon"
        if hwmon_dir.is_dir():
            for hwmon in sorted(hwmon_dir.glob("hwmon*")):
                hw_name = self._read_text(hwmon / "name").strip().lower()
                for temp_file in sorted(hwmon.glob("temp*_input")):
                    val = _safe_float(self._read_text(temp_file).strip(), -1.0)
                    temp_c = val / 1000.0 if val > 200 else val
                    if 5.0 <= temp_c <= 125.0:
                        priority = 90 if any(k in hw_name for k in ("coretemp", "k10temp", "cpu")) else 10
                        candidates.append((priority, round(temp_c, 1)))

        if not candidates:
            return None
        candidates.sort(key=lambda item: item[0], reverse=True)
        return candidates[0][1]

    def _collect_memory(self) -> dict[str, Any]:
        meminfo = self._read_text(self._proc / "meminfo")
        parsed: dict[str, int] = {}
        for line in meminfo.splitlines():
            if ":" not in line:
                continue
            key, rest = line.split(":", 1)
            parts = rest.strip().split()
            if parts:
                parsed[key.strip()] = _safe_int(parts[0]) * 1024  # kB -> bytes

        total_b = parsed.get("MemTotal", 0)
        avail_b = parsed.get("MemAvailable", 0)
        if avail_b <= 0:
            avail_b = (
                parsed.get("MemFree", 0)
                + parsed.get("Buffers", 0)
                + parsed.get("Cached", 0)
            )
        used_b = max(0, total_b - avail_b) if total_b > 0 else 0
        used_pct = round((used_b / total_b) * 100.0, 1) if total_b > 0 else 0.0

        swap_total = parsed.get("SwapTotal", 0)
        swap_free = parsed.get("SwapFree", 0)
        swap_pct = (
            round((max(0, swap_total - swap_free) / swap_total) * 100.0, 1)
            if swap_total > 0
            else 0.0
        )

        core_rss_mb: float | None = None
        status_text = self._read_text(self._proc / "self" / "status")
        for line in status_text.splitlines():
            if line.startswith("VmRSS:") and ":" in line:
                parts = line.split(":", 1)[1].strip().split()
                if parts:
                    core_rss_mb = round(_safe_float(parts[0]) / 1024.0, 1)
                break

        return {
            "used_pct": used_pct,
            "used_gb": round(used_b / _BYTES_PER_GB, 2) if total_b else 0.0,
            "total_gb": round(total_b / _BYTES_PER_GB, 2) if total_b else 0.0,
            "available_gb": round(avail_b / _BYTES_PER_GB, 2) if total_b else 0.0,
            "core_rss_mb": core_rss_mb,
            "swap_used_pct": swap_pct,
        }

    def _collect_network(self) -> dict[str, Any]:
        net_text = self._read_text(self._proc / "net" / "dev")
        now = time.monotonic()
        raw_ifaces: dict[str, tuple[int, int]] = {}
        for line in net_text.splitlines()[2:]:
            if ":" not in line:
                continue
            iface, stats = line.split(":", 1)
            iface_name = iface.strip().split("@", 1)[0]
            fields = stats.split()
            if len(fields) >= 9:
                rx_bytes = _safe_int(fields[0])
                tx_bytes = _safe_int(fields[8])
                raw_ifaces[iface_name] = (rx_bytes, tx_bytes)

        physical = {
            k: v
            for k, v in raw_ifaces.items()
            if not _is_virtual_iface(k)
            and not ("." in k and k.split(".", 1)[0] in raw_ifaces)
        }
        selected = physical if physical else {k: v for k, v in raw_ifaces.items() if k != "lo"}

        rx_bps = 0.0
        tx_bps = 0.0
        if self._prev_net is not None and self._prev_net_ts is not None:
            dt = now - self._prev_net_ts
            if dt > 0.05:
                rx_delta = 0
                tx_delta = 0
                for name, (rx_cur, tx_cur) in selected.items():
                    if name in self._prev_net:
                        rx_old, tx_old = self._prev_net[name]
                        if rx_cur >= rx_old:
                            rx_delta += rx_cur - rx_old
                        if tx_cur >= tx_old:
                            tx_delta += tx_cur - tx_old
                rx_bps = rx_delta / dt
                tx_bps = tx_delta / dt

        self._prev_net = selected
        self._prev_net_ts = now

        iface_names = sorted(selected.keys())
        return {
            "download_mbps": round((rx_bps * 8.0) / 1_000_000.0, 2),
            "upload_mbps": round((tx_bps * 8.0) / 1_000_000.0, 2),
            "rx_bytes_per_sec": round(rx_bps, 1),
            "tx_bytes_per_sec": round(tx_bps, 1),
            "interfaces": [{"name": n} for n in iface_names],
        }

    def _read_mounts_fs_types(self) -> dict[str, str]:
        mounts_text = self._read_text(self._proc / "mounts")
        fs_map: dict[str, str] = {}
        for line in mounts_text.splitlines():
            parts = line.split()
            if len(parts) >= 3:
                fs_map[parts[1]] = parts[2]
        return fs_map

    def _collect_storage(self, config_dir: str) -> tuple[dict[str, Any], list[dict[str, Any]]]:
        fs_map = self._read_mounts_fs_types()
        probe_targets = [
            (config_dir or "/config", "Config"),
            ("/backup", "Backup"),
            ("/share", "Share"),
            ("/media", "Media"),
            ("/data", "Data"),
            ("/", "System"),
        ]
        seen_devs: set[int] = set()
        volumes: list[dict[str, Any]] = []

        for path_str, label in probe_targets:
            path_obj = Path(path_str)
            if not path_obj.exists():
                continue
            try:
                st_info = os.stat(path_obj)
                if st_info.st_dev in seen_devs:
                    continue
                seen_devs.add(st_info.st_dev)
                vfs = os.statvfs(path_obj)
            except OSError:
                continue

            total_b = vfs.f_blocks * vfs.f_frsize
            if total_b <= 0:
                continue
            free_b = vfs.f_bavail * vfs.f_frsize
            avail_or_free = vfs.f_bfree * vfs.f_frsize
            used_b = max(0, total_b - avail_or_free)
            used_pct = round((used_b / total_b) * 100.0, 1)
            fs_type = fs_map.get(str(path_obj), fs_map.get("/", "ext4"))
            vol_id = re.sub(r"[^a-z0-9]+", "_", label.lower()).strip("_") or "vol"
            volumes.append(
                {
                    "id": vol_id,
                    "name": label,
                    "mount_point": str(path_obj),
                    "fs_type": fs_type,
                    "used_gb": round(used_b / _BYTES_PER_GB, 2),
                    "total_gb": round(total_b / _BYTES_PER_GB, 2),
                    "free_gb": round(free_b / _BYTES_PER_GB, 2),
                    "used_pct": used_pct,
                    "healthy": used_pct < 92.0,
                    "is_system": str(path_obj) == "/",
                }
            )

        primary = volumes[0] if volumes else {}
        summary = {
            "used_gb": primary.get("used_gb", 0.0),
            "total_gb": primary.get("total_gb", 0.0),
            "free_gb": primary.get("free_gb", 0.0),
            "used_pct": primary.get("used_pct", 0.0),
            "healthy": all(v.get("healthy", True) for v in volumes) if volumes else True,
        }
        return summary, volumes

    def _collect_recorder(self, config_dir: str) -> dict[str, Any]:
        cfg = Path(config_dir or "/config")
        db_path = cfg / "home-assistant_v2.db"
        wal_path = cfg / "home-assistant_v2.db-wal"
        shm_path = cfg / "home-assistant_v2.db-shm"
        db_size_b = 0
        wal_size_b = 0
        db_found = False
        try:
            if db_path.is_file():
                db_found = True
                db_size_b = db_path.stat().st_size
            if wal_path.is_file():
                wal_size_b += wal_path.stat().st_size
            if shm_path.is_file():
                wal_size_b += shm_path.stat().st_size
        except OSError:
            pass
        return {
            "engine": "SQLite",
            "db_found": db_found,
            "db_size_mb": round(db_size_b / _BYTES_PER_MB, 2),
            "wal_size_mb": round(wal_size_b / _BYTES_PER_MB, 2),
        }

    def _collect_logs(self, config_dir: str) -> dict[str, Any]:
        log_path = Path(config_dir or "/config") / "home-assistant.log"
        size_mb = 0.0
        warnings = 0
        errors = 0
        recent_errors: list[str] = []
        try:
            if log_path.is_file():
                st = log_path.stat()
                size_mb = round(st.st_size / _BYTES_PER_MB, 2)
                with log_path.open("rb") as fh:
                    if st.st_size > _LOG_TAIL_BYTES:
                        fh.seek(st.st_size - _LOG_TAIL_BYTES)
                    tail = fh.read().decode("utf-8", errors="replace")
                for line in tail.splitlines():
                    if " WARNING " in line:
                        warnings += 1
                    elif " ERROR " in line or " CRITICAL " in line:
                        errors += 1
                        recent_errors.append(redact_string_secrets(line.strip()[:220], redact_ips=True))
        except OSError:
            pass
        return {
            "log_size_mb": size_mb,
            "warnings": warnings,
            "errors": errors,
            "issues_total": warnings + errors,
            "recent_errors": recent_errors[-5:],
        }

    def _collect_local_backups(
        self, config_dir: str, backup_dirs: tuple[str, ...] | None = None
    ) -> dict[str, Any]:
        dirs = backup_dirs or (str(Path(config_dir or "/config") / "backups"), "/backup")
        seen_paths: set[str] = set()
        items: list[dict[str, Any]] = []
        total_bytes = 0
        for d_str in dirs:
            d_path = Path(d_str)
            if not d_path.is_dir():
                continue
            try:
                for entry in d_path.glob("*.tar"):
                    if not entry.is_file():
                        continue
                    resolved = str(entry.resolve())
                    if resolved in seen_paths:
                        continue
                    seen_paths.add(resolved)
                    st = entry.stat()
                    total_bytes += st.st_size
                    items.append(
                        {
                            "slug": entry.stem,
                            "name": entry.stem,
                            "size_mb": round(st.st_size / _BYTES_PER_MB, 1),
                            "date": datetime.fromtimestamp(st.st_mtime, tz=UTC).isoformat(),
                            "_mtime": st.st_mtime,
                            "type": "local",
                        }
                    )
            except OSError:
                continue

        items.sort(key=lambda b: b["_mtime"], reverse=True)
        cleaned = [{k: v for k, v in item.items() if k != "_mtime"} for item in items[:10]]
        latest = cleaned[0] if cleaned else {}
        return {
            "count": len(items),
            "total_size_gb": round(total_bytes / _BYTES_PER_GB, 2),
            "latest_name": latest.get("name"),
            "latest_date": latest.get("date"),
            "items": cleaned,
        }

    def _collect_uptime(self) -> tuple[int, int]:
        core_uptime = max(0, int(time.monotonic() - self._start_monotonic))
        host_uptime_f = 0.0
        uptime_text = self._read_text(self._proc / "uptime").strip()
        if uptime_text:
            first = uptime_text.split()[0]
            parsed_f = _safe_float(first, 0.0)
            if parsed_f > 0:
                host_uptime_f = parsed_f

        host_uptime = int(host_uptime_f) if host_uptime_f > 0 else core_uptime

        stat_text = self._read_text(self._proc / "self" / "stat").strip()
        rpar = stat_text.rfind(")")
        if rpar != -1 and host_uptime_f > 0:
            after = stat_text[rpar + 2 :].split()
            if len(after) > 19:
                start_ticks = _safe_int(after[19], -1)
                try:
                    clk_tck = int(os.sysconf("SC_CLK_TCK"))
                except (AttributeError, ValueError, OSError):
                    clk_tck = 100
                if start_ticks >= 0 and clk_tck > 0:
                    core_uptime = max(0, int(host_uptime_f - (start_ticks / float(clk_tck))))

        return core_uptime, host_uptime

    def collect_sync(
        self,
        config_dir: str,
        *,
        include_slow: bool = True,
        backup_dirs: tuple[str, ...] | None = None,
    ) -> dict[str, Any]:
        """Collect all Linux/container metrics synchronously (executor-only)."""
        cpu = self._collect_cpu()
        memory = self._collect_memory()
        network = self._collect_network()
        summary, volumes = self._collect_storage(config_dir)
        core_uptime, host_uptime = self._collect_uptime()

        out: dict[str, Any] = {
            "cpu": cpu,
            "memory": memory,
            "network": network,
            "storage_summary": summary,
            "volumes": volumes,
            "core_uptime_sec": core_uptime,
            "host_uptime_sec": host_uptime,
            "hostname": socket.gethostname(),
            "arch": platform.machine(),
            "kernel_version": platform.release(),
            "python_version": platform.python_version(),
            "in_container": Path("/.dockerenv").exists() or bool(os.environ.get("container")),
        }
        if include_slow:
            out["recorder"] = self._collect_recorder(config_dir)
            out["logs"] = self._collect_logs(config_dir)
            out["backups"] = self._collect_local_backups(config_dir, backup_dirs=backup_dirs)
        return out


class SupervisorClient:
    """Async client for Home Assistant Supervisor internal API (`http://supervisor`)."""

    def __init__(self, session: Any, token: str | None = None) -> None:
        self._session = session
        self._token = token if token is not None else os.environ.get("SUPERVISOR_TOKEN", "")

    @property
    def is_available(self) -> bool:
        return bool(self._token)

    async def _request(
        self, method: str, path: str, payload: dict[str, Any] | None = None
    ) -> dict[str, Any] | None:
        if not self._token:
            return None
        url = f"{SUPERVISOR_URL}{path}"
        headers = {"Authorization": f"Bearer {self._token}"}
        try:
            async with self._session.request(
                method,
                url,
                headers=headers,
                json=payload,
                timeout=_TIMEOUT_FACTORY(total=8),
            ) as resp:
                if resp.status >= 400:
                    _LOGGER.debug("Supervisor %s %s returned HTTP %s", method, path, resp.status)
                    return None
                body = await resp.json(content_type=None)
                if isinstance(body, dict) and "data" in body and body.get("result") == "ok":
                    data = body.get("data")
                    return data if isinstance(data, dict) else {"value": data}
                return body if isinstance(body, dict) else None
        except (*_CLIENT_ERROR, asyncio.TimeoutError, ValueError) as err:
            _LOGGER.debug("Supervisor %s %s failed: %s", method, path, err)
            return None

    async def async_fetch_overview(self, *, include_slow: bool = True) -> dict[str, Any]:
        """Fetch Supervisor core/host/os/resolution/add-on/backup telemetry gracefully."""
        if not self._token:
            return {"available": False}

        core_info, host_info, os_info, sup_info = await asyncio.gather(
            self._request("GET", "/core/info"),
            self._request("GET", "/host/info"),
            self._request("GET", "/os/info"),
            self._request("GET", "/supervisor/info"),
        )
        if not any((core_info, host_info, os_info, sup_info)):
            return {"available": False}

        addons_data: dict[str, Any] | None = None
        resolution_data: dict[str, Any] | None = None
        backups_data: dict[str, Any] | None = None
        if include_slow:
            addons_data, resolution_data, backups_data = await asyncio.gather(
                self._request("GET", "/addons"),
                self._request("GET", "/resolution/info"),
                self._request("GET", "/backups"),
            )

        addons_list: list[dict[str, Any]] = []
        if isinstance(addons_data, dict):
            for item in addons_data.get("addons", []) or []:
                if not isinstance(item, dict):
                    continue
                slug = str(item.get("slug") or "").strip()
                if not slug:
                    continue
                state = str(item.get("state") or "stopped").lower()
                addons_list.append(
                    {
                        "slug": slug,
                        "name": str(item.get("name") or slug),
                        "version": str(item.get("version") or ""),
                        "version_latest": str(item.get("version_latest") or ""),
                        "update_available": bool(item.get("update_available")),
                        "running": state == "started",
                        "state": state,
                        "repository": str(item.get("repository") or ""),
                    }
                )

        sup_backups: list[dict[str, Any]] = []
        if isinstance(backups_data, dict):
            for b in backups_data.get("backups", []) or []:
                if not isinstance(b, dict):
                    continue
                sup_backups.append(
                    {
                        "slug": str(b.get("slug") or ""),
                        "name": str(b.get("name") or b.get("slug") or "Backup"),
                        "size_mb": round(_safe_float(b.get("size")) * 1024.0, 1)
                        if _safe_float(b.get("size")) < 50
                        else round(_safe_float(b.get("size")), 1),
                        "date": str(b.get("date") or ""),
                        "type": str(b.get("type") or "full"),
                    }
                )

        res = resolution_data if isinstance(resolution_data, dict) else {}
        return {
            "available": True,
            "core_version": (core_info or {}).get("version"),
            "latest_core_version": (core_info or {}).get("version_latest"),
            "core_update": bool((core_info or {}).get("update_available")),
            "hostname": (host_info or {}).get("hostname"),
            "operating_system": (host_info or {}).get("operating_system"),
            "kernel": (host_info or {}).get("kernel"),
            "chassis": sanitize_hardware_model((host_info or {}).get("chassis")),
            "os_version": (os_info or {}).get("version"),
            "os_latest": (os_info or {}).get("version_latest"),
            "os_update": bool((os_info or {}).get("update_available")),
            "board": sanitize_hardware_model((os_info or {}).get("board")),
            "supervisor_version": (sup_info or {}).get("version"),
            "healthy": bool((sup_info or {}).get("healthy", True)),
            "supported": bool((sup_info or {}).get("supported", True)),
            "unsupported_reasons": list(res.get("unsupported") or []),
            "unhealthy_reasons": list(res.get("unhealthy") or []),
            "addons": addons_list,
            "backups": sup_backups,
        }

    async def async_addon_action(self, slug: str, action: str) -> dict[str, Any] | None:
        """Invoke Supervisor add-on lifecycle action (`start`, `stop`, `restart`, `update`)."""
        if action not in ("start", "stop", "restart", "update"):
            raise HASelfError(f"Unsupported add-on action: {action}")
        return await self._request("POST", f"/addons/{slug}/{action}")

    async def async_create_backup(self, name: str | None = None) -> dict[str, Any] | None:
        payload = {"name": name} if name else {}
        return await self._request("POST", "/backups/new/full", payload)

    async def async_restart_core(self) -> dict[str, Any] | None:
        return await self._request("POST", "/core/restart")

    async def async_reboot_host(self) -> dict[str, Any] | None:
        return await self._request("POST", "/host/reboot")


class RemoteHAClient:
    """Async REST API client for monitoring and controlling a remote Home Assistant instance."""

    def __init__(
        self,
        host: str,
        port: int,
        token: str,
        session: Any,
        *,
        use_ssl: bool = False,
        verify_ssl: bool = False,
    ) -> None:
        self.display_host, self.base_url = normalize_remote_url(host, port, use_ssl)
        self._token = token
        self._session = session
        self._verify_ssl = verify_ssl

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._token}",
            "Content-Type": "application/json",
        }

    async def _get_json(self, path: str) -> Any:
        url = f"{self.base_url}{path}"
        try:
            async with self._session.get(
                url,
                headers=self._headers(),
                ssl=self._verify_ssl,
                timeout=_TIMEOUT_FACTORY(total=10),
            ) as resp:
                if resp.status in (401, 403):
                    raise HASelfAuthError("Invalid Home Assistant Long-Lived Access Token")
                if resp.status >= 400:
                    raise HASelfConnectionError(f"HTTP {resp.status} on GET {path}")
                return await resp.json(content_type=None)
        except (*_CLIENT_ERROR, asyncio.TimeoutError) as err:
            raise HASelfConnectionError(f"Failed connecting to {self.display_host}: {err}") from err

    async def _get_text(self, path: str) -> str:
        url = f"{self.base_url}{path}"
        try:
            async with self._session.get(
                url,
                headers=self._headers(),
                ssl=self._verify_ssl,
                timeout=_TIMEOUT_FACTORY(total=10),
            ) as resp:
                if resp.status in (401, 403):
                    raise HASelfAuthError("Invalid Home Assistant Long-Lived Access Token")
                if resp.status >= 400:
                    return ""
                return await resp.text()
        except (*_CLIENT_ERROR, asyncio.TimeoutError):
            return ""

    async def validate(self) -> dict[str, Any]:
        """Verify REST API reachability and token validity."""
        await self._get_json("/api/")
        cfg = await self._get_json("/api/config")
        if not isinstance(cfg, dict):
            raise HASelfConnectionError("Unexpected /api/config response")
        return {
            "location_name": str(cfg.get("location_name") or "Home Assistant"),
            "version": str(cfg.get("version") or "Unknown"),
            "display_host": self.display_host,
        }

    async def call_service(
        self, domain: str, service: str, data: dict[str, Any] | None = None
    ) -> Any:
        url = f"{self.base_url}/api/services/{domain}/{service}"
        try:
            async with self._session.post(
                url,
                headers=self._headers(),
                json=data or {},
                ssl=self._verify_ssl,
                timeout=_TIMEOUT_FACTORY(total=15),
            ) as resp:
                if resp.status in (401, 403):
                    raise HASelfAuthError("Token unauthorized for service call")
                if resp.status >= 400:
                    raise HASelfConnectionError(f"Service {domain}.{service} failed (HTTP {resp.status})")
                return await resp.json(content_type=None)
        except (*_CLIENT_ERROR, asyncio.TimeoutError) as err:
            raise HASelfConnectionError(f"Service call failed: {err}") from err

    async def fetch_snapshot(self) -> dict[str, Any]:
        """Fetch remote `/api/config`, `/api/states`, and `/api/error_log` into normalized dict."""
        cfg, states, err_log = await asyncio.gather(
            self._get_json("/api/config"),
            self._get_json("/api/states"),
            self._get_text("/api/error_log"),
        )
        cfg_dict = cfg if isinstance(cfg, dict) else {}
        state_list = states if isinstance(states, list) else []

        domains: dict[str, int] = {}
        unavailable_list: list[str] = []
        unknown_count = 0
        automations: list[dict[str, Any]] = []
        updates: list[dict[str, Any]] = []
        scripts_total = 0
        scenes_total = 0

        cpu_pct = 0.0
        mem_pct = 0.0
        mem_used_gb = 0.0
        mem_total_gb = 0.0
        st_pct = 0.0
        st_used_gb = 0.0
        st_total_gb = 0.0
        st_free_gb = 0.0
        net_down = 0.0
        net_up = 0.0
        cpu_temp: float | None = None

        for st in state_list:
            if not isinstance(st, dict):
                continue
            eid = str(st.get("entity_id") or "")
            val = str(st.get("state") or "")
            attrs = st.get("attributes") or {}
            dom = eid.split(".", 1)[0] if "." in eid else "unknown"
            domains[dom] = domains.get(dom, 0) + 1

            if val == "unavailable":
                unavailable_list.append(eid)
            elif val == "unknown":
                unknown_count += 1

            if dom == "automation":
                automations.append(
                    {
                        "entity_id": eid,
                        "name": str(attrs.get("friendly_name") or eid),
                        "enabled": val == "on",
                        "state": val,
                        "last_triggered": attrs.get("last_triggered"),
                        "mode": attrs.get("mode") or "single",
                    }
                )
            elif dom == "script":
                scripts_total += 1
            elif dom == "scene":
                scenes_total += 1
            elif dom == "update" and val == "on":
                updates.append(
                    {
                        "entity_id": eid,
                        "title": str(attrs.get("title") or attrs.get("friendly_name") or eid),
                        "installed": str(attrs.get("installed_version") or ""),
                        "latest": str(attrs.get("latest_version") or ""),
                    }
                )
            elif dom == "sensor":
                low = eid.lower()
                role = attrs.get("entity_role")
                num = _safe_float(val, -1.0)
                if num >= 0:
                    if role == "cpu_usage" or "processor_use" in low or low.endswith("_cpu_usage"):
                        cpu_pct = round(num, 1)
                    elif role == "memory_usage" or "memory_use_percent" in low or low.endswith("_memory_usage"):
                        mem_pct = round(num, 1)
                        mem_used_gb = _safe_float(attrs.get("used_gb"), mem_used_gb)
                        mem_total_gb = _safe_float(attrs.get("total_gb"), mem_total_gb)
                    elif role == "storage_usage" or "disk_use_percent" in low or low.endswith("_storage_usage"):
                        st_pct = round(num, 1)
                        st_used_gb = _safe_float(attrs.get("used_gb"), st_used_gb)
                        st_total_gb = _safe_float(attrs.get("total_gb"), st_total_gb)
                        st_free_gb = _safe_float(attrs.get("free_gb"), st_free_gb)
                    elif role == "cpu_temperature" or low.endswith("_cpu_temperature"):
                        cpu_temp = round(num, 1)
                    elif role == "net_download" or low.endswith("_network_download"):
                        net_down = round(num, 2)
                    elif role == "net_upload" or low.endswith("_network_upload"):
                        net_up = round(num, 2)

        warnings = sum(1 for ln in err_log.splitlines() if " WARNING " in ln)
        errors = sum(1 for ln in err_log.splitlines() if " ERROR " in ln or " CRITICAL " in ln)
        recent_errs = [
            redact_string_secrets(ln.strip()[:220], redact_ips=True)
            for ln in err_log.splitlines()
            if " ERROR " in ln or " CRITICAL " in ln
        ][-5:]

        core_update = any("core" in u["entity_id"] for u in updates)
        os_update = any("operating_system" in u["entity_id"] for u in updates)
        core_ver = str(cfg_dict.get("version") or "Unknown")

        return {
            "online": True,
            "mode": "remote",
            "system": {
                "location_name": str(cfg_dict.get("location_name") or "Home Assistant"),
                "hostname": self.display_host,
                "installation_type": "Home Assistant Remote",
                "model": "Home Assistant Remote",
                "arch": None,
                "core_version": core_ver,
                "latest_core_version": core_ver,
                "os_version": None,
                "supervisor_version": None,
                "python_version": None,
                "kernel_version": None,
                "timezone": str(cfg_dict.get("time_zone") or "UTC"),
                "safe_mode": bool(cfg_dict.get("safe_mode", False)),
                "recovery_mode": bool(cfg_dict.get("recovery_mode", False)),
                "supervisor_available": False,
                "healthy": not bool(cfg_dict.get("safe_mode", False)),
                "supported": True,
                "unsupported_reasons": [],
                "unhealthy_reasons": [],
                "uptime_sec": None,
                "host_uptime_sec": None,
                "update_available": core_update or bool(updates),
                "base_url": self.base_url,
            },
            "cpu": {
                "percent": cpu_pct,
                "cores": None,
                "load_1m": None,
                "load_5m": None,
                "load_15m": None,
                "model": None,
                "temperature": cpu_temp,
            },
            "memory": {
                "used_pct": mem_pct,
                "used_gb": mem_used_gb,
                "total_gb": mem_total_gb,
                "available_gb": max(0.0, round(mem_total_gb - mem_used_gb, 2)) if mem_total_gb else 0.0,
                "core_rss_mb": None,
                "swap_used_pct": 0.0,
            },
            "network": {
                "download_mbps": net_down,
                "upload_mbps": net_up,
                "rx_bytes_per_sec": 0.0,
                "tx_bytes_per_sec": 0.0,
                "interfaces": [],
            },
            "events": {"events_per_min": 0, "events_per_sec": 0.0},
            "storage": {
                "summary": {
                    "used_gb": st_used_gb,
                    "total_gb": st_total_gb,
                    "free_gb": st_free_gb,
                    "used_pct": st_pct,
                    "healthy": True,
                },
                "volumes": [],
                "recorder": {"engine": "SQLite", "db_found": False, "db_size_mb": 0.0, "wal_size_mb": 0.0},
                "logs": {
                    "log_size_mb": 0.0,
                    "warnings": warnings,
                    "errors": errors,
                    "issues_total": warnings + errors,
                    "recent_errors": recent_errs,
                },
                "backups": {"count": 0, "total_size_gb": 0.0, "latest_name": None, "latest_date": None, "items": []},
            },
            "entities": {
                "total": len(state_list),
                "unavailable": len(unavailable_list),
                "unknown": unknown_count,
                "devices_total": 0,
                "areas_total": 0,
                "domains": domains,
                "unavailable_list": unavailable_list[:20],
            },
            "automations": {
                "total": len(automations),
                "enabled": sum(1 for a in automations if a["enabled"]),
                "disabled": sum(1 for a in automations if not a["enabled"]),
                "scripts_total": scripts_total,
                "scenes_total": scenes_total,
                "items": automations[:60],
            },
            "integrations": {"total": 0, "loaded": 0, "error": 0, "custom_count": 0, "items": []},
            "updates": {
                "total": len(updates),
                "core_update": core_update,
                "os_update": os_update,
                "items": updates[:20],
            },
            "addons": {"available": False, "total": 0, "running": 0, "upgradable": 0, "items": []},
        }
