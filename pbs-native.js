// Ponte para o app Android: baixa/compartilha arquivos gerados no navegador (blob) e mantém tela ligada.
// V0.26.2-5: o arquivo é gravado em PEDAÇOS pequenos (writeFile + appendFile). Antes o arquivo inteiro virava um único texto base64
// que atravessava a ponte do Capacitor de uma vez e estourava a memória do Android (OutOfMemoryError com ~57 MB).
(function(){
if(!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()))return;
const P=()=>Capacitor.Plugins||{};
const CHUNK=3*256*1024; // 768 KB por vez (múltiplo de 3 => base64 dos pedaços pode ser concatenado)
function toast(m,keep){try{let d=document.getElementById('pbsNatToast');if(!d){d=document.createElement('div');d.id='pbsNatToast';d.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#ff2bb8;color:#000;padding:8px 14px;border-radius:14px;font:600 13px sans-serif;z-index:99999;max-width:90vw;text-align:center';document.body.appendChild(d)}d.textContent=m;clearTimeout(d._t);if(!keep)d._t=setTimeout(()=>d.remove(),3500)}catch(e){}}
function untoast(){const d=document.getElementById('pbsNatToast');if(d)d.remove()}
const toB64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error||new Error('leitura falhou'));r.readAsDataURL(blob)});
async function saveBlobUrl(url,name){
 let safe=(name||'pbs-arquivo').replace(/[\\/:*?"<>|]+/g,'_');
 try{
  const {Filesystem,Share}=P();
  let b=await (await fetch(url)).blob();
  try{await Filesystem.deleteFile({path:safe,directory:'CACHE'})}catch(e){}
  const total=b.size;let at=0,first=true;
  while(at<total||first){
   const end=Math.min(total,at+CHUNK),data=await toB64(b.slice(at,end));
   if(first){await Filesystem.writeFile({path:safe,data,directory:'CACHE'});first=false}
   else await Filesystem.appendFile({path:safe,data,directory:'CACHE'});
   at=end;toast('Salvando… '+Math.round(total?at/total*100:100)+'%',true);
   if(!total)break;
  }
  b=null;untoast();
  const u=await Filesystem.getUri({path:safe,directory:'CACHE'});
  await Share.share({title:safe,url:u.uri,dialogTitle:'Salvar ou compartilhar '+safe});
 }catch(e){untoast();if(!/cancel/i.test(String(e&&e.message||e)))toast('Não foi possível salvar: '+(e&&e.message||e))}}
const origClick=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){
 if(this.download!==undefined&&this.hasAttribute('download')&&/^blob:|^data:/.test(this.href)){saveBlobUrl(this.href,this.getAttribute('download'));return}
 return origClick.apply(this,arguments)};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[download]');if(a&&/^blob:|^data:/.test(a.href)){e.preventDefault();saveBlobUrl(a.href,a.getAttribute('download'))}},true);
})();
