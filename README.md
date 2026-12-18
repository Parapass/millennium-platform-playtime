# Platform Playtime

Hover over **Play Time** on a game's Steam Library page to see how much time you spent on Windows, macOS, and Linux. This [Millennium](https://steambrew.app/) plugin shows the breakdown directly below the hours.

| Platform | Example playtime |
| --- | ---: |
| Windows | 9 h 24 min |
| macOS | 0 min |
| Linux | 1 h 5 min |

## Installation

1. Install Millennium with support for `.star` plugins.
2. Sign in to GitHub and open [Build plugin](https://github.com/Parapass/millennium-platform-playtime/actions/workflows/build.yml). Select the latest successful run on `main` and download **Platform-Playtime** under **Artifacts**.
3. Extract the ZIP and copy `local.platform.playtime.star` into the folder below. To update, replace the existing file.
4. Restart Steam and enable **Platform Playtime** in Millennium's plugin settings.

| System | Plugin folder |
| --- | --- |
| Windows | `<Steam installation>\millennium\plugins\` |
| Linux | `~/.local/share/millennium/plugins/` |

## Reading the numbers

Steam can report a total that differs from the sum of the three platforms. The plugin displays only the minutes Steam attributes to each system. A dash means the value is unavailable.

Playtime stays in memory and refreshes every ten minutes. If the breakdown is missing, open the plugin settings to check the number of games loaded and select **Refresh playtime**. Steam client updates can change the Library layout or the service that supplies these figures.

## Development

Use Node.js 22 and npm. From the repository root, run

```sh
npm ci
npm test
npm run build -- --release
```

The test checks TypeScript and simulates hovering over a game in the Library. Starlight writes `local.platform.playtime.star` to the repository root. It may reload the plugin if Steam is running locally.

GitHub Actions runs these steps on pushes, pull requests, and manual runs. Each successful run saves the compiled plugin as a downloadable artifact.

## License

[MIT](LICENSE) © 2026 Parapass
