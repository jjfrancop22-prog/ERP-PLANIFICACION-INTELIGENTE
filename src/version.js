import {syncState,confirmPendingWrites} from './sync.js';
export const APP_VERSION='29.0.394';
export const VERSION_URL='/version.json';
const KEY='psi-update-target';
let busy=false, checking=false, deferredUntil=0;
const compare=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0};
const readTarget=()=>{try{return sessionStorage.getItem(KEY)||''}catch{return ''}};
const setTarget=v=>{try{v?sessionStorage.setItem(KEY,v):sessionStorage.removeItem(KEY)}catch{}};
function panel(remote,message,success=false){
 document.getElementById('psi-version-update')?.remove();
 const box=document.createElement('aside');box.id='psi-version-update';box.setAttribute('role','status');
 box.style.cssText='position:fixed;z-index:99999;right:18px;bottom:18px;width:380px;max-width:calc(100vw - 36px);box-sizing:border-box;background:#fff;border:1px solid #c8dce8;border-top:4px solid '+(success?'#199878':'#1973a1')+';border-radius:16px;box-shadow:0 12px 38px #001a3440;padding:18px;font:14px system-ui,sans-serif;color:#17344d';
 box.innerHTML=`<small style="letter-spacing:2px;color:#176a95;font-weight:700">ELISA · SMART UPDATE</small><h3 style="margin:8px 0">${success?'Sistema actualizado correctamente':'Actualización del sistema'}</h3><div style="background:#eef5fa;padding:12px;border-radius:10px;line-height:1.8">Instalada: <b>V${APP_VERSION}</b><br>Disponible: <b>V${remote}</b><br>Conexión: <b>${navigator.onLine?'En línea':'Sin conexión'}</b></div><p data-status></p><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" data-later style="padding:10px;border:1px solid #b9ceda;border-radius:9px;background:white">${success?'Cerrar':'Más tarde'}</button>${success?'':'<button type="button" data-now style="padding:10px;border:0;border-radius:9px;background:#176a95;color:white;font-weight:700">Actualizar ahora</button>'}</div>`;
 box.querySelector('[data-status]').textContent=message;document.body.append(box);
 box.querySelector('[data-later]').onclick=()=>{deferredUntil=Date.now()+300000;box.remove()};
 if(!success)box.querySelector('[data-now]').onclick=()=>applyUpdate(remote,box);
 return box;
}
const timeout=(p,ms)=>{let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Tiempo de espera agotado')),ms)})]).finally(()=>clearTimeout(timer))};
const blocked=()=>syncState.pending>0||!!document.querySelector('#workspaceAutoStatus[data-state="pending"],#workspaceAutoStatus[data-state="error"]');
async function applyUpdate(remote,box){
 if(busy)return;const status=box.querySelector('[data-status]'),button=box.querySelector('[data-now]');
 if(!navigator.onLine||blocked()){status.textContent='Guarde y confirme los cambios pendientes y compruebe la conexión antes de actualizar.';return;}
 if(!window.confirm('Confirme que ha guardado todos los formularios y registros abiertos antes de actualizar.'))return;
 busy=true;button.disabled=true;box.querySelector('[data-later]').disabled=true;
 try{
 status.textContent='Verificando registros pendientes en Firebase…';await timeout(confirmPendingWrites(),15000);
 if(blocked())throw new Error('Existen cambios pendientes');
 status.textContent='Activando la nueva versión…';
 if('serviceWorker' in navigator){const r=await navigator.serviceWorker.getRegistration();if(r){await timeout(r.update(),15000);const w=r.waiting||r.installing;if(w&&w.state!=='activated'){await timeout(new Promise((resolve,reject)=>{const check=()=>{if(w.state==='installed')w.postMessage({type:'PSI_SKIP_WAITING'});if(w.state==='activated'){w.removeEventListener('statechange',check);resolve()}if(w.state==='redundant'){w.removeEventListener('statechange',check);reject(new Error('No se activó el nuevo servicio'))}};w.addEventListener('statechange',check);check()}),15000)}}}
 if(blocked())throw new Error('Existen cambios pendientes');
 if('caches' in window){for(const k of await caches.keys())if(k.startsWith('psi-shell-')&&k!==`psi-shell-${remote}`)await caches.delete(k)}
 if(blocked())throw new Error('Existen cambios pendientes');
 setTarget(remote);const url=new URL(location.href);url.searchParams.set('_psi_update',Date.now().toString());location.replace(url.href);
 }catch(e){status.textContent='No se completó la actualización. '+e.message+'. Puede reintentar sin borrar sus datos.';busy=false;button.disabled=false;box.querySelector('[data-later]').disabled=false;}
}
export async function checkForAppUpdate({manual=false}={}){
 if(import.meta.env.DEV||checking||busy)return false;checking=true;
 try{const r=await timeout(fetch(`${VERSION_URL}?check=${Date.now()}`,{cache:'no-store'}),10000);if(!r.ok)throw new Error('Versión no disponible');const remote=String((await r.json()).version||'');if(!/^\d+\.\d+\.\d+$/.test(remote))return false;
 if(compare(remote,APP_VERSION)>0){if(!document.getElementById('psi-version-update')&&(manual||Date.now()>=deferredUntil))panel(remote,readTarget()?'La versión anterior sigue activa. Puede reintentar la actualización.':'Nueva versión disponible. Guarde su trabajo antes de actualizar.');return true;}return false;
 }catch(e){if(manual)console.warn('Comprobación de versión:',e.message);return false}finally{checking=false}
}
export function startVersionChecks(){const target=readTarget();if(/^\d+\.\d+\.\d+$/.test(target)&&compare(APP_VERSION,target)>=0){setTarget('');panel(APP_VERSION,'La nueva versión está activa. Sus registros y sesión se conservan.',true)}const url=new URL(location.href);if(url.searchParams.has('_psi_update')){url.searchParams.delete('_psi_update');history.replaceState(history.state,'',url.href)}checkForAppUpdate();setInterval(()=>{if(!document.hidden)checkForAppUpdate()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkForAppUpdate()});window.addEventListener('online',()=>checkForAppUpdate());window.addEventListener('focus',()=>checkForAppUpdate());}
