const assert = require('node:assert/strict');
const Module = require('module');
const events = {};
let command, url, last, clicked;
class Plugin {
  loadData() {return {account:'Test@Example.com'};}
  addSettingTab(tab) {this.tab=tab;}
  addCommand(c) {command=c;}
  registerEvent() {}
}
class TFile {
  constructor(extension) {this.extension=extension;this.basename='Trip ideas';}
}
const oldLoad = Module._load;
Module._load = function (id, ...args) {
  if (id === 'obsidian') return {Plugin, TFile, Setting:class {setName(){return this;} setDesc(){return this;} addText(){return this;} addButton(){return this;} addToggle(){return this;}}, PluginSettingTab:class {}, MarkdownView:class {},
    Notice:class {constructor(value){ last=value; console.log(value); }}};
  if (id === 'electron') return {shell:{async openExternal(value){url=value;if(process.argv[2]==='browser') console.log(value);}}};
  return oldLoad.call(this,id,...args);
};
const Send = require('../main');
const plugin = new Send();
const markdown = new TFile('md');
const body = 'Hello, world!\n\n# café <b> & "word" 🧩';
const raw = '---\r\nsecret: hidden\r\n---\r\n' + body + '\n';
plugin.app = {
  workspace:{on(event,fn){events[event]=fn;}, getActiveViewOfType(){return null;}},
  vault:{async cachedRead(file){assert.equal(file,markdown);return raw;}}
};
const menu = {addItem(build){build({
  setIcon(){return this;},setTitle(label){assert.equal(label,'Send to Google Keep');return this;},onClick(fn){clicked=fn;}
});}};
(async () => {
  await plugin.onload();
  const anchors = [];
  plugin.tab.containerEl = {
    empty() { anchors.length = 0; },
    createSpan() {},
    createEl(tag, props) {
      if (tag === 'a') anchors.push(props.href);
      return this;
    }
  };
  plugin.tab.display();
  plugin.tab.display();
  assert.deepEqual(anchors, [
    "https://github.com/ikkp/obsidian-send-to-google-keep",
    "https://github.com/ikkp/obsidian-send-to-google-keep/issues/new?template=bug.yml",
    "https://github.com/ikkp/obsidian-send-to-google-keep/issues/new?title=%5BFeedback%5D%20"
]);
  assert.equal(command.name,'Send to Google Keep');
  events['file-menu'](menu,new TFile('pdf'));
  events['file-menu'](menu,{});
  assert.equal(clicked,undefined);
  events['file-menu'](menu,markdown);
  await clicked();
  while(!url) await new Promise(resolve=>setTimeout(resolve,10));
  if(process.argv[2]==='browser') return;
  const endpoint = new URL(url);
  assert(!url.includes('example'));
  const landing = await (await fetch(url)).text();
  assert(!landing.includes(body));
  assert(!landing.includes('test@example.com'));
  assert(landing.includes('lang="en"') && landing.includes('Copy and open Keep'));
  new Function(landing.match(/<script[^>]*>([\s\S]+?)<\/script>/)[1]);
  const post = (path, key=endpoint.hash.slice(1), origin=endpoint.origin) =>
    fetch(new URL(path,url),{method:'POST', headers:{Origin:origin,'X-Keep-Token':key}});
  assert.equal((await post('claim','fake')).status,403);
  assert.equal((await post('claim',undefined,'https://example.net')).status,403);
  assert.deepEqual(await (await post('claim')).json(),{account:'test@example.com',title:markdown.basename,body});
  assert.equal((await post('claim')).status,403);
  assert.equal((await post('closed')).status,204);
  assert(!plugin.busy);
  url=null;
  events['editor-menu'](menu,{getValue:()=> 'α'.repeat(20001)},{file:markdown});
  await clicked();
  assert.match(last,/20,000/);
  plugin.settings.account='';
  await command.editorCallback({getValue:()=> 'text'}, {file:markdown});
  assert.match(last,/email/);
  assert.equal(url,null);
  console.log('PASS menu / payload / YAML / token / origin / replay / size / account');
})().catch(err=>{console.error(err);process.exit(1);});
