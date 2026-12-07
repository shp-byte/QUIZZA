import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, getDoc, addDoc, onSnapshot, updateDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

const ENABLE_LIVE_GALLERY = false; // Enable only after WebRTC transfer is tested
const LIVE_GALLERY_ACTIVITY_ID = 29;

const activities = [
 ['בחירה מרובה','🧠','knowledge'],['נכון / לא נכון','✔️','knowledge'],['תשובה מספרית','🔢','knowledge'],['תשובה פתוחה','✍️','interactive'],['סידור לפי סדר','↕️','interactive'],['התאמת זוגות','🧩','interactive'],['יוצא דופן','🔍','knowledge'],['חידת תמונות ואימוג׳ים','🧩','creative'],['מה מסתתר בתמונה','🖼️','creative'],['ענן מילים חי','☁️','interactive'],['סקר והצבעה','🗳️','interactive'],['מה דעתכם?','💬','interactive'],['סימון אזור בתמונה','🎯','creative'],['דירוג והעדפות','⭐','interactive'],['זהה את הצליל','🎵','creative'],['זהה את התמונה','👁️','creative'],['שאלת וידאו','🎬','creative'],['מצא את ההבדלים','🕵️','creative'],['תחרות בין קבוצות','🏆','interactive'],['גלגל מזל','🎡','interactive'],['לוח קטגוריות','🎲','knowledge'],['מי אני?','🕵️','knowledge'],['נחשו מי כתב','🫣','interactive'],['העריכו את הרוב','📊','interactive'],['אתגר בזק','⚡','knowledge'],['דירוג ביטחון','🎚️','interactive'],['שאלת בונוס','🎁','knowledge'],['משימת יצירה','🎨','creative'],['גלריית תמונות חיה','📸','creative']
].map(([name,emoji,category],i)=>({id:i+1,name,emoji,category}));
const avatars=['🦊','🐼','🐸','🦄','🐯','🐨','🐙','🦁','🐧','🐰','🐻','🐲','🤖','👽','🧙','🧚','🦋','🐬','🐢','🐵'];
let selectedAvatar=avatars[0], selectedCategory='all', currentQuizId=null, currentRoom=null, currentQuestion=0, selectedAnswer=null, db=null, auth=null, unsubscribeRoom=null;
const $=id=>document.getElementById(id);
const toast=msg=>{const el=$('toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)};
const readQuizzes=()=>JSON.parse(localStorage.getItem('quizza_quizzes')||'[]');
const writeQuizzes=q=>localStorage.setItem('quizza_quizzes',JSON.stringify(q));
function showPage(name){document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));$('page-'+name).classList.add('active');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===name));$('crumb').textContent=({home:'ראשי',library:'החידונים שלי',create:'יצירת חידון',join:'הצטרפות למשחק',player:'בחירת דמות',lobby:'חדר המתנה',play:'משחק חי',results:'תוצאות'})[name]||'ראשי';$('sidebar').classList.remove('open');if(name==='home')renderRecent();if(name==='library')renderLibrary();}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{const target=b.dataset.go;if(target==='join')showPage('join');else showPage(target)}));
$('mobileMenu').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
function renderRecent(){renderQuizCards($('recentQuizzes'),readQuizzes().slice(-3).reverse())}function renderLibrary(){renderQuizCards($('libraryQuizzes'),readQuizzes().slice().reverse())}
function renderQuizCards(container,quizzes){if(!quizzes.length){container.innerHTML='<div class="empty-state"><span>🪄</span><b>עדיין אין כאן חידונים</b><small>החידון הראשון שתיצרו יופיע כאן.</small></div>';return}container.innerHTML=quizzes.map(q=>`<article class="quiz-card"><div class="quiz-card-top"><span>🧩</span><small>${q.questions.length} פעילויות</small></div><h3>${escapeHtml(q.name)}</h3><p>${escapeHtml(q.description||'חידון אינטראקטיבי ב־QUIZZA')}</p><button data-playquiz="${q.id}">פתיחת משחק לדוגמה ▶</button></article>`).join('');container.querySelectorAll('[data-playquiz]').forEach(b=>b.addEventListener('click',()=>{const q=readQuizzes().find(x=>x.id===b.dataset.playquiz);if(q)launchLobby(q)}))}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openEditor(){currentQuizId=null;closeQuestionEditor();$('quizName').value='';$('quizDescription').value='';$('questionList').innerHTML='<div class="empty-questions"><span>🧩</span><b>החידון מתחיל כאן</b><small>הוסיפו את הפעילות הראשונה שלכם</small></div>';$('questionCount').textContent='0 פעילויות';$('editorTitle').textContent='יצירת חידון חדש';showPage('create')}
document.querySelectorAll('[data-go="create"]').forEach(b=>b.addEventListener('click',openEditor));
function renderPicker(){const query=$('activitySearch').value.trim();const list=activities.filter(a=>(ENABLE_LIVE_GALLERY||a.id!==LIVE_GALLERY_ACTIVITY_ID)&&(selectedCategory==='all'||a.category===selectedCategory)&&a.name.includes(query));$('activityPicker').innerHTML=list.map(a=>`<button class="activity-option" data-activity="${a.id}"><span>${a.emoji}</span><div><b>${a.name}</b><small>${a.category==='knowledge'?'ידע וחידות':a.category==='interactive'?'השתתפות ואינטראקציה':'יצירה ומדיה'}</small></div></button>`).join('')||'<div class="empty-state">לא נמצאו פעילויות</div>';$('activityPicker').querySelectorAll('[data-activity]').forEach(b=>b.addEventListener('click',()=>addActivity(Number(b.dataset.activity))))}
$('addQuestion').addEventListener('click',()=>{$('activitySearch').value='';selectedCategory='all';document.querySelectorAll('[data-cat]').forEach(b=>b.classList.toggle('selected',b.dataset.cat==='all'));renderPicker();$('activityModal').classList.add('open')});$('closeModal').addEventListener('click',()=>$('activityModal').classList.remove('open'));$('activityModal').addEventListener('click',e=>{if(e.target===$('activityModal'))$('activityModal').classList.remove('open')});$('activitySearch').addEventListener('input',renderPicker);document.querySelectorAll('[data-cat]').forEach(b=>b.addEventListener('click',()=>{selectedCategory=b.dataset.cat;document.querySelectorAll('[data-cat]').forEach(x=>x.classList.toggle('selected',x===b));renderPicker()}));

