import {auth,db} from './firebase.js';
import {onAuthStateChanged,signInWithEmailAndPassword} from 'firebase/auth';
import {collection,doc,getDocFromServer,getDocsFromServer} from 'firebase/firestore';
import {chemicalRows,pg0505Pdf} from './pg0505.js';
import {jsPDF} from 'jspdf';
export function mountChemicalConnect(){
 const p=new URLSearchParams(location.search), origin=p.get('origin'), nonce=p.get('nonce'), opener=window.opener;
 const allowed=(import.meta.env.VITE_SGC_ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);
 const root=document.querySelector('#app');
 root.innerHTML=`<main style="max-width:650px;margin:8vh auto;padding:24px;font:15px system-ui;color:#193b50;background:#edf6fa;border:1px solid #c9dfe9;border-radius:14px"><small>LAB-PSI · ELISA SMART CHEMICAL CONNECT · V29.0.392</small><h1>Autorización de solo lectura · PG0505 V04</h1><p id="bridgeStatus" role="status"></p><form id="bridgeLogin" hidden><label>Correo <input name="email" type="email" required autocomplete="username"></label><br><label>Contraseña <input name="password" type="password" required autocomplete="current-password"></label><button>Iniciar sesión</button></form><p>Consulta de solo lectura. No modifica existencias ni autoriza el uso.</p><button id="bridgeSend" disabled>Autorizar consulta al SGC</button> <button id="bridgePdf" disabled>Descargar PG0505</button> <button id="bridgeClose">Cerrar</button></main>`;
 const status=root.querySelector('#bridgeStatus'), form=root.querySelector('form'), send=root.querySelector('#bridgeSend'), pdf=root.querySelector('#bridgePdf');
 root.querySelector('#bridgeClose').onclick=()=>window.close();
 const notify=(type,extra={})=>{if(opener&&!opener.closed&&allowed.includes(origin))opener.postMessage({type,nonce,version:'29.0.392',...extra},origin)};
 const fail=m=>{status.textContent=m;send.disabled=true;notify('PSI_CHEMICAL_ERROR',{message:m});};
 if(!origin||!allowed.includes(origin)){fail('Origen no autorizado. Revise VITE_SGC_ALLOWED_ORIGINS en Planificación.');return;}
 if(!opener||opener.closed){fail('Ventana original no disponible. Abra la consulta desde el SGC en el navegador.');return;}
 if(!nonce||!(/^[a-zA-Z0-9_-]{16,128}$/).test(nonce)){fail('Identificador de solicitud inválido.');return;}
 notify('PSI_CHEMICAL_READY');
 let rows=null,stamp='',uid=null;
 window.addEventListener('message',e=>{if(e.origin===origin&&e.source===opener&&e.data?.nonce===nonce&&e.data?.type==='PSI_CHEMICAL_ACK'){status.textContent='Consulta recibida por el SGC. Puede cerrar esta ventana.';}});
 onAuthStateChanged(auth,user=>{rows=null;pdf.disabled=true;uid=user?.uid||null;form.hidden=!!user;send.disabled=!user;status.textContent=user?'Sesión de Planificación activa. Autorice la consulta para verificar permisos y recuperar datos.':'Inicie sesión en Planificación.';});
 form.onsubmit=async e=>{e.preventDefault();try{await signInWithEmailAndPassword(auth,form.email.value,form.password.value);form.reset();}catch{status.textContent='No se pudo iniciar sesión. Revise sus credenciales.';}};
 send.onclick=async()=>{send.disabled=true;pdf.disabled=true;rows=null;const user=auth.currentUser;try{if(!user)throw Error('Sesión no disponible');status.textContent='Verificando perfil y consultando inventario oficial…';const profile=await getDocFromServer(doc(db,'users',user.uid));if(profile.data()?.status!=='ACTIVO'||profile.data()?.role!=='JEFE')throw Error('Consulta reservada a perfil JEFE activo.');const [inventory,dossiers]=await Promise.all([getDocsFromServer(collection(db,'reagents')),getDocsFromServer(collection(db,'referenceDossiers'))]);if(auth.currentUser?.uid!==user.uid||uid!==user.uid||opener.closed)throw Error('Sesión o ventana original cambió.');const finalProfile=await getDocFromServer(doc(db,'users',user.uid));if(finalProfile.data()?.status!=='ACTIVO'||finalProfile.data()?.role!=='JEFE'||auth.currentUser?.uid!==user.uid)throw Error('Permiso ya no vigente.');const map=s=>s.docs.map(d=>({...d.data(),id:d.id}));rows=chemicalRows(map(inventory),map(dossiers));stamp=new Date().toISOString();opener.postMessage({type:'PSI_CHEMICAL_PG0505_RESULT',nonce,version:'29.0.392',queriedAt:stamp,rows},origin);status.textContent=`Consulta enviada: ${rows.length} registros. Confirme recepción en el SGC.`;pdf.disabled=false;}catch(e){status.textContent='Consulta no completada: '+e.message;notify('PSI_CHEMICAL_ERROR',{message:status.textContent});}finally{send.disabled=!auth.currentUser;}};
 pdf.onclick=()=>{if(rows&&auth.currentUser?.uid===uid)pg0505Pdf(new jsPDF({orientation:'landscape',unit:'mm',format:'a4'}),rows,new Date(stamp).toLocaleString('es-EC',{timeZone:'America/Guayaquil'})).save('PG0505-04.pdf');};
}
