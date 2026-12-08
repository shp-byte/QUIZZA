import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, signInAnonymously, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, addDoc, onSnapshot, updateDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

const ENABLE_LIVE_GALLERY = false; // Enable only after WebRTC transfer is tested
const LIVE_GALLERY_ACTIVITY_ID = 29;

const activities = [
 {id:1,name:'בחירה מרובה',emoji:'🧠',category:'knowledge',answerType:'options',correctAnswers:true,
  description:'שאלה עם כמה אפשרויות. אפשר להגדיר תשובה נכונה אחת או כמה תשובות נכונות.',
  playerView:'המשתתפים רואים את השאלה ומתחתיה כרטיסי תשובה לבחירה.',
  playerAction:'בוחרים את התשובה המתאימה. אפשר להגדיר בחירה אחת או כמה תשובות נכונות.',
  modes:[
   {value:'standard',label:'בחירה רגילה',help:'שאלה עם 2–6 אפשרויות תשובה.'},
   {value:'true_false',label:'נכון / לא נכון',help:'המערכת תציג שתי אפשרויות קבועות: נכון ולא נכון.'},
   {value:'odd_one_out',label:'יוצא דופן',help:'המשתתפים בוחרים איזה פריט אינו שייך לקבוצה.'}
  ]},
 {id:3,name:'תשובה קצרה',emoji:'✍️',category:'knowledge',answerType:'none',
  description:'המשתתפים מקלידים תשובה במילים או במספר. שני המצבים נמצאים באותו סוג פעילות.',
  playerView:'מתחת לשאלה מופיעה תיבת כתיבה קצרה או שדה מספרי.',
  playerAction:'מקלידים תשובה ושולחים אותה.',
  modes:[
   {value:'text',label:'תשובה במילים',help:'מתאים לשם, מושג או תשובה קצרה.'},
   {value:'number',label:'תשובה מספרית',help:'מתאים לשנה, כמות, תוצאה או חישוב.'}
  ]},
 {id:5,name:'סידור לפי סדר',emoji:'↕️',category:'interactive',answerType:'options',
  description:'המנחה כותב רשימת פריטים בסדר הנכון. המשתתפים יקבלו אותם בערבוב ויצטרכו לסדר מחדש.',
  playerView:'המשתתפים רואים רשימת כרטיסים שאפשר לגרור ולשנות את סדרם.',
  playerAction:'גוררים את הפריטים למקום הנכון לפי הרצף המבוקש.',
  optionsLabel:'פריטים לסידור – לפי הסדר הנכון מלמעלה למטה',
  optionsHint:'סדר הרשימה כאן הוא הפתרון הנכון. במסך המשחק הפריטים יוצגו בערבוב.'},
 {id:6,name:'התאמת זוגות',emoji:'🧩',category:'interactive',answerType:'pairs',
  description:'יוצרים זוגות של פריטים הקשורים זה לזה, למשל מושג והגדרה או תמונה ושם.',
  playerView:'המשתתפים רואים שני טורים של פריטים.',
  playerAction:'מחברים או בוחרים פריט מטור אחד ואת בן הזוג המתאים לו מהטור השני.'},
 {id:8,name:'חידת תמונה',emoji:'🖼️',category:'creative',answerType:'options',correctAnswers:true,mediaDefault:'image',
  description:'חידה המבוססת על תמונה, אימוג׳ים או רמז חזותי. אפשר להציג תמונה מיד או לחשוף אותה בהדרגה.',
  playerView:'המשתתפים רואים תמונה או רמז חזותי, יחד עם השאלה ואפשרויות תשובה אם הוגדרו.',
  playerAction:'מנסים לזהות את התמונה או לפתור את החידה ובוחרים תשובה.',
  modes:[
   {value:'emoji',label:'חידת אימוג׳ים / רמזים',help:'מציגים רצף אימוג׳ים או רמז חזותי שממנו צריך להסיק תשובה.'},
   {value:'identify',label:'זהו את התמונה',help:'מציגים תמונה והמשתתפים צריכים לזהות מה מופיע בה.'},
   {value:'reveal',label:'חשיפת תמונה בהדרגה',help:'התמונה נחשפת בהדרגה, והמשתתפים מנסים לזהות אותה מוקדם ככל האפשר.'}
  ]},
 {id:13,name:'סימון אזור בתמונה',emoji:'🎯',category:'creative',answerType:'none',mediaDefault:'image',
  description:'מתאימה כשיש תמונה, מפה, תרשים או צילום ורוצים שהמשתתפים יסמנו מקום מסוים.',
  playerView:'המשתתפים רואים תמונה גדולה שעליה אפשר לסמן נקודה או אזור.',
  playerAction:'נוגעים במקום בתמונה שלדעתם מתאים לתשובה.'},
 {id:15,name:'חידת שמע',emoji:'🎵',category:'creative',answerType:'options',correctAnswers:true,mediaDefault:'audio',optionsLabel:'אפשרויות לזיהוי הצליל',
  description:'משמיעים הקלטה, צליל או קול שהמשתתפים צריכים לזהות.',
  playerView:'מופיע נגן שמע ומתחתיו אפשרויות לזיהוי הצליל.',
  playerAction:'מקשיבים לצליל ובוחרים את התשובה הנכונה.'},
 {id:18,name:'מצא את ההבדלים',emoji:'🕵️',category:'creative',answerType:'none',mediaDefault:'image',
  description:'מציגים שתי תמונות דומות. אפשר לבקש לזהות את ההבדלים או לספור אותם.',
  playerView:'המשתתפים רואים שתי תמונות זו לצד זו.',
  playerAction:'מתבוננים ומשווים בין התמונות ומציינים את ההבדלים.'},
 {id:10,name:'תגובות פתוחות',emoji:'💬',category:'interactive',answerType:'none',
  description:'המשתתפים שולחים מילים או תגובות משלהם. אפשר להציג אותן כענן מילים, כקיר תגובות או לאסוף אותן באופן אנונימי.',
  playerView:'מופיעה תיבת כתיבה. אופן הצגת התגובות נבחר על ידי המנחה.',
  playerAction:'כותבים מילה, רעיון או תגובה ושולחים.',
  modes:[
   {value:'word_cloud',label:'ענן מילים',help:'תגובות קצרות מוצגות יחד; מילים שחוזרות על עצמן יכולות לקבל הדגשה.'},
   {value:'response_wall',label:'קיר תגובות',help:'כל תגובה מוצגת ככרטיס נפרד.'},
   {value:'anonymous_author',label:'תגובות אנונימיות – נחשו מי כתב',help:'אוספים תגובות בלי להציג את שם הכותב, ואפשר לקיים סבב ניחוש.'}
  ]},
 {id:11,name:'הצבעה ודירוג',emoji:'🗳️',category:'interactive',answerType:'options',
  description:'אוספים בחירות והעדפות מהקבוצה. אפשר להפעיל סקר, דירוג, דירוג ביטחון או ניחוש של דעת הרוב.',
  playerView:'המשתתפים רואים אפשרויות לבחירה, רשימה לדירוג או סולם דירוג – לפי המצב שנבחר.',
  playerAction:'מצביעים, מדרגים או מעריכים מה רוב הקבוצה יבחר.',
  modes:[
   {value:'poll',label:'סקר – בחירה אחת',help:'כל משתתף בוחר אפשרות אחת. אין תשובה נכונה.'},
   {value:'ranking',label:'דירוג העדפות',help:'המשתתפים מסדרים את האפשרויות מהאהובה ביותר לפחות אהובה.'},
   {value:'confidence',label:'דירוג ביטחון',help:'המשתתפים מדרגים עד כמה הם בטוחים בתשובתם, בסולם של 1 עד 5.'},
   {value:'majority',label:'העריכו את הרוב',help:'המשתתפים מנחשים איזו אפשרות תיבחר על ידי רוב הקבוצה.'}
  ]},
 {id:20,name:'גלגל מזל',emoji:'🎡',category:'interactive',answerType:'options',
  description:'יוצרים גלגל עם שמות, משימות או אפשרויות. המנחה מסובב את הגלגל ומקבל בחירה אקראית.',
  playerView:'הקבוצה רואה גלגל צבעוני עם האפשרויות ואת התוצאה לאחר הסיבוב.',
  playerAction:'צופים בתוצאה; המנחה יכול להזמין את המשתתף שנבחר או לבצע את המשימה שעלתה.',
  optionsLabel:'אפשרויות שיופיעו בגלגל'},
 {id:21,name:'לוח קטגוריות',emoji:'🎲',category:'knowledge',answerType:'options',
  description:'לוח משחק עם קטגוריות ונקודות. המנחה בוחר משבצת, מציג שאלה והקבוצה עונה.',
  playerView:'המשתתפים רואים לוח קטגוריות עם משבצות וניקוד.',
  playerAction:'בוחרים קטגוריה ומשבצת, ואז עונים על השאלה שמוצגת.',
  optionsLabel:'שמות הקטגוריות'},
 {id:22,name:'מי אני? – רמזים הדרגתיים',emoji:'🕵️',category:'knowledge',answerType:'clues',
  description:'מציגים רמז אחד בכל פעם על דמות, מקום, מושג או חפץ. אפשר לנחש אחרי כל רמז.',
  playerView:'המשתתפים רואים רמזים שנפתחים בהדרגה.',
  playerAction:'מנסים לנחש את התשובה מוקדם ככל האפשר, לפי הרמזים שנחשפו.',
  optionsLabel:'רמזים – לפי סדר החשיפה'},
 {id:28,name:'משימת יצירה',emoji:'🎨',category:'creative',answerType:'none',
  description:'המשתתפים יוצרים משהו בהתאם להנחיה: רעיון, משפט, ציור, צילום או תוצר קצר.',
  playerView:'מופיעה הנחיה ברורה עם דרישות התוצר והזמן לביצוע.',
  playerAction:'מכינים תוצר ושולחים או מציגים אותו בהתאם לאופן ההגשה שיוגדר במשחק.'},
 {id:29,name:'גלריית תמונות חיה',emoji:'📸',category:'creative',answerType:'none',
  description:'המשתתפים מעלים תמונות מהטלפון, והמנחה מאשר אותן להצגה בגלריה משותפת.',
  playerView:'טופס בחירת תמונה וגלריה חיה לאחר אישור המנחה.',
  playerAction:'מעלים תמונה ומוסיפים כיתוב אם רוצים.'}
];
const activityGuidesNote='ההסבר מתאר את אופן הפעילות המתוכנן. ממשק המשחק הייעודי לכל סוג פעילות עדיין נבנה ונבדק.';