let editingRow=null;
function questionDefaults(activity){
  const presets={
    1:{prompt:'כתבו את השאלה שלכם',answers:['תשובה א','תשובה ב','תשובה ג','תשובה ד'],correct:['תשובה א']},
    2:{prompt:'כתבו משפט לבדיקה',answers:['נכון','לא נכון'],correct:['נכון']},
    3:{prompt:'כתבו שאלה שהתשובה שלה מספר',answers:[],correct:['']},
    4:{prompt:'כתבו שאלה פתוחה',answers:[],correct:[]},
    7:{prompt:'מה יוצא הדופן?',answers:['אפשרות א','אפשרות ב','אפשרות ג','אפשרות ד'],correct:['אפשרות ד']},
    10:{prompt:'כתבו את נושא ענן המילים',answers:[],correct:[]},
    11:{prompt:'על מה תרצו להצביע?',answers:['אפשרות א','אפשרות ב'],correct:[]},
    12:{prompt:'מה דעתכם?',answers:[],correct:[]},
    14:{prompt:'דרגו את האפשרויות הבאות',answers:['אפשרות א','אפשרות ב','אפשרות ג'],correct:[]}
  };
  const p=presets[activity.id]||{prompt:'כתבו הנחיה עבור: '+activity.name,answers:[],correct:[]};
  return {prompt:p.prompt,answers:[...p.answers],correct:[...p.correct],time:20,points:100,explanation:''};
}
function addActivity(id){
  const activity=activities.find(x=>x.id===id);
  if(!activity||(activity.id===LIVE_GALLERY_ACTIVITY_ID&&!ENABLE_LIVE_GALLERY))return;
  const row=document.createElement('div');
  row.className='question-row';
  row.dataset.activity=String(id);
  row.dataset.config=JSON.stringify(questionDefaults(activity));
  row.innerHTML='<button class="q-open" type="button"><span class="q-emoji">'+activity.emoji+'</span><span class="q-info"><b>'+escapeHtml(activity.name)+'</b><small>לחצו כאן לעריכת הפעילות</small></span><span class="edit-label">עריכה ✎</span></button><button class="q-delete" type="button" title="הסרה" aria-label="הסרת פעילות">×</button>';
  row.querySelector('.q-delete').addEventListener('click',()=>{if(editingRow===row)closeQuestionEditor();row.remove();updateQuestionCount()});
  if($('questionList').querySelector('.empty-questions'))$('questionList').innerHTML='';
  $('questionList').append(row);
  updateQuestionCount();
  $('activityModal').classList.remove('open');
  openQuestionEditor(row);
}

