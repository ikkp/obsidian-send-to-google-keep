# Testing and reporting

Use [Issues](https://github.com/ikkp/obsidian-send-to-google-keep/issues/new/choose) to report bugs or suggest workflows. Reproduce the problem with a fictional note. Omit real vault files, account addresses, local transfer links and screenshots that show private notes.

For suspected vulnerabilities, follow [the security reporting process](SECURITY.md). This project is distributed as [Freeware – All Rights Reserved](LICENSE). Bug reports and feature requests are welcome. Contact [ikkp](https://github.com/ikkp) for permission before modifying or redistributing the code.

## Repository layout

- `main.js` and `manifest.json` are the Obsidian plugin. The JavaScript is the readable source and runs directly.
- `keep-chrome/` contains the Manifest V3 companion. The local page hands the transfer to the worker. The worker opens a new Keep tab and injects the form handler once.
- `tests/` uses synthetic notes, mocked Obsidian APIs and a simulated Keep page.
- `scripts/package.py` builds release artifacts from an explicit list of files.

## Local checks

With Node.js 22 or later, run the plugin checks from the repository root.

```sh
node tests/obsidian.cjs
```

For browser checks, install Python 3.11 or later and run these commands in a virtual environment.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

Set `KEEP_TEST_CHROMIUM` to a compatible Chromium executable to use an existing installation. The tests create temporary profiles. They check automatic entry, account mismatch, manual copy and the editor changing when focus moves. No Google account is required. These tests cannot verify live cloud synchronization.

## Release checklist

1. Set matching semantic versions in both manifests. Add the supported Obsidian version to `versions.json` and update the changelog and guide.
2. Run the tests and `python scripts/package.py`. Check the generated ZIP contents.
3. Tag the release with the exact plugin version, without a leading `v`. Attach `main.js`, `manifest.json`, `send-to-keep.zip` and `SHA256SUMS.txt` from `dist/`.
4. Verify the public download links and checksums from a fresh download. Keep the release assets separate from local vault configuration.
