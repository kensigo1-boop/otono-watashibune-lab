// Chrome copies this entire function into the selected tab in one call.
function installVoiceRoom(name,peer){
 const key='__soraRoom072';
 if(window[key])return 'already';
 if(window.__soraRoom)return 'legacy';
 if(!navigator.mediaDevices?.getUserMedia||!navigator.mediaDevices?.getDisplayMedia)return 'unsupported';
 const md=navigator.mediaDevices,original=md.getUserMedia;
 const host=document.createElement('div'),root=host.attachShadow({mode:'closed'});
 host.style.cssText='all:initial;position:fixed;left:12px;top:12px;z-index:2147483647';

 const style=document.createElement('style');
 style.textContent='section{background:#101729;color:white;padding:12px;border:1px solid #485777;border-radius:15px;font:14px/1.6 sans-serif;box-shadow:0 5px 20px #0004}button{font:inherit;color:white;background:#2e405f;border:none;border-radius:8px;padding:6px 10px;margin:6px 4px 0 0;cursor:pointer}button:disabled{opacity:.48}button.on{background:#a93351}b{color:#86ead9}meter{width:70px;margin-left:8px}p{margin:3px 0;font-size:12px;max-width:290px}select{font:inherit;color:white;background:#2e405f;border:none;border-radius:8px;padding:6px;margin:6px 4px 0 0;max-width:290px;display:block}select:disabled{opacity:.48}.warn{color:#ffcf99}';
 root.append(style);
 const box=document.createElement('section');root.append(box);
 function add(tag,s){const el=document.createElement(tag);el.textContent=s;box.append(el);return el}
 add('b',peer+' → '+name);const meter=add('meter','');meter.max=1;
 const label=add('p','相手の通話タブだけを音声付きで選択');
 const share=add('button',peer+'を接続'),mic=add('button','自分のマイク OFF'),end=add('button','解除');
 mic.disabled=true;
 // 自分のマイクは明示的に確認した候補だけ。既定マイクを流用しない。
 const micScan=add('button','マイク候補を確認');box.insertBefore(micScan,mic);
 const micSel=document.createElement('select');micSel.title='自分の物理マイクを選ぶ';
 box.insertBefore(micSel,mic);
 const micNote=add('p','自分のマイクはOFF。候補確認→物理マイク選択→ON。');box.insertBefore(micNote,end);
 micNote.className='warn';
 add('p','共有したタブの全音声がこの通話に届きます。終了時は両方のタブで解除。');
 let ctx,cap,src,micStream,micSrc,analyser,timer,closed=false,armed=false;
 const streams=new Set(),stop=s=>s?.getTracks().forEach(t=>t.stop());
 let micEpoch=0,micBusy=false;
 const micLabels=new Map();
 const cableRe=/CABLE(?:\s*[-–]\s*[A-D])?\s*Output|VB[- ]Audio|VB-CABLE|Virtual\s*Cable|仮想ケーブル|VoiceMeeter|virtual audio/i;
 const normalId=id=>!!id&&id!=='default'&&id!=='communications';
 const candidate=d=>d.kind==='audioinput'&&normalId(d.deviceId)&&!!d.label?.trim()&&!cableRe.test(d.label);
 function controlsMic(){
  micScan.disabled=closed||!armed||micBusy||!!micStream;
  micSel.disabled=closed||!armed||micBusy||!!micStream;
  mic.disabled=closed||!armed||micBusy||(!micStream&&!micLabels.has(micSel.value));
 }
 function resetMics(){
  micLabels.clear();
  const blank=document.createElement('option');blank.value='';blank.textContent='物理マイクを選択してください';
  micSel.replaceChildren(blank);micSel.value='';
  controlsMic();
 }
 function micOff(){
  try{micSrc?.disconnect()}catch{}
  stop(micStream);micStream=micSrc=null;mic.textContent='自分のマイク OFF';mic.className='';
  micNote.textContent='自分のマイクはOFF。';
  controlsMic();
 }
 function deviceChanged(){
  if(closed)return;
  micEpoch++;micOff();resetMics();
  micNote.textContent='機器が変わりました。再確認して選び直してください。';
 }
 micSel.onchange=controlsMic;
 micScan.onclick=async event=>{
  if(!event.isTrusted||closed||!armed||micBusy||micStream)return;
  const epoch=++micEpoch;micBusy=true;resetMics();let probe;
  try{
   let devices=await md.enumerateDevices();
   if(closed||epoch!==micEpoch)return;
   if(!devices.some(candidate)){
    // ラベル開示に必要な場合だけ、ユーザー操作で許可を求める。合流は一切しない。
    probe=await original.call(md,{audio:true,video:false});
    if(closed||epoch!==micEpoch)return;
    devices=await md.enumerateDevices();
   }
   if(closed||epoch!==micEpoch)return;
   for(const d of devices.filter(candidate)){
    micLabels.set(d.deviceId,d.label);
    const opt=document.createElement('option');opt.value=d.deviceId;opt.textContent=d.label;micSel.append(opt);
   }
   micSel.value='';
   micNote.textContent=micLabels.size?'物理マイクを選び、名前を確認してONにしてください。':'確認できるマイクがありません。仮想・既定・不明の入力は除外します。';
  }catch{if(!closed&&epoch===micEpoch)micNote.textContent='マイク候補を確認できません。許可を確認してください。'}
  finally{stop(probe);micBusy=false;controlsMic()}
 };
 resetMics();
 function close(){
  if(closed)return;closed=true;micEpoch++;clearInterval(timer);
  md.removeEventListener?.('devicechange',deviceChanged);
  if(md.getUserMedia===mix)md.getUserMedia=original;
  micOff();stop(cap);streams.forEach(d=>stop(d.stream));ctx?.close();host.remove();delete window[key];
  removeEventListener('pagehide',close);
 }
 end.onclick=close;
 async function mix(options){
  if(!options?.audio)return original.call(md,options);
  if(!armed||closed)throw new DOMException('接続が未完了です','NotAllowedError');
  // Respect the site's normal microphone permission. Discard its real audio track.
  const real=await original.call(md,options);
  real.getAudioTracks().forEach(t=>{t.stop();real.removeTrack(t)});
  if(closed){stop(real);throw new DOMException('解除済み','AbortError')}
  const dest=ctx.createMediaStreamDestination();
  streams.add(dest);src.connect(dest);micSrc?.connect(dest);
  real.addTrack(dest.stream.getAudioTracks()[0]);label.textContent='中継中 ・ 相手のタブの全音声を入力';
  return real
 }
 mic.onclick=async event=>{
  if(!event.isTrusted||closed||!armed||micBusy)return;
  if(micStream){micOff();return}
  const chosen=micSel.value,chosenName=micLabels.get(chosen);
  if(!normalId(chosen)||!chosenName||cableRe.test(chosenName)){micNote.textContent='確認済みの物理マイクを選択してください。';return}
  const epoch=++micEpoch;micBusy=true;controlsMic();
  let pending;
  try{
   // 選んだ機器に失敗しても既定マイクにフォールバックしない。
   pending=await original.call(md,{audio:{deviceId:{exact:chosen},echoCancellation:true,noiseSuppression:true}});
   if(closed||epoch!==micEpoch)return;
   const track=pending.getAudioTracks()[0],actualId=track?.getSettings().deviceId;
   const devices=await md.enumerateDevices();
   if(closed||epoch!==micEpoch)return;
   const actual=devices.find(d=>d.kind==='audioinput'&&d.deviceId===actualId);
   if(!track||track.readyState!=='live'||actualId!==chosen||!actual||!candidate(actual)||actual.label!==chosenName||cableRe.test(track.label||'')){
    throw Error('選択したマイクとの一致を確認できません。');
   }
   micSrc=ctx.createMediaStreamSource(pending);micStream=pending;pending=null;
   streams.forEach(d=>micSrc.connect(d));
   const activeStream=micStream;
   track.onended=()=>{if(micStream===activeStream){micOff();resetMics();micNote.textContent='マイクが終了しました。再確認してください。'}};
   mic.textContent='自分のマイク ON';mic.className='on';
   micNote.textContent='使用中のマイク：'+chosenName;
  }catch(e){
   if(!closed&&epoch===micEpoch){
    micOff();resetMics();micNote.textContent='マイクを接続しませんでした。選択・許可を再確認してください。';
   }
  }finally{stop(pending);micBusy=false;controlsMic()}
 };
 share.onclick=async event=>{
  if(!event.isTrusted||closed||armed)return;
  share.disabled=true;
  try{
   ctx=new AudioContext();const resumed=ctx.resume();
   const s=await md.getDisplayMedia({video:{displaySurface:'browser'},audio:{suppressLocalAudioPlayback:false},selfBrowserSurface:'exclude',systemAudio:'exclude',surfaceSwitching:'exclude'});
   if(closed){stop(s);return}
   cap=s;const v=s.getVideoTracks()[0],a=s.getAudioTracks()[0];
   if(v?.getSettings().displaySurface!=='browser'||!a)throw Error();
   v.stop();a.onended=close;await resumed;if(closed)return;
   if(a.readyState==='ended')throw Error();
   src=ctx.createMediaStreamSource(new MediaStream([a]));analyser=ctx.createAnalyser();src.connect(analyser);
   const buf=new Float32Array(analyser.fftSize);
   timer=setInterval(()=>{
    if(a.readyState==='ended'){close();return}
    analyser.getFloatTimeDomainData(buf);meter.value=Math.min(1,Math.max(...buf.map(Math.abs))*3);
    for(const d of streams)if(d.stream.getAudioTracks()[0].readyState==='ended'){
     src.disconnect(d);micSrc?.disconnect(d);streams.delete(d)
    }
    if(!streams.size)label.textContent='接続済み ・ このタブで音声通話を開始';
   },150);
   md.getUserMedia=mix;if(md.getUserMedia!==mix)throw Error();
   armed=true;share.remove();controlsMic();label.textContent='接続済み ・ このタブで音声通話を開始';
  }catch{
   if(closed)return;
   clearInterval(timer);stop(cap);ctx?.close();ctx=null;share.disabled=false;label.textContent='共有できません。タブと音声共有を確認';
  }
 };
 try{
  document.documentElement.append(host);
  if(!host.isConnected || !box.getClientRects().length){
   host.remove();return 'hidden'
  }
  addEventListener('pagehide',close);
  window[key]=true;
  md.addEventListener?.('devicechange',deviceChanged);
  return 'ready'
 }catch{
  close();return 'failed'
 }
}
