// Mon Paris, intégré à Mes voyages : on y entre en touchant « Départ : Paris » sur la planète.
// La page de Paris (paris/index.html) n'est chargée qu'à la première ouverture.
(()=>{let ov=null;
const monte=()=>{if(ov)return ov;ov=document.createElement('div');ov.id='mparis';ov.hidden=true;
 ov.innerHTML='<iframe title="Mon Paris" allow="geolocation" src="paris/index.html"></iframe>';document.body.append(ov);
 const st=document.createElement('style');st.textContent=`#mparis{position:fixed;inset:0;z-index:80;background:#e9eef0}#mparis[hidden]{display:none}#mparis iframe{border:0;width:100%;height:100%;display:block}#mparis.in{animation:mpi .7s ease}#mparis.out{animation:mpo .9s ease forwards}@keyframes mpi{from{opacity:0;transform:scale(1.05)}to{opacity:1;transform:none}}@keyframes mpo{to{opacity:0;transform:scale(.96)}}`;document.head.append(st);return ov};
window.ouvreParis=()=>{const o=monte();window.r3Nuages&&window.r3Nuages();setTimeout(()=>{o.hidden=false;o.classList.remove('out');o.classList.add('in');o.querySelector('iframe').focus()},450)};
window.fermeParis=()=>{if(!ov||ov.hidden)return;window.r3Nuages&&window.r3Nuages();ov.classList.remove('in');ov.classList.add('out');setTimeout(()=>{ov.hidden=true;ov.classList.remove('out')},900)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&ov&&!ov.hidden)fermeParis()});
})();
