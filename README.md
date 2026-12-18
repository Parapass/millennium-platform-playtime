# Platform Playtime

See how much time you spent playing Steam games on Windows, macOS, and Linux when hovering over the playtime of a game.

<img width="625" height="137" alt="image" src="https://github.com/user-attachments/assets/e3f59be5-21d9-45cf-801b-60c5d82a0efa" />

## Installation

1. Install Millennium.
2. [Download the latest `.star` file](https://github.com/Parapass/millennium-platform-playtime/releases/latest/download/local.platform.playtime.star).
3. Copy `local.platform.playtime.star` into the folder below. To update, replace the existing file.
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

GitHub Actions runs these steps on pushes, pull requests, and manual runs. On `main`, a successful build publishes a [GitHub Release](https://github.com/Parapass/millennium-platform-playtime/releases) for each new version in `millennium.toml`. Update the version in the manifest and npm files before shipping a new build. Existing releases are left intact.

## License

[MIT](LICENSE) © 2026 Parapass
