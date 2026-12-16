# Reporting a security issue

Use [private vulnerability reporting](https://github.com/ikkp/obsidian-send-to-google-keep/security/advisories/new) for suspected security issues. Include the affected version, what you expected, what happened, and the smallest reproduction you can provide using fictional data.

Keep real notes, account details, transfer URLs, tokens and browser profiles out of reports. If a transfer may have reached the wrong account, stop sending notes, disable the extension and review the destination account.

Use [public issues](https://github.com/ikkp/obsidian-send-to-google-keep/issues) for ordinary bugs and feature requests.

## Verify a download

For release 1.2.5 and later, open a terminal in the download folder and use the [GitHub CLI](https://cli.github.com/) to verify a file against this repository and its release workflow. Replace the version with the one you downloaded.

```sh
gh attestation verify send-to-keep.zip --repo ikkp/obsidian-send-to-google-keep --signer-workflow ikkp/obsidian-send-to-google-keep/.github/workflows/release.yml --source-ref refs/tags/1.2.5
```

The same command works for `main.js`, `manifest.json` and `SHA256SUMS.txt`. A successful check ties the file to the specified GitHub workflow and tag. It makes no claim about manual review or code safety. For an offline integrity check, compare the file's SHA-256 digest with a previously verified checksum list.
