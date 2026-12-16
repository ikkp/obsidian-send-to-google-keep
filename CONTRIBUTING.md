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

1. Set matching versions in both manifests, add the supported Obsidian version to `versions.json` and update the setup guide. Start the newest changelog entry with a linked version in brackets. Its body becomes the release notes, so use absolute URLs.
2. Run the tests above, then `python scripts/package.py` and `python scripts/release.py`. Check the generated ZIP and review `release.md`.
3. Push the reviewed commit to `main`. Wait for **Check and release** to pass. Pull requests, branch pushes and manual runs can only test the package.
4. Push a new tag matching the manifest version exactly, without a leading `v`, at the current tip of `main`. The workflow runs the tests again, attests each file and compares the draft downloads with the staged files before publication.
5. Check the [release](https://github.com/ikkp/obsidian-send-to-google-keep/releases/latest), [verify provenance](SECURITY.md#verify-a-download) and inspect the Obsidian directory scorecard. If a run stops at a draft, inspect it before retrying. Never move an existing release tag.
