"""Lightweight Home Assistant + Voluptuous stubs for running unit tests without HA installed."""
from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from enum import StrEnum
import logging
import sys
import types
from typing import Any


def install_ha_stubs() -> None:
    """Install minimal homeassistant and voluptuous modules into sys.modules if absent."""
    if "voluptuous" not in sys.modules:
        vol = types.ModuleType("voluptuous")

        class _Marker:
            def __init__(self, key: str, default: Any = None) -> None:
                self.schema = key
                self.default = default

        class Schema:
            def __init__(self, schema: Any) -> None:
                self.schema = schema

            def __call__(self, data: Any) -> Any:
                return data

        vol.Schema = Schema
        vol.Required = lambda key, default=None: _Marker(key, default)
        vol.Optional = lambda key, default=None: _Marker(key, default)
        vol.All = lambda *args: args[0] if args else None
        vol.Coerce = lambda typ: typ
        vol.Range = lambda **kwargs: (lambda x: x)
        vol.In = lambda choices: (lambda x: x)
        sys.modules["voluptuous"] = vol

    if "aiohttp" not in sys.modules:
        aio = types.ModuleType("aiohttp")

        class ClientError(Exception):
            pass

        class ClientTimeout:
            def __init__(self, total: float | None = None) -> None:
                self.total = total

        class ClientSession:
            pass

        aio.ClientError = ClientError
        aio.ClientTimeout = ClientTimeout
        aio.ClientSession = ClientSession
        sys.modules["aiohttp"] = aio

    if "homeassistant" in sys.modules:
        return

    ha = types.ModuleType("homeassistant")
    const = types.ModuleType("homeassistant.const")

    class Platform(StrEnum):
        SENSOR = "sensor"
        BINARY_SENSOR = "binary_sensor"
        SWITCH = "switch"
        BUTTON = "button"

    class EntityCategory(StrEnum):
        CONFIG = "config"
        DIAGNOSTIC = "diagnostic"

    class UnitOfDataRate(StrEnum):
        KILOBITS_PER_SECOND = "kbit/s"
        MEGABITS_PER_SECOND = "Mbit/s"

    class UnitOfInformation(StrEnum):
        MEGABYTES = "MB"
        GIGABYTES = "GB"

    class UnitOfTime(StrEnum):
        SECONDS = "s"

    class UnitOfTemperature(StrEnum):
        CELSIUS = "°C"

    const.Platform = Platform
    const.EntityCategory = EntityCategory
    const.EVENT_HOMEASSISTANT_STARTED = "homeassistant_started"
    const.EVENT_STATE_CHANGED = "state_changed"
    const.__version__ = "2026.12.1"
    const.PERCENTAGE = "%"
    const.UnitOfDataRate = UnitOfDataRate
    const.UnitOfInformation = UnitOfInformation
    const.UnitOfTime = UnitOfTime
    const.UnitOfTemperature = UnitOfTemperature

    # Exceptions
    exc = types.ModuleType("homeassistant.exceptions")

    class HomeAssistantError(Exception):
        pass

    class ConfigEntryAuthFailed(HomeAssistantError):
        pass

    exc.HomeAssistantError = HomeAssistantError
    exc.ConfigEntryAuthFailed = ConfigEntryAuthFailed

    # Core
    core = types.ModuleType("homeassistant.core")

    class _FakeHttp:
        def __init__(self) -> None:
            self.static_paths: list[Any] = []

        async def async_register_static_paths(self, configs: list[Any]) -> None:
            self.static_paths.extend(configs)

    class _FakeBus:
        def __init__(self) -> None:
            self.once_listeners: dict[str, list[Any]] = {}
            self.listeners: dict[str, list[Any]] = {}

        def async_listen_once(self, event_type: str, listener: Any) -> Any:
            self.once_listeners.setdefault(event_type, []).append(listener)
            return lambda: None

        def async_listen(self, event_type: str, listener: Any) -> Any:
            self.listeners.setdefault(event_type, []).append(listener)

            def _unsub() -> None:
                lst = self.listeners.get(event_type, [])
                if listener in lst:
                    lst.remove(listener)

            return _unsub

        def fire(self, event_type: str, data: dict[str, Any] | None = None) -> None:
            ev = Event(event_type=event_type, data=data or {})
            for fn in list(self.listeners.get(event_type, [])):
                fn(ev)

    @dataclass
    class _FakeState:
        entity_id: str
        state: str
        attributes: dict[str, Any] = field(default_factory=dict)

    class _FakeStates:
        def __init__(self) -> None:
            self._states: dict[str, _FakeState] = {}

        def async_set(self, entity_id: str, state: str, attributes: dict[str, Any] | None = None) -> None:
            self._states[entity_id] = _FakeState(entity_id, state, dict(attributes or {}))

        def async_all(self) -> list[_FakeState]:
            return list(self._states.values())

        def get(self, entity_id: str) -> _FakeState | None:
            return self._states.get(entity_id)

    @dataclass
    class _FakeConfig:
        config_dir: str = "/tmp"
        location_name: str = "Home Lab"
        time_zone: str = "Asia/Jakarta"
        safe_mode: bool = False
        recovery_mode: bool = False
        internal_url: str | None = "http://192.168.1.50:8123"

    @dataclass
    class Event:
        event_type: str = ""
        data: dict[str, Any] = field(default_factory=dict)

    class HomeAssistant:
        def __init__(self) -> None:
            self.data: dict[str, Any] = {}
            self.services = _ServiceRegistry()
            self.config_entries = _ConfigEntries()
            self.http = _FakeHttp()
            self.bus = _FakeBus()
            self.states = _FakeStates()
            self.config = _FakeConfig()
            self.is_running = True
            self.executor_calls = 0

        async def async_add_executor_job(self, target: Any, *args: Any) -> Any:
            self.executor_calls += 1
            return await asyncio.to_thread(target, *args)

    class _ServiceRegistry:
        def __init__(self) -> None:
            self._handlers: dict[tuple[str, str], Any] = {}
            self.calls: list[tuple[str, str, dict[str, Any]]] = []

        def has_service(self, domain: str, service: str) -> bool:
            return (domain, service) in self._handlers

        def async_register(self, domain: str, service: str, handler: Any, schema: Any = None) -> None:
            self._handlers[(domain, service)] = handler

        def async_remove(self, domain: str, service: str) -> None:
            self._handlers.pop((domain, service), None)

        async def async_call(self, domain: str, service: str, data: dict[str, Any] | None = None) -> None:
            payload = dict(data or {})
            self.calls.append((domain, service, payload))
            if (domain, service) in self._handlers:
                await self._handlers[(domain, service)](
                    ServiceCall(domain=domain, service=service, data=payload)
                )

    class _ConfigEntries:
        def __init__(self) -> None:
            self.entries: list[Any] = []
            self.reloaded: list[str] = []
            self.updated: list[dict[str, Any]] = []

        def async_entries(self, domain: str | None = None) -> list[Any]:
            if domain is None:
                return list(self.entries)
            return [e for e in self.entries if getattr(e, "domain", domain) == domain]

        def async_update_entry(
            self,
            entry: Any,
            *,
            title: str | None = None,
            data: dict[str, Any] | None = None,
            options: dict[str, Any] | None = None,
        ) -> None:
            if title is not None:
                entry.title = title
            if data is not None:
                entry.data = dict(data)
            if options is not None:
                entry.options = dict(options)
            self.updated.append({"entry_id": entry.entry_id, "title": entry.title})

        async def async_forward_entry_setups(self, entry: Any, platforms: list[Any]) -> None:
            return None

        async def async_unload_platforms(self, entry: Any, platforms: list[Any]) -> bool:
            return True

        async def async_reload(self, entry_id: str) -> None:
            self.reloaded.append(entry_id)

    @dataclass
    class ServiceCall:
        domain: str
        service: str
        data: dict[str, Any] = field(default_factory=dict)

    def callback(fn: Any) -> Any:
        return fn

    core.HomeAssistant = HomeAssistant
    core.Event = Event
    core.ServiceCall = ServiceCall
    core.callback = callback

    deflow = types.ModuleType("homeassistant.data_entry_flow")
    deflow.FlowResult = dict

    cfg_entries = types.ModuleType("homeassistant.config_entries")

    @dataclass
    class ConfigEntry:
        entry_id: str = "entry1"
        domain: str = "ha_self"
        title: str = "Home Lab (Local)"
        data: dict[str, Any] = field(default_factory=dict)
        options: dict[str, Any] = field(default_factory=dict)
        state: str = "loaded"
        runtime_data: Any = None
        _unloads: list[Any] = field(default_factory=list)
        _listeners: list[Any] = field(default_factory=list)

        def async_on_unload(self, func: Any) -> None:
            self._unloads.append(func)

        def add_update_listener(self, func: Any) -> Any:
            self._listeners.append(func)
            return func

    class _ConfigFlowMeta(type):
        def __new__(mcs, name: str, bases: tuple[Any, ...], ns: dict[str, Any], **kwargs: Any) -> Any:
            return super().__new__(mcs, name, bases, ns)

    class ConfigFlow(metaclass=_ConfigFlowMeta):
        hass: Any = None

        async def async_set_unique_id(self, unique_id: str) -> None:
            self._unique_id = unique_id

        def _abort_if_unique_id_configured(self) -> None:
            return None

        def async_create_entry(self, title: str, data: dict[str, Any]) -> dict[str, Any]:
            return {"type": "create_entry", "title": title, "data": data}

        def async_show_form(self, **kwargs: Any) -> dict[str, Any]:
            return {"type": "form", **kwargs}

        def async_update_reload_and_abort(self, entry: Any, data: dict[str, Any]) -> dict[str, Any]:
            return {"type": "abort", "reason": "updated", "data": data}

        def _get_reauth_entry(self) -> Any:
            return getattr(self, "_reauth_entry", None)

        def _get_reconfigure_entry(self) -> Any:
            return getattr(self, "_reconfigure_entry", None)

    class OptionsFlow:
        config_entry: Any = None

        def async_create_entry(self, title: str, data: dict[str, Any]) -> dict[str, Any]:
            return {"type": "create_entry", "title": title, "data": data}

        def async_show_form(self, **kwargs: Any) -> dict[str, Any]:
            return {"type": "form", **kwargs}

    cfg_entries.ConfigEntry = ConfigEntry
    cfg_entries.ConfigFlow = ConfigFlow
    cfg_entries.OptionsFlow = OptionsFlow

    # Helpers
    helpers = types.ModuleType("homeassistant.helpers")
    cv = types.ModuleType("homeassistant.helpers.config_validation")
    cv.string = str
    cv.boolean = bool

    aiohttp_helper = types.ModuleType("homeassistant.helpers.aiohttp_client")
    aiohttp_helper.async_get_clientsession = lambda hass, verify_ssl=True: None

    ep = types.ModuleType("homeassistant.helpers.entity_platform")
    ep.AddEntitiesCallback = Any

    dr = types.ModuleType("homeassistant.helpers.device_registry")
    dr.CONNECTION_NETWORK_MAC = "mac"

    class DeviceInfo(dict):
        def __init__(self, **kwargs: Any) -> None:
            super().__init__(**kwargs)

    class _DeviceEntry:
        def __init__(self, device_id: str, identifiers: set[tuple[str, str]], name: str) -> None:
            self.id = device_id
            self.identifiers = identifiers
            self.name = name

    class _DeviceRegistry:
        def __init__(self) -> None:
            self.devices: dict[str, _DeviceEntry] = {}

        def async_get_or_create(
            self,
            *,
            identifiers: set[tuple[str, str]],
            name: str = "",
            config_entry_id: str | None = None,
        ) -> _DeviceEntry:
            dev = self.async_get_device(identifiers=identifiers)
            if dev is not None:
                return dev
            dev_id = f"dev_{len(self.devices) + 1}"
            dev = _DeviceEntry(dev_id, set(identifiers), name)
            self.devices[dev_id] = dev
            return dev

        def async_get_device(
            self, *, identifiers: set[tuple[str, str]] | None = None
        ) -> _DeviceEntry | None:
            if not identifiers:
                return None
            for dev in self.devices.values():
                if dev.identifiers & set(identifiers):
                    return dev
            return None

        def async_update_device(self, device_id: str, *, name: str | None = None) -> _DeviceEntry | None:
            dev = self.devices.get(device_id)
            if dev is not None and name is not None:
                dev.name = name
            return dev

    def _dr_async_get(hass: Any) -> _DeviceRegistry:
        reg = getattr(hass, "_device_registry", None)
        if reg is None:
            reg = _DeviceRegistry()
            hass._device_registry = reg
        return reg

    dr.DeviceInfo = DeviceInfo
    dr.DeviceEntry = _DeviceEntry
    dr.async_get = _dr_async_get
    helpers.device_registry = dr

    ar = types.ModuleType("homeassistant.helpers.area_registry")

    class _AreaRegistry:
        def __init__(self) -> None:
            self.areas: dict[str, Any] = {"living_room": object(), "kitchen": object()}

    ar.async_get = lambda hass: getattr(hass, "_area_registry", _AreaRegistry())
    helpers.area_registry = ar

    uc = types.ModuleType("homeassistant.helpers.update_coordinator")

    class UpdateFailed(Exception):
        pass

    class DataUpdateCoordinator:
        def __init__(
            self,
            hass: Any,
            logger: logging.Logger,
            name: str,
            update_interval: Any = None,
        ) -> None:
            self.hass = hass
            self.logger = logger
            self.name = name
            self.update_interval = update_interval
            self.data: Any = None
            self._listeners: list[Any] = []

        def __class_getitem__(cls, item: Any) -> type:
            return cls

        async def async_config_entry_first_refresh(self) -> None:
            self.data = await self._async_update_data()

        async def async_request_refresh(self) -> None:
            self.data = await self._async_update_data()
            for fn in list(self._listeners):
                fn()

        def async_set_updated_data(self, data: Any) -> None:
            self.data = data
            for fn in list(self._listeners):
                fn()

        def async_add_listener(self, listener: Any) -> Any:
            self._listeners.append(listener)
            return lambda: self._listeners.remove(listener) if listener in self._listeners else None

    class CoordinatorEntity:
        def __init__(self, coordinator: Any) -> None:
            self.coordinator = coordinator
            self.hass = getattr(coordinator, "hass", None)

        def __class_getitem__(cls, item: Any) -> type:
            return cls

        @property
        def available(self) -> bool:
            return self.coordinator.data is not None

        def _handle_coordinator_update(self) -> None:
            return None

    uc.DataUpdateCoordinator = DataUpdateCoordinator
    uc.CoordinatorEntity = CoordinatorEntity
    uc.UpdateFailed = UpdateFailed

    # Components
    comp = types.ModuleType("homeassistant.components")

    pn = types.ModuleType("homeassistant.components.persistent_notification")
    pn.notifications: list[dict[str, Any]] = []

    def _create_notif(hass: Any, message: str, title: str = "", notification_id: str = "") -> None:
        pn.notifications.append({"message": message, "title": title, "id": notification_id})

    pn.async_create = _create_notif

    diag = types.ModuleType("homeassistant.components.diagnostics")

    def async_redact_data(data: Any, to_redact: set[str]) -> Any:
        if isinstance(data, dict):
            return {
                k: ("**REDACTED**" if k in to_redact else async_redact_data(v, to_redact))
                for k, v in data.items()
            }
        if isinstance(data, list):
            return [async_redact_data(i, to_redact) for i in data]
        return data

    diag.async_redact_data = async_redact_data

    sensor = types.ModuleType("homeassistant.components.sensor")

    class SensorDeviceClass(StrEnum):
        DATA_RATE = "data_rate"
        DATA_SIZE = "data_size"
        DURATION = "duration"
        TEMPERATURE = "temperature"

    class SensorStateClass(StrEnum):
        MEASUREMENT = "measurement"
        TOTAL_INCREASING = "total_increasing"

    class SensorEntity:
        pass

    sensor.SensorDeviceClass = SensorDeviceClass
    sensor.SensorStateClass = SensorStateClass
    sensor.SensorEntity = SensorEntity

    bsensor = types.ModuleType("homeassistant.components.binary_sensor")

    class BinarySensorDeviceClass(StrEnum):
        CONNECTIVITY = "connectivity"
        PROBLEM = "problem"
        UPDATE = "update"

    class BinarySensorEntity:
        pass

    bsensor.BinarySensorDeviceClass = BinarySensorDeviceClass
    bsensor.BinarySensorEntity = BinarySensorEntity

    sw = types.ModuleType("homeassistant.components.switch")

    class SwitchEntity:
        pass

    sw.SwitchEntity = SwitchEntity

    btn = types.ModuleType("homeassistant.components.button")

    class ButtonDeviceClass(StrEnum):
        RESTART = "restart"

    class ButtonEntity:
        pass

    btn.ButtonDeviceClass = ButtonDeviceClass
    btn.ButtonEntity = ButtonEntity

    http_comp = types.ModuleType("homeassistant.components.http")

    @dataclass
    class StaticPathConfig:
        url_path: str
        path: str
        cache_headers: bool = True

    http_comp.StaticPathConfig = StaticPathConfig

    frontend_comp = types.ModuleType("homeassistant.components.frontend")
    frontend_comp.extra_js_urls: list[str] = []
    frontend_comp.add_extra_js_url = lambda hass, url: frontend_comp.extra_js_urls.append(url)
    frontend_comp.remove_extra_js_url = lambda hass, url: (
        frontend_comp.extra_js_urls.remove(url) if url in frontend_comp.extra_js_urls else None
    )
    comp.frontend = frontend_comp

    lovelace_comp = types.ModuleType("homeassistant.components.lovelace")
    lovelace_const = types.ModuleType("homeassistant.components.lovelace.const")

    class _HassKey:
        def __init__(self, name: str) -> None:
            self.name = name

        def __repr__(self) -> str:
            return f"HassKey({self.name!r})"

    lovelace_const.LOVELACE_DATA = _HassKey("lovelace")
    lovelace_res = types.ModuleType("homeassistant.components.lovelace.resources")

    class ResourceStorageCollection:
        def __init__(self, items: list[dict[str, Any]] | None = None) -> None:
            self.items = list(items or [])
            self.loaded = False
            self.created: list[dict[str, Any]] = []
            self.updated: list[tuple[str, dict[str, Any]]] = []
            self.deleted: list[str] = []

        async def async_load(self) -> None:
            self.loaded = True

        def async_items(self) -> list[dict[str, Any]]:
            return list(self.items)

        async def async_create_item(self, payload: dict[str, Any]) -> None:
            self.created.append(payload)
            self.items.append({"id": f"id_{len(self.items) + 1}", "type": payload.get("res_type", "module"), **payload})

        async def async_update_item(self, item_id: str, payload: dict[str, Any]) -> None:
            self.updated.append((item_id, payload))

        async def async_delete_item(self, item_id: str) -> None:
            self.deleted.append(item_id)
            self.items = [i for i in self.items if i.get("id") != item_id]

    lovelace_res.ResourceStorageCollection = ResourceStorageCollection

    modules = {
        "homeassistant": ha,
        "homeassistant.const": const,
        "homeassistant.exceptions": exc,
        "homeassistant.core": core,
        "homeassistant.data_entry_flow": deflow,
        "homeassistant.config_entries": cfg_entries,
        "homeassistant.helpers": helpers,
        "homeassistant.helpers.config_validation": cv,
        "homeassistant.helpers.aiohttp_client": aiohttp_helper,
        "homeassistant.helpers.entity_platform": ep,
        "homeassistant.helpers.device_registry": dr,
        "homeassistant.helpers.area_registry": ar,
        "homeassistant.helpers.update_coordinator": uc,
        "homeassistant.components": comp,
        "homeassistant.components.persistent_notification": pn,
        "homeassistant.components.diagnostics": diag,
        "homeassistant.components.sensor": sensor,
        "homeassistant.components.binary_sensor": bsensor,
        "homeassistant.components.switch": sw,
        "homeassistant.components.button": btn,
        "homeassistant.components.http": http_comp,
        "homeassistant.components.frontend": frontend_comp,
        "homeassistant.components.lovelace": lovelace_comp,
        "homeassistant.components.lovelace.const": lovelace_const,
        "homeassistant.components.lovelace.resources": lovelace_res,
    }
    sys.modules.update(modules)
