'use strict';
const $=id=>document.getElementById(id);
const sides=['left','right'];
function labels(){
  sides.forEach((k,i)=>{$('side').options[i].textContent=(i?'② 右　':'① 左　')+$(k).value.trim()});
}
for(const k of sides){
  $(k).value=localStorage.getItem(k)||$(k).value;
  $(k).oninput=()=>{localStorage.setItem(k,$(k).value);labels()};
}
labels();
$('virtual').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('virtual.html')});
$('mixer').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('mixer.html')});
$('start').onclick=async()=>{
  $('start').disabled=true;
  try{
    const side=$('side').value,name=$(side).value.trim(),peer=$(side==='left'?'right':'left').value.trim();
    if(!name||!peer||name===peer)throw Error('左右に異なる名前を入力してください。');
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!tab?.url?.startsWith('https://'))throw Error('HTTPSの通話タブで開いてください。');
    const [frame]=await chrome.scripting.executeScript({
      target:{tabId:tab.id},world:'MAIN',func:installVoiceRoom,args:[name,peer]
    });
    const errors={
      already:'このタブにはパネルがあります。見えない場合は再読み込みしてください。',
      legacy:'旧版の設定が残っています。旧版をオフにして両方の通話タブを再読み込みしてください。',
      unsupported:'このページでは音声共有を利用できません。',
      hidden:'パネルが非表示です。全画面表示を終了して再度お試しください。',
      failed:'パネルを設置できませんでした。'
    };
    if(frame?.result!=='ready')throw Error(errors[frame?.result]||'通話タブにパネルを設置できません。再読み込みしてお試しください。');
    window.close();
  }catch(e){$('msg').textContent='起動エラー　'+e.message}
  finally{$('start').disabled=false}
};
