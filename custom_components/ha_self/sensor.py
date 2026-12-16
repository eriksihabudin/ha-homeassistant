"""Sensor platform for Home Assistant Self telemetry, storage, DB, and HA runtime."""
from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import (
    PERCENTAGE,
    EntityCategory,
    UnitOfDataRate,
    UnitOfInformation,
    UnitOfTemperature,
    UnitOfTime,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import CONF_ENABLE_STORAGE_SENSORS, DEFAULT_ENABLE_STORAGE_SENSORS
from .coordinator import HASelfCoordinator
from .entity import HASelfDeviceEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Home Assistant Self sensor entities."""
    coordinator: HASelfCoordinator = entry.runtime_data
    enable_storage = bool(
        entry.options.get(CONF_ENABLE_STORAGE_SENSORS, DEFAULT_ENABLE_STORAGE_SENSORS)
    )

    async_add_entities(
        [
            HASelfCpuUsageSensor(coordinator, entry),
            HASelfMemoryUsageSensor(coordinator, entry),
            HASelfCoreMemorySensor(coordinator, entry),
            HASelfStorageUsageSensor(coordinator, entry),
            HASelfStorageFreeSensor(coordinator, entry),
            HASelfRecorderDbSizeSensor(coordinator, entry),
            HASelfNetDownloadSensor(coordinator, entry),
            HASelfNetUploadSensor(coordinator, entry),
            HASelfEventRateSensor(coordinator, entry),
            HASelfEntitiesTotalSensor(coordinator, entry),
            HASelfEntitiesUnavailableSensor(coordinator, entry),
            HASelfAutomationsActiveSensor(coordinator, entry),
            HASelfIntegrationsLoadedSensor(coordinator, entry),
            HASelfUpdatesPendingSensor(coordinator, entry),
            HASelfBackupsTotalSensor(coordinator, entry),
            HASelfLogIssuesSensor(coordinator, entry),
            HASelfSystemInfoSensor(coordinator, entry),
            HASelfCoreVersionSensor(coordinator, entry),
            HASelfCoreUptimeSensor(coordinator, entry),
        ]
    )

    seen_singletons: set[str] = set()
    seen_volumes: set[str] = set()

    @callback
    def _add_dynamic() -> None:
        data = coordinator.data or {}
        new_entities: list[SensorEntity] = []

        if "cpu_temp" not in seen_singletons and (data.get("cpu") or {}).get("temperature") is not None:
            seen_singletons.add("cpu_temp")
            new_entities.append(HASelfCpuTempSensor(coordinator, entry))

        addons = data.get("addons") or {}
        if "addons_running" not in seen_singletons and addons.get("available"):
            seen_singletons.add("addons_running")
            new_entities.append(HASelfAddonsRunningSensor(coordinator, entry))

        if enable_storage:
            for vol in (data.get("storage") or {}).get("volumes", []):
                vid = vol.get("id")
                if vid and vid not in seen_volumes:
                    seen_volumes.add(vid)
                    new_entities.append(HASelfVolumeUsageSensor(coordinator, entry, vid))

        if new_entities:
            async_add_entities(new_entities)

    _add_dynamic()
    entry.async_on_unload(coordinator.async_add_listener(_add_dynamic))


class HASelfCpuUsageSensor(HASelfDeviceEntity, SensorEntity):
    """Aggregate host CPU utilization percentage."""

    _attr_name = "CPU: Usage"
    _attr_icon = "mdi:cpu-64-bit"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "cpu_usage")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("cpu", {}).get("percent")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        cpu = (self.coordinator.data or {}).get("cpu", {})
        return {
            "entity_role": "cpu_usage",
            "cores": cpu.get("cores"),
            "load_1m": cpu.get("load_1m"),
            "load_5m": cpu.get("load_5m"),
            "load_15m": cpu.get("load_15m"),
            "model": cpu.get("model"),
            "temperature": cpu.get("temperature"),
        }


class HASelfCpuTempSensor(HASelfDeviceEntity, SensorEntity):
    """Host CPU temperature when exposed by thermal/hwmon sysfs."""

    _attr_name = "CPU: Temperature"
    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "cpu_temperature")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("cpu", {}).get("temperature")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "cpu_temperature"}


class HASelfMemoryUsageSensor(HASelfDeviceEntity, SensorEntity):
    """Host RAM utilization percentage."""

    _attr_name = "Memory: Usage"
    _attr_icon = "mdi:memory"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "memory_usage")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("memory", {}).get("used_pct")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        mem = (self.coordinator.data or {}).get("memory", {})
        return {
            "entity_role": "memory_usage",
            "used_gb": mem.get("used_gb"),
            "total_gb": mem.get("total_gb"),
            "available_gb": mem.get("available_gb"),
            "core_rss_mb": mem.get("core_rss_mb"),
            "swap_used_pct": mem.get("swap_used_pct"),
        }


class HASelfCoreMemorySensor(HASelfDeviceEntity, SensorEntity):
    """Home Assistant Core Python process RSS memory in megabytes."""

    _attr_name = "Memory: Core Process"
    _attr_icon = "mdi:application-brackets"
    _attr_device_class = SensorDeviceClass.DATA_SIZE
    _attr_native_unit_of_measurement = UnitOfInformation.MEGABYTES
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "core_memory")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("memory", {}).get("core_rss_mb")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "core_memory"}


class HASelfStorageUsageSensor(HASelfDeviceEntity, SensorEntity):
    """Aggregate config storage usage percentage and volume/recorder/backup metadata."""

    _attr_name = "Storage: Usage"
    _attr_icon = "mdi:harddisk"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "storage_usage")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("storage", {}).get("summary", {}).get("used_pct")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        st = (self.coordinator.data or {}).get("storage", {})
        summary = st.get("summary", {})
        return {
            "entity_role": "storage_usage",
            "used_gb": summary.get("used_gb"),
            "total_gb": summary.get("total_gb"),
            "free_gb": summary.get("free_gb"),
            "healthy": summary.get("healthy", True),
            "volumes": st.get("volumes", [])[:12],
            "system_bays": st.get("system_bays", []),
            "recorder": st.get("recorder", {}),
            "logs": st.get("logs", {}),
            "backups": st.get("backups", {}),
        }


class HASelfStorageFreeSensor(HASelfDeviceEntity, SensorEntity):
    """Total free config storage capacity in gigabytes."""

    _attr_name = "Storage: Free Space"
    _attr_icon = "mdi:database-check"
    _attr_device_class = SensorDeviceClass.DATA_SIZE
    _attr_native_unit_of_measurement = UnitOfInformation.GIGABYTES
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "storage_free")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("storage", {}).get("summary", {}).get("free_gb")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"entity_role": "storage_free"}


class HASelfRecorderDbSizeSensor(HASelfDeviceEntity, SensorEntity):
    """Size of Home Assistant Recorder SQLite database in MB."""

    _attr_name = "Database: Recorder Size"
    _attr_icon = "mdi:database"
    _attr_device_class = SensorDeviceClass.DATA_SIZE
    _attr_native_unit_of_measurement = UnitOfInformation.MEGABYTES
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "db_size")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("storage", {}).get("recorder", {}).get("db_size_mb")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        rec = (self.coordinator.data or {}).get("storage", {}).get("recorder", {})
        return {
            "entity_role": "db_size",
            "engine": rec.get("engine"),
            "db_found": rec.get("db_found"),
            "wal_size_mb": rec.get("wal_size_mb"),
        }


class HASelfNetDownloadSensor(HASelfDeviceEntity, SensorEntity):
    """Live network receive throughput in Mbit/s."""

    _attr_name = "Network: Download"
    _attr_icon = "mdi:download-network"
    _attr_device_class = SensorDeviceClass.DATA_RATE
    _attr_native_unit_of_measurement = UnitOfDataRate.MEGABITS_PER_SECOND
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "net_download")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("network", {}).get("download_mbps")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        net = (self.coordinator.data or {}).get("network", {})
        return {
            "entity_role": "net_download",
            "raw_bytes_per_sec": net.get("rx_bytes_per_sec"),
            "interfaces": [i.get("name") for i in net.get("interfaces", [])],
        }


class HASelfNetUploadSensor(HASelfDeviceEntity, SensorEntity):
    """Live network transmit throughput in Mbit/s."""

    _attr_name = "Network: Upload"
    _attr_icon = "mdi:upload-network"
    _attr_device_class = SensorDeviceClass.DATA_RATE
    _attr_native_unit_of_measurement = UnitOfDataRate.MEGABITS_PER_SECOND
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "net_upload")

    @property
    def native_value(self) -> float | None:
        return (self.coordinator.data or {}).get("network", {}).get("upload_mbps")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        net = (self.coordinator.data or {}).get("network", {})
        return {
            "entity_role": "net_upload",
            "raw_bytes_per_sec": net.get("tx_bytes_per_sec"),
            "interfaces": [i.get("name") for i in net.get("interfaces", [])],
        }


class HASelfEventRateSensor(HASelfDeviceEntity, SensorEntity):
    """State-change event bus throughput over the trailing 60 seconds."""

    _attr_name = "Events: Bus Rate"
    _attr_icon = "mdi:pulse"
    _attr_native_unit_of_measurement = "events/min"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "event_rate")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("events", {}).get("events_per_min", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        ev = (self.coordinator.data or {}).get("events", {})
        return {
            "entity_role": "event_rate",
            "events_per_sec": ev.get("events_per_sec", 0.0),
        }


class HASelfEntitiesTotalSensor(HASelfDeviceEntity, SensorEntity):
    """Total Home Assistant entities with domain breakdown attributes."""

    _attr_name = "Entities: Total"
    _attr_icon = "mdi:format-list-bulleted-type"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "entities_total")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("entities", {}).get("total", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        ent = (self.coordinator.data or {}).get("entities", {})
        return {
            "entity_role": "entities_total",
            "unavailable": ent.get("unavailable", 0),
            "unknown": ent.get("unknown", 0),
            "devices_total": ent.get("devices_total", 0),
            "areas_total": ent.get("areas_total", 0),
            "domains": ent.get("domains", {}),
            "unavailable_list": ent.get("unavailable_list", []),
        }


class HASelfEntitiesUnavailableSensor(HASelfDeviceEntity, SensorEntity):
    """Count of entities currently reporting `unavailable`."""

    _attr_name = "Entities: Unavailable"
    _attr_icon = "mdi:alert-circle-outline"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "entities_unavailable")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("entities", {}).get("unavailable", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        ent = (self.coordinator.data or {}).get("entities", {})
        return {
            "entity_role": "entities_unavailable",
            "entities": ent.get("unavailable_list", []),
            "unknown_count": ent.get("unknown", 0),
        }


class HASelfAutomationsActiveSensor(HASelfDeviceEntity, SensorEntity):
    """Count of enabled automations plus interactive automation list attributes."""

    _attr_name = "Automations: Active"
    _attr_icon = "mdi:robot"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "automations_active")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("automations", {}).get("enabled", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        auto = (self.coordinator.data or {}).get("automations", {})
        return {
            "entity_role": "automations_active",
            "total": auto.get("total", 0),
            "enabled": auto.get("enabled", 0),
            "disabled": auto.get("disabled", 0),
            "scripts_total": auto.get("scripts_total", 0),
            "scenes_total": auto.get("scenes_total", 0),
            "automations": auto.get("items", [])[:60],
        }


class HASelfIntegrationsLoadedSensor(HASelfDeviceEntity, SensorEntity):
    """Count of loaded config entries / integrations."""

    _attr_name = "Integrations: Loaded"
    _attr_icon = "mdi:puzzle"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "integrations_loaded")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("integrations", {}).get("loaded", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        integ = (self.coordinator.data or {}).get("integrations", {})
        return {
            "entity_role": "integrations_loaded",
            "total": integ.get("total", 0),
            "loaded": integ.get("loaded", 0),
            "error": integ.get("error", 0),
            "custom_count": integ.get("custom_count", 0),
            "integrations": integ.get("items", [])[:80],
        }


class HASelfUpdatesPendingSensor(HASelfDeviceEntity, SensorEntity):
    """Count of pending Core, OS, Supervisor, Add-on, or HACS updates."""

    _attr_name = "Updates: Pending"
    _attr_icon = "mdi:package-up"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "updates_pending")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("updates", {}).get("total", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        upd = (self.coordinator.data or {}).get("updates", {})
        return {
            "entity_role": "updates_pending",
            "core_update": upd.get("core_update", False),
            "os_update": upd.get("os_update", False),
            "updates": upd.get("items", [])[:20],
        }


class HASelfBackupsTotalSensor(HASelfDeviceEntity, SensorEntity):
    """Total local or Supervisor backups."""

    _attr_name = "Backups: Total"
    _attr_icon = "mdi:archive-arrow-down"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "backups_total")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("storage", {}).get("backups", {}).get("count", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        bkp = (self.coordinator.data or {}).get("storage", {}).get("backups", {})
        return {
            "entity_role": "backups_total",
            "total_size_gb": bkp.get("total_size_gb", 0.0),
            "latest_name": bkp.get("latest_name"),
            "latest_date": bkp.get("latest_date"),
            "backups": bkp.get("items", [])[:10],
        }


class HASelfLogIssuesSensor(HASelfDeviceEntity, SensorEntity):
    """Count of warnings and errors in the trailing tail of home-assistant.log."""

    _attr_name = "Logs: Warnings & Errors"
    _attr_icon = "mdi:file-alert-outline"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "log_issues")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("storage", {}).get("logs", {}).get("issues_total", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        logs = (self.coordinator.data or {}).get("storage", {}).get("logs", {})
        return {
            "entity_role": "log_issues",
            "warnings": logs.get("warnings", 0),
            "errors": logs.get("errors", 0),
            "log_size_mb": logs.get("log_size_mb", 0.0),
            "recent_errors": logs.get("recent_errors", []),
        }


class HASelfSystemInfoSensor(HASelfDeviceEntity, SensorEntity):
    """Primary system descriptor carrying entry_id and runtime metadata for the card."""

    _attr_name = "Info: System"
    _attr_icon = "mdi:home-assistant"
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "system_info")

    @property
    def native_value(self) -> str:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return str(sys_info.get("installation_type") or sys_info.get("model") or "Home Assistant")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        data = self.coordinator.data or {}
        sys_info = data.get("system", {})
        addons = data.get("addons", {})
        return {
            "entity_role": "system_info",
            "entry_id": self.entry.entry_id,
            "mode": data.get("mode", self.coordinator.mode),
            "location_name": sys_info.get("location_name"),
            "hostname": sys_info.get("hostname"),
            "installation_type": sys_info.get("installation_type"),
            "model": sys_info.get("model"),
            "arch": sys_info.get("arch"),
            "core_version": sys_info.get("core_version"),
            "latest_core_version": sys_info.get("latest_core_version"),
            "os_version": sys_info.get("os_version"),
            "supervisor_version": sys_info.get("supervisor_version"),
            "python_version": sys_info.get("python_version"),
            "kernel_version": sys_info.get("kernel_version"),
            "timezone": sys_info.get("timezone"),
            "safe_mode": sys_info.get("safe_mode"),
            "recovery_mode": sys_info.get("recovery_mode"),
            "supervisor_available": sys_info.get("supervisor_available"),
            "healthy": sys_info.get("healthy", True),
            "supported": sys_info.get("supported", True),
            "unsupported_reasons": sys_info.get("unsupported_reasons", []),
            "unhealthy_reasons": sys_info.get("unhealthy_reasons", []),
            "update_available": sys_info.get("update_available", False),
            "base_url": sys_info.get("base_url"),
            "addons_available": addons.get("available", False),
            "addons": addons.get("items", [])[:60],
        }


class HASelfCoreVersionSensor(HASelfDeviceEntity, SensorEntity):
    """Installed Home Assistant Core version."""

    _attr_name = "Info: Core Version"
    _attr_icon = "mdi:tag-outline"
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "core_version")

    @property
    def native_value(self) -> str | None:
        return (self.coordinator.data or {}).get("system", {}).get("core_version")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return {
            "entity_role": "core_version",
            "latest_core_version": sys_info.get("latest_core_version"),
            "update_available": sys_info.get("update_available", False),
        }


class HASelfCoreUptimeSensor(HASelfDeviceEntity, SensorEntity):
    """Home Assistant Core uptime in seconds."""

    _attr_name = "System: Core Uptime"
    _attr_icon = "mdi:timer-outline"
    _attr_device_class = SensorDeviceClass.DURATION
    _attr_native_unit_of_measurement = UnitOfTime.SECONDS
    _attr_state_class = SensorStateClass.TOTAL_INCREASING
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "core_uptime")

    @property
    def native_value(self) -> int | None:
        return (self.coordinator.data or {}).get("system", {}).get("uptime_sec")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        sys_info = (self.coordinator.data or {}).get("system", {})
        return {
            "entity_role": "uptime",
            "host_uptime_sec": sys_info.get("host_uptime_sec"),
        }


class HASelfAddonsRunningSensor(HASelfDeviceEntity, SensorEntity):
    """Count of running Supervisor add-ons."""

    _attr_name = "Add-ons: Running"
    _attr_icon = "mdi:puzzle-check"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry) -> None:
        super().__init__(coordinator, entry, "addons_running")

    @property
    def native_value(self) -> int:
        return int((self.coordinator.data or {}).get("addons", {}).get("running", 0))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        addons = (self.coordinator.data or {}).get("addons", {})
        return {
            "entity_role": "addons_running",
            "total": addons.get("total", 0),
            "running": addons.get("running", 0),
            "upgradable": addons.get("upgradable", 0),
            "addons": addons.get("items", [])[:60],
        }


class HASelfVolumeUsageSensor(HASelfDeviceEntity, SensorEntity):
    """Dynamic per-volume storage usage percentage sensor."""

    _attr_icon = "mdi:folder-drive"
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: HASelfCoordinator, entry: ConfigEntry, volume_id: str) -> None:
        super().__init__(coordinator, entry, f"volume_{volume_id}")
        self._volume_id = volume_id

    def _vol(self) -> dict[str, Any]:
        for vol in (self.coordinator.data or {}).get("storage", {}).get("volumes", []):
            if vol.get("id") == self._volume_id:
                return vol
        return {}

    @property
    def name(self) -> str:
        vol = self._vol()
        label = vol.get("name") or vol.get("mount_point") or self._volume_id
        return f"Volume: {label}"

    @property
    def native_value(self) -> float | None:
        return self._vol().get("used_pct")

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        vol = self._vol()
        return {
            "entity_role": "volume_usage",
            "volume_id": self._volume_id,
            "mount_point": vol.get("mount_point"),
            "fs_type": vol.get("fs_type"),
            "used_gb": vol.get("used_gb"),
            "total_gb": vol.get("total_gb"),
            "free_gb": vol.get("free_gb"),
            "healthy": vol.get("healthy"),
        }
