"""Constants for the Home Assistant Self integration."""
from __future__ import annotations

from homeassistant.const import Platform

DOMAIN = "ha_self"
MANUFACTURER = "Home Assistant"
DEFAULT_MODEL = "Home Assistant"
VERSION = "1.0.0"

CONF_MODE = "mode"
MODE_LOCAL = "local"
MODE_REMOTE = "remote"

CONF_NAME = "name"
CONF_HOST = "host"
CONF_PORT = "port"
CONF_TOKEN = "token"
CONF_USE_SSL = "use_ssl"
CONF_VERIFY_SSL = "verify_ssl"

CONF_SCAN_INTERVAL = "scan_interval"
CONF_ENABLE_ADDON_SWITCHES = "enable_addon_switches"
CONF_ENABLE_AUTOMATION_SWITCHES = "enable_automation_switches"
CONF_ENABLE_STORAGE_SENSORS = "enable_storage_sensors"
CONF_AUTO_HEAL = "auto_heal"

DEFAULT_NAME = "Home Assistant"
DEFAULT_HOST = "192.168.1.50"
DEFAULT_PORT = 8123
DEFAULT_USE_SSL = False
DEFAULT_VERIFY_SSL = False
DEFAULT_SCAN_INTERVAL = 15
DEFAULT_ENABLE_ADDON_SWITCHES = True
DEFAULT_ENABLE_AUTOMATION_SWITCHES = False
DEFAULT_ENABLE_STORAGE_SENSORS = True
DEFAULT_AUTO_HEAL = False

MIN_SCAN_INTERVAL = 5
MAX_SCAN_INTERVAL = 300
MIN_PORT = 1
MAX_PORT = 65535

SLOW_POLL_CYCLES = 4
AUTO_HEAL_COOLDOWN_SECONDS = 600
SUPERVISOR_URL = "http://supervisor"

PLATFORMS: list[Platform] = [
    Platform.SENSOR,
    Platform.BINARY_SENSOR,
    Platform.SWITCH,
    Platform.BUTTON,
]

SERVICE_TOGGLE_AUTOMATION = "toggle_automation"
SERVICE_TRIGGER_AUTOMATION = "trigger_automation"
SERVICE_RELOAD_INTEGRATION = "reload_integration"
SERVICE_RELOAD_DOMAIN = "reload_domain"
SERVICE_ADDON_ACTION = "addon_action"
SERVICE_CREATE_BACKUP = "create_backup"
SERVICE_PURGE_RECORDER = "purge_recorder"
SERVICE_CLEAR_ERROR_LOG = "clear_error_log"
SERVICE_CHECK_CONFIG = "check_config"
SERVICE_RESTART_CORE = "restart_core"
SERVICE_REBOOT_HOST = "reboot_host"
SERVICE_DEEP_PROBE = "deep_probe"