const avatars=['🦊','🐼','🐸','🦄','🐯','🐨','🐙','🦁','🐧','🐰','🐻','🐲','🤖','👽','🧙','🧚','🦋','🐬','🐢','🐵'];
let selectedAvatar=avatars[0], selectedCategory='all', currentQuizId=null, currentRoom=null, currentQuestion=0, selectedAnswer=null, db=null, auth=null, unsubscribeRoom=null;
let liveParticipant=false, participantRoomUnsub=null, participantResponseUnsub=null, hostResponsesUnsub=null, liveResponseProcessing=new Set(), lastParticipantQuestion=-1;
const $=id=>document.getElementById(id);
const toast=msg=>{const el=$('toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)};

function imageUploadConfigKey(){return 'quizza_image_upload_'+(auth?.currentUser?.uid||'no-user')}
function getImageUploadConfig(){try{return JSON.parse(localStorage.getItem(imageUploadConfigKey())||'{}')}catch{return {}}}
function saveImageUploadConfig(config){localStorage.setItem(imageUploadConfigKey(),JSON.stringify(config))}
function openImageUploadSettings(){
 const config=getImageUploadConfig();
 $('cloudinaryCloudName').value=config.cloudName||'';
 $('cloudinaryUploadPreset').value=config.uploadPreset||'';
 $('imageUploadSettingsModal').hidden=false;
 $('imageUploadSettingsModal').setAttribute('aria-hidden','false');
}
function closeImageUploadSettings(){
 $('imageUploadSettingsModal').hidden=true;
 $('imageUploadSettingsModal').setAttribute('aria-hidden','true');
}
$('closeImageUploadSettings')?.addEventListener('click',closeImageUploadSettings);
$('closeImageSettingsCancel')?.addEventListener('click',closeImageUploadSettings);
$('imageUploadSettingsModal')?.addEventListener('click',event=>{if(event.target===$('imageUploadSettingsModal'))closeImageUploadSettings()});
$('saveImageUploadSettings')?.addEventListener('click',()=>{
 const cloudName=$('cloudinaryCloudName').value.trim();
 const uploadPreset=$('cloudinaryUploadPreset').value.trim();
 if(!/^[a-zA-Z0-9-]+$/.test(cloudName)){toast('בדקו את Cloud name');$('cloudinaryCloudName').focus();return}
 if(!/^[a-zA-Z0-9_-]+$/.test(uploadPreset)){toast('בדקו את שם ה־Upload preset');$('cloudinaryUploadPreset').focus();return}
 saveImageUploadConfig({cloudName,uploadPreset});
 closeImageUploadSettings();toast('הגדרות התמונות נשמרו בחשבון שלך');
});
async function compressQuizImage(file){
 if(!window.createImageBitmap)return file;
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));
 canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const context=canvas.getContext('2d');
 if(!context){bitmap.close?.();return file}
 context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.82));
 if(!blob)return file;
 return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});
}
async function uploadQuizImage(file){
 if(!file)return null;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)){toast('אפשר להעלות תמונות JPG, PNG או WebP בלבד');return null}
 if(file.size>8*1024*1024){toast('התמונה גדולה מדי. בחרו תמונה עד 8MB');return null}
 const config=getImageUploadConfig();
 if(!config.cloudName||!config.uploadPreset){openImageUploadSettings();toast('צריך להגדיר חיבור להעלאת תמונות פעם אחת');return null}
 const optimized=await compressQuizImage(file);
 const data=new FormData();data.append('file',optimized);data.append('upload_preset',config.uploadPreset);data.append('folder','quizza');
 const endpoint='https://api.cloudinary.com/v1_1/'+encodeURIComponent(config.cloudName)+'/image/upload';
 return await new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();xhr.open('POST',endpoint);
  xhr.onload=()=>{
   let result={};try{result=JSON.parse(xhr.responseText||'{}')}catch{}
   if(xhr.status>=200&&xhr.status<300&&result.secure_url&&result.secure_url.startsWith('https://'))resolve(result.secure_url);
   else reject(new Error(result.error?.message||'העלאת התמונה נכשלה'));
  };
  xhr.onerror=()=>reject(new Error('לא ניתן להתחבר לשירות התמונות. בדקו את החיבור לאינטרנט.'));
  xhr.send(data);
 });
}
function showQuestionMediaPreview(url){
 const preview=$('questionMediaPreview');if(!preview)return;
 preview.replaceChildren();preview.hidden=!url;
 if(url){const image=document.createElement('img');image.src=url;image.alt='תמונה המצורפת לשאלה';preview.append(image)}
}


function normalizeHotspots(config){
  if(Array.isArray(config?.hotspots))return config.hotspots.filter(area=>area&&Number.isFinite(area.x)&&Number.isFinite(area.y)&&Number.isFinite(area.width)&&Number.isFinite(area.height)).map(area=>({...area}));
  if(config?.hotspot&&Number.isFinite(config.hotspot.x))return [{...config.hotspot}];
  return [];
}
function drawHotspotSelection(){
  const layer=$('questionHotspotSelections');
  if(!layer)return;
  layer.replaceChildren();
  currentHotspots.forEach((area,index)=>{
    const marker=document.createElement('div');
    marker.className='hotspot-editor-selection'+(index===selectedHotspotIndex?' is-selected':'');
    marker.style.left=(area.x*100)+'%';
    marker.style.top=(area.y*100)+'%';
    marker.style.width=(area.width*100)+'%';
    marker.style.height=(area.height*100)+'%';
    marker.setAttribute('aria-label','אזור נכון '+(index+1));
    const number=document.createElement('span');
    number.className='hotspot-marker-number';
    number.textContent=String(index+1);
    marker.append(number);
    layer.append(marker);
  });
}
function renderHotspotAreaList(){
  const list=$('questionHotspotList');
  if(!list)return;
  list.replaceChildren();
  if(!currentHotspots.length){
    const empty=document.createElement('p');
    empty.className='hotspot-list-empty';
    empty.textContent='עדיין לא הוגדרו אזורים נכונים.';
    list.append(empty);
  }
  currentHotspots.forEach((area,index)=>{
    const row=document.createElement('div');
    row.className='hotspot-area-row'+(index===selectedHotspotIndex?' selected':'');
    const select=document.createElement('button');
    select.type='button';select.className='hotspot-area-select';
    select.dataset.hotspotSelect=String(index);
    select.textContent='אזור '+(index+1)+(index===selectedHotspotIndex?' · בעריכה':'');
    const remove=document.createElement('button');
    remove.type='button';remove.className='hotspot-area-remove';
    remove.dataset.hotspotDelete=String(index);
    remove.setAttribute('aria-label','הסרת אזור '+(index+1));
    remove.title='הסרת אזור '+(index+1);remove.textContent='×';
    row.append(select,remove);list.append(row);
  });
  drawHotspotSelection();
}
function renderQuestionHotspotEditor(url,hotspots=currentHotspots){
  const field=$('questionHotspotField'),stage=$('questionHotspotStage'),image=$('questionHotspotImage');
  if(!field||!stage||!image)return;
  currentHotspots=Array.isArray(hotspots)?hotspots.map(area=>({...area})):(hotspots?[{...hotspots}]:[]);
  selectedHotspotIndex=currentHotspots.length?Math.min(Math.max(selectedHotspotIndex,0),currentHotspots.length-1):-1;
  hotspotAddMode=false;
  field.hidden=Number(editingRow?.dataset.activity)!==13;
  renderHotspotAreaList();
  if(!url){
    stage.hidden=true;
    $('questionHotspotStatus').textContent='תחילה צרפו תמונה לשאלה.';
    return;
  }
  stage.hidden=false;
  $('questionHotspotStatus').textContent=currentHotspots.length
    ?'הוגדרו '+currentHotspots.length+' אזורים. בחרי אזור מהרשימה כדי לערוך אותו, או הוסיפי אזור חדש.'
    :'לחצי על „הוספת אזור” ואז גררי מלבן סביב האזור הנכון בתמונה.';
  if(image.src!==url){image.onload=drawHotspotSelection;image.src=url}else drawHotspotSelection();
}
function addQuestionHotspot(){
  if(!hotspotImageUrl||!$('questionHotspotImage')?.naturalWidth){
    toast('תחילה צרפי תמונה לשאלה');return;
  }
  if(currentHotspots.length>=30){toast('אפשר להגדיר עד 30 אזורים בתמונה אחת');return}
  hotspotAddMode=true;
  selectedHotspotIndex=-1;
  renderHotspotAreaList();
  $('questionHotspotStatus').textContent='גררי עכשיו על התמונה כדי ליצור אזור נכון חדש.';
  $('questionHotspotStage').classList.add('adding-hotspot');
}
function selectQuestionHotspot(index){
  if(!Number.isInteger(index)||index<0||index>=currentHotspots.length)return;
  hotspotAddMode=false;
  selectedHotspotIndex=index;
  $('questionHotspotStage').classList.remove('adding-hotspot');
  renderHotspotAreaList();
  $('questionHotspotStatus').textContent='אזור '+(index+1)+' נבחר. גררי על התמונה כדי לשנות את מיקומו וגודלו.';
}
function removeQuestionHotspot(index){
  if(!Number.isInteger(index)||index<0||index>=currentHotspots.length)return;
  currentHotspots.splice(index,1);
  if(!currentHotspots.length)selectedHotspotIndex=-1;
  else if(selectedHotspotIndex===index)selectedHotspotIndex=Math.min(index,currentHotspots.length-1);
  else if(selectedHotspotIndex>index)selectedHotspotIndex--;
  renderHotspotAreaList();
  $('questionHotspotStatus').textContent=currentHotspots.length
    ?'האזור הוסר. נותרו '+currentHotspots.length+' אזורים.'
    :'לא נותרו אזורים. לחצי „הוספת אזור” כדי ליצור סימון חדש.';
  if(typeof renderCurrentSlidePreview==='function')renderCurrentSlidePreview();
}
$('addQuestionHotspot')?.addEventListener('click',addQuestionHotspot);
$('removeSelectedQuestionHotspot')?.addEventListener('click',()=>{
  if(selectedHotspotIndex<0){toast('בחרי אזור מהרשימה להסרה');return}
  removeQuestionHotspot(selectedHotspotIndex);
});
$('questionHotspotList')?.addEventListener('click',event=>{
  const select=event.target.closest('[data-hotspot-select]');
  if(select){selectQuestionHotspot(Number(select.dataset.hotspotSelect));return}
  const remove=event.target.closest('[data-hotspot-delete]');
  if(remove)removeQuestionHotspot(Number(remove.dataset.hotspotDelete));
});
$('questionHotspotStage')?.addEventListener('pointerdown',event=>{
  if(!editingRow||Number(editingRow.dataset.activity)!==13||hotspotDragStart)return;
  const image=$('questionHotspotImage');
  if(!image||!image.complete||!image.naturalWidth)return;
  const rect=image.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  if(!hotspotAddMode&&selectedHotspotIndex<0){
    $('questionHotspotStatus').textContent='בחרי אזור קיים לעריכה או לחצי על „הוספת אזור”.';
    return;
  }
  event.preventDefault();
  const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
  const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
  hotspotDragStart={x,y};
  $('questionHotspotStage').setPointerCapture?.(event.pointerId);
  if(hotspotAddMode){
    currentHotspots.push({x,y,width:0,height:0});
    selectedHotspotIndex=currentHotspots.length-1;
    hotspotAddMode=false;
  }
  hotspotDragIndex=selectedHotspotIndex;
  currentHotspots[hotspotDragIndex]={x,y,width:0,height:0};
  $('questionHotspotStage').classList.remove('adding-hotspot');
  drawHotspotSelection();
});
$('questionHotspotStage')?.addEventListener('pointermove',event=>{
  if(!hotspotDragStart||hotspotDragIndex<0)return;
  const image=$('questionHotspotImage'),rect=image.getBoundingClientRect();
  const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
  const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
  currentHotspots[hotspotDragIndex]={
    x:Math.min(hotspotDragStart.x,x),
    y:Math.min(hotspotDragStart.y,y),
    width:Math.abs(x-hotspotDragStart.x),
    height:Math.abs(y-hotspotDragStart.y)
  };
  drawHotspotSelection();
});
function finishHotspotDrag(){
  if(!hotspotDragStart)return;
  hotspotDragStart=null;
  if(hotspotDragIndex>=0){
    let area=currentHotspots[hotspotDragIndex];
    if(area&&(area.width<0.025||area.height<0.025)){
      const centerX=area.x+area.width/2,centerY=area.y+area.height/2,size=0.08;
      area={x:Math.max(0,Math.min(1-size,centerX-size/2)),y:Math.max(0,Math.min(1-size,centerY-size/2)),width:size,height:size};
      currentHotspots[hotspotDragIndex]=area;
    }
  }
  hotspotDragIndex=-1;
  renderHotspotAreaList();
  $('questionHotspotStage').classList.remove('adding-hotspot');
  $('questionHotspotStatus').textContent='נשמרו בעריכה '+currentHotspots.length+' אזורים. לחצי „שמירת הפעילות” כדי לשמור אותם בחידון.';
  if(typeof renderCurrentSlidePreview==='function')renderCurrentSlidePreview();
}
$('questionHotspotStage')?.addEventListener('pointerup',finishHotspotDrag);
$('questionHotspotStage')?.addEventListener('pointercancel',finishHotspotDrag);



function isHostUser(){return !!auth?.currentUser&&!auth.currentUser.isAnonymous}
function quizStorageKey(){return 'quizza_quizzes_'+(auth?.currentUser?.uid||'no-user')}
const readQuizzes=()=>{if(!isHostUser())return [];try{return JSON.parse(localStorage.getItem(quizStorageKey())||'[]')}catch{return []}};
const writeQuizzes=q=>{if(!isHostUser())throw new Error('נדרשת כניסת מנחה');localStorage.setItem(quizStorageKey(),JSON.stringify(q))};
async function saveQuizToCloud(quiz){
  if(!isHostUser()||!db)return false;
  try{
    const uid=auth.currentUser.uid;
    await setDoc(doc(db,'users',uid,'quizzes',quiz.id),{...quiz,ownerId:uid,updatedAt:quiz.updatedAt||new Date().toISOString()});
    return true;
  }catch(error){
    console.warn('שמירת חידון בענן לא הושלמה:',error);
    return false;
  }
}
async function loadUserQuizzes(){
  if(!isHostUser()||!db)return;
  const local=readQuizzes();
  try{
    const uid=auth.currentUser.uid;
    const snapshot=await getDocs(collection(db,'users',uid,'quizzes'));
    const merged=new Map(snapshot.docs.map(item=>[item.id,item.data()]));
    for(const localQuiz of local){
      const cloudQuiz=merged.get(localQuiz.id);
      const localTime=Date.parse(localQuiz.updatedAt||0)||0;
      const cloudTime=Date.parse(cloudQuiz?.updatedAt||0)||0;
      if(!cloudQuiz||localTime>=cloudTime){
        merged.set(localQuiz.id,localQuiz);
        await saveQuizToCloud(localQuiz);
      }
    }
    writeQuizzes([...merged.values()]);
  }catch(error){
    console.warn('לא ניתן לטעון חידונים מהענן. נשארים עם השמירה המקומית של החשבון הנוכחי.',error);
  }
  renderRecent();
  renderLibrary();
}