$('questionList').addEventListener('click',event=>{const row=event.target.closest('.question-row');if(!row||event.target.closest('.q-delete'))return;openQuestionEditor(row)});
function updateQuestionCount(){
  const count=$('questionList').querySelectorAll('.question-row').length;
  $('questionCount').textContent=count+' פעילויות';
  if(!count){
    $('questionList').innerHTML='<div class="empty-questions"><span>🧩</span><b>החידון מתחיל כאן</b><small>הוסיפו את הפעילות הראשונה שלכם</small></div>';
    closeQuestionEditor();
  }
}
function openQuestionEditor(row){
  editingRow=row;
  const activity=activities.find(x=>x.id===Number(row.dataset.activity));
  const config=JSON.parse(row.dataset.config||'{}');
  $('questionEditor').hidden=false;
  $('questionEditorTitle').textContent='עריכת '+activity.name;
  $('questionPrompt').value=config.prompt||'';
  $('questionAnswers').value=(config.answers||[]).join(String.fromCharCode(10));
  $('questionCorrect').value=(config.correct||[]).join(String.fromCharCode(10));
  $('questionTime').value=config.time??20;
  $('questionPoints').value=config.points??100;
  $('questionExplanation').value=config.explanation||'';
  const noOptions=[3,4,10,12,22,23,25,27,28].includes(activity.id);
  const noCorrect=[4,10,11,12,14,19,20,22,23,24,26,28].includes(activity.id);
  $('questionAnswersField').hidden=noOptions;
  $('questionCorrectField').hidden=noCorrect;
  document.querySelectorAll('.question-row').forEach(item=>item.classList.toggle('editing',item===row));
  $('questionEditor').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function closeQuestionEditor(){
  editingRow=null;
  if($('questionEditor'))$('questionEditor').hidden=true;
  document.querySelectorAll('.question-row').forEach(item=>item.classList.remove('editing'));
}
$('saveQuestion').addEventListener('click',()=>{
  if(!editingRow)return;
  const activity=activities.find(x=>x.id===Number(editingRow.dataset.activity));
  const config={
    prompt:$('questionPrompt').value.trim(),
    answers:$('questionAnswers').value.split(String.fromCharCode(10)).map(value=>value.trim()).filter(Boolean),
    correct:$('questionCorrect').value.split(String.fromCharCode(10)).map(value=>value.trim()).filter(Boolean),
    time:Math.max(5,Math.min(300,Number($('questionTime').value)||20)),
    points:Math.max(0,Math.min(10000,Number($('questionPoints').value)||0)),
    explanation:$('questionExplanation').value.trim()
  };
  if(!config.prompt){toast('צריך לכתוב נוסח שאלה או הנחיה');$('questionPrompt').focus();return}
  if([1,2,7,11,14].includes(activity.id)&&config.answers.length<2){toast('הוסיפו לפחות שתי אפשרויות תשובה');return}
  if([1,2,7].includes(activity.id)&&!config.correct.length){toast('יש לציין לפחות תשובה נכונה אחת');return}
  if(config.correct.some(answer=>!config.answers.includes(answer))){toast('התשובות הנכונות צריכות להופיע גם ברשימת האפשרויות');return}
  editingRow.dataset.config=JSON.stringify(config);
  editingRow.querySelector('.q-info small').textContent='נערך · '+config.prompt;
  closeQuestionEditor();
  toast('הפעילות עודכנה');
});
$('cancelQuestion').addEventListener('click',closeQuestionEditor);
$('saveQuiz').addEventListener('click',()=>{
  const name=$('quizName').value.trim();
  if(!name){toast('כדאי לתת לחידון שם לפני השמירה');$('quizName').focus();return}
  if(editingRow){toast('שמרו או בטלו קודם את עריכת הפעילות הפתוחה');return}
  const questions=[...$('questionList').querySelectorAll('.question-row')].map(row=>{
    const activity=activities.find(x=>x.id===Number(row.dataset.activity));
    return {activityId:activity.id,name:activity.name,emoji:activity.emoji,category:activity.category,...JSON.parse(row.dataset.config||'{}')};
  });
  if(!questions.length){toast('הוסיפו לפחות פעילות אחת');return}
  const quizzes=readQuizzes();
  const quiz={id:currentQuizId||crypto.randomUUID(),name,description:$('quizDescription').value.trim(),questions,settings:{playMode:$('playMode').value,paceMode:$('paceMode').value,scoreMode:$('scoreMode').value},updatedAt:new Date().toISOString()};
  const index=quizzes.findIndex(item=>item.id===quiz.id);
  if(index>=0)quizzes[index]=quiz;else quizzes.push(quiz);
  writeQuizzes(quizzes);
  toast('החידון נשמר במכשיר הזה בהצלחה');
  $('saveStatus').textContent='נשמר עכשיו';
  renderRecent();
});
function launchLobby(q){currentQuizId=q.id;currentRoom={code:String(Math.floor(100000+Math.random()*900000)),quiz:q,players:[{name:'משתתף לדוגמה',avatar:'🦊'}]};$('roomCodeDisplay').textContent=currentRoom.code;$('lobbyPlayers').innerHTML=currentRoom.players.map(p=>`<div class="player-chip">${p.avatar} ${escapeHtml(p.name)}</div>`).join('');showPage('lobby');if(isFirebaseConfigured)createLiveRoom(q).catch(err=>{console.error(err);toast('לא הצלחנו להתחבר ל־Firebase. בדקו את ההגדרות.')});}
async function connectFirebase(){if(!isFirebaseConfigured)return false;const app=getApps().length ? getApp() : initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);await signInAnonymously(auth);return true}
async function createLiveRoom(q){await connectFirebase();const roomRef=doc(db,'rooms',currentRoom.code);await setDoc(roomRef,{code:currentRoom.code,quiz:q,hostUid:auth.currentUser.uid,status:'lobby',createdAt:serverTimestamp(),settings:q.settings});unsubscribeRoom=onSnapshot(collection(db,'rooms',currentRoom.code,'participants'),snap=>{const players=snap.docs.map(d=>d.data());$('lobbyPlayers').innerHTML=players.map(p=>`<div class="player-chip">${p.avatar||'🙂'} ${escapeHtml(p.name||'משתתף')}</div>`).join('')||'<small>ממתינים למשתתפים…</small>'});toast('חדר המשחק נפתח ב־Firebase');}
$('continueJoin').addEventListener('click',()=>{const code=$('joinCode').value.trim();if(!/^\d{6}$/.test(code)){toast('יש להזין קוד בן 6 ספרות');return}currentRoom={code};$('roomCodeDisplay').textContent=code;showPage('player');renderAvatars()});
function renderAvatars(){$('avatarGrid').innerHTML=avatars.map(a=>`<button class="avatar-option ${a===selectedAvatar?'selected':''}" data-avatar="${a}" aria-label="דמות ${a}">${a}</button>`).join('');document.querySelectorAll('[data-avatar]').forEach(b=>b.addEventListener('click',()=>{selectedAvatar=b.dataset.avatar;renderAvatars()}))}
$('enterGame').addEventListener('click',async()=>{const name=$('playerName').value.trim();if(!name){toast('כתבו כינוי כדי להמשיך');return}if(isFirebaseConfigured){try{await connectFirebase();const roomRef=doc(db,'rooms',currentRoom.code);const room=await getDoc(roomRef);if(!room.exists()){toast('לא נמצא משחק עם הקוד הזה');return}await addDoc(collection(db,'rooms',currentRoom.code,'participants'),{name,avatar:selectedAvatar,uid:auth.currentUser.uid,joinedAt:serverTimestamp()});toast('הצטרפתם למשחק!')}catch(e){console.error(e);toast('ההצטרפות נכשלה. בדקו את החיבור וההרשאות.');return}}else toast('מצב תצוגה מקדימה: המשתתף נוסף מקומית');currentRoom.player={name,avatar:selectedAvatar};$('lobbyPlayers').innerHTML+=`<div class="player-chip">${selectedAvatar} ${escapeHtml(name)}</div>`;showPage('lobby')});
const demoQuestions=[{name:'בחירה מרובה',emoji:'🧠',prompt:'מהי בירת ישראל?',answers:['ירושלים','תל אביב','חיפה','באר שבע']},{name:'נכון / לא נכון',emoji:'✔️',prompt:'השמש היא כוכב.',answers:['נכון','לא נכון']},{name:'גלריית תמונות חיה',emoji:'📸',prompt:'איזו תמונה מייצגת את מצב הרוח שלכם היום?',answers:['העלאת תמונה 📷']}];
function showDemoQuestion(){const q=currentRoom.quiz?.questions?.[currentQuestion];const item=q?{...q,answers:(q.answers&&q.answers.length?q.answers:[])}:demoQuestions[currentQuestion%demoQuestions.length];$('playProgress').textContent=`פעילות ${currentQuestion+1}`;$('playEmoji').textContent=item.emoji;$('playType').textContent=item.name;$('playQuestion').textContent=item.prompt;$('playAnswers').innerHTML=(item.answers||demoQuestions[0].answers).map(a=>`<button class="answer-option">${a}</button>`).join('');$('playFeedback').textContent='מצב הדגמה – בחרו תשובה כדי להתנסות';$('playAnswers').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{selectedAnswer=b.textContent;$('playAnswers').querySelectorAll('button').forEach(x=>x.classList.toggle('chosen',x===b));$('playFeedback').textContent='הבחירה נקלטה בממשק ההדגמה'}));$('nextActivity').textContent=currentQuestion>=((currentRoom.quiz?.questions?.length||demoQuestions.length)-1)?'לסיום המשחק ←':'הפעילות הבאה ←'}
$('startDemo').addEventListener('click',()=>{currentQuestion=0;showPage('play');showDemoQuestion()});$('nextActivity').addEventListener('click',()=>{currentQuestion++;const total=currentRoom.quiz?.questions?.length||demoQuestions.length;if(currentQuestion>=total){showPage('results')}else showDemoQuestion()});
if(isFirebaseConfigured){document.querySelector('.top-status').textContent='Firebase מוגדר';}else{document.querySelector('.top-status').textContent='תצוגה מקדימה';}
renderRecent();renderAvatars();
