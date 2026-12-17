# Send to Google Keep

Send a Markdown note from Obsidian Desktop to Google Keep. Right-click a file, choose **Send to Google Keep**, and the filename becomes the title of a new Keep note.

[**Get the latest release**](https://github.com/ikkp/obsidian-send-to-google-keep/releases/latest) · [Setup guide](docs/setup.md) · [Privacy](#privacy-and-permissions)

[Star on GitHub](https://github.com/ikkp/obsidian-send-to-google-keep) · [Report a bug](https://github.com/ikkp/obsidian-send-to-google-keep/issues/new?template=bug.yml) · [Share feedback](https://github.com/ikkp/obsidian-send-to-google-keep/issues/new?title=%5BFeedback%5D%20)

![Example transfer. The filename Saturday errands.md becomes the title Saturday errands in Keep. The two lines of text are copied and the YAML properties stay in the vault.](./docs/transfer.svg)

## What gets sent

| In Obsidian | In Google Keep |
| --- | --- |
| `Saturday errands.md` | **Saturday errands** in the title field |
| The whole note, including Markdown syntax | Plain text in the body |
| YAML properties | Omitted by default. Enable **Include YAML properties** to send them. |
| Images, attachments and embedded notes | Their text references only |

Each transfer creates a separate copy. Editing or deleting either note leaves the other one unchanged. Select a different Google account for each vault if you keep personal and work notes separate.

## Quick start

**Requirements** · Obsidian Desktop 1.4 or newer, a Google account with Keep access, and an internet connection. Automatic entry also requires Chrome 106 or newer as the default browser. The desktop workflow has been tested on Windows.

If you installed the plugin through **Community plugins**, follow steps 1 and 2 for automatic entry, then skip to step 4. Obsidian installs only the desktop plugin.

1. Download [**send-to-keep.zip**](https://github.com/ikkp/obsidian-send-to-google-keep/releases/latest/download/send-to-keep.zip) and extract it to a permanent folder. It contains both components and the setup guide.
2. In Chrome, sign in to [Google Keep](https://keep.google.com/). Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the extracted `keep-chrome` folder. Keep this folder in place.
3. Copy the extracted `send-to-keep` folder into your vault’s `.obsidian/plugins/` directory. Restart Obsidian and enable **Send to Google Keep** under **Settings → Community plugins**. Skip this step if you already installed the desktop plugin.
4. Open **Settings → Send to Google Keep**. Enter the email displayed in the Google account menu in Keep and click **Save**.
5. Right-click a Markdown file or the text in the editor and select **Send to Google Keep**. The command palette offers the same action.

Leave the new Keep tab active for a few seconds. The extension verifies the account shown in the page header and checks the title and body before closing the editor. The tab stays open so you can verify the saved card. If the editor stays open, check the draft before sending again to avoid duplicates.

**Prefer manual entry?** Skip the extension. The local transfer page offers **Copy and open Keep**. Verify the account yourself and paste the title and body together into a new note.

## Verify a download

Starting with 1.2.5, each release file includes a signed GitHub record linking it to the source commit and release workflow. [Check a download](SECURITY.md#verify-a-download) with the GitHub CLI.

## Privacy and permissions

- **On your computer.** The desktop plugin reads the selected note on request. The email and YAML preference are saved in the plugin’s `data.json`, which may travel with a synced vault. Keep that file private.
- **Between the apps.** A temporary listener on `127.0.0.1` accepts a single transfer using a random port and one-time token. It closes when the transfer finishes or after two minutes. The note text stays out of the URL.
- **In Chrome.** The extension runs on the local transfer path and uses the scripting permission to interact with `https://keep.google.com/`. This gives the extension access to the Keep page. The email is passed to Google as an account hint in the URL. Google handles sign-in and stores the note.
- **No analytics or relay service.** The project collects no telemetry, asks for no Google password and uses no separate cloud service. Manual copy replaces your clipboard contents.

## Limits and support

The plugin accepts up to 999 UTF-16 code units in the title and 20,000 in the body. Keep may adjust whitespace. The extension recognizes English and Greek close buttons. Changes to the Keep web interface can affect automatic entry. Closing the editor confirms a local action, not cloud synchronization.

See the [troubleshooting guide](docs/setup.md#troubleshooting) before retrying. For reproducible problems, [open an issue](https://github.com/ikkp/obsidian-send-to-google-keep/issues/new/choose) using a fictional note. Please keep private notes, account details and transfer links out of reports.

[Release history](CHANGELOG.md) · [Testing and reporting](CONTRIBUTING.md) · [Security](SECURITY.md)

## Author and license

Created by [ikkp](https://github.com/ikkp). An independent project for Obsidian and Google Keep. Neither Obsidian nor Google sponsors or endorses it.

**Freeware – All Rights Reserved.** You may install and use the software free of charge at home or at work. Modifying, redistributing or selling it requires prior permission from [ikkp](https://github.com/ikkp). To share it with a friend, send the [official download link](https://github.com/ikkp/obsidian-send-to-google-keep/releases/latest/download/send-to-keep.zip).

Copyright © 2026 ikkp. [Read the full license](LICENSE).
