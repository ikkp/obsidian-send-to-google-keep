// Injected once into the isolated world of a newly opened, top-level Keep tab.
async function fillKeep(note) {
  if (location.origin !== 'https://keep.google.com' || top !== window) return 'login';
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function waitFor(read, limit) {
    const end = Date.now() + limit;
    do {
      const result = read();
      if (result) return result;
      await delay(120);
    } while (Date.now() < end);
  }
  const visible = el => el.isConnected && el.getClientRects().length &&
    getComputedStyle(el).visibility === 'visible' && !el.closest('[aria-hidden="true"]');
  const all = (root, selector) => [...root.querySelectorAll(selector)].filter(visible);
  function account() {
    // Limit to the account control. Never infer identity from note text or a URL.
    const controls = all(document,
      'a[href^="https://accounts.google.com/SignOutOptions"], a[href^="https://accounts.google.com/AccountChooser"], ' +
      '#gb [aria-label*="@"], header [aria-label*="@"], [role="banner"] [aria-label*="@"]');
    const emails = new Set();
    for (const control of controls) {
      const label = [control.getAttribute('aria-label'), control.title].join(' ');
      for (const match of label.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/ig))
        emails.add(match[0].toLowerCase());
    }
    return emails.size === 1 ? [...emails][0] : null;
  }

  const active = await waitFor(account, 8000);
  if (!active) return 'unknown';
  if (active !== note.account) return 'wrong';

  const fieldSelector = '[contenteditable="true"],[contenteditable="plaintext-only"]';
  const fields = root => all(root, fieldSelector).filter(el => !el.closest('.IZ65Hb-WsjYwc-nUpftc, [role="dialog"], [role="listitem"], [role="gridcell"]'));
  const label = el => ['aria-label','data-placeholder','aria-placeholder','title']
    .map(attr => el.getAttribute(attr) || '').join(' ').trim();
  const isBody = el => el.matches('.h1U9Be-YPqjbf,.h1U9Be-xhiy4 [role="combobox"]') ||
    /take a note|new note|δημιουργία σημείωσης|κρατήστε (μια )?σημείωση|προσθήκη σημείωσης|^σημείωση|^note\b/i.test(label(el));
  const isTitle = el => el.matches('.r4nke-YPqjbf,.vIzZGf-r4nke-YPqjbf,.h1U9Be-xhiy4 .IZ65Hb-r4nke-haAclf [role="textbox"]') || /^(title|τίτλος)/i.test(label(el));
  const clean = s => s.replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  const empty = el => !clean(el.innerText).trim() && !el.querySelector('img,svg');
  function matches(el, expected) {
    if (clean(el.innerText) === clean(expected)) return true;
    // Chromium can represent an empty line by a DIV with one placeholder BR.
    // innerText may count both that placeholder and the block boundary.
    function plain(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.data;
      if (node.nodeName === 'BR') return '\n';
      if (node.childNodes.length === 1 && node.firstChild.nodeName === 'BR') return '';
      return [...node.childNodes].map((child, i) =>
        (i && /^(DIV|P)$/.test(child.nodeName) ? '\n' : '') + plain(child)).join('');
    }
    if (clean(plain(el)) === clean(expected)) return true;
    // Keep's rich editor wraps lines in paragraphs. A placeholder BR,
    // indentation or a non-breaking space can change innerText on blur.
    // Compare each nonempty line in order, preserving all non-space text.
    const lines = text => clean(text).split('\n')
      .map(line => line.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
    const wanted = lines(expected);
    const sameLines = text => {
      const actual = lines(text);
      return actual.length === wanted.length && actual.every((s,i) => s === wanted[i]);
    };
    return sameLines(el.innerText) || sameLines(plain(el));
  }
  const composer = '.h1U9Be-xhiy4';
  function press(target,x,y) {
    for (const type of ['pointerdown','mousedown','pointerup','mouseup','click']) {
      if (!target.isConnected) break;
      const Kind = type.startsWith('pointer') ? PointerEvent : MouseEvent;
      target.dispatchEvent(new Kind(type, {pointerType:'mouse', view:window,
        clientX:x, clientY:y, bubbles:true, cancelable:true, button:0,
        buttons:type.endsWith('down') ? 1 : 0, detail:1}));
    }
  }
  function newBody(root) {
    const candidates = fields(root).filter(el => isBody(el) && empty(el));
    return candidates.length === 1 ? candidates[0] : null;
  }
  function findStart() {
    const roots = all(document, composer);
    if (roots.length > 1) return;
    const scope = roots[0] || document;
    // The rich text composer starts with contenteditable=false. Existing
    // cards also use this attribute, so only open a combobox inside the composer.
    const boxes = roots.length ? all(scope, '[role="combobox"]') : [];
    if (boxes.length) {
      if (boxes.length === 1 && empty(boxes[0])) return {scope, box:boxes[0]};
      return;
    }
    const legacy = newBody(scope);
    if (legacy) return {scope, legacy};
  }
  const start = await waitFor(() => document.hasFocus() && findStart(), 12000);
  if (!start || account() !== note.account) return 'form';
  const {scope,box,legacy} = start;
  if (box && !all(scope,'[role="textbox"]').some(isTitle)) {
    if (fields(scope).some(el => !empty(el))) return 'form';
    const prompt = all(scope, '.fmcmS-LwH6nd')[0] || box;
    const rect = prompt.getBoundingClientRect();
    const x = rect.left + Math.min(rect.width / 2, 10);
    const y = rect.top + Math.min(rect.height / 2, 10);
    const target = document.elementFromPoint(x,y);
    if (!target || !(box.contains(target) || prompt.contains(target))) return 'form';
    press(target,x,y);
  } else if (legacy) {
    legacy.click();
    legacy.focus();
  }

  function findForm() {
    const body = newBody(scope);
    if (!body) return;
    let root = body.parentElement;
    for (let depth = 0; root && depth < 10 && root !== document.body; depth++, root = root.parentElement) {
      const inputs = fields(root);
      if (inputs.length > 2) return;
      const title = inputs.find(el => el !== body && isTitle(el));
      if (title && empty(title)) return {root, title, body};
      if (root === scope) return;
    }
  }
  const form = await waitFor(findForm, 5500);
  if (!form || account() !== note.account) return 'form';
  const root = scope === document ? form.root : scope;
  function controls() {
    const inputs = all(root, '[role="textbox"],[role="combobox"],' + fieldSelector);
    const headings = inputs.filter(isTitle);
    const bodies = inputs.filter(el => !isTitle(el) && isBody(el));
    if (headings.length === 1 && bodies.length === 1)
      return {heading:headings[0], text:bodies[0]};
  }
  function insert(el, value) {
    if (!visible(el) || !el.isContentEditable || !empty(el) ||
        !document.hasFocus() || account() !== note.account) return false;
    el.focus();
    if (document.activeElement !== el || !empty(el)) return false;
    const selection = window.getSelection();
    selection.collapse(el.querySelector('p[role="presentation"]') || el, 0);
    // Check the actual DOM after insertion. A command's boolean result
    // doesn't tell us whether Keep retained or reformatted the text.
    document.execCommand('insertText', false, value);
    return true;
  }
  const initial = controls();
  if (!initial || !empty(initial.text) || !empty(initial.heading)) return 'form';
  // The filename is independent of Markdown formatting. Fill it first.
  if (!insert(initial.heading, note.title)) return 'review';
  await delay(180);
  const titled = await waitFor(() => {
    const pair = controls();
    return pair && matches(pair.heading, note.title) && empty(pair.text) && pair;
  }, 3000);
  if (!titled || account() !== note.account || !document.hasFocus()) return 'review';
  if (note.body) {
    // Pointer events on their own do not transfer focus in Keep. Blur
    // the heading, then click and focus the (possibly replaced) editor.
    if (box) {
      titled.heading.blur();
      await delay(150);
      const current = controls();
      if (!current || !empty(current.text) || !matches(current.heading,note.title) ||
          account() !== note.account || !document.hasFocus()) return 'review';
      current.text.click();
      current.text.focus();
      await delay(350);
    }
    const editor = await waitFor(() => {
      const pair = controls();
      return pair && matches(pair.heading,note.title) && pair.text.isContentEditable &&
        empty(pair.text) && pair.text;
    }, 3500);
    if (!editor || !insert(editor, note.body)) return 'review';
  }
  await delay(350);
  // Keep can replace the editor or mark it read-only when focus moves to
  // the title. Re-read both visible controls inside the same new-note form.
  function verified() {
    const pair = controls();
    if (!pair || !matches(pair.heading, note.title) || !matches(pair.text, note.body)) return;
    const buttons = all(root, 'button,[role="button"]').filter(el =>
      [el.innerText, label(el)].some(s => /^(close|done|κλείσιμο|τέλος)$/i.test(s.trim())));
    if (buttons.length === 1) return {close:buttons[0],...pair};
  }
  const ready = await waitFor(verified, 5000);
  if (!ready || !document.hasFocus() || account() !== note.account) return 'review';
  const {close,heading,text} = ready;
  close.scrollIntoView({block:'nearest',behavior:'instant'});
  const rect = close.getBoundingClientRect();
  press(close, rect.left + rect.width/2, rect.top + rect.height/2);
  return await waitFor(() => !visible(close) && (!visible(heading) ||
    (empty(heading) && empty(text))), 4500) ? 'closed' : 'review';
}
