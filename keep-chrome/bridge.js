(async () => {
  const token = location.hash.slice(1);
  if (!/^[0-9a-f]{64}$/.test(token) || !location.port || window !== top) return;
  const status = document.getElementById('status');
  if (!status || !document.getElementById('manual')) return;
  history.replaceState(null, '', location.pathname);
  status.textContent = 'Opening Google Keep…';
  const post = path => fetch(path, {method: 'POST', headers: {'X-Keep-Token': token}});
  try {
    const response = await post('claim');
    if (!response.ok) throw Error();
    const note = await response.json();
    const result = await chrome.runtime.sendMessage({type:'send', note});
    if (!result || !(await post(result)).ok) throw Error();
    status.textContent = 'Transfer finished. Check the notification in Obsidian.';
    await chrome.runtime.sendMessage({type:'close'});
  } catch {
    status.textContent = 'Transfer interrupted. Check Keep before trying again.';
    await post('failed').catch(() => {});
  }
})();
