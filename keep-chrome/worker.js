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
