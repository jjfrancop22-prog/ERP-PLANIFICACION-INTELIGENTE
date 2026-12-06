if(new URLSearchParams(location.search).get('sgcChemical')==='1'){
 import('./sgc-chemical-connect.js').then(m=>m.mountChemicalConnect());
}else{import('./main.js');}
