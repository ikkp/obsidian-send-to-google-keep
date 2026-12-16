# Installation and troubleshooting

Send a copy of a Markdown note from Obsidian Desktop to Google Keep. Right-click a file or the text in the editor and choose **Send to Google Keep**. The filename becomes the Keep title. For example, `Trip ideas.md` creates a note titled **Trip ideas**.

Each send creates a new note. Changes in one app do not sync back to the other. The original file stays in your vault.

## Get the release

Download **send-to-keep.zip** from the [latest GitHub release](https://github.com/ikkp/obsidian-send-to-google-keep/releases/latest). GitHub also offers source archives. Use the named release asset to get the ready-to-copy folder layout.

| Folder | Component | Version |
| --- | --- | --- |
| `send-to-keep` | Obsidian desktop plugin | 1.2.5 |
| `keep-chrome` | Chrome extension for automatic entry | 1.2.5 |

The ZIP is ready to extract. It contains no account settings, signing keys or installer. Both components run from their supplied files. You do not need Node.js, Python or a build step.

Already installed the plugin from **Community plugins**? Set up Chrome in step 1 and skip step 2. To check the origin of the ZIP before extracting it, follow [Verify a download](https://github.com/ikkp/obsidian-send-to-google-keep/blob/1.2.5/SECURITY.md#verify-a-download).

## Install on a new computer

Use Obsidian Desktop 1.4 or newer and Chrome 106 or newer. The automatic workflow was developed on Windows. Set Chrome as the default browser for web links. Make sure the Chrome profile that opens external links is the one you want to use for Keep.

### 1. Set up Chrome

1. Extract the ZIP to a permanent folder. Keep the two component folders separate.
2. Open [Google Keep](https://keep.google.com/) in Chrome and sign in to the intended account.
3. Enter `chrome://extensions` in the address bar. Turn on **Developer mode** and select **Load unpacked**.
4. Choose the extracted **keep-chrome** folder containing its own `manifest.json`. Choose the folder itself, not the ZIP or the parent folder.
5. Check that **Send to Google Keep for Obsidian** is enabled. Keep the folder in place. Chrome loads the extension directly from this path.

If your organization restricts local extensions, ask your administrator about approved options or use manual copy below. You do not need **Pack extension** to use this ZIP.

### 2. Set up Obsidian

1. Find the folder of the vault that will send notes. In its configuration folder, open or create the `plugins` directory. The default path is `.obsidian/plugins`. Show hidden files if necessary.
2. Copy the entire **send-to-keep** folder into that directory. Check that the folder contains the following files.

   ```text
   <vault>/.obsidian/plugins/send-to-keep/main.js
   <vault>/.obsidian/plugins/send-to-keep/manifest.json
   <vault>/.obsidian/plugins/send-to-keep/LICENSE
   ```

3. Restart Obsidian. In **Settings → Community plugins**, enable community plugins if you trust the code, then enable **Send to Google Keep**.
4. In **Settings → Send to Google Keep**, enter the full email address shown in the Google account menu in Keep. Click **Save**.
5. Leave **Include YAML properties** off unless you want to include the metadata block at the beginning of each file.

Set up the plugin and account separately for each vault. The Chrome extension can serve multiple vaults.

## Send your first note

1. Create a short Markdown file with a distinctive name. Right-click it in the file explorer and choose **Send to Google Keep**. You can also use the editor menu or search the command palette for that action.
2. Leave the new Keep tab active for a few seconds. The extension verifies the email shown in the Google header, fills in the title and body, checks the text and closes the note editor. It leaves the Keep tab open.
3. Check that a card with the expected title and body appears. The Obsidian notice reports that the editor closed. Only Keep can confirm cloud synchronization. Check for an existing card before retrying.

The whole note is sent even if you selected only a paragraph. Markdown syntax, links and attachment references are sent as plain text. Images and attachments stay in the vault. Keep can change spacing and blank lines. The plugin rejects titles longer than 999 UTF-16 code units and bodies longer than 20,000. It does not truncate or split the note.

### Manual copy

If you use the plugin without the Chrome extension, wait briefly for the local transfer page. Click **Copy and open Keep** to replace the clipboard contents with the title and body. Check the account yourself and paste into a new Keep note. This method copies the two fields together. For a separate title, move the first line into the title field.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The menu item is missing | Use a single Markdown file in the correct vault. Verify the plugin folder path and enable the plugin. |
| The local page offers manual copy | Check the default Chrome profile. Make sure the extension is enabled and its folder still exists. |
| The account is different or unverified | Compare the email in Keep with **Google Keep account** in Obsidian. Select the intended Google account and save the correct address in the plugin. Automatic entry stops if the address cannot be verified. |
| Keep opens but the form stays open | Keep the tab active. Check for a draft or an existing card before retrying. Complete an incomplete draft manually. Keep interface changes can affect this integration. The extension recognizes English and Greek close buttons. |
| A transfer is already in progress | Finish the first transfer or wait for the two-minute timeout. Then check Keep before sending again. |

## Privacy and permissions

The plugin saves the email and YAML preference in `send-to-keep/data.json` in your vault configuration. Your vault sync service may sync that file. Exclude it when sharing the plugin. Sign in through Google in Chrome. Neither component asks for a password.

For each send, the plugin opens a temporary listener on `127.0.0.1` using a random port and a single-use token. The extension reads the selected note from the local transfer page. The listener closes after completion or a two-minute timeout. Note text is kept out of the URL. The account email is included in the Google Keep URL as an account hint.

The Chrome extension runs a content script on the local transfer path and uses the scripting permission on `https://keep.google.com/` to interact with the new-note form. This allows access to the Keep page. Review the code before enabling it. This independent project uses the Keep web interface and requires no third-party relay service.

## Update, move or remove

- **Update** the Obsidian plugin by disabling it, replacing `main.js`, `manifest.json` and the bundled `LICENSE` file when present, then enabling it again. Keep your local `data.json`. For Chrome, replace the files in the loaded folder and click **Reload** on the extension card.
- **Move** the extension by using **Load unpacked** on the new folder. Verify the new path and remove the old registration before sending a note. Leave only one copy enabled.
- **Remove** the extension through `chrome://extensions`. Disable and uninstall the plugin in Obsidian under **Settings → Community plugins**. Removing the integration leaves your existing Keep notes and Markdown files in place.

See [Chrome’s guide to loading an unpacked extension](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) for the browser controls.

## License and sharing

**Freeware – All Rights Reserved.** You may install and use the software free of charge at home or at work. Modifying, redistributing or selling it requires prior permission from [ikkp](https://github.com/ikkp). To share it with a friend, send the [official download link](https://github.com/ikkp/obsidian-send-to-google-keep/releases/latest/download/send-to-keep.zip).

The full terms are included in the LICENSE file in the ZIP and both component folders. [Read the license online](https://github.com/ikkp/obsidian-send-to-google-keep/blob/1.2.5/LICENSE).
