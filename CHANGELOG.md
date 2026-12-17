# Changelog

## [1.2.6](https://github.com/ikkp/obsidian-send-to-google-keep/releases/tag/1.2.6)

Plugin settings now include GitHub links to star the project, report bugs and share feedback.

## [1.2.5](https://github.com/ikkp/obsidian-send-to-google-keep/releases/tag/1.2.5) · 2026-12-16

This release improves how downloads are built and verified. Note transfer, settings, browser permissions and the Freeware license are unchanged.

- Run plugin and simulated browser tests before publishing.
- Attach GitHub build provenance to every release file and verify the downloads before publication.
- Keep the [complete ZIP](https://github.com/ikkp/obsidian-send-to-google-keep/releases/download/1.2.5/send-to-keep.zip) for manual installation and Chrome setup.

[Setup guide](https://github.com/ikkp/obsidian-send-to-google-keep/blob/1.2.5/docs/setup.md) · [Verify a download](https://github.com/ikkp/obsidian-send-to-google-keep/blob/1.2.5/SECURITY.md#verify-a-download)

## [1.2.4](https://github.com/ikkp/obsidian-send-to-google-keep/releases/tag/1.2.4) · 2026-12-15

- Grant explicit permission to install and use the unmodified plugin and companion extension free of charge. Modification, redistribution and sale require the author’s prior permission.
- Include the [license](LICENSE) in each component and the full download.
- Preserve the existing transfer behavior, settings and browser permissions.

## [1.2.3](https://github.com/ikkp/obsidian-send-to-google-keep/releases/tag/1.2.3) · 2026-12-15

First public release. The Obsidian plugin and Chrome extension now share a version number.

- Send a full Markdown note from the file menu, editor menu or command palette.
- Use the filename as the Keep title and choose whether to include YAML properties.
- Set a destination email per vault. Automatic entry stops if the visible account cannot be verified.
- Copy the note manually when the Chrome extension is unavailable.
- Keep the destination email out of the initial local page markup.

When upgrading an earlier local installation, keep the existing plugin settings and reload the updated Chrome extension. [Upgrade instructions](docs/setup.md#update-move-or-remove).
