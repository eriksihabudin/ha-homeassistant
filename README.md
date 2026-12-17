<p align="center">
  <img src="custom_components/ha_self/brand/icon.png" alt="Home Assistant Self Material Design 3 Expressive Icon" width="112" />
</p>

# Home Assistant Self — Integrasi & Command Center Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://github.com/hacs/integration)
[![Version](https://img.shields.io/badge/Version-1.1.0-2ea44f.svg?style=for-the-badge)](https://github.com/eriksihabudin/ha-homeassistant)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

Integrasi **100% lokal** (*zero external dependencies*) untuk memantau dan mengelola **Home Assistant itu sendiri langsung dari dalam Home Assistant** — mendukung mode **Local Self-Monitor (1-klik tanpa password/token)** pada instance yang sedang berjalan maupun mode **Remote REST API** untuk memantau server Home Assistant lain di jaringan Anda.

> Dibangun khusus untuk **Home Assistant** & **HACS**: pemantauan CPU, suhu, RAM & memori proses Core, partisi storage, ukuran database SQLite Recorder (`home-assistant_v2.db`), traffic jaringan real-time, kecepatan event bus (`events/min`), kontrol & trigger otomasi, reload integrasi yang bermasalah (*Auto-Heal*), pemantauan Supervisor / Add-on / Backup / Log, serta **Custom Dashboard Card interaktif bawaan (`homeassistant-card`)**.

---

## 📸 Tampilan Custom Card (`homeassistant-card`)

<p align="center">
  <img src="docs/images/card-overview.png" alt="Home Assistant Command Center Card - Ringkasan, Traffic Live, dan Slot Sistem (Dark Mode)" width="460" />
</p>

| Tab Otomasi, Integrasi & Add-on | Tab Storage, Recorder DB & Log |
| :---: | :---: |
| <img src="docs/images/card-automations.png" alt="Tab Otomasi dan Integrasi Home Assistant" width="420" /> | <img src="docs/images/card-storage.png" alt="Tab Storage, Recorder DB, Backup dan Log Home Assistant" width="420" /> |

| Tab Sistem (Runtime, Auto-Heal & Restart Aman) | Light Mode & Visual Card Editor |
| :---: | :---: |
| <img src="docs/images/card-system.png" alt="Tab Sistem Home Assistant Self" width="420" /> | <img src="docs/images/card-light-editor.png" alt="Light Mode dan Visual Editor Home Assistant Card" width="480" /> |

---

## 🔒 Privasi, Mode Lokal vs Remote & Keamanan

- **Mode Lokal (1-Klik Tanpa Kredensial):** Mengumpulkan metrik host (`/proc`, `/sys`, `statvfs`) melalui *executor thread* non-blocking dan mengintrospeksi `hass` langsung di dalam memori — **tidak ada data yang keluar dari jaringan lokal Anda**. Jika berjalan di Home Assistant OS / Supervised, integrasi otomatis memanfaatkan `SUPERVISOR_TOKEN` internal untuk melihat Add-on, Health/Supported status, dan Backup.
- **Mode Remote (Opsional):** Dapat terhubung ke instance Home Assistant lain via REST API (`/api/config`, `/api/states`, `/api/error_log`) menggunakan *Long-Lived Access Token*.
- **Proteksi Restart / Reboot 2 Langkah:** Tombol header bersih dari aksi berbahaya. Aksi **Restart Home Assistant** dan **Reboot Host** berada di tab **Sistem** dan dilindungi **Inline Confirmation Sheet M3** (`Batal` / `Ya, Restart Sekarang` dengan *auto-cancel* 6 detik).
- **Redaksi Rahasia Otomatis:** Baik `Diagnostics` maupun `Debug: Deep Health Probe` otomatis menyamarkan (*redact*) token JWT, `Bearer`, `SUPERVISOR_TOKEN`, webhook ID, koordinat lokasi (`latitude`/`longitude`), alamat MAC, serta cuplikan IP sensitif dengan `***REDACTED***`.

---

## 🧩 Struktur & Kategori Entitas Home Assistant (`v1.1.0`)

Domain integrasi menggunakan **`ha_self`** (tidak menimpa domain bawaan `homeassistant`). Entitas opsional (seperti `CPU: Temperature` dan `Add-ons: Running` / kontrol Add-on) hanya dibuat otomatis apabila tersedia di host agar dashboard bersih tanpa entitas `Unknown`.

### 🎛️ Controls
- **Auto-Heal:** `System: Auto-Heal Integrations` (`switch`, kategori Config — memuat ulang integrasi berstatus `setup_retry`/`setup_error` secara otomatis dengan jeda 10 menit).
- **Kontrol Add-on Supervisor:** `Add-on: <Nama Add-on>` (`switch` Start/Stop otomatis bila Supervisor tersedia).
- **Cermin Switch Otomasi (Opsional):** `Automation: <Nama Otomasi>` (`switch`, aktifkan di **Configure** jika dibutuhkan untuk mode Remote).
- **Quick & Maintenance Actions:** `Quick: Reload Automations`, `Quick: Reload Failed Integrations`, `Maintenance: Create Backup`, `Maintenance: Purge Recorder DB`, `System: Restart Home Assistant`, serta `System: Reboot Host` (khusus Supervisor).

### 📊 Sensors & Binary Sensors
- **Komputasi & Event Bus:** `CPU: Usage` (`%`, dengan atribut `cores`, `load_1m/5m/15m`), `CPU: Temperature` (`°C`, bila sensor thermal tersedia), `Memory: Usage` (`%`), `Memory: Core Process` (`MB` RSS Python Home Assistant), `Events: Bus Rate` (`events/min`).
- **Storage, Database & Backup:** `Storage: Usage` (`%`), `Storage: Free Space` (`GB`), `Volume: <Partisi>` (`%`), `Database: Recorder Size` (`MB` + `wal_size_mb`), `Backups: Total`.
- **Kesehatan Entitas, Otomasi & Integrasi:** `Entities: Total` (atribut breakdown per domain, devices, areas, unavailable), `Entities: Unavailable`, `Automations: Active`, `Integrations: Loaded`, `Updates: Pending`, `Add-ons: Running` (jika ada).
- **Status & Masalah:** `System: Running` (`binary_sensor`), `System: Health Problem` (`binary_sensor`), `Integrations: Problem` (`binary_sensor`), `System: Safe Mode` (`binary_sensor`), `System: Update Available` (`binary_sensor`).

### 🩺 Diagnostic
- `Info: System` (tipe instalasi, versi Core/HAOS/Supervisor/Python/Kernel, zona waktu), `Info: Core Version`, `System: Core Uptime`, `Logs: Warnings & Errors`, serta tombol `Debug: Refresh Data`, `Debug: Deep Health Probe`, dan `Maintenance: Clear Error Log`.

---

## 🚀 Cara Install via HACS

1. Buka **Home Assistant** → menu **HACS**.
2. Klik **`⋮` → Custom repositories** (atau **`Add from link`**).
3. Masukkan URL repository ini:
   ```text
   https://github.com/eriksihabudin/ha-homeassistant
   ```
4. Pada **Category / Type**, pilih **`Integration`**.
5. Klik **Add** → cari **Home Assistant Self** → klik **Download**.
6. **Restart Home Assistant**.
7. Masuk ke **Settings → Devices & Services → Add Integration** → cari **Home Assistant Self**.
8. Pilih **`Home Assistant Lokal (Instance Ini)`** lalu klik **Submit** (langsung aktif 1-klik!), atau pilih **`Home Assistant Remote (REST API)`** untuk memantau server Home Assistant lain (`192.168.1.50`, port `8123`, Long-Lived Access Token).

> *Opsional (Instalasi Manual)*: Salin folder `custom_components/ha_self` ke `<config>/custom_components/ha_self` pada Home Assistant lalu restart HA.

---

## 🎨 Custom Dashboard Card Bawaan (`homeassistant-card`)

Integrasi ini otomatis mendaftarkan Lovelace Custom Card interaktif & **Visual Editor** penuh ke Home Assistant (mendukung Storage UI mode melalui `ResourceStorageCollection` maupun YAML mode via `add_extra_js_url`).

### Cara Memasang Card
1. Setelah install/update dan restart Home Assistant, lakukan **Hard Refresh (`Ctrl+Shift+R`)** pada browser atau bersihkan cache Companion App.
2. Buka Dashboard → **Edit Dashboard** → **+ Add Card** → cari **`Home Assistant Command Center Card`**.
3. *(Khusus mode Dashboard YAML manual strict)*: tambahkan resource `/ha_self/homeassistant-card.js?v=1.1.0` dengan tipe `module`.

### Fitur Utama Card (`v1.1.0` — Modular M3 Expressive Architecture)
- **Card Modular per Bagian (`card_mode`) & Drag-and-Drop Dashboard:** Selain mode **Lengkap**, setiap bagian kini dapat dipasang sebagai **mini-card terpisah** (`header`, `resources`, `network`, `bays`, `stats`, `automations`, `storage`, `system`) lengkap dengan ukuran grid adaptif sehingga bebas diseret dan dipindah-pindahkan (*drag & drop*) pada Grid/Sections Dashboard Home Assistant.
- **Drag & Drop Urutan Bagian & Chip Header + Kontrol Tampil/Sembunyi Penuh:** Atur ulang susunan **4 bagian Ringkasan** (`section_order` lewat *drag & drop* maupun tombol `↑`/`↓`) serta pilih & urutkan hingga **19 Chip Info Header** (`header_items`), dilengkapi sakelar tampil/sembunyi untuk **setiap elemen** (`show_header`, `show_header_status`, `show_header_icon`, `show_header_banners`, `show_resources`, `show_network`, `show_storage`, `show_stats`, `show_automations`, `show_storage_tab`, `show_system_tab`).
- **Klik Kartu & Chip → Grafik & Riwayat HA (`hass-more-info`):** Ketuk **CPU**, **Memori**, **Storage**, **Download**, **Upload**, chip metrik, chip header, modul **Slot Sistem** (`Detail HA`), item **Otomasi** (`Detail & Trace`), atau item **Update** untuk membuka dialog riwayat & kontrol bawaan Home Assistant; ketuk chip **Hostname** untuk menyalin cepat.
- **Harmoni Tema Home Assistant & 8 Preset Warna:** Hierarki netral *Surface Container* M3 dengan 8 pilihan **Tema Warna** (`Auto (HA)`, `HA Sky Blue`, `ZimaOS Blue`, `Teal Ocean`, `Violet`, `Warm Amber`, `Rose Coral`, `Monochrome`) serta **Mode Tema** (`Otomatis`, `Gelap`, `Terang`) dan CSS *Container Queries* responsif di semua lebar kolom.
- **6 Gaya Network Flow Bridge & Animasi Real-Time:** Pemilih visual `network_style` (**Fiber-Optic**, **Ethernet**, **Spectrum**, **Rail + Pill**, **Wavy M3**, atau **Sembunyikan**) serta `network_speed_mode` (**Realtime** via Web Animations `playbackRate`, **Konstan**, atau **Statis**) lengkap dengan grafik sparkline & laju `evt/mnt`.
- **Filled M3 Visual Editor Bebas Scroll-Jump:** Mendukung pengetikan stabil dan menjaga posisi gulir dialog Home Assistant saat mengatur switch, chip, maupun posisi bagian.

### Opsi Konfigurasi YAML Card
```yaml
type: custom:homeassistant-card
title: Rumah Pintar
card_mode: full
color_theme: ha_blue
theme_mode: auto
network_style: fiber
network_speed_mode: realtime
layout: tabbed
default_tab: overview
animations: true
show_header: true
show_header_status: true
show_header_icon: true
show_header_banners: true
header_items:
  - install_type
  - core_version
  - uptime
section_order:
  - resources
  - network
  - bays
  - stats
show_resources: true
show_network: true
show_storage: true
show_stats: true
show_automations: true
show_storage_tab: true
show_system_tab: true
compact: false
max_items: 12
```

| Opsi | Default | Deskripsi |
| :--- | :--- | :--- |
| `title` | *otomatis* | Judul header card (kosongkan untuk memakai nama instance HA). |
| `device_id` | *otomatis* | ID perangkat Home Assistant Self di HA (opsional jika hanya ada 1 instance). |
| `card_mode` | `full` | Tampilkan card penuh (`full`) atau **mini-card modular** (`header`, `resources`, `network`, `bays`, `stats`, `automations`, `storage`, `system`). |
| `color_theme` | `auto` | Preset aksen warna: `auto`, `ha_blue`, `zimaos`, `teal`, `violet`, `amber`, `rose`, `monochrome`. |
| `theme_mode` | `auto` | Mode terang/gelap: `auto`, `dark`, atau `light`. |
| `network_style` | `fiber` | Gaya bridge trafik jaringan: `fiber`, `ethernet`, `spectrum`, `rail`, `wavy`, atau `none`. |
| `network_speed_mode` | `realtime` | Kecepatan animasi trafik: `realtime`, `constant`, atau `off`. |
| `layout` | `tabbed` | `tabbed` (tab rapi) atau `stacked` (semua panel terbuka). |
| `default_tab` | `overview` | Tab awal: `overview`, `automations`, `storage`, atau `system`. |
| `animations` | `true` | Aktifkan animasi aliran jaringan, emblem cookie, dan transisi spring M3. |
| `show_header` | `true` | Tampilkan atau sembunyikan banner hero header HA. |
| `show_header_status` | `true` | Tampilkan pill status `Running` / `Safe Mode` / `Offline`. |
| `show_header_icon` | `true` | Tampilkan emblem animasi ikon Home Assistant. |
| `show_header_banners` | `true` | Tampilkan banner alert Update / Integrasi Bermasalah di header. |
| `header_items` | `[install_type, core_version, uptime]` | Daftar & urutan chip info header: `install_type`, `core_version`, `uptime`, `host_uptime`, `os_version`, `python`, `hostname`, `cpu`, `cpu_temp`, `memory`, `storage`, `db_size`, `traffic`, `events`, `entities`, `integrations`, `updates`, `backups`, `logs`. |
| `section_order` | `[resources, network, bays, stats]` | Urutan tampil bagian Ringkasan (ubah lewat *drag & drop* atau `↑`/`↓` di Visual Editor). |
| `show_resources` | `true` | Tampilkan gauge CPU, Memori, dan Storage. |
| `show_network` | `true` | Tampilkan grafik sparkline Download/Upload & bridge jaringan. |
| `show_storage` | `true` | Tampilkan modul Slot Sistem HA interaktif di tab Ringkasan. |
| `show_stats` | `true` | Tampilkan 4 tile statistik ringkasan cepat. |
| `show_automations` | `true` | Tampilkan tab Otomasi, Integrasi, dan Add-on. |
| `show_storage_tab` | `true` | Tampilkan tab Storage, Recorder DB, Backup, dan System Log. |
| `show_system_tab` | `true` | Tampilkan tab Informasi Runtime, Auto-Heal, Update & Aksi. |
| `compact` | `false` | Mode tampilan lebih ringkas. |
| `max_items` | `12` | Jumlah maksimum item yang ditampilkan di tab Otomasi. |

---

## 🛠️ Layanan (Services)

| Service | Kegunaan |
| :--- | :--- |
| `ha_self.toggle_automation` | Mengaktifkan, menonaktifkan, atau men-toggle otomasi (`entity_id`, opsional `enable`). |
| `ha_self.trigger_automation` | Menjalankan otomasi secara langsung (`entity_id`). |
| `ha_self.reload_integration` | Memuat ulang config entry integrasi tertentu (`target_entry_id`). |
| `ha_self.reload_domain` | Memuat ulang domain YAML (`automation`, `script`, `scene`, `template`, `group`, `core`, `all`). |
| `ha_self.addon_action` | Menjalankan `start`, `stop`, `restart`, atau `update` pada Add-on Supervisor (`slug`, `action`). |
| `ha_self.create_backup` | Membuat backup baru Home Assistant (`name` opsional). |
| `ha_self.purge_recorder` | Menjalankan `recorder.purge` untuk memangkas & merapikan database (`keep_days`, `repack`). |
| `ha_self.clear_error_log` | Membersihkan buffer `system_log`. |
| `ha_self.check_config` | Menjalankan validasi `configuration.yaml`. |
| `ha_self.restart_core` | Me-restart Home Assistant Core dengan aman. |
| `ha_self.reboot_host` | Me-reboot mesin host (khusus instalasi dengan Supervisor). |
| `ha_self.deep_probe` | Mengirim laporan diagnostik kesehatan HA tersensor otomatis ke Notification HA. |

---

## ⚡ Contoh Otomasi

### 1. Notifikasi Jika Ukuran Database Recorder Melebihi 2 GB
```yaml
alias: "HA Self: Peringatan Database Recorder Besar"
trigger:
  - platform: numeric_state
    entity_id: sensor.home_assistant_database_recorder_size
    above: 2048
action:
  - action: persistent_notification.create
    data:
      title: "Database Home Assistant Membesar"
      message: "Ukuran home-assistant_v2.db mencapai {{ states('sensor.home_assistant_database_recorder_size') }} MB. Pertimbangkan purge & repack!"
```

### 2. Reload Otomatis Integrasi Saat Terjadi Masalah
```yaml
alias: "HA Self: Notifikasi Integrasi Bermasalah"
trigger:
  - platform: state
    entity_id: binary_sensor.home_assistant_integrations_problem
    to: "on"
    for: "00:02:00"
action:
  - action: persistent_notification.create
    data:
      title: "Integrasi Home Assistant Bermasalah"
      message: "Ada integrasi gagal dimuat. Periksa tab Otomasi -> Integrasi di card Home Assistant."
```

---

## 🧪 Uji Probe Lokal (Tanpa Dependensi Tambahan)

Skrip diagnostik mandiri tersedia di [`scripts/test_local_probe.py`](scripts/test_local_probe.py) memakai Python standard library untuk menguji pembacaan metrik host lokal (`/proc`, `/sys`, `statvfs`, database, log) maupun mengecek REST API Home Assistant Remote:

```bash
python3 scripts/test_local_probe.py --json-summary
```

Contoh konfigurasi dashboard lengkap tersedia di [`examples/dashboard.yaml`](examples/dashboard.yaml).
