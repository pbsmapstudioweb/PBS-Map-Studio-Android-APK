// Ponte para o app Android: baixa/compartilha arquivos gerados no navegador (blob) e mantém tela ligada.
(function(){
if(!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()))return;
const P=()=>Capacitor.Plugins||{};
function toast(m){try{const d=document.createElement('div');d.textContent=m;d.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#ff2bb8;color:#000;padding:8px 14px;border-radius:14px;font:600 13px sans-serif;z-index:99999';document.body.appendChild(d);setTimeout(()=>d.remove(),3500)}catch(e){}}
async function saveBlobUrl(url,name){
 try{const b=await (await fetch(url)).blob();
  const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
  const {Filesystem,Share}=P();
  const safe=(name||'pbs-arquivo').replace(/[\\/:*?"<>|]+/g,'_');
  await Filesystem.writeFile({path:safe,data:b64,directory:'CACHE'});
  const u=await Filesystem.getUri({path:safe,directory:'CACHE'});
  await Share.share({title:safe,url:u.uri,dialogTitle:'Salvar ou compartilhar '+safe});
 }catch(e){if(!/cancel/i.test(String(e&&e.message||e)))toast('Não foi possível salvar: '+(e&&e.message||e))}}
const origClick=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){
 if(this.download!==undefined&&this.hasAttribute('download')&&/^blob:|^data:/.test(this.href)){saveBlobUrl(this.href,this.getAttribute('download'));return}
 return origClick.apply(this,arguments)};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[download]');if(a&&/^blob:|^data:/.test(a.href)){e.preventDefault();saveBlobUrl(a.href,a.getAttribute('download'))}},true);
})();