function showPage(name){if(['home','library','create'].includes(name)&&!isHostUser()){$('loginGate').classList.add('visible');return}document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));$('page-'+name).classList.add('active');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===name));$('crumb').textContent=({home:'ראשי',library:'החידונים שלי',create:'יצירת חידון',join:'הצטרפות למשחק',player:'בחירת דמות',lobby:'חדר המתנה',play:'משחק חי',results:'תוצאות'})[name]||'ראשי';$('sidebar').classList.remove('open');if(name==='home')renderRecent();if(name==='library')renderLibrary();}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{const target=b.dataset.go;if(target==='join')showPage('join');else showPage(target)}));
$('mobileMenu').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
$('sidebarToggle').addEventListener('click',()=>{
 const shell=document.querySelector('.app-shell');
 const collapsed=shell.classList.toggle('sidebar-collapsed');
 try{localStorage.setItem('quizza_sidebar_collapsed',collapsed?'1':'0')}catch{}
 $('sidebarToggle').setAttribute('aria-label',collapsed?'הרחבת סרגל הצד':'צמצום סרגל הצד');
 $('sidebarToggle').setAttribute('title',collapsed?'הרחבת סרגל הצד':'צמצום סרגל הצד');
});
try{if(localStorage.getItem('quizza_sidebar_collapsed')==='1')document.querySelector('.app-shell').classList.add('sidebar-collapsed')}catch{}

function renderRecent(){renderQuizCards($('recentQuizzes'),readQuizzes().slice(-3).reverse())}function renderLibrary(){renderQuizCards($('libraryQuizzes'),readQuizzes().slice().reverse())}
function renderQuizCards(container,quizzes){
  if(!quizzes.length){container.innerHTML='<div class="empty-state"><span>🪄</span><b>עדיין אין כאן חידונים</b><small>החידון הראשון שתיצרו יופיע כאן.</small></div>';return}
  container.innerHTML=quizzes.map(q=>'<article class="quiz-card"><div class="quiz-card-top"><span>🧩</span><small>'+(q.questions?.length||0)+' פעילויות</small></div><h3>'+escapeHtml(q.name)+'</h3><p>'+escapeHtml(q.description||'חידון אינטראקטיבי ב־QUIZZA')+'</p><div class="quiz-card-actions"><button type="button" data-editquiz="'+escapeHtml(q.id)+'">עריכת החידון ✎</button><button type="button" data-playquiz="'+escapeHtml(q.id)+'">פתיחת משחק לדוגמה ▶</button></div></article>').join('');
  container.querySelectorAll('[data-editquiz]').forEach(button=>button.addEventListener('click',()=>{
    const quiz=readQuizzes().find(item=>item.id===button.dataset.editquiz);
    if(quiz)editQuiz(quiz);
  }));
  container.querySelectorAll('[data-playquiz]').forEach(button=>button.addEventListener('click',()=>{
    const quiz=readQuizzes().find(item=>item.id===button.dataset.playquiz);
    if(quiz)launchLobby(quiz);
  }));
}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openEditor(){
  if(!isHostUser()){$('loginGate').classList.add('visible');return}
  currentQuizId=null;closeQuestionEditor();selectedSlideRow=null;
  $('quizName').value='';$('quizName').placeholder='שם החידון';$('quizDescription').value='';
  $('questionList').innerHTML='<div class="empty-questions"><span>🧩</span><b>החידון מתחיל כאן</b><small>הוסיפו את הפעילות הראשונה שלכם</small></div>';
  $('questionCount').textContent='0 פעילויות';$('editorTitle').textContent='יצירת חידון חדש';
  $('playMode').value='both';$('paceMode').value='choose';$('scoreMode').value='on';
  showPage('create');
}
function editQuiz(quiz){
  if(!isHostUser()){$('loginGate').classList.add('visible');return}
  currentQuizId=quiz.id;
  closeQuestionEditor();
  $('quizName').value=quiz.name||'';
  $('quizDescription').value=quiz.description||'';
  $('playMode').value=quiz.settings?.playMode||'both';
  $('paceMode').value=quiz.settings?.paceMode||'choose';
  $('scoreMode').value=quiz.settings?.scoreMode||'on';
  $('questionList').innerHTML='';
  (quiz.questions||[]).forEach(saved=>{
    const activity=activities.find(item=>item.id===Number(saved.activityId));
    if(!activity)return;
    const {activityId,name,emoji,category,...config}=saved;
    const row=createQuestionRow(activity,{...questionDefaults(activity),...config});
    $('questionList').append(row);
  });
  updateQuestionCount();
  $('editorTitle').textContent='עריכת חידון';
  showPage('create');
  const firstSlide=$('questionList').querySelector('.question-row');
  if(firstSlide)openQuestionEditor(firstSlide);else renderCurrentSlidePreview();
  toast('החידון נפתח לעריכה');
}
document.querySelectorAll('[data-go="create"]').forEach(b=>b.addEventListener('click',openEditor));

function closeActivityPicker(){
  const modal=$('activityModal');
  modal.classList.remove('open');
  modal.hidden=true;
  modal.setAttribute('aria-hidden','true');
}
function openActivityPicker(){
  const modal=$('activityModal');
  modal.hidden=false;
  modal.setAttribute('aria-hidden','false');
  $('activitySearch').value='';
  selectedCategory='all';
  document.querySelectorAll('[data-cat]').forEach(b=>b.classList.toggle('selected',b.dataset.cat==='all'));
  renderPicker();
  modal.classList.add('open');
}
function renderPicker(){
  const query=$('activitySearch').value.trim().toLowerCase();
  const list=activities.filter(a=>(ENABLE_LIVE_GALLERY||a.id!==LIVE_GALLERY_ACTIVITY_ID)&&
    (selectedCategory==='all'||a.category===selectedCategory)&&a.name.toLowerCase().includes(query));
  $('activityPicker').innerHTML=list.map(a=>'<button type="button" class="activity-option" data-activity="'+a.id+'"><span>'+a.emoji+'</span><div><b>'+escapeHtml(a.name)+'</b><small>'+(a.category==='knowledge'?'ידע וחידות':a.category==='interactive'?'השתתפות ואינטראקציה':'יצירה ומדיה')+'</small></div></button>').join('')||'<div class="empty-state">לא נמצאו פעילויות</div>';
  $('activityPicker').querySelectorAll('[data-activity]').forEach(button=>button.addEventListener('click',event=>{
    event.preventDefault();
    event.stopPropagation();
    const id=Number(button.dataset.activity);
    closeActivityPicker();
    addActivity(id);
  }));
}
$('addQuestion').addEventListener('click',openActivityPicker);
$('closeModal').addEventListener('click',closeActivityPicker);
$('activityModal').addEventListener('click',event=>{if(event.target===$('activityModal'))closeActivityPicker()});
$('activitySearch').addEventListener('input',renderPicker);
document.querySelectorAll('[data-cat]').forEach(button=>button.addEventListener('click',()=>{
  selectedCategory=button.dataset.cat;
  document.querySelectorAll('[data-cat]').forEach(item=>item.classList.toggle('selected',item===button));
  renderPicker();
}));

