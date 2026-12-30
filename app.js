import { initCloudAccount, cloudSave, cloudSaveNow } from "./firebase.js";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY="mygym_21_complete_v1",OLD=["mygym_pre21","mygym_21"];
const LIB=[["Flexiones","Pecho","Peso corporal"],["Press de banca","Pecho","Barra/máquina"],["Remo","Espalda","Mancuerna/máquina"],["Jalón al pecho","Espalda","Polea"],["Sentadilla","Piernas","Peso corporal/barra"],["Zancadas","Piernas","Peso corporal"],["Curl de bíceps","Brazos","Mancuernas"],["Extensión de tríceps","Brazos","Polea"],["Press militar","Hombros","Mancuernas"],["Elevaciones laterales","Hombros","Mancuernas"],["Plancha","Core","Peso corporal"],["Crunch","Core","Peso corporal"],["Bicicleta estática","Cardio","Máquina"],["Cinta","Cardio","Máquina"]];
const uid=()=>crypto.randomUUID();
const fresh=()=>({routines:[],history:[],exercises:LIB.map(x=>({id:uid(),name:x[0],muscle:x[1],equipment:x[2],custom:false})),settings:{name:"",units:"kg",theme:"dark",accent:"lime",reminder:""}});
function normalizeExercise(x){if(typeof x==="string")return {id:uid(),name:x,reps:10,weight:0};return {id:x.id||uid(),name:x.name||"Ejercicio",reps:+x.reps||10,weight:+x.weight||0};}
function load(){try{let raw=localStorage.getItem(KEY);if(!raw)for(const k of OLD){raw=localStorage.getItem(k);if(raw)break}if(!raw)return fresh();const x=JSON.parse(raw),d=fresh();return {...d,...x,routines:(x.routines||[]).map(r=>({...r,id:r.id||uid(),rounds:Math.max(1,+r.rounds||3),roundRest:r.roundRest==null?90:Math.max(0,+r.roundRest||0),exercises:(r.exercises||[]).map(normalizeExercise),notes:r.notes||""})),history:Array.isArray(x.history)?x.history:[],exercises:Array.isArray(x.exercises)&&x.exercises.length?x.exercises:d.exercises,settings:{...d.settings,...x.settings}}}catch(e){console.error(e);return fresh()}}
let data=load(),work=null,timer=null,endAt=0,toastTimer,reminderCheck=null,lastReminder="";
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));cloudSave(data);return true}catch(e){toast("No se pudieron guardar los datos");return false}}
function icon(name){const paths={"home":"<path d=\"m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z\"/>","dumbbell":"<path d=\"M6.5 6.5v11m-3-8v5m17-5v5m-3-8v11M6.5 12h11\"/>","chart":"<path d=\"M4 19V5m0 14h17M8 15l4-4 3 2 5-6\"/>","more":"<circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/>","book":"<path d=\"M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z\"/><path d=\"M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20\"/>","grid":"<rect x=\"3\" y=\"3\" width=\"8\" height=\"8\" rx=\"1.5\"/><rect x=\"13\" y=\"3\" width=\"8\" height=\"8\" rx=\"1.5\"/><rect x=\"3\" y=\"13\" width=\"8\" height=\"8\" rx=\"1.5\"/><rect x=\"13\" y=\"13\" width=\"8\" height=\"8\" rx=\"1.5\"/>","settings":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15 21 16l-2 1-2-1a8 8 0 0 1-2 1l-.3 2h-3.4L11 19a8 8 0 0 1-2-1l-2 1-2-3 1.6-1a8 8 0 0 1 0-2L5 12l2-3 2 1a8 8 0 0 1 2-1l.3-2h3.4L15 9a8 8 0 0 1 2 1l2-1 2 3-1.6 1a8 8 0 0 1 0 2Z\"/>","info":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v5m0-8h.01\"/>","bell":"<path d=\"M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0\"/>","cloud":"<path d=\"M7 18a5 5 0 1 1 .8-9.9A6 6 0 0 1 19 10a4 4 0 0 1 0 8Z\"/>","user":"<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21a8 8 0 0 1 16 0\"/>","flask":"<path d=\"M9 3h6m-5 0v7l-5.5 8.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 10V3m-6 12h8\"/>","plus":"<path d=\"M12 5v14M5 12h14\"/>","chevron":"<path d=\"m9 18 6-6-6-6\"/>","back":"<path d=\"m15 18-6-6 6-6M9 12h11\"/>","close":"<path d=\"m18 6-12 12M6 6l12 12\"/>","refresh":"<path d=\"M20 7v5h-5M4 17v-5h5\"/><path d=\"M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2\"/>"};return '<svg class="ui-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.info)+'</svg>'}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(s){const n=$("#toast");n.textContent=s;n.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove("show"),2600)}
function showMoreHome(){$$(".more-panel").forEach(p=>p.hidden=true);$("#more-home").hidden=false}
function openMorePanel(name){$("#more-home").hidden=true;$$(".more-panel").forEach(p=>p.hidden=p.id!==name);if(name==="settings")showSettingsHome();window.scrollTo(0,0)}
function showSettingsHome(){$$(".settings-panel").forEach(p=>p.hidden=true);$("#settings-home").hidden=false}

function openSettingsPanel(name){$("#settings-home").hidden=true;$$(".settings-panel").forEach(p=>p.hidden=p.id!=="settings-panel-"+name);window.scrollTo(0,0)}
$("#settings").addEventListener("click",e=>{const open=e.target.closest("[data-settings-open]"),back=e.target.closest("[data-settings-home]"),root=e.target.closest("[data-more-root]");if(open)openSettingsPanel(open.dataset.settingsOpen);if(back)showSettingsHome();if(root)showMoreHome()});
$("#more").addEventListener("click",e=>{const open=e.target.closest("[data-more-open]"),root=e.target.closest("[data-more-root]");if(open)openMorePanel(open.dataset.moreOpen);if(root)showMoreHome()});
$("#home").addEventListener("click",e=>{const start=e.target.closest("[data-home-start]"),go=e.target.closest("[data-home-routines]");if(start)startWorkout(start.dataset.homeStart);if(go)nav("routines")});
function nav(id){$$(".view").forEach(v=>v.classList.toggle("active",v.id===id));$$("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===id));if(id==="more")showMoreHome();render();window.scrollTo(0,0)}
$$("[data-tab]").forEach(b=>b.onclick=()=>nav(b.dataset.tab));
$("#dialog-form").onsubmit=e=>e.preventDefault();
function modal(s){$("#dialog-content").innerHTML=s;if(!$("#dialog").open)$("#dialog").showModal()}
function close(){stopTimer();$("#dialog").close()}
function stopTimer(){clearInterval(timer);timer=null}
function render(){
 const cards=data.routines.map(r=>'<article class="routine-card"><div class="routine-head"><div><h3>'+esc(r.name)+'</h3><p class="muted small">'+r.exercises.length+' ejercicios · '+(r.rounds||3)+' rondas'+(r.day?' · '+esc(r.day):"")+'</p></div><span class="routine-icon">'+icon("dumbbell")+'</span></div><div class="exercise-chips">'+r.exercises.slice(0,3).map(x=>'<span>'+esc(x.name)+'</span>').join("")+(r.exercises.length>3?'<span>+'+(r.exercises.length-3)+'</span>':"")+'</div><div class="row"><button data-edit="'+esc(r.id)+'">Editar</button><button class="primary" data-start="'+esc(r.id)+'">Empezar</button></div></article>').join("");
 $("#routine-list").innerHTML=cards||'<div class="empty"><div>'+icon("dumbbell")+'</div><h3>Todavía no tienes rutinas</h3><p class="muted">Crea tu primera rutina, añade ejercicios y configura las series, repeticiones y peso.</p></div>';
 const q=($("#search").value||"").toLowerCase().trim();
 $("#exercise-list").innerHTML=data.exercises.filter(x=>(x.name+" "+x.muscle+" "+x.equipment).toLowerCase().includes(q)).map(x=>'<article class="exercise-row"><div><b>'+esc(x.name)+'</b><p class="muted small">'+esc(x.muscle)+' · '+esc(x.equipment)+'</p></div>'+(x.custom?'<button data-del-ex="'+esc(x.id)+'">Eliminar</button>':"")+'</article>').join("")||'<p class="muted">No hay resultados.</p>';
 const secs=data.history.reduce((a,x)=>a+(Number(x.duration)||0),0);
 $("#stats").innerHTML='<div class="widget"><span>Entrenamientos</span><strong>'+data.history.length+'</strong></div><div class="widget"><span>Tiempo entrenado</span><strong>'+Math.round(secs/60)+' min</strong></div>';
 $("#history-list").innerHTML=data.history.slice().reverse().map(x=>'<article><b>'+esc(x.name)+'</b><p class="muted small">'+new Date(x.date).toLocaleString()+' · '+Math.round((x.duration||0)/60)+' min</p>'+(x.logs||[]).map(l=>'<p class="small">Ronda '+(l.round||1)+' · '+esc(l.exercise)+' — '+l.reps+' reps · '+l.weight+' '+esc(data.settings.units)+'</p>').join("")+'</article>').join("")||'<div class="empty"><p class="muted">Cuando completes una rutina, aparecerá aquí.</p></div>';
 renderHome();renderWeeklyChart();
}
function renderHome(){
 const name=data.settings.name.trim();
 $("#home-greeting").textContent=name?"¡Hola, "+name+"!":"¡Hola!";
 const minutes=Math.round(data.history.reduce((a,x)=>a+(Number(x.duration)||0),0)/60);
 $("#home-summary").innerHTML='<div class="widget"><span>Entrenamientos</span><strong>'+data.history.length+'</strong></div><div class="widget"><span>Tiempo entrenado</span><strong>'+minutes+' min</strong></div>';
 const day=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"][new Date().getDay()];
 const routine=data.routines.find(r=>(r.day||"").toLocaleLowerCase("es").includes(day));
 $("#today-routine-content").innerHTML=routine?'<h3>'+esc(routine.name)+'</h3><p class="muted small">'+routine.exercises.length+' ejercicios · '+(routine.rounds||3)+' rondas</p><button class="primary wide" data-home-start="'+esc(routine.id)+'">Empezar rutina</button>':('<p class="muted small">No tienes una rutina asignada para '+day+'.</p><button class="wide" data-home-routines>Ver mis rutinas</button>');
 $("#home-recent").innerHTML=data.history.slice(-3).reverse().map(x=>'<article><b>'+esc(x.name)+'</b><p class="muted small">'+new Date(x.date).toLocaleDateString()+' · '+Math.round((x.duration||0)/60)+' min</p></article>').join("")||'<p class="muted small">Tus entrenamientos recientes aparecerán aquí.</p>';
}
function renderWeeklyChart(){
 const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(6-i));return d});
 const counts=days.map(d=>data.history.filter(x=>{const t=new Date(x.date);return t.toDateString()===d.toDateString()}).length);
 const max=Math.max(1,...counts);
 $("#weekly-chart").innerHTML=days.map((d,i)=>'<div class="chart-day"><div class="chart-bar-wrap"><span class="chart-count">'+counts[i]+'</span><div class="chart-bar" style="height:'+Math.max(5,counts[i]/max*100)+'%"></div></div><span class="chart-label">'+d.toLocaleDateString("es-ES",{weekday:"short"}).replace(".","")+'</span></div>').join("");
}
function editRoutine(id){let old=id?data.routines.find(x=>x.id===id):null;if(id&&!old)return;
 let r=old||{id:uid(),name:"",day:"",rounds:3,roundRest:90,exercises:[],notes:""};const assignedDay=["lunes","martes","miércoles","jueves","viernes","sábado","domingo"].find(d=>(r.day||"").toLocaleLowerCase("es").includes(d))||"";
 const rows=r.exercises.map(x=>exerciseEditorRow(x)).join("");
 modal('<p class="eyebrow">CONFIGURA TU ENTRENAMIENTO</p><h2>'+(id?"Editar rutina":"Nueva rutina")+'</h2><label>Nombre de la rutina<input id="rn" maxlength="50" placeholder="Ej. Tren superior" value="'+esc(r.name)+'"></label><label>Asignar a un día<select id="rd"><option value="">Sin asignar</option><option value="lunes">Lunes</option><option value="martes">Martes</option><option value="miércoles">Miércoles</option><option value="jueves">Jueves</option><option value="viernes">Viernes</option><option value="sábado">Sábado</option><option value="domingo">Domingo</option></select></label><div class="config-grid"><label>Rondas totales<input id="rounds" type="number" min="1" max="30" value="'+(r.rounds||3)+'"></label><label>Descanso entre rondas (seg.)<input id="round-rest" type="number" min="0" max="3600" value="'+(r.roundRest??90)+'"></label></div><h3>Ejercicios de la rutina</h3><div id="routine-exercises">'+rows+'</div><label>Añadir ejercicio<select id="pick-ex"><option value="">Selecciona un ejercicio…</option>'+data.exercises.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join("")+'</select></label><button id="add-ex-row" type="button" class="wide"'+icon("plus")+' Añadir ejercicio</button><label>Notas de la rutina<textarea id="rnote" rows="2">'+esc(r.notes||"")+'</textarea></label><div class="row"><button type="button" id="cancel">Cancelar</button><button type="button" class="primary" id="save-r">Guardar rutina</button></div>'+(id?'<button type="button" class="danger wide" id="delete-r">Eliminar rutina</button>':""));
 $("#rd").value=assignedDay;$("#cancel").onclick=close;
 $("#add-ex-row").onclick=()=>{let id=$("#pick-ex").value,ex=data.exercises.find(x=>x.id===id);if(!ex)return toast("Selecciona un ejercicio");$("#routine-exercises").insertAdjacentHTML("beforeend",exerciseEditorRow({id:uid(),name:ex.name,reps:10,weight:0}));$("#pick-ex").value=""};
 $("#routine-exercises").onclick=e=>{let b=e.target.closest("[data-remove-row]");if(b)b.closest(".exercise-config").remove()};
 $("#save-r").onclick=()=>{let name=$("#rn").value.trim();if(!name)return toast("Ponle un nombre a la rutina");let exercises=$$(".exercise-config").map(el=>({id:el.dataset.id,name:el.dataset.name,reps:Math.max(1,+el.querySelector("[data-reps]").value||1),weight:Math.max(0,+el.querySelector("[data-weight]").value||0)})).filter(x=>x.name);if(!exercises.length)return toast("Añade al menos un ejercicio");let next={id:r.id,name,day:$("#rd").value.trim(),rounds:Math.min(30,Math.max(1,+$("#rounds").value||1)),roundRest:Math.min(3600,Math.max(0,+$("#round-rest").value||0)),exercises,notes:$("#rnote").value.trim()};if(old)data.routines[data.routines.findIndex(x=>x.id===id)]=next;else data.routines.push(next);if(!save())return;close();render();toast("Rutina guardada")};
 if(id)$("#delete-r").onclick=()=>{if(confirm("¿Eliminar esta rutina?")){data.routines=data.routines.filter(x=>x.id!==id);if(!save())return;close();render()}};
}
function exerciseEditorRow(x){return '<div class="exercise-config" data-id="'+esc(x.id||uid())+'" data-name="'+esc(x.name)+'"><div class="config-head"><b>'+esc(x.name)+'</b><button type="button" class="danger-text" data-remove-row>Quitar</button></div><div class="config-grid"><label>Repeticiones<input data-reps type="number" min="1" max="200" value="'+(+x.reps||10)+'"></label><label>Peso ('+esc(data.settings.units)+')<input data-weight type="number" min="0" step=".5" value="'+(+x.weight||0)+'"></label></div></div>'}
$("#new-routine").onclick=()=>editRoutine();$("#quick-add").onclick=()=>editRoutine();
$("#routine-list").onclick=e=>{let a=e.target.closest("[data-edit]"),b=e.target.closest("[data-start]");if(a)editRoutine(a.dataset.edit);if(b)startWorkout(b.dataset.start)};
$("#search").oninput=render;
$("#new-ex").onclick=()=>{modal('<h2>Nuevo ejercicio</h2><label>Nombre<input id="en"></label><label>Grupo muscular<input id="em"></label><label>Material<input id="ee"></label><button type="button" class="primary wide" id="exsave">Guardar ejercicio</button>');$("#exsave").onclick=()=>{let name=$("#en").value.trim();if(!name)return toast("Escribe un nombre");data.exercises.push({id:uid(),name,muscle:$("#em").value.trim()||"General",equipment:$("#ee").value.trim()||"No especificado",custom:true});if(!save())return;close();render()}};
$("#exercise-list").onclick=e=>{let b=e.target.closest("[data-del-ex]");if(b){data.exercises=data.exercises.filter(x=>x.id!==b.dataset.delEx);save();render()}};
function startWorkout(id){let r=data.routines.find(x=>x.id===id);if(!r||!r.exercises.length)return toast("Esta rutina no tiene ejercicios");work={routine:r,started:Date.now(),i:0,round:1,logs:[]};drawWorkout()}
function drawWorkout(){stopTimer();let x=work.routine.exercises[work.i],count=work.routine.exercises.length,rounds=work.routine.rounds||1,total=count*rounds,completed=(work.round-1)*count+work.i,progress=Math.round(completed/total*100);modal('<div class="workout-top"><button id="exit-workout" type="button">'+icon("close")+' Salir</button><span>ENTRENAMIENTO EN CURSO</span><b>'+(completed+1)+' / '+total+'</b></div><div class="progress-track"><div style="width:'+progress+'%"></div></div><p class="eyebrow">'+esc(work.routine.name)+'</p><p class="muted small">RONDA '+work.round+' DE '+rounds+' · EJERCICIO '+(work.i+1)+' DE '+count+'</p><h2 class="workout-title">'+esc(x.name)+'</h2><div class="workout-targets"><div><span>REPETICIONES</span><strong>'+x.reps+'</strong></div><div><span>PESO ('+esc(data.settings.units)+')</span><strong>'+x.weight+'</strong></div></div><label>Notas de este ejercicio<textarea id="exnote" rows="2" placeholder="Opcional…"></textarea></label><button id="next-ex" type="button" class="primary wide">'+(work.i===count-1?(work.round===rounds?"Completar rutina":"Terminar ronda "+icon("chevron")):"Siguiente ejercicio "+icon("chevron"))+'</button><button id="finish-early" type="button" class="link wide">Finalizar entrenamiento</button>');
 $("#exit-workout").onclick=()=>{if(confirm("¿Salir? El entrenamiento actual no se guardará.")){work=null;close();render()}};

 $("#next-ex").onclick=()=>{work.logs.push({round:work.round,exercise:x.name,reps:x.reps,weight:x.weight,note:$("#exnote").value.trim()});if(work.i<count-1){work.i++;drawWorkout()}else if(work.round<rounds){startRoundRest()}else finishWorkout()};
 $("#finish-early").onclick=()=>{if(confirm("¿Guardar la sesión hasta aquí?"))finishWorkout()};
}
function startRoundRest(){let seconds=work.routine.roundRest||0;if(seconds<=0){work.round++;work.i=0;drawWorkout();return}modal('<div class="workout-top"><span>RONDA '+work.round+' COMPLETADA</span><b>'+(work.round+1)+' / '+work.routine.rounds+'</b></div><p class="eyebrow">DESCANSO ENTRE RONDAS</p><h2 class="workout-title">¡Buen trabajo!</h2><div class="workout-rest"><span>Siguiente ronda en</span><strong id="round-clock" class="timer-display">'+seconds+'s</strong></div><button id="skip-round-rest" type="button" class="primary wide">Empezar siguiente ronda</button>');const advance=()=>{stopTimer();work.round++;work.i=0;drawWorkout()};$("#skip-round-rest").onclick=advance;endAt=Date.now()+seconds*1000;const tick=()=>{let s=Math.max(0,Math.ceil((endAt-Date.now())/1000));let el=$("#round-clock");if(el)el.textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");if(!s){advance();toast("¡Vamos con la siguiente ronda!")}};tick();timer=setInterval(tick,250)}
function finishWorkout(){let w=work;if(!w)return;data.history.push({id:uid(),name:w.routine.name,date:new Date().toISOString(),duration:Math.floor((Date.now()-w.started)/1000),exerciseCount:w.logs.length,logs:w.logs});if(!save()){data.history.pop();return}work=null;close();render();toast("¡Entrenamiento guardado!")}
async function sendLocalNotification(title,body){try{if(window.MyGymNative)return !!window.MyGymNative.showTestNotification(title,body);if(!("Notification"in window)||Notification.permission!=="granted")return false;if("serviceWorker"in navigator){let reg=await navigator.serviceWorker.ready;await reg.showNotification(title,{body,icon:"./logo.png",tag:"mygym-reminder"});}else new Notification(title,{body});return true}catch(e){console.warn("Notification error",e);return false}}
function syncNativeReminder(){if(!window.MyGymNative)return;const t=data.settings.reminder;if(!t){window.MyGymNative.cancelDailyReminder();return}const [hour,minute]=t.split(":").map(Number);if(Number.isInteger(hour)&&Number.isInteger(minute))window.MyGymNative.scheduleDailyReminder(hour,minute)}
async function activateNotifications(){
 const status=$("#notify-status");
 if(window.MyGymNative){
  try{const granted=await new Promise(resolve=>{window.onMyGymNotificationPermission=value=>{window.onMyGymNotificationPermission=null;resolve(!!value)};window.MyGymNative.requestNotificationPermission()});if(!granted){status.textContent="Permiso no concedido. Puedes activarlo desde los ajustes de Android.";return toast("Permiso no concedido")}syncNativeReminder();status.textContent=data.settings.reminder?"Permiso concedido y recordatorio diario activado.":"Permiso concedido. Configura una hora y pulsa Guardar hora.";toast("Notificaciones activadas");return}catch(e){console.warn(e);status.textContent="No se pudo activar el servicio de notificaciones.";return toast("Error de notificaciones")}
 }
 if(!("Notification"in window)){status.textContent="Este navegador no admite notificaciones.";return toast("Notificaciones no disponibles")}
 try{let p=Notification.permission;if(p!=="granted")p=await Notification.requestPermission();if(p!=="granted"){status.textContent="Permiso no concedido. Revisa los permisos del navegador.";return toast("Permiso no concedido")}status.textContent=data.settings.reminder?"Permiso concedido. El recordatorio funciona mientras la página siga abierta.":"Permiso concedido. Configura una hora y pulsa Guardar hora.";toast("Notificaciones activadas")}catch(e){status.textContent="No se pudo activar el permiso.";toast("Error de notificaciones")}
}
async function sendTestNotification(){
 const status=$("#notify-status");
 if(window.MyGymNative){const ok=window.MyGymNative.showTestNotification();status.textContent=ok?"Notificación de prueba enviada.":"No se pudo enviar. Comprueba el permiso de Android.";toast(ok?"Prueba enviada":"No se pudo enviar");return}
 if(!("Notification"in window)||Notification.permission!=="granted"){status.textContent="Activa primero el permiso de notificaciones.";return toast("Activa las notificaciones primero")}
 const ok=await sendLocalNotification("My GYM","¡Las notificaciones funcionan correctamente!");status.textContent=ok?"Notificación de prueba enviada.":"No se pudo mostrar la notificación.";toast(ok?"Prueba enviada":"No se pudo enviar")
}
$("#notifications-enable").onclick=activateNotifications;
$("#notifications-test").onclick=sendTestNotification;
$("#notifications-save-time").onclick=()=>{const t=$("#reminder-time").value;data.settings.reminder=t;if(!save())return;syncNativeReminder();$("#notify-status").textContent=t?"Hora guardada. Si aún no has concedido el permiso, pulsa Activar notificaciones.":"No has seleccionado una hora.";toast(t?"Recordatorio guardado":"Hora eliminada")};
$("#notifications-disable").onclick=()=>{data.settings.reminder="";$("#reminder-time").value="";if(!save())return;syncNativeReminder();$("#notify-status").textContent="Recordatorio diario desactivado. El permiso del sistema no se revoca desde la app.";toast("Recordatorio desactivado")};
function checkReminder(){let t=data.settings.reminder;if(window.MyGymNative||!t||!("Notification"in window)||Notification.permission!=="granted")return;let now=new Date(),hh=String(now.getHours()).padStart(2,"0"),mm=String(now.getMinutes()).padStart(2,"0"),key=now.toLocaleDateString("sv-SE")+" "+t;if(hh+":"+mm===t&&lastReminder!==key){lastReminder=key;sendLocalNotification("My GYM","¡Toca tu recordatorio de entrenamiento!")}}
$("#export").onclick=()=>{
  try{
    const backup={...data,appVersion:"2.5.2",exportedAt:new Date().toISOString()};
    const json=JSON.stringify(backup,null,2);
    if(window.MyGymNative&&typeof window.MyGymNative.saveBackup==="function"){
      window.MyGymNative.saveBackup("my-gym-backup.json",json);
      toast("Selecciona dónde guardar tu copia JSON.");
      return;
    }
    const blob=new Blob([json],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;
    link.download="my-gym-backup.json";
    link.style.display="none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    toast("Copia preparada: revisa las descargas del dispositivo.");
  }catch(error){
    console.error("My GYM export:",error);
    toast("No se pudo exportar la copia.");
  }
};
$("#import").onclick=()=>{
  const picker=$("#file");
  try{
    if(typeof picker.showPicker==="function") picker.showPicker();
    else picker.click();
  }catch(error){
    console.warn("File picker fallback:",error);
    try{picker.click()}catch(secondError){console.error("My GYM import picker:",secondError);toast("No se pudo abrir el selector de archivos.")}
  }
};
$("#file").onchange=async e=>{
  const picker=e.currentTarget, file=picker.files?.[0];
  if(!file)return;
  try{
    const parsed=JSON.parse(await file.text());
    if(!parsed||!Array.isArray(parsed.routines)||!Array.isArray(parsed.history))throw new Error("Formato de copia no válido");
    if(!confirm("La importación sustituirá los datos actuales de este dispositivo y actualizará Cloud Save si has iniciado sesión. ¿Continuar?"))return;
    const defaults=fresh();
    data={
      ...defaults,...parsed,
      routines:parsed.routines.map(r=>({...r,id:r.id||uid(),exercises:(r.exercises||[]).map(normalizeExercise)})),
      history:parsed.history,
      exercises:Array.isArray(parsed.exercises)&&parsed.exercises.length?parsed.exercises:defaults.exercises,
      settings:{...defaults.settings,...(parsed.settings||{})}
    };
    if(!save())throw new Error("No se pudieron guardar los datos importados");
    applySettings();
    render();
    toast("Copia importada correctamente.");
  }catch(error){
    console.error("My GYM import:",error);
    toast(error instanceof SyntaxError?"El archivo no contiene un JSON válido.":"No se pudo importar esta copia.");
  }finally{
    picker.value="";
  }
};
function applySettings(){let s=data.settings;document.documentElement.dataset.theme=s.theme;document.body.dataset.theme=s.theme;document.body.dataset.accent=s.accent;const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=s.theme==="light"?"#FFFFFF":"#000000";if(window.MyGymNative&&typeof window.MyGymNative.setAppearance==="function"){try{window.MyGymNative.setAppearance(s.theme,s.accent)}catch(error){console.warn("No se pudo actualizar la apariencia nativa:",error)}}$("#username").value=s.name||"";$("#units").value=s.units;$("#theme").value=s.theme;$("#accent").value=s.accent;$("#reminder-time").value=s.reminder||""}
function saveSettings(){data.settings={...data.settings,name:$("#username").value.trim(),units:$("#units").value,theme:$("#theme").value,accent:$("#accent").value,reminder:$("#reminder-time").value};applySettings();if(!save())return;syncNativeReminder();render();toast("Ajustes guardados")}
["username","units","theme","accent"].forEach(id=>$("#"+id).onchange=saveSettings);
$("#reminder-time").onchange=()=>{data.settings.reminder=$("#reminder-time").value;if(!save())return;syncNativeReminder();$("#notify-status").textContent=data.settings.reminder?"Hora guardada. Comprueba que las notificaciones estén activadas.":"Recordatorio diario desactivado."};
$("#cloud-sync-now").onclick=async()=>{const b=$("#cloud-sync-now");b.disabled=true;b.textContent="Sincronizando…";const ok=await cloudSaveNow(data);b.disabled=false;b.innerHTML=icon("refresh")+" Sincronizar ahora";toast(ok?"Cloud Save actualizado.":"No se pudo sincronizar. Revisa tu GymID y conexión.")};
const lastCloudSync=localStorage.getItem("mygym_cloud_last_sync");if(lastCloudSync)$("#cloud-last-sync").textContent="Última sincronización: "+new Date(lastCloudSync).toLocaleString();
applySettings();render();syncNativeReminder();reminderCheck=setInterval(checkReminder,15000);
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js",{updateViaCache:"none"}).then(r=>r.update()).catch(console.warn));
// GymID + Firestore Cloud Save. La app continúa funcionando offline con localStorage.
initCloudAccount({
  getData: () => data,
  applyData: remote => {
    if (!remote || typeof remote !== "object") return;
    const defaults = fresh();
    data = {
      ...defaults,
      ...remote,
      routines: (remote.routines || []).map(r => ({ ...r, id: r.id || uid(), rounds: Math.max(1, +r.rounds || 3), roundRest: r.roundRest == null ? 90 : Math.max(0, +r.roundRest || 0), exercises: (r.exercises || []).map(normalizeExercise), notes: r.notes || "" })),
      history: Array.isArray(remote.history) ? remote.history : [],
      exercises: Array.isArray(remote.exercises) && remote.exercises.length ? remote.exercises : defaults.exercises,
      settings: { ...defaults.settings, ...(remote.settings || {}) }
    };
    localStorage.setItem(KEY, JSON.stringify(data));
    applySettings();
    render();
  },
  resetLocalData: () => {
    data = fresh();
    localStorage.removeItem(KEY);
    OLD.forEach(key => localStorage.removeItem(key));
    localStorage.setItem(KEY, JSON.stringify(data));
    applySettings();
    render();
  }
});
