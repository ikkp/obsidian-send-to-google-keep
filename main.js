/*
Freeware – All Rights Reserved

Copyright (c) 2026 ikkp. All rights reserved.

Scope

These terms cover Send to Google Keep, including the Obsidian desktop plugin,
the companion Chrome extension, the documentation and the original artwork
distributed with this release.

Free installation and use

You may download, install and use the unmodified software free of charge,
including at home and at work. You may make the copies needed to install,
run and back up the software for your own use. Keep the copyright notice
and these terms with those copies.

Sharing and other permissions

You may share links to the official project and its releases. The author's
prior permission is required to modify, redistribute, sublicense or sell
the software or any part of it, whether on its own or bundled with another
product. This includes sending the ZIP file to others, even at no charge.

The author reserves all rights not expressly granted here. These terms do
not limit rights you have under applicable law or the terms of a platform
on which the author makes the project available.

The software is provided as is, without warranties of any kind, to the
extent permitted by applicable law.

Official releases and permission requests

https://github.com/ikkp/obsidian-send-to-google-keep/releases
https://github.com/ikkp
*/

const { Plugin, PluginSettingTab, Setting, TFile, MarkdownView, Notice } = require('obsidian');
const { shell } = require('electron');
const http = require('http');
const { randomBytes } = require('crypto');

const messages = {
  closed: 'The note editor closed. Check the new note in Google Keep.',
  manual: 'Copied. Check the account in Keep, then paste into a new note.',
  login: 'Sign in to the selected Google account in Chrome, then try again.',
  wrong: 'Google Keep opened with a different account. Nothing was entered.',
  unknown: 'Could not verify the email address in Google Keep. Nothing was entered.',
  form: 'Could not find a blank note in Keep. Check the Keep tab or use manual copy.',
  review: 'Check the Keep tab before trying again. The note may already exist.',
  expired: 'The transfer expired. Check Keep before trying again.',
  failed: 'Transfer interrupted. Check Chrome and the Send to Google Keep extension.'
};

function email(value) {
  const clean = String(value || '').trim().toLowerCase();
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(clean) ? clean : '';
}

function noteText(text, includeProperties) {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!includeProperties) text = text.replace(/^---[ \t]*\n(?:[\s\S]*?\n)?(?:---|\.\.\.)[ \t]*(?:\n|$)/, '');
  return text.replace(/\n+$/, '');
}

// Served only on loopback. The note is never embedded in the page or URL.
function landing(nonce) {
  return String.raw`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Obsidian → Google Keep</title>
<style nonce="${nonce}">
:root{color-scheme:light dark;font:17px/1.6 system-ui}
body{max-width:35rem;margin:14vh auto;padding:1.6rem}
h1{font-size:1.55rem;border-left:6px solid #e6ac0d;padding-left:1rem}
button{font:inherit;font-weight:600;background:#ffcf50;color:#242017;border:0;border-radius:.6rem;padding:.65rem 1rem;cursor:pointer}
code{font-size:.92em} small{display:block;margin-top:1.2rem}
</style>
<h1>Obsidian → Google Keep</h1>
<p id="status">Looking for the Chrome extension…</p>
<section id="manual" hidden>
<p>For automatic transfers, open <code>chrome://extensions</code>, turn on Developer mode, select <strong>Load unpacked</strong> and choose the <code>keep-chrome</code> folder. Then try again from Obsidian.</p>
<p>To copy the title and text together, use the button below. In Keep, verify the selected account and paste into a new note.</p>
<button>Copy and open Keep</button>
<small>This transfer expires after two minutes. Close this tab to cancel.</small>
</section>
<script nonce="${nonce}">
const box = document.querySelector('#manual'), info = document.querySelector('#status');
window.addEventListener('pagehide', () => {
  if (location.hash) fetch('cancel', {method:'POST',keepalive:true,headers:{'X-Keep-Token':location.hash.slice(1)}}).catch(() => {});
});
setTimeout(() => {
  if (location.hash) { info.textContent = 'The Chrome extension did not respond.'; box.hidden = false; }
}, 1800);
document.querySelector('button').onclick = async function () {
  this.disabled = true;
  const token = location.hash.slice(1);
  history.replaceState(null, '', location.pathname);
  const post = path => fetch(path,{method:'POST',headers:{'X-Keep-Token':token}});
  try {
    const response = await post('claim');
    if (!response.ok) throw Error();
    const note = await response.json();
    await navigator.clipboard.writeText(note.title + '\n\n' + note.body);
    await post('manual');
    location.replace('https://keep.google.com/?authuser=' + encodeURIComponent(note.account));
  } catch {
    info.textContent = 'Copy failed or the transfer expired. Try again from Obsidian.';
    box.hidden = true;
    await post('failed').catch(() => {});
  }
};
</script></html>`;
}