let editingRow=null, selectedSlideRow=null;
let currentHotspots=[];
let selectedHotspotIndex=-1;
let hotspotAddMode=false;
let hotspotDragStart=null;
let hotspotDragIndex=-1;
let hotspotImageUrl='';
function questionDefaults(activity){
  const defaults={
    1:{mode:'standard',answers:['','','',''],correct:[]},3:{mode:'text',answers:[],correct:[]},
    5:{answers:['','',''],correct:[]},6:{pairs:[{left:'',right:''},{left:'',right:''}]},
    8:{mode:'emoji',answers:['','',''],correct:[]},10:{mode:'word_cloud',answers:[],correct:[]},15:{answers:['','','',''],correct:[]},
    11:{mode:'poll',answers:['','',''],correct:[]},20:{answers:['','','','']},
    21:{answers:['','','','']},22:{answers:['','','']},28:{answers:[],correct:[]}
  };
  const preset=defaults[activity.id]||{answers:[],correct:[]};
  return {mode:preset.mode|| (activity.modes?.[0]?.value||''),prompt:'',answers:[...(preset.answers||[])],correct:[...(preset.correct||[])],pairs:(preset.pairs||[]).map(p=>({...p})),hotspots:[],time:20,points:100,explanation:'',mediaType:activity.mediaDefault||'image',mediaUrl:'',secondMediaUrl:'',expectedAnswer:''};
}
function getCurrentMode(activity,config){
  return activity.modes?.find(m=>m.value===config.mode)||activity.modes?.[0]||null;
}
function refreshActivityGuide(activity,config){
  const mode=getCurrentMode(activity,config);
  $('questionGuideWhat').textContent=activity.description+(mode?' '+mode.help:'');
  $('questionGuideSee').textContent=activity.playerView;
  $('questionGuideDo').textContent=activity.playerAction;
  $('questionGuideNote').textContent=activityGuidesNote;
}
function renderModePicker(activity,config){
  const field=$('questionModeField');
  if(!activity.modes||!activity.modes.length){field.hidden=true;return}
  field.hidden=false;
  $('questionMode').innerHTML=activity.modes.map(mode=>'<option value="'+mode.value+'">'+escapeHtml(mode.label)+'</option>').join('');
  $('questionMode').value=config.mode||activity.modes[0].value;
}
function collectAnswerRows(){
  return [...$('questionOptionsList').querySelectorAll('.answer-editor-row')].map(row=>({
    text:row.querySelector('.answer-option-input').value.trim(),
    correct:!!row.querySelector('.answer-correct-input')?.checked,
    image:row.dataset.image||''
  }));
}
function renderAnswerRows(activity,answers,correct,answerImages=[]){
  const field=$('questionOptionsField');
  const kind=activity.answerType;
  if(!['options','clues'].includes(kind)||(activity.id===11&&$('questionMode').value==='confidence')){field.hidden=true;return}
  field.hidden=false;
  $('questionOptionsLabel').textContent=activity.optionsLabel||(kind==='clues'?'רמזים – לפי סדר החשיפה':'אפשרויות תשובה – כל תשובה בתיבה נפרדת');
  $('questionOptionsHint').textContent=(activity.correctAnswers?'סמנו ליד כל אפשרות אם היא תשובה נכונה. אפשר להוסיף גם תמונה לכל תשובה.':'הוסיפו כל פריט בתיבה נפרדת. אפשר לצרף תמונה לכל פריט.');
  const showCorrect=!!activity.correctAnswers;
  $('questionOptionsList').innerHTML=(answers||[]).map((answer,index)=>{
    const rawText=typeof answer==='string'?answer:(answer.text||'');
    const sampleHints=['תשובה א','תשובה ב','תשובה ג','תשובה ד','אפשרות א','אפשרות ב','אפשרות ג','אפשרות ד','שלב ראשון','שלב שני','שלב שלישי','ידע כללי','מדע','היסטוריה','תרבות','רמז ראשון','רמז שני','רמז שלישי'];
    const text=sampleHints.includes(rawText)?'':rawText;
    const image=answerImages[index]||'';
    const correctValue=text||(image?'image:'+image:'');
    const isCorrect=(correct||[]).includes(correctValue);
    const imageMarkup=image?'<div class="answer-image-preview-wrap"><img class="answer-image-preview" src="'+escapeHtml(image)+'" alt="תמונה לתשובה"><button type="button" class="answer-image-remove" title="הסרת התמונה">×</button></div>':'<div class="answer-image-preview-wrap" hidden></div>';
    return '<div class="answer-editor-row" data-index="'+index+'" data-image="'+escapeHtml(image)+'"><span class="answer-index">'+(index+1)+'</span><input class="field answer-option-input" type="text" value="'+escapeHtml(text)+'" placeholder="כתבו אפשרות '+(index+1)+'"><label class="answer-correct-toggle" '+(showCorrect?'':'hidden')+'><input class="answer-correct-input" type="checkbox" '+(isCorrect?'checked':'')+'><span>תשובה נכונה</span></label><label class="answer-image-button" title="העלאת תמונה לתשובה">🖼️ תמונה<input class="answer-image-file" type="file" accept="image/jpeg,image/png,image/webp"></label>'+imageMarkup+'<small class="answer-image-status"></small><div class="answer-row-actions"><button type="button" class="answer-move" data-move="-1" title="הזזה למעלה">↑</button><button type="button" class="answer-move" data-move="1" title="הזזה למטה">↓</button><button type="button" class="answer-remove" title="הסרת אפשרות">×</button></div></div>';
  }).join('');
}
function collectPairs(){
  return [...$('questionPairsList').querySelectorAll('.pair-editor-row')].map(row=>({
    left:row.querySelector('.pair-left').value.trim(),
    right:row.querySelector('.pair-right').value.trim()
  }));
}
function renderPairs(pairs){
  $('questionPairsField').hidden=false;
  $('questionPairsList').innerHTML=(pairs||[]).map((pair,index)=>
    '<div class="pair-editor-row"><span class="answer-index">'+(index+1)+'</span><input class="field pair-left" type="text" value="'+escapeHtml(pair.left||'')+'" placeholder="פריט ראשון"><span class="pair-connector">↔</span><input class="field pair-right" type="text" value="'+escapeHtml(pair.right||'')+'" placeholder="בן הזוג המתאים"><button type="button" class="answer-remove pair-remove" title="הסרת זוג">×</button></div>'
  ).join('');
}
function createQuestionRow(activity,config){
  const row=document.createElement('div');
  row.className='question-row';
  row.dataset.activity=String(activity.id);
  row.dataset.config=JSON.stringify(config);
  const prompt=config.prompt||'טרם נוסחה השאלה';
  row.innerHTML='<button class="q-open" type="button"><span class="q-emoji">'+activity.emoji+'</span><span class="q-info"><b>'+escapeHtml(activity.name)+'</b><small>'+escapeHtml(prompt)+'</small></span><span class="edit-label">עריכה ✎</span></button><button class="q-delete" type="button" title="הסרה" aria-label="הסרת פעילות">×</button>';
  row.querySelector('.q-delete').addEventListener('click',()=>{if(editingRow===row)closeQuestionEditor();if(selectedSlideRow===row)selectedSlideRow=null;row.remove();updateQuestionCount();if(typeof renderCurrentSlidePreview==='function')renderCurrentSlidePreview()});
  return row;
}
function addActivity(id){
  const activity=activities.find(x=>x.id===id);
  if(!activity||(activity.id===LIVE_GALLERY_ACTIVITY_ID&&!ENABLE_LIVE_GALLERY))return;
  const row=createQuestionRow(activity,questionDefaults(activity));
  if($('questionList').querySelector('.empty-questions'))$('questionList').innerHTML='';
  $('questionList').append(row);
  updateQuestionCount();
  closeActivityPicker();
  requestAnimationFrame(()=>{
    openQuestionEditor(row);
    $('questionEditor').scrollIntoView({behavior:'smooth',block:'start'});
    $('questionPrompt').focus({preventScroll:true});
  });
}
$('questionList').addEventListener('click',event=>{
  const row=event.target.closest('.question-row');
  if(!row||event.target.closest('.q-delete'))return;
  openQuestionEditor(row);
});
$('questionOptionsList').addEventListener('click',event=>{
  const row=event.target.closest('.answer-editor-row');
  if(!row)return;
  if(event.target.closest('.answer-image-remove')){
    row.dataset.image='';
    const wrap=row.querySelector('.answer-image-preview-wrap');if(wrap)wrap.hidden=true;
    renderCurrentSlidePreview();return;
  }
  if(event.target.closest('.answer-remove')){row.remove();renumberOptionRows();renderCurrentSlidePreview();return}
  const move=event.target.closest('[data-move]');
  if(move){const direction=Number(move.dataset.move);if(direction<0&&row.previousElementSibling)row.parentElement.insertBefore(row,row.previousElementSibling);if(direction>0&&row.nextElementSibling)row.parentElement.insertBefore(row.nextElementSibling,row);renumberOptionRows();renderCurrentSlidePreview()}
});
$('questionOptionsList').addEventListener('change',async event=>{
  const input=event.target.closest('.answer-image-file');
  if(!input||!input.files?.[0])return;
  const row=input.closest('.answer-editor-row'),status=row.querySelector('.answer-image-status');
  status.textContent='מעלה תמונה...';input.disabled=true;
  try{
    const url=await uploadQuizImage(input.files[0]);
    if(!url){status.textContent='';return}
    row.dataset.image=url;
    const wrap=row.querySelector('.answer-image-preview-wrap');wrap.hidden=false;wrap.replaceChildren();
    const image=document.createElement('img');image.className='answer-image-preview';image.src=url;image.alt='תמונה לתשובה';
    const remove=document.createElement('button');remove.type='button';remove.className='answer-image-remove';remove.title='הסרת התמונה';remove.textContent='×';
    wrap.append(image,remove);status.textContent='התמונה צורפה';
    renderCurrentSlidePreview();toast('התמונה צורפה לתשובה');
  }catch(error){console.error(error);status.textContent='ההעלאה נכשלה';toast(error.message||'לא ניתן להעלות את התמונה')}
  finally{input.disabled=false;input.value=''}
});
$('questionMediaFile').addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  const status=$('questionMediaUploadStatus');status.textContent='מעלה תמונה...';event.target.disabled=true;
  try{
    const url=await uploadQuizImage(file);
    if(!url){status.textContent='';return}
    $('questionMediaType').value='image';$('questionMediaUrl').value=url;showQuestionMediaPreview(url);
    if(Number(editingRow?.dataset.activity)===13){currentHotspots=[];selectedHotspotIndex=-1;hotspotImageUrl=url;renderQuestionHotspotEditor(url,[])}
    status.textContent='התמונה צורפה לשאלה';renderCurrentSlidePreview();toast('התמונה צורפה לשאלה');
  }catch(error){console.error(error);status.textContent='ההעלאה נכשלה';toast(error.message||'לא ניתן להעלות את התמונה')}
  finally{event.target.disabled=false;event.target.value=''}
});
$('questionPairsList').addEventListener('click',event=>{
  if(event.target.closest('.pair-remove'))event.target.closest('.pair-editor-row').remove();
  renumberPairRows();
});
function renumberOptionRows(){
  [...$('questionOptionsList').children].forEach((row,index)=>{row.querySelector('.answer-index').textContent=index+1;row.querySelector('.answer-option-input').placeholder='כתבו אפשרות '+(index+1)});
}
function renumberPairRows(){
  [...$('questionPairsList').children].forEach((row,index)=>row.querySelector('.answer-index').textContent=index+1);
}
$('addAnswerOption').addEventListener('click',()=>{
  const activity=activities.find(x=>x.id===Number(editingRow?.dataset.activity));
  if(!activity)return;
  const rows=collectAnswerRows();
  const activityId=Number(editingRow.dataset.activity);
  if([1,8,15].includes(activityId)&&rows.length>=6){toast('אפשר להוסיף עד 6 אפשרויות תשובה');return}
  rows.push({text:'',correct:false});
  renderAnswerRows(activity,rows.map(x=>x.text),rows.map(x=>x.text||(x.image?'image:'+x.image:'' )).filter((value,index)=>rows[index].correct),rows.map(x=>x.image||''));
  const last=$('questionOptionsList').lastElementChild;
  last?.querySelector('.answer-option-input')?.focus();
});
$('addPair').addEventListener('click',()=>{
  const pairs=collectPairs();pairs.push({left:'',right:''});renderPairs(pairs);
  $('questionPairsList').lastElementChild?.querySelector('.pair-left')?.focus();
});
function updateDynamicEditorFields(activity,config){
  const mode=getCurrentMode(activity,config);
  $('questionExpectedAnswerField').hidden=![3,18,22].includes(activity.id);
  const expectedLabel=$('questionExpectedAnswerField').querySelector('label');
  const expectedInput=$('questionExpectedAnswer');
  if(activity.id===3){expectedLabel.textContent='תשובה נכונה / תשובות חלופיות';expectedInput.placeholder='כתבו את התשובה הנכונה. אפשר להפריד חלופות בפסיק.'}
  else if(activity.id===22){expectedLabel.textContent='מה המשתתפים אמורים לנחש?';expectedInput.placeholder='כתבו את הפתרון לחידת הרמזים'}
  else if(activity.id===18){expectedLabel.textContent='מפתח תשובות למנחה';expectedInput.placeholder='תארו את ההבדלים שאמורים לזהות (לבדיקה ידנית)'}
  $('questionMediaField').hidden=false;
  $('questionSecondMediaField').hidden=activity.id!==18;
  $('questionMediaType').value=config.mediaType||activity.mediaDefault||'image';
  $('questionMediaUrl').value=config.mediaUrl||'';
  $('questionMediaFile').value='';
  showQuestionMediaPreview(config.mediaType==='image'?config.mediaUrl||'':'');
  currentHotspots=(!config.hotspotMediaUrl||config.hotspotMediaUrl===config.mediaUrl)?normalizeHotspots(config):[];
  selectedHotspotIndex=currentHotspots.length?0:-1;
  hotspotImageUrl=config.mediaUrl||'';
  $('questionHotspotField').hidden=activity.id!==13;
  renderQuestionHotspotEditor(config.mediaType==='image'?config.mediaUrl||'':'',currentHotspots);
  $('questionSecondMediaUrl').value=config.secondMediaUrl||'';
  $('questionExpectedAnswer').value=config.expectedAnswer||'';
  if(activity.id===6){renderPairs(config.pairs||[])}else{$('questionPairsField').hidden=true}
  renderAnswerRows(activity,config.answers||[],config.correct||[],config.answerImages||[]);
  const label=activity.answerType==='clues'?'רמז':activity.id===5?'פריט':activity.id===20?'פלח בגלגל':activity.id===21?'קטגוריה':'אפשרות';
  $('addAnswerOption').textContent='+ הוספת '+label;
  if(activity.id===22)$('questionOptionsHint').textContent='כל רמז ייחשף בנפרד. כתבו אותם לפי הסדר שבו תרצו לחשוף אותם.';
  if([1,8,15].includes(activity.id))$('questionOptionsHint').textContent='סמנו בתיבה ליד כל תשובה את האפשרויות הנכונות. אפשר לסמן יותר מאחת.';
  if(activity.id===5)$('questionOptionsHint').textContent='הסדר שבו הפריטים מופיעים כאן הוא התשובה הנכונה. המשתתפים יקבלו אותם בערבוב.';
  if(activity.id===6)$('questionPairsField').querySelector('.field-hint').textContent='כל שורה מגדירה זוג נכון. המשתתפים יצטרכו להתאים בין שני הפריטים בכל שורה.';
  if(activity.id===11)$('questionOptionsHint').textContent=mode?.help||'הוסיפו אפשרויות להצבעה. בסקר רגיל אין תשובה נכונה.';
  refreshActivityGuide(activity,config);
  const answerKeyGuides={
    1:'מפתח תשובות: סמנו „תשובה נכונה” ליד כל אפשרות נכונה. אפשר לסמן יותר מתשובה אחת.',
    3:'מפתח תשובות: כתבו בשדה „תשובה נכונה / תשובות חלופיות”. בשלב זה זהו מפתח למנחה; בדיקת תשובות אוטומטית עדיין לא מחוברת.',
    5:'מפתח תשובות: הסדר שבו הפריטים מופיעים ברשימה הוא הסדר הנכון. סדרו אותם כאן לפני שמירת הפעילות.',
    6:'מפתח תשובות: כל שורה ברשימת הזוגות היא התאמה נכונה. השלימו את שני הצדדים בכל שורה.',
    8:'מפתח תשובות: סמנו „תשובה נכונה” ליד האפשרויות הנכונות. אפשר לסמן יותר מתשובה אחת.',
    10:'אין תשובה נכונה אחת: המשתתפים שולחים תגובות, מילים או רעיונות.',
    11:'בסקר, דירוג והעדפות אין בדרך כלל תשובה נכונה. במצב „הערכת הרוב” התוצאה נקבעת לפי הצבעת הקבוצה.',
    13:'מפתח תשובות: הוסיפו כמה אזורים נכונים שצריך, סמנו כל אחד בנפרד. בחרו אזור מהרשימה כדי להזיז או לשנות את גודלו, ואפשר למחוק אזור בלי למחוק את האחרים.',
    15:'מפתח תשובות: הוסיפו אפשרויות לזיהוי הצליל וסמנו ליד האפשרות הנכונה.',
    18:'מפתח למנחה: תארו בשדה „מפתח תשובות למנחה” את ההבדלים שיש לזהות. כרגע הבדיקה היא ידנית.',
    20:'אין תשובה נכונה: גלגל המזל בוחר אפשרות באקראי.',
    21:'כרגע ניתן להגדיר שמות קטגוריות בלבד. עריכת שאלה ותשובה נפרדות בכל משבצת עדיין אינה זמינה.',
    22:'מפתח תשובות: כתבו את הפתרון בשדה „מה המשתתפים אמורים לנחש?” וסדרו את הרמזים לפי סדר החשיפה.',
    28:'אין תשובה אוטומטית: זו משימה פתוחה, והמנחה בוחן את התוצרים לפי שיקול דעתו.'
  };
  $('questionGuideNote').textContent=answerKeyGuides[activity.id]||activityGuidesNote;
}
function openQuestionEditor(row){
  editingRow=row;
  selectedSlideRow=row;
  const activity=activities.find(x=>x.id===Number(row.dataset.activity));
  const config=JSON.parse(row.dataset.config||'{}');
  $('questionEditor').hidden=false;
  $('questionEditorTitle').textContent='עריכת '+activity.name;
  $('questionPrompt').value=config.prompt||'';
  $('questionTime').value=config.time??20;
  $('questionPoints').value=config.points??100;
  $('questionExplanation').value=config.explanation||'';
  renderModePicker(activity,config);
  updateDynamicEditorFields(activity,config);
  document.querySelectorAll('.question-row').forEach(item=>item.classList.toggle('editing',item===row));
  $('questionEditor').scrollIntoView({behavior:'smooth',block:'nearest'});
  if(typeof renderCurrentSlidePreview==='function')renderCurrentSlidePreview();
}
function closeQuestionEditor(){
  editingRow=null;
  if($('questionEditor'))$('questionEditor').hidden=true;
  document.querySelectorAll('.question-row').forEach(item=>item.classList.remove('editing'));
}
$('questionMode').addEventListener('change',()=>{
  if(!editingRow)return;
  const activity=activities.find(x=>x.id===Number(editingRow.dataset.activity));
  const config=JSON.parse(editingRow.dataset.config||'{}');
  config.mode=$('questionMode').value;
  if(activity.id===1&&config.mode==='true_false'){config.answers=['נכון','לא נכון'];config.correct=[]}
  if(activity.id===1&&config.mode!=='true_false'&&config.answers.join('|')==='נכון|לא נכון'){config.answers=['תשובה א','תשובה ב'];config.correct=[]}
  if(activity.id===3&&config.mode==='number')$('questionExpectedAnswer').placeholder='למשל: 42';
  updateDynamicEditorFields(activity,config);
});
$('saveQuestion').addEventListener('click',()=>{
  if(!editingRow)return;
  const activity=activities.find(x=>x.id===Number(editingRow.dataset.activity));
  const mode=$('questionMode').value||'';
  const answerRows=collectAnswerRows().filter(row=>row.text||row.image);
  const answers=answerRows.map(row=>row.text);
  const answerImages=answerRows.map(row=>row.image||'');
  const correct=answerRows.filter(row=>row.correct).map(row=>row.text||(row.image?'image:'+row.image:''));
  const pairs=collectPairs().filter(pair=>pair.left||pair.right);
  const config={
    mode,
    prompt:$('questionPrompt').value.trim(),
    answers,answerImages,correct,pairs,
    hotspots:activity.id===13?currentHotspots.map(area=>({...area})):[],
    hotspot:activity.id===13?currentHotspots[0]||null:null,
    hotspotMediaUrl:activity.id===13&&currentHotspots.length?$('questionMediaUrl').value.trim():'',
    time:Math.max(5,Math.min(300,Number($('questionTime').value)||20)),
    points:Math.max(0,Math.min(10000,Number($('questionPoints').value)||0)),
    explanation:$('questionExplanation').value.trim(),
    expectedAnswer:$('questionExpectedAnswer').value.trim(),
    mediaType:$('questionMediaType').value,
    mediaUrl:$('questionMediaUrl').value.trim(),
    secondMediaUrl:$('questionSecondMediaUrl').value.trim()
  };
  if(!config.prompt){toast('צריך לכתוב נוסח שאלה או הנחיה');$('questionPrompt').focus();return}
  if([1,5,8,11,15,20,21].includes(activity.id)&&answers.length<2&&!(activity.id===11&&mode==='confidence')){toast('הוסיפו לפחות שתי אפשרויות או פריטים');return}
  if([1,8,15].includes(activity.id)&&answers.length&&!correct.length){toast('סמנו לפחות תשובה נכונה אחת');return}
  if([3,22].includes(activity.id)&&!config.expectedAnswer.trim()){toast(activity.id===3?'הגדירו תשובה נכונה או תשובות חלופיות':'הגדירו מה המשתתפים אמורים לנחש');$('questionExpectedAnswer').focus();return}
  if(activity.id===13&&!config.hotspots.length){toast('הוסיפו לפחות אזור נכון אחד בתמונה לפני שמירת הפעילות');$('questionHotspotStage').scrollIntoView({behavior:'smooth',block:'center'});return}
  if(activity.id===6&&(pairs.length<2||pairs.some(pair=>!pair.left||!pair.right))){toast('השלימו לפחות שני זוגות. בכל זוג נדרשים שני פריטים.');return}
  if(activity.id===22&&answers.length<2){toast('הוסיפו לפחות שני רמזים לפי סדר החשיפה');return}
  if([8,13,15,18].includes(activity.id)&&!config.mediaUrl){toast('הוסיפו קישור למדיה כדי שהפעילות תהיה ברורה למשתתפים');$('questionMediaUrl').focus();return}
  if(activity.id===18&&!config.secondMediaUrl){toast('הוסיפו קישור גם לתמונה השנייה');$('questionSecondMediaUrl').focus();return}
  editingRow.dataset.config=JSON.stringify(config);
  editingRow.querySelector('.q-info small').textContent='נערך · '+config.prompt;
  closeQuestionEditor();
  if(typeof renderCurrentSlidePreview==='function')renderCurrentSlidePreview();
  toast('הפעילות עודכנה');
});
$('cancelQuestion').addEventListener('click',closeQuestionEditor);
$('saveQuiz').addEventListener('click',async()=>{
  if(!isHostUser()){$('loginGate').classList.add('visible');toast('יש להיכנס כמשתמש מנחה כדי לשמור חידונים');return}
  const name=$('quizName').value.trim();
  if(!name){toast('כדאי לתת לחידון שם לפני השמירה');$('quizName').focus();return}
  if(editingRow){toast('שמרו או בטלו קודם את עריכת הפעילות הפתוחה');return}
  const questions=[...$('questionList').querySelectorAll('.question-row')].map(row=>{
    const activity=activities.find(x=>x.id===Number(row.dataset.activity));
    return {activityId:activity.id,name:activity.name,emoji:activity.emoji,category:activity.category,...JSON.parse(row.dataset.config||'{}')};
  });
  if(!questions.length){toast('הוסיפו לפחות פעילות אחת');return}
  const quiz={id:currentQuizId||crypto.randomUUID(),name,description:$('quizDescription').value.trim(),questions,settings:{playMode:$('playMode').value,paceMode:$('paceMode').value,scoreMode:$('scoreMode').value},updatedAt:new Date().toISOString()};
  const quizzes=readQuizzes();
  const index=quizzes.findIndex(item=>item.id===quiz.id);
  if(index>=0)quizzes[index]=quiz;else quizzes.push(quiz);
  writeQuizzes(quizzes);
  $('saveStatus').textContent='נשמר במכשיר שלך';
  const cloudSaved=await saveQuizToCloud(quiz);
  toast(cloudSaved?'החידון נשמר בחשבון שלך':'החידון נשמר במכשיר הזה. יש להפעיל הרשאות שמירה בענן כדי לסנכרן בין מכשירים.');
  $('saveStatus').textContent=cloudSaved?'נשמר בחשבון שלך':'נשמר מקומית בחשבון הזה';
  renderRecent();renderLibrary();
});
function launchLobby(q){
 currentQuizId=q.id;liveParticipant=false;currentQuestion=0;
 currentRoom={code:String(Math.floor(100000+Math.random()*900000)),quiz:q,players:[],phase:'question',roomReady:false};
 $('roomCodeDisplay').textContent=currentRoom.code;$('lobbyPlayers').innerHTML='<small>פותחים חדר משחק…</small>';
 $('startDemo').textContent='התחלת משחק חי ▶';$('startDemo').disabled=true;$('startDemo').hidden=false;$('lobbyProjectionBtn').hidden=false;
 $('page-lobby').querySelector('h1').textContent='כולם מוכנים?';
 $('page-lobby').querySelector('p').textContent='שתפו את קוד המשחק עם המשתתפים. המשחק יתחיל בכל המכשירים יחד.';
 showPage('lobby');
 if(!isFirebaseConfigured){$('lobbyPlayers').innerHTML='<small>חיבור Firebase עדיין לא הוגדר.</small>';toast('כדי להפעיל משחק חי צריך חיבור Firebase פעיל.');return}
 createLiveRoom(q).catch(error=>{console.error(error);$('lobbyPlayers').innerHTML='<small>לא הצלחנו לפתוח את החדר.</small>';toast(firebaseErrorMessage(error))});
}
function initFirebaseServices(){
  if(!isFirebaseConfigured)return false;
  const firebaseApp=getApps().length?getApp():initializeApp(firebaseConfig);
  auth=getAuth(firebaseApp);db=getFirestore(firebaseApp);
  return true;
}
async function connectFirebase(allowAnonymous=false){
  if(!initFirebaseServices())return false;
  if(!auth.currentUser&&allowAnonymous)await signInAnonymously(auth);
  return !!auth.currentUser;
}
async function beginGoogleSignIn(){
  try{
    initFirebaseServices();
    const provider=new GoogleAuthProvider();
    await signInWithPopup(auth,provider);
  }catch(error){
    console.error(error);
    const message=error.code==='auth/unauthorized-domain'
      ?'יש להוסיף ב־Firebase את הדומיין shp-byte.github.io לרשימת הדומיינים המורשים.'
      :error.code==='auth/popup-blocked'
        ?'הדפדפן חסם את חלון הכניסה. אפשר חלונות קופצים ונסו שוב.'
        :'לא הצלחנו להתחבר. בדקו את הגדרות Google Authentication ב־Firebase.';
    $('loginError').textContent=message;
  }
}
function handleAuthState(user){
  if(user&&!user.isAnonymous){
    guestSession=false;
    $('loginGate').classList.remove('visible');
    $('hostProfileName').textContent=user.displayName||user.email||'מנחה';
    $('hostProfileName').hidden=false;
    $('signOutBtn').hidden=false;
    $('topStatus').textContent='מחובר כמשתמש מנחה';
    showPage('home');
    loadUserQuizzes();
  }else if(user&&user.isAnonymous){
    $('hostProfileName').hidden=true;
    $('signOutBtn').hidden=true;
    $('topStatus').textContent='מצב משתתף';
    if(guestSession){
      $('loginGate').classList.remove('visible');
    }else{
      $('loginGate').classList.add('visible');
    }
  }else{
    guestSession=false;
    $('loginGate').classList.add('visible');
    $('hostProfileName').hidden=true;
    $('signOutBtn').hidden=true;
    $('topStatus').textContent='לא מחובר';
  }
}
$('googleSignInBtn').addEventListener('click',beginGoogleSignIn);
$('guestJoinBtn').addEventListener('click',()=>{
  guestSession=true;
  $('loginGate').classList.remove('visible');
  showPage('join');
});
$('signOutBtn').addEventListener('click',async()=>{try{await signOut(auth)}catch(error){console.error(error);toast('לא הצלחנו לצאת מהחשבון')}});
let guestSession=false;
if(initFirebaseServices())onAuthStateChanged(auth,handleAuthState);
else $('loginGate').classList.add('visible');
async function createLiveRoom(q){
 if(!isHostUser())throw new Error('נדרשת כניסת מנחה לפני פתיחת חדר');
 await connectFirebase(false);
 if(!auth?.currentUser||!db)throw new Error('אין חיבור Firebase פעיל');
 const roomRef=doc(db,'rooms',currentRoom.code);
 await setDoc(roomRef,{
  code:currentRoom.code,hostUid:auth.currentUser.uid,status:'lobby',
  phase:'question',currentQuestion:-1,totalQuestions:q.questions.length,
  activeQuestion:null,publicLeaderboard:[],createdAt:serverTimestamp(),settings:q.settings||{}
 });
 await setDoc(doc(db,'rooms',currentRoom.code,'private','quiz'),{ownerUid:auth.currentUser.uid,quiz:q});
 currentRoom.roomReady=true;$('startDemo').disabled=false;
 if(unsubscribeRoom)unsubscribeRoom();
 unsubscribeRoom=onSnapshot(collection(db,'rooms',currentRoom.code,'participants'),async snapshot=>{
  currentRoom.players=snapshot.docs.map(d=>({uid:d.id,...d.data(),score:Number(d.data().score||0)}));
  $('lobbyPlayers').innerHTML=currentRoom.players.map(p=>'<div class="player-chip">'+(p.avatar||'🙂')+' '+escapeHtml(p.name||'משתתף')+'</div>').join('')||'<small>ממתינים למשתתפים…</small>';
  try{await publishRoomLeaderboard()}catch(error){console.warn('לוח המובילים עדיין לא עודכן',error)}
  if(!$('projectionOverlay')?.hidden)renderProjectionScreen();
 });
 if(hostResponsesUnsub)hostResponsesUnsub();
 hostResponsesUnsub=onSnapshot(collection(db,'rooms',currentRoom.code,'responses'),snapshot=>{
  snapshot.docChanges().forEach(change=>{
   if(change.type==='added'||change.type==='modified')handleLiveResponse(change.doc);
  });
 });
 toast('חדר משחק חי נפתח. שתפי את הקוד עם המשתתפים.');
}
$('continueJoin').addEventListener('click',()=>{
 const code=$('joinCode').value.trim();
 if(!/^\d{6}$/.test(code)){toast('יש להזין קוד בן 6 ספרות');return}
 currentRoom={code:code};$('roomCodeDisplay').textContent=code;showPage('player');renderAvatars();
});
function renderAvatars(){
 $('avatarGrid').innerHTML=avatars.map(a=>'<button class="avatar-option '+(a===selectedAvatar?'selected':'')+'" data-avatar="'+a+'" aria-label="דמות '+a+'">'+a+'</button>').join('');
 document.querySelectorAll('[data-avatar]').forEach(b=>b.addEventListener('click',()=>{selectedAvatar=b.dataset.avatar;renderAvatars()}));
}
$('enterGame').addEventListener('click',async()=>{
 const name=$('playerName').value.trim();
 if(!name){toast('כתבו כינוי כדי להמשיך');return}
 if(!isFirebaseConfigured){toast('משחק חי דורש חיבור Firebase');return}
 try{
  await connectFirebase(true);
  if(!auth.currentUser)throw new Error('לא הצלחנו להתחבר כמשתתף');
  const uid=auth.currentUser.uid,roomCode=currentRoom.code;
  const roomRef=doc(db,'rooms',roomCode);
  const roomSnap=await getDoc(roomRef);
  if(!roomSnap.exists()){toast('לא נמצא משחק עם הקוד הזה');return}
  const roomData=roomSnap.data();
  if(roomData.status!=='lobby'){toast('המשחק כבר התחיל. כרגע אי אפשר להצטרף באמצע.');return}
  await setDoc(doc(db,'rooms',roomCode,'participants',uid),{
   uid:uid,name:name,avatar:selectedAvatar,score:0,joinedAt:serverTimestamp()
  });
  liveParticipant=true;lastParticipantQuestion=-1;
  currentRoom={code:roomCode,player:{uid:uid,name:name,avatar:selectedAvatar},hostUid:roomData.hostUid,players:[],publicLeaderboard:[]};
  $('page-lobby').querySelector('h1').textContent='ממתינים למנחה';
  $('page-lobby').querySelector('p').textContent='הצטרפתם לחדר. המשחק יתחיל אוטומטית כשהמנחה יפעיל אותו.';
  $('startDemo').hidden=true;$('lobbyProjectionBtn').hidden=true;
  $('lobbyPlayers').innerHTML='<small>הצטרפתם בהצלחה. ממתינים לתחילת המשחק…</small>';
  showPage('lobby');subscribeParticipantToRoom(roomCode,uid);
  toast('הצטרפתם לחדר המשחק!');
 }catch(error){console.error(error);toast(firebaseErrorMessage(error))}
});

