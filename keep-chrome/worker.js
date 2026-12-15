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

importScripts('keep.js');

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0 || !sender.tab ||
      !/^http:\/\/127\.0\.0\.1:\d+\/obsidian-keep\/(?:#[0-9a-f]{64})?$/.test(sender.url)) return;
  if (message.type === 'close') {
    respond(true);
    chrome.tabs.remove(sender.tab.id).catch(() => {});
    return;
  }
  if (message.type !== 'send') return;
  sendNote(message.note, sender.tab.windowId).then(respond, () => respond('review'));
  return true;
});

async function sendNote(note, windowId) {
  if (!note || typeof note.title !== 'string' || typeof note.body !== 'string' ||
      !note.title || note.title.length > 999 || note.body.length > 20000 ||
      !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(note.account)) return 'failed';

  const tab = await chrome.tabs.create({
    windowId, active:true,
    url:'https://keep.google.com/?authuser=' + encodeURIComponent(note.account)
  });
  const until = Date.now() + 20000;
  while (Date.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 250));
    const current = await chrome.tabs.get(tab.id);
    if (current.status !== 'complete') continue;
    if (!current.url?.startsWith('https://keep.google.com/')) return 'login';
    // Never re-run after injection, even if navigation interrupts the response.
    const [frame] = await chrome.scripting.executeScript({
      target:{tabId:tab.id, frameIds:[0]}, func:fillKeep, args:[note]
    });
    return frame?.result || 'review';
  }
  return 'login';
}
