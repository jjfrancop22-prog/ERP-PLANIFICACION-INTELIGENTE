document.title='ELISA · Autorización de solo lectura · V29.0.392';
import('./sgc-chemical-connect.js').then(m=>m.mountChemicalConnect()).catch(e=>{document.querySelector('#app').textContent='No se pudo cargar el puente ELISA: '+e.message});