function publicQuestionForRoom(question){
 const {correct,expectedAnswer,hotspots,hotspot,hotspotMediaUrl,points,explanation,solution,answerKey,pairs,correctPairs,...publicQuestion}=question||{};
 return publicQuestion;
}
function firebaseErrorMessage(error){
 const code=error?.code||'';
 if(code==='permission-denied')return 'Firebase חסם את הפעולה. צריך לפרסם את כללי Firestore המעודכנים.';
 if(code==='unavailable')return 'Firebase אינו זמין כרגע. בדקו את החיבור לאינטרנט.';
 if(code==='auth/unauthorized-domain')return 'צריך להוסיף את כתובת האתר לדומיינים המורשים ב־Firebase Authentication.';
 return error?.message||'הפעולה לא הושלמה. בדקו את חיבור Firebase ואת כללי האבטחה.';
}
function liveResponseRef(questionIndex,uid){
 return doc(db,'rooms',currentRoom.code,'responses','q'+questionIndex+'_'+uid);
}
function renderPlayQuestion(item,{participant=false}={}){
 $('playScoreboard').hidden=true;
 $('playProgress').textContent='פעילות '+(currentQuestion+1);
 $('playEmoji').textContent=item.emoji||'🧩';
 $('playType').textContent=item.name||'פעילות';
 $('playQuestion').textContent=item.prompt||'';
 const mediaBox=$('playMedia');mediaBox.replaceChildren();mediaBox.hidden=true;
 const safeUrl=value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
 const mediaUrl=safeUrl(item.mediaUrl||'');
 if(mediaUrl){
  mediaBox.hidden=false;
  if(item.mediaType==='audio'){const audio=document.createElement('audio');audio.controls=true;audio.src=mediaUrl;mediaBox.append(audio)}
  else if(item.mediaType==='video'){const video=document.createElement('video');video.controls=true;video.src=mediaUrl;video.playsInline=true;mediaBox.append(video)}
  else{
   const image=document.createElement('img');image.src=mediaUrl;image.alt='תמונה המצורפת לשאלה';mediaBox.append(image);
   const second=safeUrl(item.secondMediaUrl||'');
   if(second){const secondImage=document.createElement('img');secondImage.src=second;secondImage.alt='תמונה שנייה להשוואה';mediaBox.append(secondImage)}
  }
 }
 const isHotspot=Number(item.activityId)===13;
 const answerList=$('playAnswers');answerList.replaceChildren();answerList.hidden=false;
 const feedback=$('playFeedback');feedback.classList.remove('correct-feedback','incorrect-feedback');
 if(isHotspot){
  const instruction=document.createElement('p');instruction.className='play-instruction';
  instruction.textContent=participant?'לחצו על כל האזורים בתמונה שלדעתכם עונים על השאלה.':'המשתתפים לוחצים ישירות על התמונה. הבדיקה מתבצעת אצל המנחה.';
  answerList.append(instruction);
  if(participant&&mediaUrl){
   const image=mediaBox.querySelector('img');
   if(image){
    image.classList.add('hotspot-response-image');
    image.addEventListener('click',event=>{
     const rect=image.getBoundingClientRect();
     const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
     const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
     sendLiveAnswer({type:'hotspot',x:x,y:y}).catch(error=>{console.error(error);feedback.textContent=firebaseErrorMessage(error)});
    });
   }
  }
  feedback.textContent=participant?'לחצו על התמונה כדי לסמן אזור.':'ממתינים לתשובות המשתתפים…';
 }else{
  (item.answers||[]).forEach((answer,index)=>{
   const imageUrl=item.answerImages?.[index]||'';
   if(!answer&&!imageUrl)return;
   const button=document.createElement('button');button.type='button';button.className='answer-option';
   if(answer){const label=document.createElement('span');label.textContent=answer;button.append(label)}
   if(imageUrl){const image=document.createElement('img');image.src=imageUrl;image.alt='תשובה '+(index+1);button.append(image)}
   if(participant)button.addEventListener('click',()=>{
    answerList.querySelectorAll('button').forEach(other=>other.classList.toggle('chosen',other===button));
    sendLiveAnswer({type:'choice',value:answer||('image:'+imageUrl)}).catch(error=>{console.error(error);feedback.textContent=firebaseErrorMessage(error)});
   });
   else button.disabled=true;
   answerList.append(button);
  });
  if(!answerList.children.length){
   const instruction=document.createElement('p');instruction.className='play-instruction';instruction.textContent=item.playerAction||'פעלו לפי ההנחיה והמתינו למשוב מהמנחה.';
   answerList.append(instruction);
  }
  feedback.textContent=participant?'בחרו תשובה כדי לשלוח אותה.':'החידון מוצג למנחה. המשתתפים עונים מהמכשירים שלהם.';
 }
 $('nextActivity').hidden=participant;
 $('nextActivity').textContent=currentRoom?.phase==='scores'?'הפעילות הבאה ←':'סיום פעילות והצגת דירוג ←';
}
function renderHostLiveQuestion(){
 const question=currentRoom?.quiz?.questions?.[currentQuestion];
 if(!question){toast('לא נמצאה פעילות בחידון');return}
 renderPlayQuestion(question,{participant:false});
}
async function sendLiveAnswer(answer){
 if(!liveParticipant||!auth?.currentUser||!currentRoom?.code)throw new Error('הצטרפות לחדר נדרשת לפני שליחת תשובה');
 const uid=auth.currentUser.uid,index=currentQuestion,ref=liveResponseRef(index,uid);
 const previous=await getDoc(ref),attempt=(Number(previous.data()?.attempt)||0)+1;
 const payload={uid:uid,questionIndex:index,type:answer.type,attempt:attempt,submittedAt:serverTimestamp()};
 if(answer.type==='hotspot'){payload.x=answer.x;payload.y=answer.y}else payload.value=answer.value;
 if(previous.exists())await updateDoc(ref,payload);else await setDoc(ref,payload);
 $('playFeedback').textContent='התשובה נשלחה לבדיקה…';
}
function subscribeParticipantResponse(questionIndex,uid){
 if(participantResponseUnsub)participantResponseUnsub();
 participantResponseUnsub=onSnapshot(liveResponseRef(questionIndex,uid),snap=>{
  if(!snap.exists())return;
  const data=snap.data();if(!data.feedback)return;
  $('playFeedback').textContent=data.feedback;
  $('playFeedback').classList.toggle('correct-feedback',!!data.correct);
  $('playFeedback').classList.toggle('incorrect-feedback',data.correct===false);
 });
}
function showParticipantLobby(){
 $('startDemo').hidden=true;$('lobbyProjectionBtn').hidden=true;
 $('page-lobby').querySelector('h1').textContent='ממתינים למנחה';
 $('page-lobby').querySelector('p').textContent='הצטרפתם לחדר. המשחק יתחיל אוטומטית כשהמנחה יפעיל אותו.';
 showPage('lobby');
}
function subscribeParticipantToRoom(roomCode,uid){
 if(participantRoomUnsub)participantRoomUnsub();
 if(participantResponseUnsub)participantResponseUnsub();
 participantRoomUnsub=onSnapshot(doc(db,'rooms',roomCode),snap=>{
  if(!snap.exists()){toast('חדר המשחק נסגר');showPage('join');return}
  const data=snap.data();
  currentRoom={...currentRoom,code:roomCode,hostUid:data.hostUid,publicLeaderboard:data.publicLeaderboard||[],status:data.status,phase:data.phase,currentQuestion:data.currentQuestion};
  if(data.status==='complete'){
   liveParticipant=false;renderLiveResults(data.publicLeaderboard||[]);showPage('results');return;
  }
  if(data.status==='live'&&data.activeQuestion){
   currentQuestion=Number(data.currentQuestion)||0;
   if(data.phase==='scores'){
    renderLiveScoreboard(data.publicLeaderboard||[]);
    $('playScoreboard').hidden=false;$('playMedia').hidden=true;$('playAnswers').hidden=true;$('playQuestion').textContent='סיימנו את הפעילות!';
    $('playType').textContent='דירוג ביניים';$('nextActivity').hidden=true;$('playScoreboard').hidden=false;showPage('play');return;
   }
   $('playScoreboard').hidden=true;$('playAnswers').hidden=false;$('nextActivity').hidden=true;
   if(lastParticipantQuestion!==currentQuestion){
    lastParticipantQuestion=currentQuestion;subscribeParticipantResponse(currentQuestion,uid);
    renderPlayQuestion(data.activeQuestion,{participant:true});showPage('play');
   }
  }else if(data.status==='lobby'){
   $('playScoreboard').hidden=true;showParticipantLobby();
  }
 },error=>{console.error(error);toast(firebaseErrorMessage(error))});
}
function renderLiveScoreboard(players=[]){
 const list=$('playScoreboard');if(!list)return;
 list.hidden=false;list.replaceChildren();
 const title=document.createElement('h2');title.textContent='🏆 טבלת מובילים';list.append(title);
 if(!players.length){const empty=document.createElement('p');empty.textContent='עדיין אין ניקוד להצגה.';list.append(empty);return}
 players.slice().sort((a,b)=>(b.score||0)-(a.score||0)).forEach((player,index)=>{
  const row=document.createElement('div');row.className='live-score-row';
  const rank=document.createElement('span');rank.textContent=String(index+1);
  const avatar=document.createElement('span');avatar.textContent=player.avatar||'🙂';
  const name=document.createElement('b');name.textContent=player.name||'משתתף';
  const score=document.createElement('strong');score.textContent=(Number(player.score)||0)+' נק׳';
  row.append(rank,avatar,name,score);list.append(row);
 });
}
function renderLiveResults(players=[]){
 renderLiveScoreboard(players);
 const target=$('resultsLeaderboard');
 if(target)target.replaceChildren(...[...$('playScoreboard').children].map(node=>node.cloneNode(true)));
}
async function publishRoomLeaderboard(){
 if(!currentRoom?.code||!isHostUser())return;
 const snapshot=await getDocs(collection(db,'rooms',currentRoom.code,'participants'));
 const players=snapshot.docs.map(item=>({uid:item.id,...item.data(),score:Number(item.data().score||0)})).sort((a,b)=>b.score-a.score);
 currentRoom.players=players;
 await updateDoc(doc(db,'rooms',currentRoom.code),{publicLeaderboard:players.slice(0,30).map(({uid,name,avatar,score})=>({uid:uid,name:name,avatar:avatar,score:score}))});
}
async function handleLiveResponse(snapshot){
 const data=snapshot.data(),room=currentRoom;
 if(!data||!room?.quiz||Number(data.evaluatedAttempt||0)>=Number(data.attempt||0))return;
 const lock=snapshot.id+':'+data.attempt;if(liveResponseProcessing.has(lock))return;liveResponseProcessing.add(lock);
 try{
  const question=room.quiz.questions?.[Number(data.questionIndex)];
  if(!question||Number(data.questionIndex)!==currentQuestion)return;
  const participantRef=doc(db,'rooms',room.code,'participants',data.uid);
  const participantSnap=await getDoc(participantRef);if(!participantSnap.exists())return;
  const player=participantSnap.data();let correct=false,feedback='התשובה נקלטה.',award=0;
  let foundAreaIndexes=Array.isArray(data.foundAreaIndexes)?data.foundAreaIndexes:[];
  let pointsAwarded=Number(data.pointsAwarded)||0;
  if(Number(question.activityId)===13){
   const areas=normalizeHotspots(question);
   const hit=areas.findIndex(area=>data.x>=area.x&&data.x<=area.x+area.width&&data.y>=area.y&&data.y<=area.y+area.height);
   if(hit>=0&&!foundAreaIndexes.includes(hit)){
    foundAreaIndexes=[...foundAreaIndexes,hit];correct=true;
    const totalPoints=Number(question.points)||100;
    award=foundAreaIndexes.length===areas.length?Math.max(0,totalPoints-pointsAwarded):Math.floor(totalPoints/Math.max(1,areas.length));
    pointsAwarded+=award;
    feedback=foundAreaIndexes.length===areas.length?'כל הכבוד! מצאתם את כל '+areas.length+' האזורים הנכונים! 🎉':'נכון! מצאתם אזור '+foundAreaIndexes.length+' מתוך '+areas.length+'. המשיכו לחפש! ✨';
   }else if(hit>=0)feedback='כבר מצאתם את האזור הזה. חפשו אזור נכון נוסף.';
   else feedback='לא כאן. נסו אזור אחר בתמונה.';
  }else if(data.type==='choice'){
   correct=(question.correct||[]).includes(data.value);
   if(correct&&!data.scoreAwarded){award=Number(question.points)||100;feedback='נכון מאוד! 🎉'}
   else if(correct)feedback='התשובה נכונה, הניקוד כבר התקבל.';
   else feedback='לא הפעם. אפשר להמשיך לפעילות הבאה.';
  }
  if(award>0)await updateDoc(participantRef,{score:(Number(player.score)||0)+award});
  await updateDoc(doc(db,'rooms',room.code,'responses',snapshot.id),{
   evaluatedAttempt:data.attempt,correct:correct,feedback:feedback,
   foundAreaIndexes:foundAreaIndexes,pointsAwarded:pointsAwarded,
   scoreAwarded:!!(data.scoreAwarded||award>0),evaluatedAt:serverTimestamp()
  });
 }catch(error){console.error('שגיאה בבדיקת תשובת משתתף',error)}
 finally{liveResponseProcessing.delete(lock)}
}
async function startLiveGame(){
 if(!isHostUser()||!db||!currentRoom?.roomReady){toast('חדר המשחק עדיין לא מוכן. בדקי את חיבור Firebase ואת כללי האבטחה.');return}
 if(!currentRoom.quiz?.questions?.length){toast('בחידון אין פעילויות');return}
 try{
  currentQuestion=0;currentRoom.phase='question';
  await updateDoc(doc(db,'rooms',currentRoom.code),{
   status:'live',phase:'question',currentQuestion:0,activeQuestion:publicQuestionForRoom(currentRoom.quiz.questions[0]),startedAt:serverTimestamp()
  });
  showPage('play');renderHostLiveQuestion();
 }catch(error){console.error(error);toast(firebaseErrorMessage(error))}
}
async function advanceLiveGame(){
 if(!isHostUser()||!currentRoom?.roomReady)return;
 try{
  if(currentRoom.phase!=='scores'){
   currentRoom.phase='scores';
   await updateDoc(doc(db,'rooms',currentRoom.code),{phase:'scores'});
   renderLiveScoreboard(currentRoom.players||[]);$('playQuestion').textContent='דירוג ביניים';$('playType').textContent='🏆 תוצאות הפעילות';$('playMedia').hidden=true;$('playAnswers').hidden=true;$('nextActivity').textContent='הפעילות הבאה ←';return;
  }
  const next=currentQuestion+1;
  if(next>=currentRoom.quiz.questions.length){
   await updateDoc(doc(db,'rooms',currentRoom.code),{status:'complete',phase:'complete',completedAt:serverTimestamp()});
   renderLiveResults(currentRoom.players||[]);showPage('results');return;
  }
  currentQuestion=next;currentRoom.phase='question';
  await updateDoc(doc(db,'rooms',currentRoom.code),{
   phase:'question',currentQuestion:next,activeQuestion:publicQuestionForRoom(currentRoom.quiz.questions[next])
  });
  renderHostLiveQuestion();
 }catch(error){console.error(error);toast(firebaseErrorMessage(error))}
}
$('startDemo').addEventListener('click',startLiveGame);
$('nextActivity').addEventListener('click',advanceLiveGame);
let projectionIndex=0;
let projectionPhase='slide';
let projectionSource='editor';
function readEditorSlide(row){
 if(!row||!row.isConnected)return null;
 const activity=activities.find(item=>item.id===Number(row.dataset.activity));
 if(!activity)return null;
 let config={...JSON.parse(row.dataset.config||'{}')};
 if(row===editingRow){
  const optionRows=collectAnswerRows();
  config={
   ...config,
   prompt:$('questionPrompt').value.trim(),
   mode:$('questionMode')?.value||config.mode||'',
   answers:optionRows.filter(item=>item.text||item.image).map(item=>item.text),
   answerImages:optionRows.filter(item=>item.text||item.image).map(item=>item.image||''),
   correct:optionRows.filter(item=>item.correct&&(item.text||item.image)).map(item=>item.text||(item.image?'image:'+item.image:'')),
   pairs:collectPairs(),
   hotspots:activity.id===13?currentHotspots.map(area=>({...area})):normalizeHotspots(config),
   hotspot:activity.id===13?currentHotspots[0]||null:config.hotspot,
   hotspotMediaUrl:activity.id===13&&currentHotspots.length?$('questionMediaUrl').value.trim():(config.hotspotMediaUrl||''),
   time:Math.max(5,Math.min(300,Number($('questionTime').value)||20)),
   points:Math.max(0,Math.min(10000,Number($('questionPoints').value)||0)),
   explanation:$('questionExplanation').value.trim(),
   expectedAnswer:$('questionExpectedAnswer').value.trim(),
   mediaType:$('questionMediaType').value,
   mediaUrl:$('questionMediaUrl').value.trim(),
   secondMediaUrl:$('questionSecondMediaUrl').value.trim()
  };
 }
 const rows=[...$('questionList').querySelectorAll('.question-row')];
 return {...config,activity,activityId:activity.id,name:activity.name,emoji:activity.emoji,slideNumber:rows.indexOf(row)+1};
}
function collectEditorSlides(){
 const editorRows=[...$('questionList').querySelectorAll('.question-row')];
 return editorRows.map(readEditorSlide).filter(Boolean);
}
function collectProjectionSlides(){
 if(projectionSource==='room'&&currentRoom?.quiz?.questions){
  return currentRoom.quiz.questions.map((saved,index)=>{
   const activity=activities.find(item=>item.id===Number(saved.activityId));
   return {...saved,activity:activity||{playerAction:''},slideNumber:index+1};
  });
 }
 return collectEditorSlides();
}
function safeMediaNode(container,url,type){
 container.replaceChildren();
 if(!url)return;
 try{
  const parsed=new URL(url);
  if(!['http:','https:'].includes(parsed.protocol))return;
  let element;
  if(type==='audio'){element=document.createElement('audio');element.controls=true}
  else if(type==='video'){element=document.createElement('video');element.controls=true;element.playsInline=true}
  else{element=document.createElement('img');element.alt='מדיה מצורפת לשקופית'}
  element.src=parsed.href;container.append(element);
 }catch{}
}
function buildSlideContent(container,slide,{participant=false}={}){
 container.replaceChildren();
 if(!slide)return;
 const heading=document.createElement('div');heading.className='slide-view-type';heading.textContent=slide.name||'פעילות';
 const prompt=document.createElement('h2');prompt.className='slide-view-question';prompt.textContent=slide.prompt||'השאלה תופיע כאן';
 const media=document.createElement('div');media.className='slide-view-media';
 safeMediaNode(media,slide.mediaUrl||'',slide.mediaType||'image');
 const choices=document.createElement('div');choices.className='slide-view-choices';
 (slide.answers||[]).forEach((answer,index)=>{
  const imageUrl=slide.answerImages?.[index]||'';
  if(!answer&&!imageUrl)return;
  const choice=document.createElement(participant?'button':'div');
  choice.className='slide-view-choice';if(participant)choice.type='button';
  const letter=document.createElement('span');letter.className='slide-view-choice-letter';letter.textContent=String.fromCharCode(65+index);
  choice.append(letter);
  if(answer){const label=document.createElement('b');label.textContent=answer;choice.append(label)}
  if(imageUrl){const image=document.createElement('img');image.className='slide-view-answer-image';image.src=imageUrl;image.alt='תמונה לתשובה '+(index+1);choice.append(image)}
  choices.append(choice);
 });
 if(slide.activityId===6){
  (slide.pairs||[]).filter(pair=>pair.left||pair.right).forEach(pair=>{
   const choice=document.createElement('div');choice.className='slide-view-choice';
   choice.textContent=(pair.left||'פריט')+' ↔ '+(pair.right||'התאמה');choices.append(choice);
  });
 }
 const instruction=document.createElement('p');instruction.className='slide-view-instruction';instruction.textContent=slide.activity?.playerAction||'';
 const footer=document.createElement('div');footer.className='slide-view-footer';footer.textContent=participant?'תצוגת משתתף – לא נשלחת תשובה':'QUIZZA · מסך הקרנה';
 container.append(heading,prompt,media,choices,instruction,footer);
}
function renderParticipantPreview(){
 const modal=$('participantPreviewModal'),body=$('participantPreviewBody');
 if(!modal||!body)return;
 const slide=readEditorSlide(editingRow||selectedSlideRow);
 if(!slide){toast('בחרו שקופית להצגה מקדימה');return}
 $('participantPreviewTitle').textContent='תצוגת משתתף · שקופית '+slide.slideNumber;
 buildSlideContent(body,slide,{participant:true});
 modal.hidden=false;modal.setAttribute('aria-hidden','false');
}
function closeParticipantPreview(){
 const modal=$('participantPreviewModal');
 if(modal){modal.hidden=true;modal.setAttribute('aria-hidden','true')}
}
function projectionPlayers(){
 return [...(currentRoom?.players||[])].map(player=>({...player,score:Number.isFinite(Number(player.score))?Number(player.score):0})).sort((a,b)=>b.score-a.score);
}
function renderProjectionLeaderboard(){
 const list=$('projectionLeaderboard');if(!list)return;
 const players=projectionPlayers();list.replaceChildren();
 if(!players.length){
  const empty=document.createElement('div');empty.className='projection-empty';empty.textContent='עדיין לא הצטרפו משתתפים לחדר המשחק.';list.append(empty);return;
 }
 players.forEach((player,index)=>{
  const row=document.createElement('div');row.className='projection-player';
  const rank=document.createElement('span');rank.className='projection-rank';rank.textContent=String(index+1);
  const avatar=document.createElement('span');avatar.className='projection-avatar';avatar.textContent=player.avatar||'🙂';
  const name=document.createElement('b');name.className='projection-player-name';name.textContent=player.name||'משתתף';
  const score=document.createElement('strong');score.className='projection-score';score.textContent=player.score.toLocaleString('he-IL')+' נק׳';
  row.append(rank,avatar,name,score);list.append(row);
 });
}
function renderProjectionScreen(){
 const overlay=$('projectionOverlay');if(!overlay||overlay.hidden)return;
 const slides=collectProjectionSlides();
 projectionIndex=Math.max(0,Math.min(projectionIndex,Math.max(0,slides.length-1)));
 const slide=slides[projectionIndex];
 $('projectionSlidePosition').textContent=slides.length?'שקופית '+(projectionIndex+1)+' מתוך '+slides.length:'אין שקופיות';
 $('projectionRoomCode').textContent=projectionSource==='room'&&currentRoom?.code?('קוד משחק: '+currentRoom.code):'תצוגת הקרנה · מצב הכנה';
 $('projectionQuestionStage').hidden=projectionPhase!=='slide';
 $('projectionScoreStage').hidden=projectionPhase!=='scores';
 if(projectionPhase==='slide'&&slide){
  buildSlideContent($('projectionSlideContent'),slide);
  $('projectionMainTitle').textContent=slide.name||'שקופית';
  $('projectionShowScores').hidden=false;$('projectionNext').hidden=true;
 }else if(projectionPhase==='scores'){
  $('projectionMainTitle').textContent='תוצאות ביניים';
  renderProjectionLeaderboard();
  $('projectionShowScores').hidden=true;$('projectionNext').hidden=false;
  $('projectionNext').textContent=projectionIndex>=slides.length-1?'סיום ההקרנה':'לשקופית הבאה ←';
 }else{
  $('projectionMainTitle').textContent='אין שקופיות להצגה';
  $('projectionSlideContent').textContent='הוסיפו פעילות כדי להתחיל.';
  $('projectionShowScores').hidden=true;$('projectionNext').hidden=false;$('projectionNext').textContent='סגירה';
 }
 $('projectionPrev').disabled=projectionIndex===0&&projectionPhase==='slide';
}
async function openProjectionScreen(source='editor'){
 projectionSource=source;
 const slides=collectProjectionSlides();
 if(!slides.length){toast('הוסיפו שקופית לפני פתיחת מסך ההקרנה');return}
 const selected=readEditorSlide(editingRow||selectedSlideRow);
 projectionIndex=Math.max(0,slides.findIndex(slide=>slide.slideNumber===(selected?.slideNumber||1)));
 projectionPhase='slide';$('projectionOverlay').hidden=false;renderProjectionScreen();
 try{await $('projectionOverlay').requestFullscreen?.()}catch{}
}
async function closeProjectionScreen(){
 $('projectionOverlay').hidden=true;
 if(document.fullscreenElement){try{await document.exitFullscreen()}catch{}}
}
function mountPresentationWorkspace(){
 const root=document.querySelector('#page-create .editor-layout');
 if(!root||root.dataset.presentationMounted==='true')return;
 const main=root.querySelector('.editor-main');if(!main)return;
 const panels=[...main.querySelectorAll(':scope > .panel')];
 const detailsPanel=panels[0],activityPanel=panels[1],settingsPanel=panels[2];
 const footer=main.querySelector('.editor-footer');
 const questionList=$('questionList'),questionCount=$('questionCount'),questionEditor=$('questionEditor'),addQuestion=$('addQuestion');
 if(!detailsPanel||!activityPanel||!settingsPanel||!footer||!questionList||!questionEditor||!addQuestion)return;
 const titleLabel=detailsPanel.querySelector('label[for="quizName"]'),titleInput=$('quizName');
 const descriptionLabel=detailsPanel.querySelector('label[for="quizDescription"]'),descriptionInput=$('quizDescription');
 const workspace=document.createElement('div');workspace.className='presentation-workspace';
 workspace.innerHTML=[
  '<aside class="slide-navigator" id="slideNavigator"><div class="slide-navigator-head"><div class="slide-nav-title"><b>השקופיות שלי</b><small>כל פעילות היא שקופית</small></div><button class="slide-nav-collapse" id="slideNavigatorToggle" type="button" title="צמצום רשימת השקופיות" aria-label="צמצום רשימת השקופיות">‹</button><span id="slideCountBadge" class="count-pill">0</span></div><div id="slideListMount"></div><div id="slideAddMount"></div><div class="slide-nav-tip">לחצו על שקופית כדי לערוך אותה. כל פעילות בחידון היא שקופית נפרדת.</div></aside>',
  '<main class="slide-editor-area"><div class="slide-editor-toolbar"><div class="slide-editor-title" id="deckTitleMount"></div><div class="slide-editor-actions"><button class="btn btn-outline" id="imageUploadSettingsBtn" type="button">⚙️ הגדרת תמונות</button><button class="btn btn-outline" id="participantPreviewBtn" type="button">◉ תצוגת משתתפים</button><button class="btn btn-primary" id="projectionOpenBtn" type="button">▣ מסך הקרנה</button></div></div>',
  '<div class="slide-editor-inspector"><div class="slide-inspector-heading"><b>עריכת שקופית</b><span id="slideInspectorType">בחרו פעילות</span></div><div id="slideEditorMount"></div><details class="deck-details"><summary>תיאור החידון והגדרות המשחק</summary><div id="deckDetailsMount"></div></details></div></main>'
 ].join('');
 const titleWrap=document.createElement('div');titleWrap.className='deck-title-control';
 if(titleLabel)titleWrap.append(titleLabel);titleWrap.append(titleInput);
 workspace.querySelector('#deckTitleMount').append(titleWrap);
 workspace.querySelector('#slideListMount').append(questionList,questionCount);
 workspace.querySelector('#slideAddMount').append(addQuestion);
 workspace.querySelector('#slideEditorMount').append(questionEditor);
 if(descriptionLabel)workspace.querySelector('#deckDetailsMount').append(descriptionLabel);
 if(descriptionInput)workspace.querySelector('#deckDetailsMount').append(descriptionInput);
 workspace.querySelector('#deckDetailsMount').append(settingsPanel);
 activityPanel.remove();detailsPanel.remove();

 const participantModal=document.createElement('div');participantModal.id='participantPreviewModal';participantModal.className='quizza-modal-backdrop';participantModal.hidden=true;participantModal.setAttribute('aria-hidden','true');
 participantModal.innerHTML=[
  '<section class="quizza-modal-card participant-modal-card" role="dialog" aria-modal="true" aria-labelledby="participantPreviewTitle"><header class="quizza-modal-header"><div><span class="eyebrow">תצוגה מקדימה</span><h2 id="participantPreviewTitle">תצוגת משתתף</h2></div><button type="button" class="quizza-modal-close" id="participantPreviewClose" aria-label="סגירה">×</button></header>',
  '<div class="participant-device"><div class="participant-device-top"><span>QUIZZA</span><span>●</span></div><div id="participantPreviewBody" class="participant-preview-body"></div></div><p class="preview-disclaimer">זו תצוגה מקדימה בלבד. לא נשלחת תשובה ולא נצבר ניקוד.</p></section>'
 ].join('');
 const projection=document.createElement('div');projection.id='projectionOverlay';projection.className='projection-overlay';projection.hidden=true;
 projection.innerHTML=[
  '<header class="projection-header"><div><span class="projection-brand">QUIZZA</span><b id="projectionMainTitle">מסך הקרנה</b><small id="projectionRoomCode">תצוגת הקרנה · מצב הכנה</small></div><div class="projection-header-actions"><span id="projectionSlidePosition"></span><button id="projectionClose" type="button" class="projection-close">יציאה ✕</button></div></header>',
  '<main class="projection-main"><section id="projectionQuestionStage" class="projection-stage"><div id="projectionSlideContent" class="projection-slide-content"></div></section>',
  '<section id="projectionScoreStage" class="projection-score-stage" hidden><div class="projection-score-title"><span>🏆</span><h2>טבלת מובילים</h2><p>הדירוג לפי הניקוד שנשמר לכל משתתף בחדר.</p></div><div id="projectionLeaderboard" class="projection-leaderboard"></div><p class="projection-score-note">הערה: חישוב ועדכון ניקוד אוטומטי לפי תשובות עדיין בפיתוח. כרגע מוצג הניקוד הקיים בנתוני המשתתפים.</p></section></main>',
  '<footer class="projection-footer"><button id="projectionPrev" type="button" class="projection-nav-button">→ הקודם</button><div><button id="projectionShowScores" type="button" class="projection-score-button">הצגת ניקוד ודירוג</button><button id="projectionNext" type="button" class="projection-next-button" hidden>לשקופית הבאה ←</button></div></footer>'
 ].join('');
 root.replaceChildren(workspace,footer);document.body.append(participantModal,projection);root.dataset.presentationMounted='true';

 $('imageUploadSettingsBtn').addEventListener('click',openImageUploadSettings);
 $('participantPreviewBtn').addEventListener('click',renderParticipantPreview);
 $('participantPreviewClose').addEventListener('click',closeParticipantPreview);
 participantModal.addEventListener('click',event=>{if(event.target===participantModal)closeParticipantPreview()});
 $('projectionOpenBtn').addEventListener('click',openProjectionScreen);
 $('projectionClose').addEventListener('click',closeProjectionScreen);
 $('lobbyProjectionBtn')?.addEventListener('click',()=>openProjectionScreen('room'));
 $('projectionShowScores').addEventListener('click',()=>{projectionPhase='scores';renderProjectionScreen()});
 $('projectionShowScores').textContent='סיום השקופית והצגת ניקוד ←';
 $('projectionNext').addEventListener('click',()=>{
  const slides=collectProjectionSlides();
  if(projectionIndex<slides.length-1){projectionIndex++;projectionPhase='slide';renderProjectionScreen()}
  else closeProjectionScreen();
 });
 $('projectionPrev').addEventListener('click',()=>{
  if(projectionPhase==='scores'){projectionPhase='slide'}
  else if(projectionIndex>0){projectionIndex--;projectionPhase='slide'}
  renderProjectionScreen();
 });
 $('slideNavigatorToggle').addEventListener('click',()=>{
  workspace.classList.toggle('slides-collapsed');
  const collapsed=workspace.classList.contains('slides-collapsed');
  $('slideNavigatorToggle').textContent=collapsed?'›':'‹';
  $('slideNavigatorToggle').title=collapsed?'הרחבת רשימת השקופיות':'צמצום רשימת השקופיות';
 });
 questionEditor.addEventListener('input',()=>{
  renderCurrentSlidePreview();
  if(!$('participantPreviewModal').hidden)renderParticipantPreview();
  if(!$('projectionOverlay').hidden)renderProjectionScreen();
 });
 questionEditor.addEventListener('change',()=>{
  renderCurrentSlidePreview();
  if(!$('participantPreviewModal').hidden)renderParticipantPreview();
  if(!$('projectionOverlay').hidden)renderProjectionScreen();
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeParticipantPreview();if(!$('projectionOverlay').hidden)closeProjectionScreen()}});
 $('quizName').addEventListener('input',()=>{if(!$('projectionOverlay').hidden)renderProjectionScreen()});
 $('questionMediaUrl')?.addEventListener('input',()=>{if($('questionMediaType').value==='image'){const url=$('questionMediaUrl').value.trim();showQuestionMediaPreview(url);if(Number(editingRow?.dataset.activity)===13){if(url!==hotspotImageUrl){currentHotspots=[];selectedHotspotIndex=-1;hotspotImageUrl=url}renderQuestionHotspotEditor(url,currentHotspots)}}renderCurrentSlidePreview()});
 $('questionMediaType')?.addEventListener('change',()=>{const url=$('questionMediaType').value==='image'?$('questionMediaUrl').value.trim():'';showQuestionMediaPreview(url);if(Number(editingRow?.dataset.activity)===13){if(url!==hotspotImageUrl){currentHotspots=[];selectedHotspotIndex=-1;hotspotImageUrl=url}renderQuestionHotspotEditor(url,currentHotspots)}renderCurrentSlidePreview()});
 renderCurrentSlidePreview();
}
function renderCurrentSlidePreview(){
 const label=$('slideInspectorType'),row=editingRow||selectedSlideRow;
 if(label&&row){const activity=activities.find(item=>item.id===Number(row.dataset.activity));label.textContent=activity?.name||'עריכת שקופית'}
 if(!$('projectionOverlay')?.hidden)renderProjectionScreen();
 if(!$('participantPreviewModal')?.hidden)renderParticipantPreview();
}
if(!isFirebaseConfigured){$('topStatus').textContent='תצוגה מקדימה';}
mountPresentationWorkspace();renderRecent();renderAvatars();