function transfer(note, done) {
  const token = randomBytes(32).toString('hex');
  let claimed = false, ended = false, host;
  const server = http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const deny = () => { res.writeHead(403); res.end(); };
    if (req.headers.host !== host) return deny();
    if (req.method === 'GET' && req.url === '/obsidian-keep/' && !claimed) {
      const nonce = randomBytes(16).toString('hex');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; script-src 'nonce-" + nonce +
          "'; style-src 'nonce-" + nonce + "'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"
      });
      return res.end(landing(nonce));
    }
    if (req.method !== 'POST' || req.headers['x-keep-token'] !== token ||
        req.headers.origin !== 'http://' + host || ended) return deny();
    if (req.url === '/obsidian-keep/cancel' && !claimed) {
      res.writeHead(204);
      res.end();
      return finish('cancel');
    }
    if (req.url === '/obsidian-keep/claim' && !claimed) {
      claimed = true;
      res.writeHead(200, {'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(note));
      note = null;
      return;
    }
    const result = /^\/obsidian-keep\/([a-z]+)$/.exec(req.url)?.[1];
    if (!claimed || !Object.prototype.hasOwnProperty.call(messages, result)) return deny();
    res.writeHead(204);
    res.end();
    finish(result);
  });

  function finish(result) {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    note = null;
    server.close();
    // Browsers can open speculative idle sockets that outlive the response.
    setTimeout(() => server.closeAllConnections?.(), 500);
    if (result) done(result);
  }
  const timer = setTimeout(() => finish('expired'), 120000);
  server.on('error', () => finish('failed'));
  server.listen(0, '127.0.0.1', () => {
    if (ended) return server.close();
    host = '127.0.0.1:' + server.address().port;
    shell.openExternal('http://' + host + '/obsidian-keep/#' + token).catch(() => finish('failed'));
  });
  return () => finish();
}

function showFeedback(container) {
  const links = container.createEl('p');
  const repo = 'https://github.com/ikkp/obsidian-send-to-google-keep';
  for (const [label, path] of [
    ['Star on GitHub', ''],
    ['Report a bug', '/issues/new?template=bug.yml'],
    ['Share feedback', '/issues/new?title=%5BFeedback%5D%20']
  ]) {
    if (path) links.createSpan({text: ' · '});
    links.createEl('a', {text: label, href: repo + path,
      cls: 'external-link', attr: {target: '_blank', rel: 'noopener noreferrer'}});
  }
  container.createEl('small', {text: 'GitHub reports and feedback are public. Leave out personal information and note content.'});
}

class KeepSettings extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
  display() {
    const {containerEl, plugin} = this;
    containerEl.empty();
    let value = plugin.settings.account;
    new Setting(containerEl).setName('Google Keep account')
      .setDesc('Enter the Google account email you use in Chrome. This vault stores the email in the plugin settings.')
      .addText(field => field.setPlaceholder('you@example.com').setValue(value).onChange(v => value = v))
      .addButton(btn => btn.setButtonText('Save').setCta().onClick(async () => {
        if (value.trim() && !email(value)) return new Notice('Enter a valid email address.');
        await plugin.updateSettings({account: email(value)});
        this.display();
      }));
    new Setting(containerEl).setName('Include YAML properties')
      .setDesc('Include the metadata at the top of the Markdown file in the Keep note.')
      .addToggle(t => t.setValue(plugin.settings.properties).onChange(properties => plugin.updateSettings({properties})));
    containerEl.createEl('p', {text:'For automatic transfers, open chrome://extensions in Chrome, enable Developer mode, select Load unpacked and choose the keep-chrome folder. You can also copy and paste manually.'});
    showFeedback(containerEl);
  }
}

module.exports = class SendToKeep extends Plugin {
  async onload() {
    this.settings = {account:'', properties:false, ...await this.loadData()};
    this.addSettingTab(new KeepSettings(this.app, this));
    const add = (menu, file, editor) => {
      if (!(file instanceof TFile) || file.extension.toLowerCase() !== 'md') return;
      menu.addItem(item => item.setIcon('send').setTitle('Send to Google Keep')
        .onClick(() => this.send(file, editor)));
    };
    this.registerEvent(this.app.workspace.on('file-menu', (menu, file) => add(menu, file)));
    this.registerEvent(this.app.workspace.on('editor-menu', (menu, editor, view) => add(menu, view.file, editor)));
    this.addCommand({id:'send', name:'Send to Google Keep',
      editorCallback:(editor, view) => view.file && this.send(view.file, editor)});
  }
  async updateSettings(patch) {
    const next = {...this.settings, ...patch};
    try {
      await this.saveData(next);
      this.settings = next;
      new Notice('Google Keep settings saved.');
    } catch { new Notice('Could not save Google Keep settings.'); }
  }
  async send(file, editor) {
    if (this.busy) return new Notice('A transfer to Google Keep is already in progress.');
    const account = email(this.settings.account);
    if (!account) return new Notice('Set your email in Settings → Send to Google Keep.');
    this.busy = true;
    try {
      const active = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (!editor && active?.file === file) editor = active.editor;
      const raw = editor ? editor.getValue() : await this.app.vault.cachedRead(file);
      if (!this.busy) return;
      const body = noteText(raw, this.settings.properties);
      if (body.length > 20000 || file.basename.length > 999) {
        this.busy = false;
        return new Notice('The note exceeds the plugin limit of 20,000 characters for the body or 999 for the title. Nothing was sent.');
      }
      this.cancel = transfer({account, title:file.basename, body}, result => {
        this.busy = false;
        this.cancel = null;
        if (result !== 'cancel') new Notice(messages[result], 9000);
      });
    } catch {
      this.busy = false;
      new Notice('Could not read the note or start the transfer.');
    }
  }
  onunload() {
    this.busy = false;
    this.cancel?.();
  }
};
