<div align="center">

<img src="resource/icon.png" alt="GumballZ Petit Planet Assistant" width="220" height="220" />

# GumballZ Petit Planet Assistant

[Tiếng Việt](README.md) · **English**

An automation assistant for *Petit Planet* on Windows — daily claims, 3D auto-navigation, auto-fishing, auto-cooking, resident assist, and offline planning handbooks, with a Vietnamese-first interface.

Author: **Nguyễn Quốc Hưng (GumballZ)**

[![GitHub](https://img.shields.io/badge/GitHub-nughnguyen%2FGumballZ--Petit--Planet--Assistant-2f7d57)](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-237483)](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/releases)
[![License](https://img.shields.io/badge/license-AGPL--3.0-54665e)](LICENSE)

[Download Latest](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/releases) · [Documentation](docs/en-us/README.md) · [User Manual](docs/en-us/manual/README.md) · [Quick Start](docs/en-us/manual/quick-start.md) · [Changelog](CHANGELOG.md)

</div>

## About

**GumballZ Petit Planet Assistant** runs entirely on your machine: it captures the game window, performs local image recognition/OCR, and simulates mouse/keyboard input. It does not modify game files or read/write process memory.

- The interface defaults to **Vietnamese**, with **English** also available (Settings → Appearance → Language). No other UI languages ship in this edition.
- Neo-brutalism/bento interface with a sidebar layout.
- Built-in **Support the Author** section (sidebar and Settings).

> [!IMPORTANT]
> Recognition templates and OCR currently match the Simplified Chinese in-game UI. If you play the Vietnamese or English game client, some text-heavy tasks may misrecognize — verify each task on a real machine and watch the first few runs before leaving it unattended.

## Features

- **Daily claims**: Mailbox, Event Center, Loomi Footprints, Encyclopedia, Galactic Bazaar social rewards, and gift codes; supports auto launch/close, background execution for UI-only tasks, and scheduling.
- **3D auto-navigation**: follows map beacons to run, sprint, vault low obstacles, and climb pier stairs; travels to the Galactic Bazaar or straight to a specified Neighbor.
- **Auto-fishing**: three modes — coastal patrol, Bazaar bridge loop, and spot fishing; ordinary/golden-rim fish filters, radiant catch statistics, anti-snap protection, and auto-eat at 0 stamina.
- **Auto-cooking**: continuous stovetop cooking for selected recipes with configurable ingredient quality ranges and a safe stop on high-quality confirmation prompts.
- **Resident Assist (12 items)**: helpers while you play manually — auto-dialogue, auto-pickup, auto-reel, auto-eat, auto-sprint, and more — toggled with a global hotkey (default `F9`).
- **Offline handbooks & workbenches**: crops & fertilizer, flower hybridizing, all 165 cooking recipes, Neighbors, creatures, and Starsea islands — browse, plan, and track collection progress without entering the game.
- **Windows HDR capture** support (WGC tone mapping), 16:9 Windowed / 16:10 Fullscreen display profiles, a local web server, and MCP connectivity for your own AI tools.

Feature details: [User Manual](docs/en-us/manual/README.md).

## Installation (users)

1. Go to [GitHub Releases](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/releases) and download the **Windows x64 full package** (the full `.zip`, not a patch).
2. Extract everything into a dedicated writable folder, e.g. `D:\Apps\GumballZPetit\`. Do not use a `*-from-v*.patch.zip` for a fresh install.
3. Launch the app, install the Visual C++ runtime if prompted, verify the display profile matches your game, pick a preset, and click **Start**.

Full guide: [Quick Start & Install](docs/en-us/manual/quick-start.md).

## Run / build from source (Windows)

Requirements: **Node 24.13** + **pnpm**, **Rust** (per `rust-toolchain.toml`), **Visual Studio 2022** with the C++ workload (Desktop development with C++), and **uv**.

```powershell
# 1) Python Agent environment
uv sync

# 2) Run the desktop UI in dev mode (Tauri)
cd client
pnpm install
pnpm dev:app
```

Package a release build:

```powershell
scripts/build.ps1 -Action Package
```

Build details: [Build & Packaging](docs/en-us/develop/build.md).

## Support the Author

This tool is completely free. If it helps you, consider supporting the author **Nguyễn Quốc Hưng (GumballZ)**:

<img src="https://img.vietqr.io/image/OCB-0388205003-compact2.png?accountName=NGUYEN%20QUOC%20HUNG&addInfo=Ung%20Ho%20GumballZ" alt="VietQR code to support GumballZ" width="260" />

- **VietQR / bank transfer**: **OCB** bank, account **0388205003**, account name **NGUYEN QUOC HUNG**, note: `Ung Ho GumballZ`
- **Zalo**: [zalo.me/0388205003](https://zalo.me/0388205003)
- **Support page**: [zypage.com/gumballz](https://zypage.com/gumballz)
- **GitHub**: [github.com/nughnguyen/GumballZ-Petit-Planet-Assistant](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant)
- **Discord**: coming soon

Thank you very much!

## Notes

- This is an unofficial project, unaffiliated with the *Petit Planet* developer. Third-party automation may conflict with the game's terms of service — evaluate the risk before use.
- Bug reports: attach a log bundle exported from **Settings → Debug** (redact your in-game UID) via [GitHub Issues](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/issues) or [Zalo](https://zalo.me/0388205003).

## Origin & License

This project is developed from **MaaPetit** by **architect9331** (GumballZ's Vietnamese rebrand). All source code is released under the **GNU Affero General Public License v3.0 (AGPL-3.0)** — see [LICENSE](LICENSE). Third-party license notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the `licenses/` directory.
