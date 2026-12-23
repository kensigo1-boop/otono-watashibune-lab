'use strict';
const $=id=>document.getElementById(id);
let generation=0, live=null, scanning=false, starting=false;
const stopTracks=s=>s?.getTracks().forEach(t=>t.stop());
function status(s){$('status').textContent=s}
function controls(){
 $('scan').disabled=scanning||starting||!!live;
 $('sink').disabled=scanning||starting||!!live||$('sink').options.length<2;
 $('confirm').disabled=starting||!!live;
 $('start').disabled=scanning||starting||!!live||!$('sink').value||!$('confirm').checked;
 $('stop').disabled=!starting&&!live;
}
function dispose(r){
 if(!r)return;
 clearInterval(r.timer);
 try{r.source?.disconnect()}catch{}
 stopTracks(r.stream);
 try{r.ctx?.close().catch(()=>{})}catch{}
}
function stop(message='解除しました。'){
 generation++;starting=false;
 const r=live;live=null;dispose(r);
 $('meter').value=0;status(message);controls();
}
$('sink').onchange=()=>{$('confirm').checked=false;controls()};
$('confirm').onchange=controls;
$('scan').onclick=async()=>{
 if(scanning||starting||live)return;
 scanning=true;controls();
 let probe;
 try{
  if(!window.AudioContext||typeof AudioContext.prototype.setSinkId!=='function')throw Error('このChromeは音声出力先の指定に対応していません。');
  probe=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
  const ds=await navigator.mediaDevices.enumerateDevices();
  const sinks=ds.filter(d=>d.kind==='audiooutput'&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications'&&d.label);
  $('sink').replaceChildren(new Option('仮想出力を選択',''));
  for(const d of sinks)$('sink').append(new Option(d.label,d.deviceId));
  $('confirm').checked=false;
  status(sinks.length?'Windowsの仮想出力（例：CABLE Input）を選んでください。':'選択できる出力が見つかりません。仮想デバイスと許可を確認してください。');
 }catch(e){$('sink').replaceChildren(new Option('仮想出力を選択',''));$('confirm').checked=false;status('確認できません：'+e.message)}
 finally{stopTracks(probe);scanning=false;controls()}
};
$('start').onclick=async()=>{
 if(starting||live||!$('sink').value||!$('confirm').checked)return;
 const gen=++generation, sink=$('sink').value, name=$('sink').selectedOptions[0].textContent;
 starting=true;controls();status('共有する相手のChromeタブを音声付きで選択してください。');
 const r={ctx:null,stream:null,source:null,timer:null};
 try{
  r.ctx=new AudioContext();
  // No audio connected until sink selection has succeeded; never fall back to speakers.
  // Invoke share directly from the click to retain transient user activation.
  r.stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:{suppressLocalAudioPlayback:false},selfBrowserSurface:'exclude',systemAudio:'exclude',surfaceSwitching:'exclude'});
  if(gen!==generation){dispose(r);return}
  const v=r.stream.getVideoTracks()[0],a=r.stream.getAudioTracks()[0];
  if(!v||v.getSettings().displaySurface!=='browser'||!a)throw Error('音声付きのChromeタブだけを選択してください。');
  v.stop();
  await r.ctx.setSinkId(sink);
  if(gen!==generation){dispose(r);return}
  await r.ctx.resume();
  if(gen!==generation||a.readyState!=='live'){dispose(r);if(gen===generation)stop('共有が終了しました。');return}
  r.source=r.ctx.createMediaStreamSource(new MediaStream([a]));
  const analyser=r.ctx.createAnalyser(),gain=r.ctx.createGain();
  gain.gain.value=0.7;
  r.source.connect(analyser);r.source.connect(gain).connect(r.ctx.destination);
  live=r;
  a.onended=()=>{if(live===r)stop('タブ共有が終了しました。')};
  const buf=new Float32Array(analyser.fftSize);
  r.timer=setInterval(()=>{
   if(a.readyState!=='live'){if(live===r)stop('タブ共有が終了しました。');return}
   analyser.getFloatTimeDomainData(buf);
   let peak=0;for(const x of buf)peak=Math.max(peak,Math.abs(x));
   $('meter').value=Math.min(1,peak*3);
  },120);
  status('送信中：'+name+'\nMuse側のマイクを対になる仮想録音デバイスに設定して、短く試してください。');
 }catch(e){
  dispose(r);
  if(gen===generation)stop('送信できませんでした：'+e.message);
 }finally{if(gen===generation){starting=false;controls()}}
};
$('stop').onclick=()=>stop();
navigator.mediaDevices?.addEventListener('devicechange',()=>{if(live||starting)stop('音声デバイスが変更されたため解除しました。再確認してください。')});
addEventListener('pagehide',()=>stop());
controls();
