'use strict';
/*
 * 音の渡し舟 Lab 0.1.2 safe-mic — bridge.js 模擬テスト
 * DOM / navigator.mediaDevices / AudioContext をスタブ化し、実コードを Node で実行する。
 * 実機・実通話は使わない。実行: node tests/mock-test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

// ---------- DOM スタブ ----------
const allEls = [];
class El {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.style = {}; this.textContent = '';
    this.className = ''; this.disabled = false; this.value = ''; this.title = ''; this.max = 0; this.onclick = null;
    allEls.push(this);
  }
  append(...els) { for (const e of els) { const i = this.children.indexOf(e); if (i >= 0) this.children.splice(i, 1); this.children.push(e); } }
  insertBefore(el, ref) {
    const i = this.children.indexOf(el); if (i >= 0) this.children.splice(i, 1);
    const j = this.children.indexOf(ref); if (j < 0) this.children.push(el); else this.children.splice(j, 0, el);
  }
  replaceChildren(...els) { this.children = []; this.append(...els); }
  remove() { this.removed = true; }
  get options() { return this.children.filter(c => c.tagName === 'option'); }
  getClientRects() { return [{}]; }
  get isConnected() { return true; }
  attachShadow() { this.shadow = new El('shadow'); return this.shadow; }
}

// ---------- メディア スタブ ----------
function makeTrack(kind, deviceId, displaySurface) {
  return {
    kind, deviceId, displaySurface, readyState: 'live', stopped: false, onended: null,
    stop() { this.stopped = true; this.readyState = 'ended'; },
    getSettings() { return { deviceId: this.deviceId, displaySurface: this.displaySurface }; }
  };
}
class FakeStream {
  constructor(tracks = []) { this.tracks = [...tracks]; }
  getTracks() { return this.tracks; }
  getAudioTracks() { return this.tracks.filter(t => t.kind === 'audio'); }
  getVideoTracks() { return this.tracks.filter(t => t.kind === 'video'); }
  addTrack(t) { this.tracks.push(t); }
  removeTrack(t) { const i = this.tracks.indexOf(t); if (i >= 0) this.tracks.splice(i, 1); }
}
class FakeCtx {
  resume() { return Promise.resolve(); }
  close() {}
  createMediaStreamDestination() { return { stream: new FakeStream([makeTrack('audio', 'dest-track')]), connect() {}, disconnect() {} }; }
  createMediaStreamSource() { return { connect() {}, disconnect() {} }; }
  createAnalyser() { return { fftSize: 2048, getFloatTimeDomainData() {} }; }
}

const DEVICES = [
  { kind: 'audioinput', deviceId: 'mic-phys', label: 'Built-in Microphone', groupId: 'g1' },
  { kind: 'audioinput', deviceId: 'mic-cable', label: 'CABLE Output (VB-Audio Virtual Cable)', groupId: 'g2' },
  { kind: 'audiooutput', deviceId: 'spk-1', label: 'Speakers', groupId: 'g3' }
];
const gumCalls = [];
let pageDefaultId = 'mic-cable';   // ページ／Chrome 既定で掴むデバイス
let failExact = false;            // exact 指定を失敗させる（デバイス消失の模擬）
let wrongExact=false, held=null, deferExact=false, permissionHidden=false, deviceListener=null;
const acquired=[];
const md = {
  addEventListener(name,fn){if(name==='devicechange') deviceListener=fn;},
  removeEventListener(name,fn){if(deviceListener===fn)deviceListener=null;},

  async getUserMedia(constraints) {
    gumCalls.push(JSON.parse(JSON.stringify(constraints || {})));
    const exact = constraints && constraints.audio && constraints.audio.deviceId && constraints.audio.deviceId.exact;
    if (exact && failExact) { const e = new Error('gone'); e.name = 'OverconstrainedError'; throw e; }
    const make=()=>{const t=makeTrack('audio',wrongExact?'mic-cable':exact||pageDefaultId);acquired.push(t);return new FakeStream([t]);};
    if(exact&&deferExact)return new Promise(resolve=>{held=()=>resolve(make());});
    return make();
  },
  async getDisplayMedia() {
    return new FakeStream([makeTrack('video', 'screen', 'browser'), makeTrack('audio', 'tab-audio')]);
  },
  async enumerateDevices() { return DEVICES.map(d => ({ ...d, label:permissionHidden?'':d.label })); }
};

// ---------- サンドボックス ----------
const documentStub = {
  createElement: tag => new El(tag),
  documentElement: new El('html')
};
const sandbox = {
  console, setInterval, clearInterval, DOMException,
  document: documentStub,
  navigator: { mediaDevices: md },
  MediaStream: FakeStream,
  AudioContext: FakeCtx,
  addEventListener() {}, removeEventListener() {}
};
sandbox.window = sandbox;
vm.createContext(sandbox);
const src = fs.readFileSync(path.join(__dirname, '..', 'bridge.js'), 'utf8');
vm.runInContext(src, sandbox);
const installVoiceRoom = sandbox.installVoiceRoom;
assert.strictEqual(typeof installVoiceRoom, 'function', 'installVoiceRoom が定義されている');

const tick = () => new Promise(r => setTimeout(r, 20));
const byText = (tag, text) => allEls.find(e => e.tagName === tag && e.textContent === text);

(async () => {
  const res=installVoiceRoom('ルミ','あんこ');assert.strictEqual(res,'ready');
  const share=byText('button','あんこを接続'),mic=byText('button','自分のマイク OFF'),end=byText('button','解除'),scan=byText('button','マイク候補を確認'),sel=allEls.find(e=>e.tagName==='select');
  const event={isTrusted:true}, originalGUM=md.getUserMedia;
  await share.onclick(event);
  assert.notStrictEqual(md.getUserMedia,originalGUM);
  const mixed=await md.getUserMedia({audio:true});
  assert.strictEqual(mixed.getAudioTracks()[0].deviceId,'dest-track');
  assert.ok(acquired[0].stopped);assert.strictEqual(sel.value,'');
  console.log('PASS 1: CABLE default site track stopped; no auto-selection');
  await scan.onclick(event);assert.strictEqual(sel.value,'');
  assert.ok(sel.options.some(o=>o.value==='mic-phys'));
  assert.ok(!sel.options.some(o=>o.value==='mic-cable'));
  const c0=gumCalls.length; await mic.onclick(event);assert.strictEqual(gumCalls.length,c0);
  sel.value='mic-cable';await mic.onclick(event);assert.strictEqual(gumCalls.length,c0);
  console.log('PASS 2: missing selection and virtual cable refused without capture');
  sel.value='mic-phys';await mic.onclick(event);
  assert.strictEqual(gumCalls.at(-1).audio.deviceId.exact,'mic-phys');
  assert.strictEqual(mic.textContent,'自分のマイク ON');
  const physical=acquired.at(-1);await mic.onclick(event);assert.ok(physical.stopped);
  console.log('PASS 3: explicit exact physical input; OFF stops stream');
  failExact=true;const c1=gumCalls.length;sel.value='mic-phys';await mic.onclick(event);
  assert.strictEqual(gumCalls.length,c1+1);assert.strictEqual(mic.textContent,'自分のマイク OFF');assert.strictEqual(sel.value,'');
  failExact=false;console.log('PASS 4: exact failure never falls back');
  await scan.onclick(event);wrongExact=true;sel.value='mic-phys';await mic.onclick(event);
  assert.ok(acquired.at(-1).stopped);assert.strictEqual(mic.textContent,'自分のマイク OFF');wrongExact=false;
  console.log('PASS 5: actual ID mismatch stops capture before mixing');
  await scan.onclick(event);sel.value='mic-phys';await mic.onclick(event);
  deviceListener();assert.ok(acquired.at(-1).stopped);assert.strictEqual(sel.value,'');assert.strictEqual(mic.textContent,'自分のマイク OFF');
  console.log('PASS 6: devicechange stops and invalidates mic choice');
  permissionHidden=true;await scan.onclick(event);assert.ok(acquired.at(-1).stopped);assert.strictEqual(sel.options.length,1);permissionHidden=false;
  console.log('PASS 7: unknown devices excluded; permission probe released');
  await scan.onclick(event);sel.value='mic-phys';deferExact=true;const request=mic.onclick(event);
  assert.ok(held);end.onclick();held();await request;
  assert.ok(acquired.at(-1).stopped);assert.strictEqual(md.getUserMedia,originalGUM);assert.ok(mixed.getAudioTracks()[0].stopped);
  assert.strictEqual(deviceListener,null);
  console.log('PASS 8: close during pending capture releases late stream and restores hook');
  console.log('ALL SAFE MIC TESTS PASSED');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
