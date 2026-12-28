import { WORDS, VOCABULARY_VERSION, meaningCue } from './vocabulary.js';
import { RULES } from './grammar.js';
import { THEORY, genderTip, retryHint } from './grammar-theory.js';
import { GRAMMAR_EN } from './grammar-translations.js';
import { topicIcon } from './topic-icons.js';
import { pickScene, scenePrompt, SCENES } from './scenes.js';
import {
 GRAMMAR_VERSION, grammarStatus, recordGrammarAnswer, exerciseDeck, firstReview, recordReviewAnswer, finishReviewSet, reviewStrength, REVIEW_SET, REVIEWS_COMPLETE,
 RANK_TITLES, MAX_LEVEL, xpForLevel, rankTitle, rankMeaning, levelProgress, XP_REWARDS, XP_VERSION, upgradeProgress,
 firstCheck, reviewWord, isRetained, isGraduated, isDue,
 LOG_DAYS, logEntry, appendLog, mergeLogs, entriesBetween, tally,
 defaultState, sameProgress, noteSend, landed,
 LEGACY_COPY, DEVICE_COPY, DRAFT_PREFIX, DRAFT_TAB, ACCOUNT_DELETED, roundKey,
 PICTURES, offlineMedia, CLUES, COMPOUNDS, CONTRASTS, soundFile, recallDeck, recallLabel, personalChallenges, grammarQuestion, grammarNumber,
 BANKS, EXERCISES, practicePool, practiceResults, selectPractice,
} from './learning.js';
import { LESSONS } from './practice.js';
import { UNITS, UNIT_SIZES, UNIT_WORDS_ASKED, germanKey, acceptsSentence } from './units.js';


function ruleTheory(rule){const t=THEORY[rule.id];return `<details class="rule-theory"><summary>Theory &amp; examples<span class="theory-rule-name"> · ${esc(rule.title)}</span></summary><div class="theory-body"><p>${esc(t.explanation)}</p><h4>How to choose</h4><p>${esc(t.choose)}</p><div class="theory-table" role="region" aria-label="${esc(rule.title)} forms" tabindex="0"><table><thead><tr>${t.headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map((cell,i)=>i===0?`<th scope="row">${esc(cell)}</th>`:`<td lang="de">${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.tips?`<h4>Shortcuts</h4><ul class="theory-tips">${t.tips.map(tip=>`<li>${esc(tip).replace(/(^|[\s(/])-(?=\p{L})/gu,'$1‑')}</li>`).join('')}</ul>`:''}<h4>Examples</h4><ul class="theory-examples">${t.examples.map(([de,en])=>`<li><strong lang="de">${esc(de)} ${speakButton(de)}</strong><span>${esc(en)}</span></li>`).join('')}</ul><p class="theory-note"><strong>Remember:</strong> ${esc(t.note)}</p></div></details>`}

const WORD_TARGET=6;
const WORD_ROUND=10;
// Minimum local days since the previous success, indexed by steps already completed.
const STEP_GAPS=[0,1,1,2,3,7];
const READY_LIMIT=15,CHECK_SLOTS=3,BACKLOG_SLOTS=6,GRAMMAR_IN_ROUND=3;
// A grammar visit is a short set; the topic's full round continues on the next visit.
const GRAMMAR_SET=10;
const ACTIVITY_DAYS=60;
let state=structuredClone(defaultState);
let currentView='today', session=null;
const $=s=>document.querySelector(s), content=$('#content');
let account=null, ready=false, revision=0, dirty=false, saving=null, changeNumber=0, syncBlocked=false;
let offlineStart=false, draft=null, draftSaved=false, conflict=false, otherDrafts=[], sent=null, resolving=false, keepChosen=false;
// Each page owns one draft key and holds a Web Lock on it while open, so other tabs can tell
// a live tab's draft from one a closed tab left behind.
const locks=window.navigator?.locks;
const uid=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
const localDraftKey=DRAFT_PREFIX+uid();
// Without Web Locks every draft is claimable. A lock call that fails claims nothing; a later launch tries again.
function hold(name,ifAvailable=false){
  if(!locks)return Promise.resolve(true);
  return new Promise(resolve=>{
    try{locks.request(name,{ifAvailable},lock=>{resolve(Boolean(lock));return lock&&new Promise(()=>{})}).catch(()=>resolve(false))}
    catch{resolve(false)}
  });
}
const claimedKeys=new Set();
void hold(localDraftKey);
function readStored(key){
  try{const raw=localStorage.getItem(key);return raw?{key,raw,copy:JSON.parse(raw)}:null}catch{return null}
}
function readDeviceCopy(){return (readStored(DEVICE_COPY)||readStored(LEGACY_COPY))?.copy}
function cacheProgress(progress,base){
  try{localStorage.setItem(DEVICE_COPY,JSON.stringify({account,revision:base,state:progress}))}catch{/* Offline opens need a cached copy. */}
}
// Unsent work this account left on the device, this tab's own draft first. Drafts still locked by an open tab
// are skipped; the rest are claimed so that only one tab picks each of them up.
async function claimDrafts(id){
  const keys=[];
  try{
    const key=window.sessionStorage?.getItem(DRAFT_TAB);
    if(key?.startsWith(DRAFT_PREFIX))keys.push(key);
    // A closed tab loses its pointer, but its unsent work still lives on this device.
    for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith(DRAFT_PREFIX)&&!keys.includes(key))keys.push(key)}
  }catch{/* Storage is unavailable. */}
  keys.push(LEGACY_COPY);
  const matches=record=>record?.copy?.account?.id===id&&record.copy.dirty;
  const claimed=[];
  for(const key of keys){
    if(!matches(readStored(key))||!(claimedKeys.has(key)||await hold(key,true)))continue;
    claimedKeys.add(key);
    // Read again: its previous owner may have saved and removed it while the lock was pending.
    const record=readStored(key);if(matches(record))claimed.push(record);
  }
  return claimed;
}
function forgetDraft(record){
  try{if(record&&localStorage.getItem(record.key)===record.raw)localStorage.removeItem(record.key)}catch{/* Nothing to remove. */}
}
function dropDeviceCache(){
  forgetDraft(readStored(DEVICE_COPY));
  const legacy=readStored(LEGACY_COPY);
  try{
    if(legacy?.copy.dirty)localStorage.setItem(DRAFT_PREFIX+'legacy-'+legacy.copy.account.id,legacy.raw);
    forgetDraft(legacy);
  }catch{/* Don't erase legacy answers if we couldn't move them. */}
}
function keepDraft(){
  draftSaved=false;
  try{
    // Each live page writes to its own key, even if a duplicate tab inherited the same pointer.
    const raw=JSON.stringify({account,revision,dirty:true,state,sent});
    localStorage.setItem(localDraftKey,raw);
    if(draft?.key!==localDraftKey)forgetDraft(draft);
    draft={key:localDraftKey,raw};
    draftSaved=true;
    try{window.sessionStorage?.setItem(DRAFT_TAB,localDraftKey)}catch{/* Reopen by scanning drafts. */}
  }catch{/* Keep the unsaved work in this tab. */}
}
const OFFLINE='You’re offline. Progress will sync if your account hasn’t changed when you reconnect.';
const draftLocation=()=>draftSaved?'on this device.':'in this tab. Don’t close or reload it.';
const save=()=>{updateChrome();if(account){dirty=true;changeNumber++;keepDraft();if(syncBlocked&&conflict)showConflict();void flushProgress()}else{try{localStorage.setItem('wortwerk-guest-progress',JSON.stringify(state))}catch{syncNotice('This browser cannot save guest progress. Sign in to save it.')}}};
function syncNotice(message,retry=false){const box=$('#syncStatus');box.textContent=message;if(retry)addSyncButton('Retry',()=>void flushProgress())}
function addSyncButton(text,action){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;$('#syncStatus').append(b);return b}
function showConflict(prefix=''){
  conflict=true;syncBlocked=true;keepChosen=false;
  syncNotice(prefix+'Your account has newer progress. It was not overwritten. Your unsaved progress is '+draftLocation());
  addSyncButton('Download local copy',()=>{
    const blob=new Blob([JSON.stringify({userId:account.id,revision,progress:state},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download='wortwerk-local-progress.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const resolve=(label,question,apply)=>{
    const button=addSyncButton(label,async()=>{
      if(resolving||!confirm(question))return;
      const version=changeNumber;
      resolving=true;button.disabled=true;
      try{
        const data=await fetchAccountProgress();
        // Don't act on a choice made before newer answers arrived.
        if(version!==changeNumber)return showConflict('New answers were added meanwhile. Choose again. ');
        syncBlocked=false;conflict=false;offlineStart=false;sent=null;syncNotice('');
        await apply(data);
      }catch{showConflict('Could not reach your account. ')}
      finally{resolving=false;button.disabled=false}
    });
  };
  resolve('Use account progress','Use the progress saved in your account and discard the unsent progress on this device? Download the local copy first if you want to keep it.',data=>{
    // Other unsent copies from closed tabs would raise the same conflict again on the next launch.
    forgetDraft(draft);draft=null;dirty=false;draftSaved=false;dropOtherDrafts();
    clearSession();loadSavedProgress(data);go(currentView);
  });
  resolve('Keep this device’s progress','Replace the progress saved in your account with the progress on this device? The account’s newer progress will be lost.',async data=>{
    // The other copies go once this one is saved, which may only happen after a Retry or reconnect.
    // Answers logged on either copy really happened; entry IDs make merging them safe to repeat.
    if(data.progress?.answerLog)state.answerLog=mergeLogs(state.answerLog,data.progress.answerLog);
    revision=data.revision;keepChosen=true;keepDraft();
    await flushProgress();
  });
}
async function fetchAccountProgress(){
  const response=await fetch('/api/progress',{cache:'no-store'});
  if(!response.ok)throw new Error('Cannot load your saved progress.');
  const data=await response.json();
  if(data.userId!==account.id)throw new Error('The signed-in account changed. Reload this page.');
  return data;
}
function loadSavedProgress(data){
  state=data.progress?upgradeProgress(data.progress):structuredClone(defaultState);
  revision=data.revision;
  scheduleLearnedWords();cacheProgress(state,revision);updateChrome();
}
function dropOtherDrafts(){otherDrafts.forEach(forgetDraft);otherDrafts=[];keepChosen=false}
function finishDraft(){dirty=false;forgetDraft(draft);draft=null;draftSaved=false;sent=null}
function flushProgress(){
  if(saving)return saving;
  if(!account||!ready||!dirty||syncBlocked)return Promise.resolve(!dirty);
  saving=(async()=>{
    while(dirty){
      const version=changeNumber;
      const payload={userId:account.id,revision,progress:structuredClone(state)};
      sent=noteSend(sent,revision,payload.progress);keepDraft();
      try{
        const body=JSON.stringify(payload);
        const response=await fetch('/api/progress',{method:'POST',headers:{'content-type':'application/json'},body,keepalive:new TextEncoder().encode(body).length<=65536}).catch(()=>null);
        if(!response){syncNotice(OFFLINE+' Your unsaved progress is '+draftLocation(),true);return false}
        const result=await response.json();
        if(!ready)return false;
        if(!response.ok){
          if(response.status===409){
            const latest=await fetchAccountProgress().catch(()=>null);
            // An earlier send of this progress did land; carry on from its revision.
            if(latest&&landed(sent,latest)){
              revision=latest.revision;sent=null;offlineStart=false;cacheProgress(latest.progress,revision);syncNotice('');
              if(keepChosen)dropOtherDrafts();
              if(sameProgress(state,latest.progress)&&version===changeNumber)finishDraft();
              continue;
            }
            if(latest&&latest.revision!==revision){syncBlocked=true;cacheProgress(latest.progress??defaultState,latest.revision);showConflict();return false}
          }
          if(response.status===401||response.status===409)syncBlocked=true;
          throw new Error(result.error||'Could not save progress.');
        }
        revision=result.revision;offlineStart=false;sent=null;
        if(keepChosen)dropOtherDrafts();
        cacheProgress(payload.progress,revision);
        if(version===changeNumber)finishDraft();
        else keepDraft();
        syncNotice('');
      }catch(error){syncNotice((error.message||'Connection lost.')+' Your unsaved progress remains '+draftLocation(),!syncBlocked);return false}
    }
    return true;
  })().finally(()=>{saving=null});
  return saving;
}
// Reconnect uploads only against the revision the local work started from.
async function reconnect(){
  if(!account||!ready)return;
  if(dirty||!offlineStart)return void await flushProgress();
  try{
    const data=await fetchAccountProgress();
    if(dirty)return;
    offlineStart=false;syncNotice('');
    if(data.revision===revision)return;
    loadSavedProgress(data);
    if(!session)go(currentView);
  }catch{/* Still offline; the next online event retries. */}
}
function shuffle(values){
 const result=[...values];
 for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
 return result;
}
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
// Gender colour is a learning aid; the article stays visible as text.
function germanWord(de){const article=de.match(/^(der|die|das) /)?.[1];return `<span lang="de"${article?` class="g-${article}"`:''}>${esc(de)}</span>`}

const speech=window.speechSynthesis&&window.SpeechSynthesisUtterance?window.speechSynthesis:null;
let germanVoice=null;
function loadVoices(){
 if(!speech)return;
 const hadVoice=canDictate();
 const voices=speech.getVoices(),german=voices.filter(voice=>/^de([-_]|$)/i.test(voice.lang));
 // Online and "natural" voices usually sound better than the basic local ones.
 germanVoice=german.find(voice=>/de[-_]DE/i.test(voice.lang)&&/natural|online|google/i.test(voice.name))||german.find(voice=>/de[-_]DE/i.test(voice.lang))||german[0]||null;
 document.documentElement?.classList.toggle('no-speech',!germanVoice);
 if(hadVoice===canDictate()||!ready)return;
 updateSoundButton();
 if(!session&&currentView==='today')renderToday();
 if(!session&&currentView==='help')renderHelp();
}
function speak(text,rate=0.9,onstart,onerror){
 // A language hint alone can leave an English default voice reading “die” as /daɪ/.
 if(!germanVoice||!text)return;
 stopPlayback();
 const utterance=new window.SpeechSynthesisUtterance(text);
 utterance.lang=germanVoice.lang;
 utterance.voice=germanVoice;
 utterance.rate=rate;
 if(onstart)utterance.onstart=onstart;
 if(onerror)utterance.onerror=onerror;
 speech.speak(utterance);
}
// Lucide volume icons (ISC licence), drawn with currentColor like the rest of the UI.
const speakerIcon=muted=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/>${muted?'<path d="m22 9-6 6"/><path d="m16 9 6 6"/>':'<path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/>'}</svg>`;
function speakButton(text){
 if(!text||!speech)return '';
 return `<button type="button" class="speak" data-speak="${esc(text)}" aria-label="Listen: ${esc(text)}" title="Listen">${speakerIcon(false)}</button>`;
}
// English meaning of a grammar item: its German sentence, else the German quoted in the
// prompt. Single words (articles, plurals, comparatives, participles) use vocabulary meanings.
function grammarEnglish(prompt,answer){
 const texts=[grammarSpeech(prompt,answer),...[...prompt.matchAll(/“([^”]+)”/g)].map(match=>match[1])];
 for(const text of texts.filter(Boolean)){
  const english=GRAMMAR_EN[text]||WORDS.find(word=>word.de.toLowerCase()===text.toLowerCase())?.en;
  if(english)return english;
 }
 return '';
}
function translationLine(english){return english?`<span class="translation" lang="en">${esc(english)}</span>`:''}
function autoSpeak(text){if(state.sound)speak(text)}
function updateSoundButton(){
 const button=$('#soundBtn');
 button.hidden=!germanVoice;
 button.innerHTML=speakerIcon(!state.sound);
 button.setAttribute('aria-pressed',String(Boolean(state.sound)));
 button.setAttribute('aria-label',`Read German answers aloud: ${state.sound?'on':'off'}`);
 button.title=state.sound?'Auto-play pronunciation is on':'Auto-play pronunciation is off';
}

// Activity is logged per local calendar day so streaks follow the learner's clock.
function dayKey(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}
// Whole local days, for check due dates stored as numbers.
function dayNumber(date=new Date()){return Math.round(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)}
function daysAgo(count){const date=new Date();date.setHours(12,0,0,0);date.setDate(date.getDate()-count);return date}
function answersOn(date){return state.activityLog?.[dayKey(date)]||0}
// One missed day per week is forgiven: practising the day after keeps the streak.
const FORGIVEN_DAYS=7;
function canForgiveYesterday(){
 if(!answersOn(daysAgo(2)))return false;
 const last=state.streakFreezeDay?new Date(`${state.streakFreezeDay}T12:00:00`):null;
 return !last||Math.round((daysAgo(1)-last)/86400000)>=FORGIVEN_DAYS;
}
function recordActivity(){
 const log=state.activityLog??={};
 const today=dayKey();
 if(!log[today]){
  const forgiven=!answersOn(daysAgo(1))&&canForgiveYesterday();
  if(forgiven)state.streakFreezeDay=dayKey(daysAgo(1));
  state.streak=answersOn(daysAgo(1))||forgiven?(state.streak||0)+1:1;
 }
 log[today]=(log[today]||0)+1;
 for(const old of Object.keys(log).sort().slice(0,-ACTIVITY_DAYS))delete log[old];
}
// A streak stays alive until a missed day cannot be forgiven.
function currentStreak(){return answersOn(daysAgo(0))||answersOn(daysAgo(1))||canForgiveYesterday()?state.streak||0:0}

function updateChrome(){
 const rank=levelProgress(state.xp);
 const mastered=RULES.filter(rule=>ruleStatus(rule.id).passed).length;
 $('#levelNumber').textContent=rank.level;
 $('#rankName').textContent=rank.title;
 $('#rankProgress').textContent=rank.maxed?`${rank.xp.toLocaleString('en')} XP · Top level`:`${rank.earned} / ${rank.required} XP · Level ${rank.level}`;
 const ring=$('#levelRing');
 ring.style.setProperty('--rank-progress',`${rank.percent}%`);
 ring.setAttribute('aria-label',`Level ${rank.level}: ${rank.title}. ${rank.maxed?'Top level reached.':`${rank.remaining} XP to level ${rank.level+1}.`}`);
 $('#totalMastery').textContent=`${WORDS.filter(isWordLearned).length} words learned · ${mastered} grammar rules passed`;
 $('#streakCount').textContent=currentStreak();
 $('#streakUnit').textContent=currentStreak()===1?'day':'days';
 updateSoundButton();
}
function rankOverview(){
 const rank=levelProgress(state.xp);
 const next=rank.maxed?`<p>Top level reached · ${rank.xp.toLocaleString('en')} total XP</p><progress class="rank-meter" value="1" max="1" aria-label="Top level reached"></progress>`:`<p>${rank.remaining.toLocaleString('en')} XP to <strong>Level ${rank.level+1} · ${esc(rank.nextTitle)}</strong></p><progress class="rank-meter" value="${rank.earned}" max="${rank.required}" aria-label="Progress to the next level"></progress><p class="rank-caption">${rank.earned.toLocaleString('en')} / ${rank.required.toLocaleString('en')} XP toward the next level · ${rank.xp.toLocaleString('en')} total XP</p>`;
 return `<section class="rank-card" aria-label="Practice rank"><span class="eyebrow">Practice rank · Level ${rank.level}</span><h2>${esc(rank.title)} <small class="rank-meaning">${esc(rankMeaning(rank.level))}</small></h2>${next}<details class="rank-ladder"><summary>All ranks &amp; XP requirements</summary><ol>${RANK_TITLES.map((title,index)=>`<li class="${index+1===rank.level?'current':index+1<rank.level?'earned':''}" ${index+1===rank.level?'aria-current="step"':''}><span>Level ${index+1} · ${esc(title)} <small lang="en">${esc(rankMeaning(index+1))}</small></span><strong>${xpForLevel(index+1).toLocaleString('en')} XP</strong></li>`).join('')}</ol><p class="meta">How XP and levels work: see <button class="link" data-view-link="help">Help</button>.</p></details></section>`;
}
function go(view){if(!ready)return;session=null;stopPlayback();currentView=view;document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('#helpBtn')?.classList?.toggle('active',view==='help');({today:renderToday,words:renderWords,grammar:renderGrammar,progress:renderProgress,help:renderHelp}[view]||renderToday)();window.scrollTo?.(0,0)}
const plural=(count,one,many=one+'s')=>`${count} ${count===1?one:many}`;
// Every graded answer joins the answer log (answer-log.ts); nothing is logged retroactively.
function logAnswer(kind,item,ok,detail=0){state.answerLog=appendLog(state.answerLog,logEntry(Date.now(),kind,item,ok,detail))}
// The latest logged vocabulary answer per word.
function lastWordAnswers(){const last=new Map();for(const entry of state.answerLog||[])if(entry[2]==='w'||entry[2]==='c')last.set(entry[3],entry);return last}
function wasPractised(word){return wordCorrect(word)>0||Object.hasOwn(state.wordMastery,word.id)}
// Started but not learned or set aside: the words today's practice is working on.
function activeWords(){return WORDS.filter(word=>wasPractised(word)&&!isWordLearned(word)&&!isWordKnown(word))}
function dueChecks(){return WORDS.filter(isCheckDue).sort((a,b)=>state.wordCards[a.id][0]-state.wordCards[b.id][0]||a.id-b.id)}
// The log stores minutes. Compare local calendar days so a change of clocks doesn't delay a step.
function answerDay(entry){return dayNumber(new Date(entry[1]*60000))}
function readyToLearn(word,last,today){
 const entry=last.get(word.id);
 return !entry||!entry[4]||answerDay(entry)+STEP_GAPS[wordCorrect(word)]<=today;
}
function planRound(){
 const today=dayNumber(),due=dueChecks(),last=lastWordAnswers();
 const seen=word=>last.get(word.id)?.[1]??0,missed=word=>last.get(word.id)?.[4]===0;
 const ready=activeWords().filter(word=>readyToLearn(word,last,today))
  .sort((a,b)=>Number(missed(b))-Number(missed(a))||seen(a)-seen(b)||a.id-b.id);
 // Even with a backlog, leave room for a first new word today. Resting words don't block intake.
 const pause=ready.length>=READY_LIMIT&&[...last.values()].some(e=>e[2]==='w'&&e[5]===0&&answerDay(e)===today);
 const fresh=pause?[]:shuffle(pendingWords(WORDS).filter(word=>!wasPractised(word))).sort((a,b)=>a.level.localeCompare(b.level));
 const reserve=Math.min(fresh.length,ready.length>BACKLOG_SLOTS||due.length>CHECK_SLOTS?1:2);
 const slots=due.length>BACKLOG_SLOTS?BACKLOG_SLOTS:CHECK_SLOTS;
 const checks=due.slice(0,Math.max(slots,WORD_ROUND-ready.length-reserve));
 const practise=ready.slice(0,WORD_ROUND-checks.length-reserve);
 return {checks,practise,fresh:fresh.slice(0,WORD_ROUND-checks.length-practise.length),grammar:grammarPart()};
}
function guidedWords(plan=planRound()){
 const words=[...plan.practise];
 words.splice(Math.floor(words.length/2),0,...plan.fresh);
 plan.checks.forEach((word,i)=>words.splice(2*i,0,word));
 return words;
}
function roundItems(plan){return [...guidedWords(plan),...(plan.grammar?.items||[])]}
function grammarReviewDay(rule){
 const entry=state.grammarReviews?.[rule.id];
 return entry&&entry[1]!==REVIEWS_COMPLETE?entry[0]:Infinity;
}
// Grammar in today's round: a due review of a passed topic first. Otherwise the next exercises of the
// topic in progress, which count toward its assessment exactly as in topic practice.
function grammarPart(){
 const today=dayNumber();
 const due=RULES.filter(rule=>ruleStatus(rule.id).passed&&grammarReviewDay(rule)<=today).sort((a,b)=>grammarReviewDay(a)-grammarReviewDay(b));
 if(due.length)return {rule:due[0],review:true,items:reviewItems(due[0])};
 const rule=currentRule();
 return rule?{rule,review:false,items:Array.from({length:GRAMMAR_IN_ROUND},()=>({rule,assess:true}))}:null;
}
// Prefer questions absent from the recent answer log, including the extra bank.
function reviewItems(rule){
 const seen=new Set((state.answerLog||[]).filter(e=>e[3]===rule.id&&(e[2]==='g'||e[2]==='r')).map(e=>grammarQuestion(rule.id,e[5])));
 return shuffle([...rule.qs,...(rule.extra||[])]).sort((a,b)=>Number(seen.has(a))-Number(seen.has(b))).slice(0,REVIEW_SET).map(q=>({rule,q,review:true}));
}
// The unpassed topic answered most recently, else the next unpassed one in order.
function currentRule(){
 const recent=[...(state.answerLog||[])].reverse().find(entry=>entry[2]==='g'&&RULES.some(rule=>rule.id===entry[3])&&!ruleStatus(entry[3]).passed);
 return RULES.find(rule=>rule.id===recent?.[3])||RULES.find(rule=>ruleStatus(rule.id).attempts&&!ruleStatus(rule.id).passed)||RULES.find(rule=>!ruleStatus(rule.id).passed)||null;
}
function startGuidedRound(plan=planRound()){
 const items=roundItems(plan);
 if(!items.length)return go('today');
 beginSession({type:'guided',guided:true,pool:WORDS,items,index:0,roundCorrect:0,roundAnswered:0,answered:0,skipped:0,missed:[],missedItems:[],reviewAnswers:{}});
}
function beginSession(next){session=next;stopPlayback();renderCurrent()}
function renderCurrent(){({words:renderWordQuestion,order:renderOrderQuestion,match:renderMatchBoard,unit:renderUnitQuestion,dictation:renderDictation,extra:renderExtra,recall:renderRecall,guided:renderGuidedItem}[session.type]||renderRuleQuestion)()}
function renderGuidedItem(){if(session.index>=session.items.length)return finishSession();return session.items[session.index].rule?renderRuleQuestion():renderWordQuestion()}
// Rounds are what a question belongs to; the word or grammar item decides how it is graded.
function itemKind(){return session.type==='guided'?(session.current?.word?'words':'grammar'):session.type}
function exitSession(){go(session.guided||['unit','dictation','extra','recall'].includes(session.type)?'today':session.graduated?'progress':['words','match'].includes(session.type)?'words':'grammar')}

// The current round is kept on this device under the account it belongs to, so a reload, an offline
// restart or Exit can resume it. Answers are saved as they are given; a resumed round starts after the
// last answered question, so nothing is counted twice. Finishing a round forgets it.
const SESSION_DAYS=3;
const sessionKey=()=>roundKey(account?.id||'guest');
const WORD_BY_ID=new Map(WORDS.map(word=>[word.id,word]));
function remaining(round,index=round.index){
 return Math.min(round.items.length-index,round.limit?round.limit-round.answered:Infinity);
}
function persistSession(index=session?.index){
 if(!session||session.type==='match')return;
 if(remaining(session,index)<=0||(session.type==='grammar'&&session.justPassed))return clearSession();
 const pack=(key,value)=>value===WORDS?'$all':value&&typeof value==='object'&&!Array.isArray(value)?WORD_BY_ID.get(value.id)===value?{$w:value.id}:RULES.includes(value)?{$r:value.id}:UNITS.includes(value)?{$u:value.id}:value:value;
 try{localStorage.setItem(sessionKey(),JSON.stringify({...session,index,current:undefined,locked:undefined,prompt:undefined,justPassed:undefined,savedAt:Date.now()},pack))}catch{/* Resuming is a convenience. */}
}
function clearSession(){try{localStorage.removeItem(sessionKey())}catch{/* Nothing saved. */}}
function savedSession(){
 try{
  const raw=localStorage.getItem(sessionKey());if(!raw)return null;
  const unpack=(key,value)=>value==='$all'?WORDS:value&&typeof value==='object'&&!Array.isArray(value)?'$w' in value?WORD_BY_ID.get(value.$w)??null:'$r' in value?RULES.find(rule=>rule.id===value.$r)??null:'$u' in value?UNITS.find(unit=>unit.id===value.$u)??null:value:value;
  const saved=JSON.parse(raw,unpack);
  const intact=item=>item&&(!item.rule||item.rule.id)&&(!('word' in item)||item.word);
  if(!saved||!Array.isArray(saved.items)||!saved.items.every(intact)||!Number.isInteger(saved.index)||saved.index<0||!(remaining(saved)>0)||!Number.isFinite(saved.savedAt)||Date.now()-saved.savedAt>SESSION_DAYS*86400000)return null;
  if(saved.type==='grammar'&&!saved.rule||saved.type==='unit'&&!saved.unit)return null;
  if(saved.type==='extra'){
   const lesson=LESSONS[saved.lesson];
   if(!Object.hasOwn(LESSONS,saved.lesson))return null;
   const bank=lesson.text?'reading':saved.lesson;
   if(saved.filters&&saved.filters.bank!==bank)return null;
   const pool=saved.filters&&!lesson.text?BANKS[bank]:lesson.items;
   // Old fixed rounds used positions. New rounds keep their exact IDs across bank edits.
   for(const ref of [...saved.items,...saved.missedItems]){
    ref.id??=lesson.items[ref.i]?.id;
    if(!pool.some(item=>item.id===ref.id))return null;
   }
  }
  if(saved.type==='recall'&&(!Object.hasOwn(RECALL_TITLES,saved.mode)||![...saved.items,...saved.missedItems].every(item=>typeof item.id==='string'&&recallLabel(item.id))))return null;
  if(saved.type==='dictation'&&!canDictate())return null;
  if(saved.items.some(item=>item.review&&!ruleStatus(item.rule.id).passed))return null;
  // Account progress can move on while this device has a paused round.
  if(saved.type==='guided'&&!saved.retry){
   const last=lastWordAnswers(),today=dayNumber();
   saved.items=saved.items.filter((item,i)=>{
    if(i<saved.index)return true;
    if(item.rule)return !item.review||grammarReviewDay(item.rule)<=today;
    return !isWordKnown(item)&&(isWordLearned(item)?isCheckDue(item):readyToLearn(item,last,today));
   });
   if(!remaining(saved)){clearSession();return null}
  }
  return saved;
 }catch{return null}
}
function sessionTitle(saved){return saved.retry?'Mistake retry':saved.filters?.challenge?'Listening challenge':saved.type==='guided'?'Today’s practice':saved.type==='grammar'?saved.rule.title:saved.type==='unit'?saved.unit.title:saved.type==='dictation'?'Listening':saved.type==='recall'?RECALL_TITLES[saved.mode]:saved.type==='extra'?LESSONS[saved.lesson].title:saved.type==='order'?'Word order':'Vocabulary round'}
function resumeSession(){
 const saved=savedSession();if(!saved)return renderToday();
 // A topic resumes at its saved deck position, which other devices may have moved on.
 if(saved.type==='grammar'&&!saved.retry){const progress=ruleStatus(saved.rule.id);saved.cycle=Math.floor(progress.attempts/progress.size);saved.items=exerciseDeck(saved.rule,saved.cycle);saved.index=progress.next}
 beginSession(saved);
}
// Whole days since the last practice before today, or 0 when there is none.
function daysAway(){
 const last=Object.keys(state.activityLog||{}).filter(day=>day<dayKey()&&state.activityLog[day]).sort().pop();
 return last?Math.round((daysAgo(0)-new Date(`${last}T12:00:00`))/86400000):0;
}
function planParts(plan){
 const familiar=plan.checks.length+plan.practise.length,grammar=plan.grammar;
 return [plan.fresh.length&&plural(plan.fresh.length,`new ${plan.fresh.every(word=>word.level==='A1')?'A1 ':''}word`),familiar&&plural(familiar,'familiar word'),grammar&&`${plural(grammar.items.length,'grammar exercise')} · ${grammar.rule.title}`].filter(Boolean);
}
function overdue(word){const days=dayNumber()-state.wordCards[word.id][0];return days>1?`${days} days overdue`:days===1?'due yesterday':'due today'}
function dueList(){
 const due=dueChecks();
 if(!due.length)return '';
 const row=word=>`<li>${esc(word.en)} <span>${overdue(word)}</span></li>`;
 return `<details class="rule-theory due-list"><summary>${plural(due.length,'word')} ready for practice</summary><ul class="due-words">${due.slice(0,30).map(row).join('')}${due.length>30?`<li class="due-later">and ${due.length-30} more</li>`:''}</ul></details>`;
}
function practiceRecord(key){const [correct,answered,rounds]=state.practice?.[key]||[0,0,0];return rounds?`${plural(rounds,'round')} · ${correct} of ${answered} right`:'Not tried yet'}
function bestScore(best,total){
 return best===total?`<strong class="lesson-complete">✓ Completed · ${total}/${total}</strong>`:best!=null?` · Best ${esc(best)}/${total}`:` · ${plural(total,'question')}`;
}
function unitCompleted(unit){
 const key='unit:'+unit.id;
 return state.lessonBest?.[key]===UNIT_SIZES.get(key);
}
function unitCard(unit){
 const key='unit:'+unit.id,best=state.lessonBest?.[key];
 const score=unitCompleted(unit)?'<strong class="lesson-complete">✓ Completed</strong>':best!=null?bestScore(best,UNIT_SIZES.get(key)):state.practice?.[key]?.[2]?' · Practised':' · Not tried yet';
 return `<button class="lesson-card" data-unit="${unit.id}"><span class="lesson-icon topic-icon">${topicIcon(unit.icon)}</span><span><h3>${esc(unit.title)}</h3><p>${esc(unit.can)}${score}</p></span><span class="score" aria-hidden="true">→</span></button>`;
}
function canDictate(){return Boolean(germanVoice)}
function bindPracticePicker(){
 const bank=$('#practiceBank'),level=$('#practiceLevel'),topic=$('#practiceTopic'),start=$('#practiceStart');
 bank.value='cafe';
 const update=()=>{
  const pool=practicePool(bank.value,level.value,topic.value);
  const reading=bank.value==='reading';
  start.disabled=!pool.length;
  start.textContent=reading?'Start reading':`Start · ${plural(Math.min(6,pool.length),'question')}`;
  $('#practiceHint').textContent=reading?'One text with three questions. We’ll look for words you know.':'Recent mistakes return alongside fresh questions.';
 };
 bank.onchange=level.onchange=()=>{
  const topics=[...new Set(practicePool(bank.value,level.value).map(item=>item.topic))];
  const chosen=topic.value;
  topic.innerHTML='<option value="">All topics</option>'+topics.map(t=>`<option>${esc(t)}</option>`).join('');
  if(topics.includes(chosen))topic.value=chosen;
  update();
 };
 topic.onchange=update;
 $('#practicePicker').onsubmit=event=>{event.preventDefault();startPractice({bank:bank.value,level:level.value,topic:topic.value})};
 bank.onchange();
}
// Today leads with one planned round; everything else is labelled optional. Lifetime totals live on Progress.
function renderToday(){
 const completed=UNITS.filter(unitCompleted),unfinished=UNITS.filter(unit=>!unitCompleted(unit));
 const plan=planRound(),items=roundItems(plan),saved=savedSession(),answeredToday=answersOn(daysAgo(0)),streak=currentStreak(),away=answeredToday?0:daysAway();
 const rule=currentRule(),progress=rule&&ruleStatus(rule.id),minutes=Math.max(2,Math.round(items.length/3));
 const title=items.length?`${plural(items.length,'item')}, about ${minutes} minutes.`:'You’re caught up for now.';
 const resume=saved?`<button class="primary" id="resumeRound">Resume ${esc(sessionTitle(saved))} · ${remaining(saved)} left</button>`:'';
 const grammarAction=rule?`<button class="secondary" data-rule="${rule.id}">${progress.attempts?'Continue':'Start'} ${esc(rule.title)} · ${progress.answered}/${progress.size}</button>`:'';
 const optional=(icon,start,heading,text)=>`<button class="lesson-card" data-start="${start}"><span class="lesson-icon">${icon}</span><span><h3>${heading}</h3><p>${text}</p></span><span class="score" aria-hidden="true">→</span></button>`;
 const challenges=challengeCards(optional);
 const challenge=saved?null:challenges.shift();
 const start=items.length?`<button class="${saved?'secondary':'primary'}" id="guidedStart">Start today’s practice <span aria-hidden="true">→</span></button>`:'';
 const cards=Object.entries(LESSONS).map(([id,lesson])=>{
  const total=lesson.items.length,best=state.lessonBest?.[id];
  const score=bestScore(best,total);
  return optional('<span class="topic-icon">'+topicIcon(lesson.icon)+'</span>',id,lesson.title,lesson.description+(id==='cafe'?' · AI voice':'')+score);
 }).join('');
 const listen=canDictate()?optional('♪','dictation','Listening','Hear familiar words and short sentences, then type them · 8 items'):`<div class="lesson-card disabled" aria-disabled="true"><span class="lesson-icon">♪</span><span><h3>Listening</h3><p>Needs a German voice on this device. Check your system’s speech settings.</p></span></div>`;
 content.innerHTML=`<section class="page"><span class="eyebrow">Your German workshop</span><h1>${away>=2?'Willkommen zurück.':'Guten Tag.'}</h1><p class="intro">${away>=2?`Your last practice was ${away} days ago.`:answeredToday?`${plural(answeredToday,'answer')} today. ${streak?`${streak}-day streak.`:''}`:'One short round keeps words and grammar moving.'}</p>
 <section class="guided-practice" aria-labelledby="guidedTitle"><div><span class="eyebrow">Today’s practice</span><h2 id="guidedTitle">${saved?'Pick up where you left off.':title}</h2>${saved?'':items.length?`<ul class="plan-chips">${planParts(plan).map(part=>`<li>${esc(part)}</li>`).join('')}</ul>`:'<p>Choose more practice below or come back tomorrow.</p>'}</div>${resume||start}</section>
 ${challenge?`<div class="section-head"><h2>Personal challenge</h2></div>${challenge}`:''}
 <details class="more-practice"><summary><strong>More practice</strong><span>Units, listening, vocabulary and grammar</span></summary>
 ${saved?`<p class="meta">Starting another round replaces the saved round. Your answers are kept.</p>${start}`:''}
 ${challenges.length?`<div class="section-head"><h2>${challenge?'More challenges':'Personal challenges'}</h2></div><div class="lesson-grid">${challenges.join('')}</div>`:''}
 <div class="section-head"><h2>Use your German</h2></div>
 ${unfinished.length?`<div class="lesson-grid">${unfinished.map(unitCard).join('')}</div>`:''}
 ${completed.length?`<details class="completed-units"><summary class="lesson-card"><span class="lesson-icon" aria-hidden="true">✓</span><strong><span>Show</span><span>Hide</span> completed (${completed.length})</strong><span class="score" aria-hidden="true">⌄</span></summary><div class="lesson-grid">${completed.map(unitCard).join('')}</div></details>`:''}
 ${recallMenu(optional)}
 <div class="section-head"><h2>Short practice</h2></div>
 <form id="practicePicker" class="summary-card">
 <label>Activity<select id="practiceBank"><option value="cafe">Listen and understand · AI voice</option><option value="sentences">Sentence workshop</option><option value="reading">Short reading</option></select></label>
 <label>Level<select id="practiceLevel"><option value="">Adaptive</option><option>A1</option><option>A2</option></select></label>
 <label>Topic<select id="practiceTopic"></select></label>
 <button class="primary" id="practiceStart">Start</button><p class="meta" role="status" id="practiceHint"></p></form>
 <details class="fixed-lessons"><summary>Choose a specific lesson or reading</summary><div class="lesson-grid">${cards}</div></details>
 <div class="section-head"><h2>Words and grammar</h2></div><div class="lesson-grid">${listen}${optional('Aa','words','Mixed vocabulary',`Any words not yet learned · ${WORD_ROUND} words · counts toward learning`)}${optional('⇄','match','Match pairs','Pair words you’ve met with their meanings')}${optional('¶','order','Word order','Build sentences from topics you know')}</div>
 ${grammarAction?`<div class="today-actions">${grammarAction}</div>`:''}
 </details></section>`;
 document.querySelectorAll('[data-start]').forEach(button=>{
  const key=button.dataset.start;
  if(LESSONS[key])button.onclick=()=>startExtra(key);
  else if(Object.hasOwn(RECALL_TITLES,key))button.onclick=()=>startRecall(key);
 });

 bindPracticePicker();
 if(items.length)$('#guidedStart').onclick=()=>startGuidedRound(plan);
 if(saved)$('#resumeRound').onclick=resumeSession;
 bindLessonButtons();
}
function renderHelp(){
 const levelRows=[2,5,10,15,20,25,MAX_LEVEL].map(level=>`<tr><th scope="row">Level ${level} · ${esc(rankTitle(level))}</th><td>${xpForLevel(level).toLocaleString('en')} XP</td></tr>`).join('');
 const card=(title,body)=>`<section class="help-card"><h2>${title}</h2>${body}</section>`;
 const typed=grammarInput()==='type';
 content.innerHTML=`<section class="page"><span class="eyebrow">Help &amp; settings</span><h1>How Wortwerk works.</h1>
<section class="settings" aria-labelledby="settingsTitle"><h2 id="settingsTitle">Settings</h2><div class="setting-row"><span><strong>Read German aloud after each answer</strong><small>${germanVoice?'Uses the German voice on this device.':'A German voice is needed. Check your device’s speech settings.'}</small></span><button class="filter${state.sound?' active':''}" id="soundSetting" aria-pressed="${Boolean(state.sound)}"${germanVoice?'':' disabled'}>${state.sound?'On':'Off'}</button></div><div class="setting-row"><span><strong>Grammar answers</strong><small>You can also switch during practice.</small></span><span class="input-toggle" role="group" aria-label="Default grammar answer mode"><button class="filter${typed?'':' active'}" data-default-input="choice" aria-pressed="${!typed}">Choose</button><button class="filter${typed?' active':''}" data-default-input="type" aria-pressed="${typed}">Type</button></span></div><p class="meta">${account?'Progress is saved to your account. <a href="/sign-in">Sign-in methods</a> · <a href="/sign-in?delete">Delete account</a>.<br>':'Progress is saved on this device. <a href="/sign-in">Sign in</a> to use it on other devices.'} The colour theme button is in the top bar.</p>
<nav class="legal-links" aria-label="Wortwerk policies"><a href="/privacy">Privacy policy</a><a href="/terms">Terms of service</a></nav></section>
<div class="help-grid">
${card('Today’s practice',`<p>Each round mixes up to ${WORD_ROUND} new and familiar words, then finishes with ${GRAMMAR_IN_ROUND} grammar questions when available. Words you miss come back sooner. Check Progress for review dates.</p><p>You can resume one unfinished round on this device for three days. Match pairs always starts fresh and leaves your saved round in place.</p>`)}
${card('Vocabulary',`<p>Learn a word in six steps. Choose its meaning, choose the German word, build it, type it twice, then choose its article or build it again. For illustrated nouns, choose the word from one picture and type it from another. After a correct answer, Today’s practice waits at least until tomorrow to ask about that word again.</p><p>Learned words come back for typing practice. Once you can reliably recall a word over long gaps, it leaves Today’s practice. You can still practise it in Progress.</p><p><strong>Mixed vocabulary</strong> and topic rounds let you practise ahead and count toward learning. <strong>Match pairs</strong> is extra practice and doesn’t. “I know this” sets a word aside without XP. Bring it back from Progress.</p>`)}
${card('Grammar',`<p>Each topic has a round of 20–80 exercises, practised in sets of 10; your place is saved between sets. Pass by reaching the topic’s required number of correct answers across a full round. <strong>A passed topic stays passed.</strong></p><p>You’ll revisit passed topics three questions at a time. These answers leave your topic score intact. After successful long-term checks, automatic reviews stop. You can still practise any topic in Grammar.</p><p>A wrong <strong>typed</strong> answer gets one more try with a hint before the answer is shown. Only the first try counts toward the topic score and XP.</p>`)}
${card('Listening, sentences &amp; reading',`<p><strong>Listen and understand</strong> uses AI-generated German recordings and falls back to your device’s German voice when available. Replay at either speed or switch to reading. <strong>Sentence workshop</strong> asks you to fill gaps, repair a word and rewrite sentences. In <strong>Short readings</strong>, look for the evidence in the passage, then check the highlighted phrase and its meaning. Choose a level and topic in <strong>More practice → Short practice</strong> or let Adaptive introduce A2 questions as your accuracy improves. Progress shows first attempts by exercise type. These rounds earn XP and leave word steps, checks and topic scores unchanged.</p>`)}
${card('Recognise and recall',`<p>Practise eight different nouns per picture round. Choose a word or article, build a noun or type it. Switch to an English prompt at any time. In Guess the word, read three German clues and type the noun. In compounds, choose the spelling first, then the article. Sound contrasts use AI-generated German recordings. Switching to meanings counts as text practice.</p><p><strong>Personal challenges</strong> use your last 14 days of answers. Today shows one suggestion. Find the others in More practice. Challenges unlock when you have five missed words, three missed grammar questions or ten different singular nouns. Recall ten articles picks from all those nouns, including ones you got right. A wrong article reveals a gender tip when one applies.</p><p>Answer a listening question by ear to unlock a six-question listening challenge. These rounds earn XP without changing word steps or grammar scores.</p>`)}
${card('Units &amp; listening',`<p><strong>Units</strong> put words and grammar to use in everyday situations: recall a few words, fill gaps in context, write short sentences from English, then answer in a short scripted conversation. Other correct ways of saying something are accepted, and you see the model answer afterwards.</p><p><strong>Listening</strong> reads familiar words and short sentences aloud for you to type. It needs a German voice on your device. Nothing is shown before you answer.</p><p>Each answer earns XP when correct. Each unit shows your best score. Get every answer right in one full round to earn a permanent ✓ Completed badge. Choose Show completed to replay it. They never change word steps, checks or topic scores.</p>`)}
${card('Mistakes &amp; retries',`<p>After a wrong answer, the feedback says what went wrong: a wrong article, ending, umlaut, or another word. Open <strong>Round details</strong> to review mistakes, or practise them again. Vocabulary retries count toward learning the word; grammar retries are extra practice and leave your topic score and place unchanged.</p>`)}
${card('Typing',`<p>Capitals and final punctuation don’t matter, and ß can be typed as ss. ä, ö and ü can be typed as ae, oe and ue. In vocabulary a plain a, o or u is also forgiven; in grammar, units and listening it isn’t, because Apfel and Äpfel are different forms.</p><p>In vocabulary the article is optional, but if you type one it must be right. One slipped letter in a word of five or more letters still counts, unless it is in the last two letters, spells another word or comes with a wrong article. Where two German words share a meaning, such as <span lang="de">die Fahrkarte</span> and <span lang="de">das Ticket</span>, either is accepted and the card shows which one it practises.</p>`)}
${card('Progress &amp; your answer log',`<p>Progress counts words in progress, retained words and how often you get delayed checks right first time, and lists what needs attention. Weekly figures come from your answer log, which records each answer from when this version started. Nothing is filled in for earlier answers. The log keeps ${LOG_DAYS} days and travels with your progress: guest answers stay on this device, account answers stay with that account.</p>`)}
${card('Conversation practice',`<p>When a vocabulary round or unit fits an everyday situation, the round summary suggests a short role-play with a goal. <strong>Copy practice prompt</strong> gives you instructions to paste into a text or voice chat with an AI assistant. Wortwerk doesn’t see the chat, so it earns no XP and leaves your scores unchanged.</p>`)}
${card('XP',`<table class="help-table"><tbody><tr><th scope="row">Choosing an option or building from letters</th><td>${XP_REWARDS.choice} XP</td></tr><tr><th scope="row">Typing the answer</th><td>${XP_REWARDS.typed} XP</td></tr><tr><th scope="row">Typing it with one slipped letter</th><td>${XP_REWARDS.choice} XP</td></tr><tr><th scope="row">Learning a word</th><td>+${XP_REWARDS.wordLearned} XP</td></tr><tr><th scope="row">Passing a grammar topic</th><td>+${XP_REWARDS.rulePassed} XP</td></tr><tr><th scope="row">Wrong answers, second tries and “I know this”</th><td>0 XP</td></tr></tbody></table>`)}
${card('Levels &amp; ranks',`<p>Level 2 takes 30 XP. Each further level takes 40% more XP than the previous step. Ranks climb through nine materials, from Holz (wood) to Diamant (diamond), three steps each.</p><table class="help-table"><tbody>${levelRows}</tbody></table><p>Level ${MAX_LEVEL} is the top level. XP keeps counting after that. Ranks measure practice, not your German level.</p>`)}
${card('Keyboard &amp; sound',`<p><kbd>1</kbd>–<kbd>9</kbd> choose an answer · <kbd>Enter</kbd> continues. When building words, type letters and use <kbd>Backspace</kbd> to undo.</p><p>The speaker next to German text reads it aloud. During practice, the speaker beside the round meter turns automatic read-aloud on or off.</p>`)}
${card('Streaks &amp; saving',`<p>Your streak counts consecutive days with at least one answer, by your device’s calendar. One missed day a week is forgiven if you practise the next day.</p><p>If your account has newer progress, your unsent copy stays on this device instead of overwriting it.</p>`)}
</div></section>`;
 if(germanVoice)$('#soundSetting').onclick=()=>{toggleSound();renderHelp()};
 document.querySelectorAll('[data-default-input]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('wortwerk-grammar-input',b.dataset.defaultInput)}catch{/* Applies to this visit only. */}renderHelp()});
}
function toggleSound(){state.sound=!state.sound;save();if(state.sound)speak('Ton an')}
function ruleStatus(id){return grammarStatus(state.grammarProgress?.[id],id)}
// Plain counts, no percentages: correct answers, answers given, and the round size.
function ruleCounts({correct,answered,size}){return `${correct} correct · ${answered} answered · ${size} in a round`}
function ruleCompletion(progress){
 const {answered,size,target,passed}=progress;
 return `${passed?'Passed':`Pass with ${target} correct in a full round`}${answered>=size?` · counts your latest ${size} answers`:''}`;
}
function ruleScore(progress){
 return `${progress.answered?ruleCounts(progress):'No answers yet'}<span class="grammar-detail">${ruleCompletion(progress)}</span>`;
}
function grammarBar({correct,answered,size,target,passed}){
 const incorrect=answered-correct,unanswered=size-answered;
 return `<div class="grammar-meter" role="img" aria-label="Topic score: ${correct} correct, ${incorrect} incorrect, ${unanswered} not answered. Pass requires ${target} correct and a full ${size}-answer window.${passed?' Already passed.':''}"><div class="grammar-track" aria-hidden="true"><span class="grammar-correct" style="width:${correct/size*100}%"></span><span class="grammar-incorrect" style="width:${incorrect/size*100}%"></span><span class="grammar-unanswered" style="width:${unanswered/size*100}%"></span><span class="grammar-pass" style="left:${target/size*100}%">Pass</span></div></div>`;
}
function grammarReviews(){
 const rules=RULES.filter(rule=>state.grammarReviews?.[rule.id]).sort((a,b)=>grammarReviewDay(a)-grammarReviewDay(b));
 if(!rules.length)return '';
 const today=dayNumber();
 return `<details class="rule-theory word-record"><summary>Grammar reviews</summary><ul class="due-words">${rules.map(rule=>{
  const entry=state.grammarReviews[rule.id],days=entry[0]-today,{correct,answered}=reviewStrength(entry);
  const when=entry[1]===REVIEWS_COMPLETE?'Reviews complete':days>1?`In ${days} days`:days===1?'Tomorrow':'Ready now';
  return `<li>${esc(rule.title)} <span>${answered?`${correct} of ${answered} right · `:''}${when}</span></li>`;
 }).join('')}</ul></details>`;
}
function topicMeter(id){return `<span class="meter-label">Topic score</span>${grammarBar(ruleStatus(id))}`}
function renderWords(level='all'){const list=level==='all'?WORDS:WORDS.filter(w=>w.level===level);content.innerHTML=`<section class="page"><span class="eyebrow">Vocabulary</span><h1>Words in motion.</h1><p class="intro">A word is learned after ${WORD_TARGET} correct answers, then Today’s practice brings it back for spaced checks. Topic rounds practise any unlearned words in a topic. Already know one? Choose “I know this”.</p><div class="filters">${['all','A1','A2'].map(x=>`<button class="filter ${x===level?'active':''}" data-level="${x}">${x==='all'?'All levels':x}</button>`).join('')}</div><div class="section-head word-section"><div><h2>${list.length-pendingWords(list).length}/${list.length} words complete</h2><p>Learned through practice or marked known · Colours show gender: <span class="g-der">der</span> · <span class="g-die">die</span> · <span class="g-das">das</span></p></div><div class="head-actions"><button class="secondary" data-start="match">Match pairs</button><button class="primary" data-start="words" data-word-level="${level}">Start mixed practice</button></div></div><div class="lesson-grid">${Object.entries(groupBy(list,'topic')).map(([topic,arr])=>{const done=arr.length-pendingWords(arr).length,steps=arr.reduce((sum,word)=>sum+(isWordKnown(word)?WORD_TARGET:wordCorrect(word)),0);return `<button class="lesson-card" data-topic="${topic}"><span class="lesson-icon topic-icon">${topicIcon(topic)}</span><span><h3>${topic}</h3><p>${done}/${arr.length} complete · ${[...new Set(arr.map(x=>x.level))].join(' / ')}</p><span class="bar topic-bar" aria-hidden="true"><span style="width:${steps/(arr.length*WORD_TARGET)*100}%"></span></span></span><span class="score">→</span></button>`}).join('')}</div></section>`;document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>renderWords(b.dataset.level));bindLessonButtons();document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>startWords(list.filter(w=>w.topic===b.dataset.topic)))}
function groupBy(a,k){return a.reduce((o,x)=>((o[x[k]]??=[]).push(x),o),{})}
function renderGrammar(level='A1'){
 const list=RULES.filter(r=>r.level===level).sort((a,b)=>Number(ruleStatus(a.id).passed)-Number(ruleStatus(b.id).passed));
 content.innerHTML=`<section class="page"><span class="eyebrow">Grammar gym</span><h1>Repeat until it sticks.</h1><p class="intro">Choose a topic and practise at your own pace. Your place is saved after every answer. Passed topics stay passed and come back in Today’s practice for short reviews.</p><p class="side-practice">Build whole sentences from topics you know: <button class="link" data-start="order">Practise word order</button></p><div class="filters">${['A1','A2'].map(x=>`<button class="filter ${x===level?'active':''}" data-level="${x}">${x}</button>`).join('')}</div><div class="rule-list">${list.map(r=>{
  const progress=ruleStatus(r.id);
  return `<article class="rule${progress.passed?' passed':''}"><div><span class="eyebrow">${r.level} · ${progress.passed?'<span class="passed-badge">✓ Passed</span>':progress.attempts?'In progress':'Not started'}</span><h2 class="rule-title">${r.title}</h2><div class="meta">${r.desc}</div><span class="meter-label">Topic score</span>${grammarBar(progress)}</div><button class="rule-start" data-rule="${r.id}" aria-label="${progress.passed?'Practise':progress.attempts?'Continue':'Start'} ${esc(r.title)}"></button>${ruleTheory(r)}</article>`;
 }).join('')}</div></section>`;
 document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>renderGrammar(b.dataset.level));bindLessonButtons();
}
function wordStatus(w){return isWordKnown(w)?'Marked known':isGraduated(state.wordCards?.[w.id])?'Learned · optional practice only':isWordLearned(w)?`${isRetained(state.wordCards?.[w.id])?'Retained':'Learned'} · ${checkWhen(w)}`:`Step ${wordCorrect(w)+1} of ${WORD_TARGET} next`}
function wordProgress(){return `<details class="rule-theory word-record"><summary>Your word progress</summary><div class="theory-table" role="region" aria-label="Word learning progress" tabindex="0"><table><thead><tr><th scope="col">German</th><th scope="col">English</th><th scope="col">Correct answers</th></tr></thead><tbody>${WORDS.filter(w=>wordCorrect(w)>0).map(w=>`<tr><th scope="row">${germanWord(w.de)}</th><td>${esc(w.en)}</td><td>${wordCorrect(w)}/${WORD_TARGET} · ${wordStatus(w)}</td></tr>`).join('')||'<tr><td colspan="3">No word progress yet. Answer a word correctly to add it here.</td></tr>'}</tbody></table></div></details>`}
function activityChart(){
 const days=[6,5,4,3,2,1,0].map(daysAgo).map(date=>({date,count:answersOn(date)}));
 const max=Math.max(...days.map(day=>day.count),1),week=days.reduce((sum,day)=>sum+day.count,0);
 return `<div class="chart"><h3>Last 7 days</h3><p class="meta">${week} answer${week===1?'':'s'} this week · ${currentStreak()}-day streak</p><div class="bars" role="list">${days.map(({date,count},i)=>{const label=date.toLocaleDateString('en',{weekday:'long',month:'short',day:'numeric'});return `<span class="daybar${i===6?' today':''}${count?'':' empty'}" role="listitem" style="height:${Math.max(5,count/max*100)}%" title="${label}: ${count} answers" aria-label="${label}: ${count} answers">${count?`<b>${count}</b>`:''}<small>${i===6?'Today':date.toLocaleDateString('en',{weekday:'short'})}</small></span>`}).join('')}</div></div>`;
}
// Delayed recall: spaced checks answered at least this many days after the word was last reviewed.
const DELAYED_DAYS=7,WEAK_DAYS=14;
const daysBack=count=>{const date=daysAgo(count);date.setHours(0,0,0,0);return date.getTime()};
// Words missed in the last two weeks that aren't set aside, most missed first.
function weakWords(){
 const misses=new Map();
 for(const entry of entriesBetween(state.answerLog,daysBack(WEAK_DAYS),Date.now()+60000,['w','c']))if(!entry[4])misses.set(entry[3],(misses.get(entry[3])||0)+1);
 return [...misses].map(([id,count])=>({word:WORD_BY_ID.get(id),count})).filter(({word})=>word&&!isWordKnown(word)).sort((a,b)=>b.count-a.count||a.word.id-b.word.id);
}
// Topics needing attention: started topics behind their pass rate, and passed topics whose recent reviews slip.
function weakRules(){
 return RULES.map(rule=>{
  const progress=ruleStatus(rule.id),review=reviewStrength(state.grammarReviews?.[rule.id]);
  if(!progress.passed&&progress.answered>=5&&progress.correct*progress.size<progress.target*progress.answered)return {rule,why:`${progress.correct} of ${progress.answered} right · the pass needs ${progress.target} of ${progress.size}`};
  if(progress.passed&&Number.isFinite(grammarReviewDay(rule))&&review.answered>=3&&review.correct*3<review.answered*2)return {rule,why:`passed · ${review.correct} of ${review.answered} recent reviews right`};
  return null;
 }).filter(Boolean);
}
function startWeakRound(){const items=weakWords().slice(0,WORD_ROUND).map(({word})=>word);if(items.length)startWordRound(items,items,{weak:true})}
// This week from the answer log, compared with the week before where both weeks have enough answers.
function weekView(){
 const log=state.answerLog||[],now=Date.now()+60000,week=daysBack(6),before=daysBack(13);
 if(!log.length)return '<p class="meta">No answers logged yet. Weekly figures start with your next answer.</p>';
 const learned=entriesBetween(log,week,now,['w']).filter(entry=>entry[4]&&entry[5]===WORD_TARGET-1).length;
 const checks=tally(entriesBetween(log,week,now,['c'])),delayed=tally(entriesBetween(log,week,now,['c']).filter(entry=>entry[5]>=DELAYED_DAYS));
 const rows=RULES.map(rule=>{const pick=(from,to)=>tally(entriesBetween(log,from,to,['g','r']).filter(entry=>entry[3]===rule.id));const now7=pick(week,now),prev=pick(before,week);return now7.answered>=5&&prev.answered>=5?`<li><strong>${esc(rule.title)}</strong> <span>${now7.correct} of ${now7.answered} right this week · ${prev.correct} of ${prev.answered} the week before</span></li>`:''}).filter(Boolean);
 const started=new Date(log[0][1]*60000),partial=started.getTime()>week;
 return `<ul class="week-list"><li><strong>${plural(learned,'word')} learned</strong> <span>reached step ${WORD_TARGET} of ${WORD_TARGET}</span></li><li><strong>${checks.answered?`${checks.correct} of ${checks.answered}`:'No'} spaced checks right</strong> <span>${delayed.answered?`${delayed.correct} of ${delayed.answered} after ${DELAYED_DAYS}+ days away`:`none after ${DELAYED_DAYS}+ days away yet`}</span></li>${rows.join('')||'<li><strong>Grammar</strong> <span>Not enough grammar answers in both of the last two weeks to compare a topic.</span></li>'}</ul>${partial?`<p class="meta">The answer log started on ${started.toLocaleDateString('en',{weekday:'long',month:'short',day:'numeric'})}; earlier answers aren’t included.</p>`:''}`;
}
function practiceSummary(){
 const counts=practiceResults(state.answerLog);
 if(!counts.size)return '';
 const rows=[...counts].sort(([a],[b])=>a.localeCompare(b)).map(([type,score])=>`<li><strong>${esc(type)}</strong> <span>${score.correct} of ${score.answered} right</span></li>`);
 return `<section class="progress-section"><h2>Short practice</h2><p class="meta">First attempts in your answer log · up to ${LOG_DAYS} days. Retries are excluded.</p><ul class="week-list">${rows.join('')}</ul></section>`;
}
// Progress leads with what to do next; XP, rank and streak come last.
function renderProgress(){
 const mastered=RULES.filter(rule=>ruleStatus(rule.id).passed).length,a1=WORDS.filter(word=>word.level==='A1'),learned=WORDS.filter(isWordLearned),best=bestRule();
 const active=activeWords().length,retained=learned.filter(word=>!isWordKnown(word)&&isRetained(state.wordCards?.[word.id])).length;
 const graduated=learned.filter(word=>!isWordKnown(word)&&isGraduated(state.wordCards?.[word.id]));
 const delayed=tally(entriesBetween(state.answerLog,daysBack(29),Date.now()+60000,['c']).filter(entry=>entry[5]>=DELAYED_DAYS));
 const weak=weakWords(),rules=weakRules(),topics=Object.entries(groupBy(weak.map(({word})=>word),'topic')).sort((a,b)=>b[1].length-a[1].length).slice(0,3);
 const attention=weak.length||rules.length?`<ul class="attention-list">${weak.length?`<li><span><strong>${plural(weak.length,'word')} missed in the last ${WEAK_DAYS} days</strong>${topics.length?` · mostly ${topics.map(([topic,words])=>`${esc(topic)} (${words.length})`).join(', ')}`:''}</span><button class="primary" id="weakWords">Practise ${plural(Math.min(weak.length,WORD_ROUND),'weak word')}</button></li>`:''}${rules.map(({rule,why})=>`<li><span><strong>${esc(rule.title)}</strong> · ${esc(why)}</span><button class="secondary" data-rule="${rule.id}">Practise ${esc(rule.title)}</button></li>`).join('')}</ul>`:'<p class="meta">Nothing needs attention: no words missed in the last two weeks and no grammar topics behind.</p>';
 content.innerHTML=`<section class="page"><span class="eyebrow">Learning record</span><h1>Your progress.</h1><div class="stats"><div class="stat"><strong>${active}</strong><small>words in progress</small></div><div class="stat"><strong>${retained}</strong><small>words retained of ${learned.length} learned</small></div><div class="stat"><strong>${delayed.answered?`${delayed.correct} of ${delayed.answered}`:'—'}</strong><small>delayed checks right first time</small></div></div><p class="meta stats-note">Retained words are expected to last a month. Delayed checks come ${DELAYED_DAYS} or more days after a word’s last review; the count covers the last 30 days. ${a1.filter(isWordLearned).length} of ${a1.length} A1 words are learned.</p>
 <section class="progress-section" aria-labelledby="attentionTitle"><h2 id="attentionTitle">Needs attention</h2>${attention}</section>
 <section class="progress-section" aria-labelledby="weekTitle"><h2 id="weekTitle">This week</h2>${weekView()}</section>
 ${practiceSummary()}
 <div class="stats"><div class="stat"><strong>${mastered} of ${RULES.length}</strong><small>grammar topics passed</small></div><div class="stat"><strong>${state.correct.toLocaleString('en')}</strong><small>correct of ${state.answered.toLocaleString('en')} answers</small></div><div class="stat"><strong>${UNITS.filter(unitCompleted).length} of ${UNITS.length}</strong><small>units completed · listening ${practiceRecord('dictation').toLowerCase()}</small></div></div>
 ${dueList()}${grammarReviews()}${graduated.length?`<p class="meta">${plural(graduated.length,'word has','words have')} finished scheduled practice. <button class="link" id="graduatedWords">Practise again</button></p>`:''}
 ${wordProgress()}${knownWords()}<div class="progress-grid${best?'':' single'}">${activityChart()}${best?`<div class="summary-card"><span class="eyebrow">Strongest rule</span><h2>${esc(best.title)}</h2><p class="intro">${ruleScore(ruleStatus(best.id))}</p></div>`:''}</div>${rankOverview()}<div class="reset-row"><button class="secondary" id="resetBtn">Reset progress</button><span>Clears all ${account?'progress in this account':'guest progress on this device'}. You’ll be asked to confirm.</span></div></section>`;
 document.querySelectorAll('[data-restore-word]').forEach(b=>b.onclick=()=>restoreWord(b.dataset.restoreWord));
 if(weak.length)$('#weakWords').onclick=startWeakRound;
 if(graduated.length)$('#graduatedWords').onclick=()=>startWords(graduated,true);
 bindLessonButtons();
 $('#resetBtn').onclick=()=>{if(confirm(account?'Reset all saved progress for this account?':'Reset all guest progress on this device?')){state=structuredClone(defaultState);clearSession();save();renderProgress()}};
}
// A rule needs a real record before it is called strongest.
const STRONGEST_MIN_CORRECT=10;
function bestRule(){return RULES.filter(rule=>ruleStatus(rule.id).correct>=STRONGEST_MIN_CORRECT).sort((a,b)=>ruleStatus(b.id).correct/ruleStatus(b.id).size-ruleStatus(a.id).correct/ruleStatus(a.id).size)[0]}
function bindLessonButtons(){document.querySelectorAll('[data-start="order"]').forEach(b=>b.onclick=()=>startOrder());document.querySelectorAll('[data-start="match"]').forEach(b=>b.onclick=()=>startMatch());document.querySelectorAll('[data-start="dictation"]').forEach(b=>b.onclick=()=>startDictation());document.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>startUnit(b.dataset.unit));document.querySelectorAll('[data-start="words"]').forEach(b=>b.onclick=()=>startWords(b.dataset.wordLevel&&b.dataset.wordLevel!=='all'?WORDS.filter(w=>w.level===b.dataset.wordLevel):WORDS));document.querySelectorAll('[data-rule]').forEach(b=>b.onclick=()=>startRule(b.dataset.rule))}
// Counts saved under the earlier eight-answer target cap at the current target.
function wordCorrect(word){return Math.min(WORD_TARGET,state.wordCorrectCounts?.[word.id]||0)}
function isWordKnown(word){return (state.knownWordIds||[]).includes(String(word.id))}
function pendingWords(pool){return pool.filter(word=>wordCorrect(word)<WORD_TARGET&&!isWordKnown(word))}
function isWordLearned(word){return wordCorrect(word)>=WORD_TARGET}
function isCheckDue(word){return isWordLearned(word)&&!isWordKnown(word)&&isDue(state.wordCards?.[word.id],dayNumber())}
function checkWhen(word){const days=state.wordCards?.[word.id]?.[0]-dayNumber();return days>1?`next check in ${days} days`:days===1?'next check tomorrow':'check due'}
// Learning a word schedules its first check; after that only a due check moves the schedule, so
// retries and extra practice leave it alone. Returns the days since the last review for a due check.
function scheduleCheck(word,ok,wasLearned){
 const cards=state.wordCards??={},today=dayNumber(),card=cards[word.id];
 if(!wasLearned){if(isWordLearned(word))cards[word.id]=firstCheck(today);return null}
 if(!isDue(card,today))return null;
 cards[word.id]=reviewWord(card,today,ok);
 return Math.max(0,today-card[3]);
}
// Words learned before spaced checks existed get their first check spread over two weeks, and topics
// passed before grammar reviews existed get their first review spread over the next week.
function scheduleLearnedWords(){
 const cards=state.wordCards??={},reviews=state.grammarReviews??={},today=dayNumber();
 for(const word of WORDS)if(isWordLearned(word)&&!isWordKnown(word)&&!cards[word.id]){
  const card=firstCheck(today);card[0]=today+1+word.id%14;cards[word.id]=card;
 }
 RULES.forEach((rule,i)=>{if(ruleStatus(rule.id).passed&&!reviews[rule.id])reviews[rule.id]=[today+1+i%7,0,'']});
}
function knownWords(){
 const words=WORDS.filter(isWordKnown);
 return `<details class="rule-theory word-record"><summary>Words marked known (${words.length})</summary><p class="meta">These words are excluded from practice. Marking a word known awards no XP and leaves its answer count unchanged.</p><ul class="known-words">${words.map(w=>`<li><span><strong>${germanWord(w.de)}</strong> ${speakButton(w.de)}<br>${esc(w.en)}</span><button class="secondary" data-restore-word="${w.id}" aria-label="Practise ${esc(w.de)} again">Practise again</button></li>`).join('')||'<li>No words marked known yet.</li>'}</ul></details>`;
}
function restoreWord(id){
 state.knownWordIds=(state.knownWordIds||[]).filter(known=>known!==String(id));
 save();renderProgress();
}
function markWordKnown(){
 if(!session||itemKind()!=='words'||session.locked)return;
 session.locked=true;
 const word=session.current.word;
 state.knownWordIds=[...new Set([...(state.knownWordIds||[]),String(word.id)])];
 session.skipped=(session.skipped||0)+1;
 persistSession(session.index+1);
 document.querySelectorAll('.choice,.letter,#checkBuilt,#undoLetter,#clearLetters,#answerForm button,#typed,#knowWord').forEach(b=>b.disabled=true);
 const feedback=$('#feedback');feedback.className='feedback good';
 feedback.innerHTML=`<div><strong>Marked known</strong><br>${germanWord(word.de)} ${speakButton(word.de)} — ${esc(word.en)}${firstTip('known')?'<br>Skipped without XP. You can undo this in Progress.':''}</div><button class="primary" id="next">Continue</button>`;
 save();$('#next').onclick=()=>{session.index++;session.locked=false;renderCurrent()};$('#next').focus?.();
}
function startWords(pool=WORDS,graduated=false){
 const eligible=graduated?pool.filter(word=>!isWordKnown(word)&&isGraduated(state.wordCards?.[word.id])):pendingWords(pool);
 const items=shuffle(eligible).slice(0,WORD_ROUND);
 if(graduated&&!items.length)return go('progress');
 if(!items.length){session=null;content.innerHTML=`<div class="practice-wrap"><section class="practice"><span class="eyebrow">Vocabulary complete</span><h1>All words complete.</h1><p class="intro">Every word in this selection has been answered correctly ${WORD_TARGET} times or marked known. Learned words come back in guided practice for spaced checks.</p><button class="primary" id="backToWords">Back to vocabulary</button></section></div>`;$('#backToWords').onclick=()=>go('words');return}
 startWordRound(items,pool,{graduated});
}
function startWordRound(items,pool,options={}){
 beginSession({type:'words',pool,items,index:0,roundCorrect:0,roundAnswered:0,skipped:0,missed:[],missedItems:[],...options});
}
// Prefer related words, but never fill a gap with a different part of speech.
function relatedWords(word){
 const priority=other=>(other.topic===word.topic?0:2)+(other.level===word.level?0:1);
 return shuffle(WORDS.filter(other=>other.id!==word.id&&other.pos===word.pos)).sort((a,b)=>priority(a)-priority(b));
}
function meaningsOf(word,english){return english.split(' / ').map(value=>word.pos==='verb'?normalise(value).replace(/^to /,''):normalise(value))}
// Options never share a meaning, so exactly one of them is correct.
function distinctOptions(word,show){
 const used=new Set(meaningsOf(word,word.en)), options=[show(word)];
 for(const other of relatedWords(word)){
  const alternatives=meaningsOf(word,other.en);
  if(alternatives.some(meaning=>used.has(meaning)))continue;
  alternatives.forEach(meaning=>used.add(meaning));
  options.push(show(other));
  if(options.length===4)break;
 }
 return shuffle(options);
}
function wordChoices(word){return distinctOptions(word,other=>other.en)}
function germanChoices(word){return distinctOptions(word,other=>other.de)}
function wordForm(word,correctCount){
 const meaning=meaningCue(word);
 if(correctCount>=WORD_TARGET)return {label:'Type the German translation',prompt:meaning,hint:promptClue(word),answer:word.de,kind:'type'};
 // New words start with two recognition choices; typing waits until the fourth answer.
 const step=correctCount===1?3:correctCount===3?1:correctCount,mode=step%3;
 // The second correct answer recognises German from English; the sixth drills noun gender.
 if(step===3){
  const opts=germanChoices(word);
  if(opts.length===4)return {label:'Choose the German word',prompt:meaning,answer:word.de,kind:'choice',opts,optsLang:'de'};
 }
 if(correctCount===5&&word.pos==='noun'){
  const [article,...noun]=word.de.split(' ');
  return {label:'Choose the article',prompt:`___ ${noun.join(' ')}`,promptLang:'de',hint:meaning,answer:article,kind:'choice',opts:['der','die','das'],optsLang:'de'};
 }
 if(mode===0){
  const opts=wordChoices(word);
  if(opts.length===4)return {label:'Choose the English meaning',prompt:word.de,promptLang:'de',answer:word.en,kind:'choice',opts};
 }
 // Sparse future categories use recall instead of obvious or duplicate options.
 if(mode!==2)return {label:'Type the German translation',prompt:meaning,hint:promptClue(word),answer:word.de,kind:'type'};
 const clean=word.de.replace(/^(der|die|das) /,'');
 return {label:'Build the German word',prompt:meaning,answer:clean,kind:'letters',opts:shuffle(clean.split(''))};
}
function setProgress(){
 if(!session.limit)return [session.index,session.items.length];
 const done=session.answered||0;
 return [done,done+remaining(session)];
}
// Practice hides the app header (see styles.css), so Exit, the round meter and read-aloud live here.
// The round meter counts this round's questions; grammar topics show their own topic score below it.
function practiceShell(inner,after=''){const [done,total]=setProgress();content.innerHTML=`<div class="practice-wrap"><section class="practice"><div class="practice-top"><button class="secondary" id="quit">Exit</button><div class="bar round-meter" role="progressbar" aria-label="This round" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-valuetext="Question ${done+1} of ${total}"><span style="width:${done/total*100}%"></span></div><strong class="round-count" aria-hidden="true">${done+1}/${total}</strong>${speech?`<button class="icon-btn practice-sound" id="practiceSound" type="button" aria-pressed="${Boolean(state.sound)}" aria-label="Read German answers aloud: ${state.sound?'on':'off'}" title="Read aloud after each answer">${speakerIcon(!state.sound)}</button>`:''}</div>${inner}<div id="feedback" class="feedback hidden" role="status"></div>${after}</section></div>`;$('#quit').onclick=exitSession;
 if(speech)$('#practiceSound').onclick=()=>{toggleSound();const button=$('#practiceSound');button.innerHTML=speakerIcon(!state.sound);button.setAttribute('aria-pressed',String(Boolean(state.sound)));button.setAttribute('aria-label',`Read German answers aloud: ${state.sound?'on':'off'}`)};
 persistSession();
 // Keyboard and screen-reader users start each question at the prompt, not back at Exit.
 const start=content.querySelector?.('.prompt')||content.querySelector?.('.prompt-label');if(start){start.tabIndex=-1;start.focus?.({preventScroll:true})}}
function choiceButtons(opts,lang){return `<div class="choices">${opts.map((o,i)=>`<button class="choice" data-answer="${esc(o)}"${lang?` lang="${lang}"`:''}><span class="key" aria-hidden="true">${i+1}</span>${esc(o)}</button>`).join('')}</div>`}
// Long sentences and long single German words step down a size so a 320px phone never scrolls sideways.
function promptBox(text,lang,spoken=''){const longest=Math.max(...text.split(/\s+/).map(word=>word.length));return `<div id="prompt" class="prompt${text.length>34?' long':longest>=13?' long-word':''}${lang==='de'?'':' prompt-en'}"${lang?` lang="${lang}"`:''}>${esc(text)}${speakButton(spoken)}</div>`}
// These tips are device preferences, like the answer mode. They contain no learner data.
function firstTip(name){
 const key='wortwerk-tip-'+name;
 try{if(localStorage.getItem(key))return false;localStorage.setItem(key,'1')}catch{/* Storage is optional. */}
 return true;
}
const WORD_HINT='Article optional · ae, oe, ue and ss accepted';
function typedInput(placeholder,hint,describedBy='prompt'){
 const explain=firstTip(hint===WORD_HINT?'word-typing':'typing');
 return `<form class="type-row" id="answerForm"><input id="typed" autocomplete="off" autocapitalize="off" spellcheck="false" lang="de" placeholder="${placeholder}" aria-label="Your answer" aria-describedby="${describedBy}${explain?' answerHint':''}"><button class="primary">Check</button></form>${explain?`<p class="answer-hint" id="answerHint">${hint}</p>`:''}`;
}
function bindAnswerInputs(){
 document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answer(b.dataset.answer,b));
 const form=$('#answerForm');if(form&&$('#typed')){form.onsubmit=e=>{e.preventDefault();answer($('#typed').value)};$('#typed').focus?.()}
}
function roundLabel(){return session.retry?'Mistake retry · ':session.type==='guided'?'Today’s practice · ':session.weak?'Weak words · ':''}
function renderWordQuestion(){
 if(session.index>=session.items.length)return finishSession();
 const word=session.items[session.index],count=wordCorrect(word);
 const q=session.current={...wordForm(word,count),word};
 if((count===1||count===3)&&PICTURES.some(group=>group.includes(word.id)))q.picture=count===1?1:2;
 const prompt=q.picture?pictureCue(word,q.picture):promptBox(q.prompt,q.promptLang,q.promptLang==='de'?q.prompt.replace(/^___ /,''):'');
 let body=`<div class="prompt-label">${roundLabel()}${q.picture===2?'Type the German noun':q.label}</div>${prompt}${q.hint?`<p class="prompt-hint">${esc(q.hint)}</p>`:''}`;
 if(q.kind==='choice')body+=choiceButtons(q.opts,q.optsLang);
 if(q.kind==='type')body+=typedInput('Type in German…',WORD_HINT,q.picture?'pictureCue':'prompt');
 if(q.kind==='letters')body+=tileBoard(q.opts);
 practiceShell(body,`<div class="word-actions"><button class="secondary" id="knowWord">I know this</button></div>`);
 $('#knowWord').onclick=markWordKnown;
 bindAnswerInputs();
 if(q.picture)bindPicture(q);
 if(q.kind==='letters')bindLetters(q);
}
// Tiles are letters for a word, or whole words for a sentence (joined with spaces).
function tileBoard(opts,words=false){return `<div class="answer-slots${words?' sentence':''}" id="built" lang="de" aria-live="polite"></div><div class="letters" lang="de">${opts.map((o,i)=>`<button class="letter${words?' word-tile':''}" data-letter="${esc(o)}" data-i="${i}"${o===' '?' aria-label="space"':''}>${o===' '?'␣':esc(o)}</button>`).join('')}</div><div class="type-row letter-actions"><button class="primary" id="checkBuilt">Check</button><button class="secondary" id="undoLetter">Undo</button><button class="secondary" id="clearLetters">Clear</button></div>`}
function bindLetters(q,end=''){
 const picked=[],sep=q.sep??'';
 const built=$('#built');
 const show=()=>{
  const complete=picked.length===q.opts.length;
  built.textContent=picked.map(i=>q.opts[i]).join(sep)+(complete?end:'');
  if(end&&!complete){
   const mark=document.createElement('span');
   mark.textContent=end;
   built.append(mark);
  }
 };
 show();
 const undo=()=>{if(session.locked||!picked.length)return;const tile=document.querySelector(`[data-i="${picked.pop()}"]`);if(tile)tile.disabled=false;show()};
 document.querySelectorAll('[data-letter]').forEach(b=>b.onclick=()=>{if(session.locked||b.disabled)return;picked.push(Number(b.dataset.i));b.disabled=true;show()});
 $('#undoLetter').onclick=undo;
 $('#clearLetters').onclick=()=>{while(picked.length&&!session.locked)undo()};
 $('#checkBuilt').onclick=()=>answer(picked.map(i=>q.opts[i]).join(sep));
 session.current.undo=undo;
}
function startRule(id){
 const rule=RULES.find(r=>r.id===id),progress=ruleStatus(id);
 const cycle=Math.floor(progress.attempts/progress.size);
 beginSession({type:'grammar',rule,cycle,items:exerciseDeck(rule,cycle),index:progress.next,limit:GRAMMAR_SET,roundCorrect:0,answered:0,missed:[],missedItems:[]});
}
// Typing suits short answers; sentence-order and two-option questions stay multiple choice.
function canType(q){return q[1].split(' ').length<=2&&q[2].length>=2}
function grammarInput(){try{return localStorage.getItem('wortwerk-grammar-input')==='type'?'type':'choice'}catch{return 'choice'}}
function setGrammarInput(mode){try{localStorage.setItem('wortwerk-grammar-input',mode)}catch{/* The choice still applies to this question. */}if(!session.locked&&session.current?.firstTry===undefined)renderRuleQuestion(mode)}
// The grammar item to ask now. In Today's practice an assessed item takes the topic's next exercise at
// render time, so the saved deck position is always the one used; the exercise is then kept for this item.
function currentGrammarItem(){
 if(session.type!=='guided')return {q:session.items[session.index]};
 const item=session.items[session.index];session.rule=item.rule;session.justPassed=false;
 if(item.assess){const progress=ruleStatus(item.rule.id);item.q=exerciseDeck(item.rule,Math.floor(progress.attempts/progress.size))[progress.next]}
 return item;
}
function renderRuleQuestion(mode=grammarInput()){
 if(session.type==='guided'){if(session.index>=session.items.length)return finishSession();if(!session.items[session.index].rule)return renderWordQuestion()}
 else if(session.justPassed||session.index>=session.items.length||(session.limit&&session.answered>=session.limit))return finishGrammar();
 const item=currentGrammarItem(),q=item.q,typed=mode==='type'&&canType(q),review=Boolean(item.review);
 session.current={answer:q[1],prompt:q[0],kind:typed?'type':'choice',q,review,assess:Boolean(item.assess)};
 const input=typed?typedInput(q[0].includes('___')?'Type the missing part…':'Type your answer…','ae, oe, ue and ss accepted · a plain a, o or u is a different form'):choiceButtons(shuffle([q[1],...q[2]]),'de');
 const toggle=`<div class="input-toggle" role="group" aria-label="Answer mode"><button class="filter ${mode==='type'?'':'active'}" data-input="choice" aria-pressed="${mode!=='type'}">Choose</button><button class="filter ${mode==='type'?'active':''}" data-input="type" aria-pressed="${mode==='type'}">Type</button>${mode==='type'&&!typed?'<span>This one is multiple choice.</span>':''}</div>`;
 practiceShell(`<div class="prompt-label">${roundLabel()}${esc(session.rule.title)}</div>${review?'':`<div id="grammarProgress" class="topic-meter" role="status">${topicMeter(session.rule.id)}</div>`}${toggle}${promptBox(typed?q[0].replace(/^Choose /,'Type '):q[0],'de')}${q[0].split('___').length===3?'<p class="prompt-hint">Fill both gaps; — leaves a gap empty.</p>':''}${input}`,`<div class="mastery-note" id="ruleNote" hidden><strong>Rule</strong> — ${esc(session.rule.tip)}</div>${ruleTheory(session.rule)}`);
 bindAnswerInputs();
 document.querySelectorAll('[data-input]').forEach(b=>b.onclick=()=>setGrammarInput(b.dataset.input));
}
function movesList(){const moves=session.moves||[];return moves.length?`<section class="moves" aria-labelledby="movesTitle"><h2 id="movesTitle">What moved</h2><ul>${moves.map(move=>`<li>${move}</li>`).join('')}</ul></section>`:''}
function roundScore(attempted){
 const score=attempted?`<strong>${session.roundCorrect}/${attempted} correct</strong> · +${session.roundXp||0} XP`:'';
 const learned=session.learned?plural(session.learned,'word')+' learned':'';
 const skipped=session.skipped?session.skipped+' marked known':'';
 return `<p class="intro">${[score,learned,skipped].filter(Boolean).join(' · ')||'No answers submitted.'}</p>`;
}
function roundDetails(extra=''){
 const body=reviewList(session.missed||[])+movesList()+extra;
 return body?`<details class="round-details"><summary>Round details</summary>${body}</details>`:'';
}
function reviewList(missed){return missed.length?`<section class="review"><strong>Mistakes (${missed.length})</strong><ul class="review-list">${missed.map(item=>`<li>${item}</li>`).join('')}</ul></section>`:''}
// A short role-play built from this round's words (or a unit's situation), copied for any text or
// voice chat. Nothing said there is graded, so it leaves progress and XP alone.
function conversationCard(){
 const words=session.type==='words'||session.type==='guided'?session.items.filter(item=>!item.rule):[];
 const unitScene=session.type==='unit'&&SCENES.find(scene=>scene.id===session.unit.scene);
 const pick=unitScene?{scene:unitScene,goal:unitScene.goals[Math.floor(Math.random()*unitScene.goals.length)],words:session.unit.words.slice(0,3).map(de=>WORDS.find(word=>word.de===de)).filter(Boolean),level:'A1'}:words.length&&pickScene(words,(session.missedItems||[]).filter(item=>!item.rule));
 if(!pick)return '';
 session.prompt=scenePrompt(pick);
 const share=window.navigator?.share?'<button class="secondary" id="sharePrompt" type="button">Share prompt</button>':'';
 return `<section class="conversation" aria-labelledby="conversationTitle"><span class="eyebrow">Optional · try a conversation · ${pick.scene.minutes} minutes</span><h2 id="conversationTitle">${esc(pick.scene.title)}</h2><p>Your goal: ${esc(pick.goal)}.</p><p class="conversation-words">Words from this round: ${pick.words.map(word=>germanWord(word.de)).join(', ')}</p><p class="meta">Paste the prompt into a text or voice chat with an AI assistant. The chat isn’t graded and doesn’t change your progress.</p><div class="conversation-actions"><button class="secondary" id="copyPrompt" type="button">Copy practice prompt</button>${share}</div><p class="conversation-status" id="promptStatus" role="status"></p><details class="conversation-prompt" id="promptText"><summary>Read the prompt</summary><p>${esc(session.prompt).replace(/\n\n/g,'</p><p>')}</p></details></section>`;
}
function bindConversation(){
 const text=session.prompt;
 if(!text)return;
 const status=message=>{$('#promptStatus').textContent=message};
 $('#copyPrompt').onclick=async()=>{
  try{await window.navigator.clipboard.writeText(text);status('Copied. Paste it into a chat to start.')}
  catch{$('#promptText').open=true;status('Couldn’t copy automatically. Select the prompt below and copy it.')}
 };
 if(window.navigator?.share)$('#sharePrompt').onclick=()=>window.navigator.share({text}).catch(()=>{});
}
function retryButton(){
 const count=session.missedItems?.length||0;
 return count?`<button class="primary" id="retryMistakes">Practise ${count} mistake${count===1?'':'s'} again</button>`:'';
}
function bindRetry(){
 if(session.missedItems?.length){$('#retryMistakes').onclick=retryMistakes;$('#retryMistakes').focus?.()}
 else if($('#again').hidden)$('#done').focus?.();
 else $('#again').focus?.();
}
// A retry practises only the missed items. Vocabulary retries count toward learning; grammar items in
// a retry are extra practice that leaves assessments, reviews and saved places alone.
function retryMistakes(){
 const previous=session,items=previous?.missedItems;
 if(!items?.length)return;
 const base={index:0,roundCorrect:0,roundAnswered:0,answered:0,missed:[],missedItems:[],retry:true};
 if(previous.type==='words')startWordRound([...items],previous.pool,{retry:true,textMode:previous.textMode,guided:previous.guided,weak:previous.weak,graduated:previous.graduated});
 else if(previous.type==='order')startOrderRound([...items],previous.pool,{retry:true});
 else if(previous.type==='grammar')beginSession({...base,type:'grammar',rule:previous.rule,cycle:previous.cycle,items:[...items]});
 else beginSession({...base,type:previous.type,mode:previous.mode,textMode:previous.textMode,guided:previous.guided,lesson:previous.lesson,filters:previous.filters,unit:previous.unit,pool:previous.pool,items:[...items],reviewAnswers:{}});
}
function finishGrammar(){
 clearSession();
 const progress=ruleStatus(session.rule.id),answered=session.answered||0;
 const title=session.retry?(session.missedItems.length?'Keep building.':'Mistakes revisited!'):session.justPassed?'Rule passed!':session.index<session.items.length?'Set complete.':progress.passed?'Practice complete.':'Round complete.';
 const score=`<p class="grammar-score"><span class="meter-label">Topic score</span>${session.retry?'<span class="grammar-detail">Unchanged by retries</span>':''}${ruleScore(progress)}</p>`;
 content.innerHTML=`<div class="practice-wrap"><section class="practice session-end"><span class="eyebrow">${session.retry?'Mistake retry · ':''}${esc(session.rule.title)}</span><h1>${title}</h1>${roundScore(answered)}${roundDetails(score)}<div class="session-actions">${retryButton()}<button class="${session.missedItems?.length?'secondary':'primary'}" id="again">${progress.passed?'Practise topic again':'Continue topic'}</button><button class="secondary" id="done">Back to grammar</button></div></section></div>`;
 $('#again').onclick=()=>startRule(session.rule.id);$('#done').onclick=()=>go('grammar');bindRetry();
}
function normalise(s){return s.normalize('NFC').toLowerCase().trim().replace(/[.!?]/g,'').replace(/\s+/g,' ')}
function normaliseWord(s){return normalise(s).replace(/^(der|die|das)\s+/,'').replace(/ß/g,'ss')}
// Vocabulary forgives umlauts typed as ae/oe/ue or as plain vowels; strict spelling (units and listening) only as ae/oe/ue.
function spellingVariants(text){
 const vowels={ä:['ä','a','ae'],ö:['ö','o','oe'],ü:['ü','u','ue']};
 return [...text].reduce((forms,char)=>forms.flatMap(form=>(vowels[char]||[char]).map(letter=>form+letter)),['']);
}
// English prompts that two vocabulary entries share. Either German word answers the prompt, and the
// credit goes to the word the card practises: the other word's ladder and checks don't move.
const EQUIVALENTS=[['deshalb','deswegen'],['die Fahrkarte','das Ticket'],['bereits','schon'],['denn','weil'],['bezahlen','zahlen'],['das Auto','der Wagen']];
// A word of the same kind whose meanings include every meaning of the prompt also answers it: schwer
// for “difficult”, der Stift for “pencil”. Not the other way round: schwierig doesn't mean “heavy”.
function equivalents(word){
 const group=EQUIVALENTS.find(group=>group.includes(word.de))||[],mine=meaningsOf(word,word.en);
 const covering=WORDS.filter(other=>other.id!==word.id&&other.pos===word.pos&&mine.every(meaning=>meaningsOf(other,other.en).includes(meaning)));
 const qualifier=w=>meaningCue(w)===w.en?'':w.nounForm;
 return [...group.filter(de=>de!==word.de).map(de=>WORDS.find(other=>other.de===de)).filter(Boolean),...covering].filter((other,i,all)=>all.indexOf(other)===i&&qualifier(other)===qualifier(word));
}
// A typed prompt whose English another kind of word shares names the kind it asks for:
// “before” wants the conjunction bevor, not the preposition vor.
function promptClue(word){const mine=new Set(meaningsOf(word,word.en));return WORDS.some(other=>other.pos!==word.pos&&meaningsOf(other,other.en).some(meaning=>mine.has(meaning)))?`Part of speech: ${word.pos}`:''}
// A typed vocabulary answer may leave the article out, but an article that is typed must be the right one.
function vocabularyMatch(value,target,strict=false){
 const typed=normalise(value),[,article,rest]=typed.match(/^(der|die|das) (.+)$/)||[],own=target.match(/^(der|die|das) /)?.[1];
 if(article&&own&&article!==own)return false;
 const body=(article&&own?rest:typed).replace(/ß/g,'ss');
 return strict?germanKey(body)===germanKey(normaliseWord(target)):spellingVariants(normaliseWord(target)).includes(body);
}
// Grades the current answer: ok, a forgiven spelling slip, or a right answer given with an equivalent word.
function gradeAnswer(value){
 const current=session.current,kind=itemKind();
 if(current.nouns)return {ok:current.nouns.some(noun=>vocabularyMatch(value,noun,true))};
 if(current.error&&current.selected!==current.error)return {ok:false};
 if(current.accept)return {ok:current.accept.has(normalise(value))};
 if(current.sentences)return {ok:acceptsSentence(current.sentences,value)};
 if(current.kind==='choice'||(kind!=='words'&&!current.vocab&&current.kind!=='type'))return {ok:normalise(value)===normalise(current.answer)};
 if(kind==='words'||current.vocab){
  if(vocabularyMatch(value,current.answer,current.strict))return {ok:true};
  const synonym=current.picture===2&&PICTURE_SYNONYMS[current.answer];
  if(synonym&&vocabularyMatch(value,synonym,true))return {ok:true,alt:{de:synonym}};
  const alt=current.word&&kind!=='dictation'&&equivalents(current.word).find(other=>vocabularyMatch(value,other.de,current.strict));
  return alt?{ok:true,alt}:{ok:false,slip:isSlip(value)};
 }
 // Typed grammar, unit gaps and listening: ae/oe/ue and ss are fine, a plain vowel for an umlaut is not.
 const typed=germanKey(value);
 return {ok:typed===germanKey(current.answer)||Boolean(current.alternatives?.some(form=>typed===germanKey(form)))};
}
function matchesAnswer(value){const grade=gradeAnswer(value);return grade.ok||Boolean(grade.slip)}
// One slipped letter in a typed single word of 5+ letters still counts, except in the last two letters
// (endings are grammar), when the slip spells another listed word, or when a typed article is wrong.
let lexicon=null;
function isSlip(value){
 if(itemKind()!=='words'||session.current.kind!=='type')return false;
 const article=normalise(value).match(/^(der|die|das) /)?.[1];
 if(article&&article!==session.current.answer.match(/^(der|die|das) /)?.[1])return false;
 const typed=normaliseWord(value),target=normaliseWord(session.current.answer);
 if(target.length<5||target.includes(' ')||(lexicon??=new Set(WORDS.map(word=>normaliseWord(word.de)))).has(typed))return false;
 return spellingVariants(target).some(form=>oneEdit(typed,form));
}
// Damerau-Levenshtein distance of exactly one, starting before the last two letters of b.
function oneEdit(a,b){
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(i>=b.length-2)return false;
 return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
const ARTICLE_FORMS=new Set(['der','die','das','den','dem','des','ein','eine','einen','einem','einer','eines','kein','keine','keinen','keinem','keiner','keines']);
// What separates a wrong answer from the right one, worked out without showing the right one:
// a different article, a missing or extra umlaut, a different ending, or a different form.
function mistakeKind(value,answer){
 const a=normalise(value),b=normalise(answer),aw=a.split(' '),bw=b.split(' ');
 if(aw.length===bw.length&&aw.length>1&&ARTICLE_FORMS.has(aw[0])&&ARTICLE_FORMS.has(bw[0])&&aw[0]!==bw[0]&&germanKey(aw.slice(1).join(' '))===germanKey(bw.slice(1).join(' ')))return 'article';
 if(aw.length===1&&bw.length===1&&ARTICLE_FORMS.has(a)&&ARTICLE_FORMS.has(b))return 'article';
 // In teuer and bauen the e follows a diphthong. Preserve that distinction before expanding ü.
 const plain=text=>germanKey(text.replace(/ü/g,'u')).replace(/ae/g,'a').replace(/oe/g,'o').replace(/[ae]ue|ue/g,part=>part==='ue'?'u':part);
 if(plain(a)===plain(b))return 'umlaut';
 const x=germanKey(a),y=germanKey(b);let i=0;while(i<x.length&&x[i]===y[i])i++;
 if(i>=3&&x.length-i<=3&&y.length-i<=3)return 'ending';
 return 'form';
}
// Use the original prompt, even when Type mode changes its on-screen instruction.
function hintFor(value){
 const {prompt,answer}=session.current;
 return retryHint(session.rule.id,prompt,answer,mistakeKind(value,answer));
}
// After a wrong answer, once the answer is shown: what the mistake was, using the cues the app has.
function mistakeNote(value){
 const current=session.current,kind=itemKind(),typed=String(value).trim();
 if(!typed)return '';
 let note='';
 if(kind==='words'||current.vocab){
  const word=current.word,article=normalise(typed).match(/^(der|die|das) /)?.[1],own=word?.de.match(/^(der|die|das) /)?.[1];
  const other=WORDS.find(entry=>entry!==word&&(normalise(entry.de)===normalise(typed)||normaliseWord(entry.de)===normaliseWord(typed)||normalise(entry.en)===normalise(typed)));
  if(current.label==='Choose the article')return ''; // The article and its clue are already in wordFeedback.
  if(article&&own&&article!==own&&normaliseWord(typed)===normaliseWord(word.de))note=`For this meaning, use <span lang="de">${esc(own)}</span> with <span lang="de">${esc(word.de.slice(4))}</span>.`;
  else if(other&&current.kind==='choice')note=`You chose <span lang="${current.optsLang==='de'?'de':'en'}">${esc(typed)}</span>: ${current.optsLang==='de'?`that means “${esc(other.en)}”`:`that’s ${germanWord(other.de)}`}.`;
  else if(other)note=normalise(other.en)===normalise(typed)&&normaliseWord(other.de)!==normaliseWord(typed)?`That’s the English. In German, “${esc(typed)}” is ${germanWord(other.de)}.`:`${germanWord(other.de)} means “${esc(other.en)}”: a different word.`;
  else if(current.kind==='type'&&mistakeKind(typed,word.de)==='ending')note='Only the ending is different.';
  else if(current.strict&&mistakeKind(typed,word.de)==='umlaut')note='The umlaut changes this word. You can type ä, ö, ü as ae, oe, ue.';
 }else{
  const type=mistakeKind(typed,current.answer);
  note={article:'The article doesn’t fit: check the gender of the noun and its case in this sentence.',umlaut:'A plain vowel and an umlaut make different forms here, like Apfel and Äpfel.',ending:'Only the ending is different: check person, case or number.',form:''}[type];
  if(kind==='grammar'&&session.rule?.id==='sein'){
   const subjects={bin:'ich',bist:'du',ist:'er / sie / es',sind:'wir / sie / Sie',seid:'ihr'};
   const form=normalise(current.answer),picked=normalise(typed);
   if(Object.hasOwn(subjects,form))note=`Use <span lang="de">${subjects[form]} ${esc(form)}</span>.`+(Object.hasOwn(subjects,picked)?` You used the form for <span lang="de">${subjects[picked]}</span>.`:'');
  }
 }
 return note?`<p class="mistake-note"><strong>What went wrong:</strong> ${note}</p>`:'';
}
// Fills the gaps so feedback shows the whole sentence, without the trailing cue.
// Two-gap answers are written "verb … prefix"; "—" leaves a gap empty.
// Returns [text, isAnswer] pieces, or null when the prompt is not a gap sentence.
function fillBlank(prompt,answer){
 const gaps=prompt.split('___').length-1;
 const fills=gaps===1?[answer]:gaps===2&&answer.includes(' … ')?answer.split(' … ').map(part=>part==='—'?'':part):null;
 if(!fills)return null;
 let text=prompt.replace(/\s*\((?:[^()]|\([^()]*\))*\)\s*$/,'');
 const colon=text.lastIndexOf(': ');
 if(colon>=0&&text.indexOf('___')>colon)text=text.slice(colon+2);
 const pieces=[];
 text.split('___').forEach((part,i)=>{
  if(i&&!fills[i-1])pieces[pieces.length-2][0]=pieces[pieces.length-2][0].trimEnd();
  pieces.push([part,false]);
  if(i<fills.length)pieces.push([fills[i],true]);
 });
 if(!pieces[0][0]&&pieces[1][0])pieces[1][0]=pieces[1][0][0].toUpperCase()+pieces[1][0].slice(1);
 return pieces;
}
function completedSentence(prompt,answer){
 const pieces=fillBlank(prompt,answer);
 return pieces?`<span class="solution" lang="de">${pieces.map(([text,filled])=>filled?(text?`<mark>${esc(text)}</mark>`:''):esc(text)).join('')}</span>`:'';
}
// What to read aloud after a grammar answer: the completed sentence, or a correct
// sentence chosen as a whole (word order); single words out of context are skipped.
function grammarSpeech(prompt,answer){
 const pieces=fillBlank(prompt,answer);
 if(pieces)return pieces.map(([text])=>text).join('').replace(/\s+/g,' ').trim();
 return answer.split(' ').length>=3?answer:'';
}
// After a wrong article, the clue that predicts this noun's gender, if one applies.
function genderLine(noun,article){const tip=noun&&genderTip(noun,article);return tip?`<br>Tip: ${esc(tip)}`:''}
function wordFeedback(ok,word,grade,note){return `${ok?'':'Correct answer: '}${germanWord(word.de)} ${speakButton(word.de)} — ${esc(word.en)}${grade.alt?`<br>You typed ${germanWord(grade.alt.de)}, which also means “${esc(word.en)}”. Both are right; this card practises ${germanWord(word.de)}.`:''}${ok||session.current.label!=='Choose the article'?'':genderLine(word.de.slice(4),word.de.slice(0,3))}${note?`<br><span class="word-progress">${note}</span>`:''}`}
function answerFeedback(ok,value='',grade={}){
 const current=session.current,kind=itemKind();
 if(kind==='words')return wordFeedback(ok,current.word,grade,current.justLearned?`Learned! +${XP_REWARDS.wordLearned} XP`:'');
 if(kind==='recall')return recallFeedback(current,true);
 if(kind==='extra')return extraFeedback(current);
 if(kind==='dictation'){const item=current.dictation;return `${ok?'':'You heard: '}<strong lang="de">${esc(item.de)}</strong> ${speakButton(item.de)}${translationLine(item.en)}`}
 if(kind==='unit'){
  const item=session.items[session.index];
  if(item.step==='word')return wordFeedback(ok,item.word,grade,'Unit practice · word steps and checks don’t change');
  if(item.step==='cloze')return `${completedSentence(item.de,item.answer)} ${speakButton(grammarSpeech(item.de,item.answer))}${translationLine(item.en)}${ok?'':`<p class="mistake-note"><strong>Why:</strong> ${esc(item.why)}</p>`}`;
  const model=item.accept[0],own=ok&&germanKey(model)!==germanKey(String(value));
  return `${ok?own?'Your way works. Model answer: ':'':'A good answer: '}<strong lang="de">${esc(model)}</strong> ${speakButton(model)}${item.step==='build'?translationLine(item.en):''}${item.accept.length>1?`<details class="also"><summary>Other ways to say it</summary><ul>${item.accept.slice(1,6).map(form=>`<li lang="de">${esc(form)}</li>`).join('')}</ul></details>`:''}`;
 }
 const {answer:correct,prompt=''}=current,sentence=completedSentence(prompt,correct);
 const exact=ok&&current.kind==='type'&&value.trim()!==correct?`<br>Exact form: <strong lang="de">${esc(correct)}</strong>`:'';
 const spoken=grammarSpeech(prompt,correct);
 return (sentence?'':ok?'Well done.':'Correct answer: <strong lang="de">'+esc(correct)+'</strong>')+(sentence?`${sentence} ${speakButton(spoken)}`:spoken?` ${speakButton(spoken)}`:'')+exact+translationLine(grammarEnglish(prompt,correct))+(ok||session.rule?.id!=='articles'?'':genderLine(prompt.match(/^___ (\S+)/)?.[1],correct))+(session.justPassed?`<br><strong>Rule passed: ${ruleStatus(session.rule.id).correct} of ${ruleStatus(session.rule.id).size} correct! +${XP_REWARDS.rulePassed} XP</strong>`:'');
}
// One grammar answer: a topic assessment, a review of a passed topic, or (in a retry) extra practice.
// Assessments and reviews keep separate records; a pass is never taken back.
function recordGrammar(ok){
 const id=session.rule.id,current=session.current,today=dayNumber();
 if(session.retry)return logAnswer('x','retry',ok);
 if(current.review){
  const reviews=state.grammarReviews??={};
  reviews[id]=recordReviewAnswer(reviews[id]||firstReview(today),ok);
  const answers=(session.reviewAnswers??={})[id]=[...(session.reviewAnswers[id]||[]),ok];
  if(answers.length===REVIEW_SET&&grammarReviewDay(session.rule)<=today)reviews[id]=finishReviewSet(reviews[id],answers,today);
  return logAnswer('r',id,ok,grammarNumber(id,current.q));
 }
 const wasPassed=ruleStatus(id).passed;
 state.grammarProgress??={};
 state.grammarProgress[id]=recordGrammarAnswer(state.grammarProgress[id],ok,id);
 session.justPassed=!wasPassed&&ruleStatus(id).passed;
 if(session.justPassed){bonusXp(XP_REWARDS.rulePassed);(state.grammarReviews??={})[id]=firstReview(today)}
 logAnswer('g',id,ok,grammarNumber(id,current.q));
}
function noteMissedGrammar(){
 const {prompt='',answer:correct,q}=session.current,completed=completedSentence(prompt,correct),spoken=grammarSpeech(prompt,correct);
 session.missed?.push((completed?`${completed} ${speakButton(spoken)}`:`<span lang="de">${esc(prompt)}</span> → <strong lang="de">${esc(correct)}</strong>`)+translationLine(grammarEnglish(prompt,correct)));
 session.missedItems?.push(session.type==='guided'?{rule:session.rule,q}:session.items[session.index]);
}
function spokenAnswer(){
 const current=session.current,kind=itemKind();
 if(kind==='words')return current.word.de;
 if(kind==='recall')return current.spoken||'';
 if(kind==='extra')return current.clip?'':current.solution;
 if(kind==='dictation')return current.dictation.de;
 if(kind==='unit'){const item=session.items[session.index];return item.step==='word'?item.word.de:item.step==='cloze'?grammarSpeech(item.de,item.answer):item.accept[0]}
 return grammarSpeech(current.prompt||'',current.answer);
}
function answer(value,button){
 if(session.locked||session.current.awaitingAudio)return;
 const current=session.current,kind=itemKind();
 // A blank typed answer or an empty build is a mis-tap: it must not cost a check day.
 if(current.error&&!current.selected)return;
 if(current.kind!=='choice'&&!String(value).trim()){$('#typed')?.focus?.();return}
 const grade=gradeAnswer(value),slip=!grade.ok&&Boolean(grade.slip),ok=grade.ok||slip,second=current.firstTry!==undefined;
 session.locked=true;
 if(!second)countAnswer(ok,current.kind==='type'&&!slip?XP_REWARDS.typed:XP_REWARDS.choice);
 if(kind==='words'){
  $('#knowWord').disabled=true;
  // An equivalent word answers the prompt; the credit stays with the word this card practises.
  const word=current.word,wasLearned=isWordLearned(word),before=wordCorrect(word),wasDue=isCheckDue(word);
  if(!wasLearned){
   if(ok)(state.wordCorrectCounts??={})[word.id]=before+1;
   state.wordMastery[word.id]=Math.round(wordCorrect(word)/WORD_TARGET*100);
  }
  current.justLearned=!wasLearned&&isWordLearned(word);
  if(current.justLearned){session.learned=(session.learned||0)+1;bonusXp(XP_REWARDS.wordLearned)}
  const elapsed=scheduleCheck(word,ok,wasLearned);
  logAnswer(wasDue?'c':'w',word.id,ok,wasDue?elapsed??0:before);
  // The round summary lists what actually moved, not a percentage.
  const move=current.justLearned?`Learned · +${XP_REWARDS.wordLearned} XP`:wasDue?(ok?'Remembered':'Needs practice'):ok&&!wasLearned?`${before}/${WORD_TARGET} → ${wordCorrect(word)}/${WORD_TARGET} correct`:'';
  if(move)(session.moves??=[]).push(`${germanWord(word.de)} <span>${esc(move)}</span>`);
  if(!ok){
   session.missed?.push(`${germanWord(word.de)} ${speakButton(word.de)} — ${esc(word.en)}`);
   session.missedItems?.push(word);
  }
 }else if(kind==='order'){
  logAnswer('x','order',ok);
  if(!ok){
   const sentence=current.answer;
   session.missed.push(`<span lang="de">${esc(sentence)}</span> ${speakButton(sentence)}${translationLine(GRAMMAR_EN[sentence])}`);
   session.missedItems.push(session.items[session.index]);
  }
 }else if(kind==='recall'){
  stopPlayback();
  const ref=session.items[session.index];
  if(!ok&&ref.id.startsWith('article:')){
   current.why=genderTip(current.solution.slice(4),current.answer)||`Say “${current.solution}” aloud, then cover the article and try to recall it.`;
  }
  logAnswer('x',session.retry?'retry':ref.id,ok);
  if(!ok){session.missed.push(recallFeedback(current));session.missedItems.push({id:ref.id})}
 }else if(kind==='extra'&&second){
  logAnswer('x','retry',ok);
 }else if(kind==='extra'){
  stopPlayback();
  if(!session.retry&&(!session.filters||current.evidence)&&session.index===session.items.length-1){
   const best=state.lessonBest??={};
   best[session.lesson]=Math.max(best[session.lesson]??0,session.roundCorrect);
  }
  logAnswer('x',session.retry?'retry':current.reading?'read:'+current.id:current.id,ok);
  if(current.clip)bindTranscript(current);
  if(!ok){session.missed.push(extraFeedback(current));session.missedItems.push({id:current.id})}
  if(current.evidence){
   const text=LESSONS[session.lesson].text;
   $('#passage').innerHTML=esc(text).replace(esc(current.evidence),'<mark>'+esc(current.evidence)+'</mark>');
  }
 }else if(kind==='unit'||kind==='dictation'){
  // Optional practice: its own record and the answer log, never word ladders or grammar scores.
  if(!session.retry&&session.index===session.items.length-1){
   const key=kind==='unit'?'unit:'+session.unit.id:'dictation',[correct,answered,rounds]=state.practice?.[key]||[0,0,0];
   (state.practice??={})[key]=[correct+session.roundCorrect,answered+session.roundAnswered,rounds+1];
   if(kind==='unit'){
    const best=state.lessonBest??={};
    best[key]=Math.max(best[key]??0,session.roundCorrect);
   }
  }
  logAnswer(kind==='unit'?'u':'d',kind==='unit'?session.unit.id:0,ok);
  if(!ok){
   const item=session.items[session.index],text=kind==='dictation'?item.de:item.step==='word'?item.word.de:item.step==='cloze'?grammarSpeech(item.de,item.answer):item.accept[0];
   session.missed.push(`<span lang="de">${esc(text)}</span> ${speakButton(text)}${translationLine(kind==='dictation'?item.en:item.step==='word'?item.word.en:item.en||item.task)}`);
   session.missedItems.push(item);
  }
 }else{
  if(second)logAnswer('s',session.rule.id,ok,grammarNumber(session.rule.id,current.q));
  else{recordGrammar(ok);if(!ok)noteMissedGrammar()}
  if(!current.review)$('#grammarProgress').innerHTML=topicMeter(session.rule.id);
 }
 // Record and save the first miss before offering a correction. Exit resumes after this item.
 save();persistSession(session.index+1);
 if(!ok&&!second&&current.kind==='type'&&(kind==='grammar'||current.retryHint)){
  current.firstTry=value;session.locked=false;
  const feedback=$('#feedback');feedback.className='feedback hint';
  feedback.innerHTML=`<div><strong>Not quite — try once more</strong><br>${esc(current.retryHint||hintFor(value))}<br><span class="word-progress">Only your first try counts.</span></div>`;
  document.querySelectorAll('[data-input]').forEach(button=>button.disabled=true);
  const input=$('#typed');if(input){input.select?.();input.focus?.()}
  feedback.scrollIntoView?.({block:'nearest'});
  return;
 }
 if(button){
  button.classList.add(ok?'correct':'wrong');
  document.querySelectorAll('.choice').forEach(b=>{if(matchesAnswer(b.dataset.answer))b.classList.add('correct');b.disabled=true});
 }
 document.querySelectorAll('.letter,#checkBuilt,#undoLetter,#clearLetters,#answerForm button,#typed,.repair button,#asText').forEach(b=>b.disabled=true);
 if(current.audio)$('#readInstead').disabled=true;
 const feedback=$('#feedback');feedback.className='feedback '+(ok?'good':'bad');
 const heading=second?(ok?'Corrected':'Not quite'):slip?'Almost — mind the spelling':ok?'Richtig!':'Not quite';
 feedback.innerHTML=`<div><strong>${heading}</strong><br>${second&&ok?'Right on the second try. Only the first try counts toward the score. ':''}${slip?`You typed <span lang="de">${esc(value.trim())}</span>. `:''}${answerFeedback(ok,value,grade)}${ok||current.why||kind==='recall'?'':mistakeNote(value)}</div><button class="primary" id="next" title="Enter">Continue</button>`;
 const ruleNote=$('#ruleNote');if(ruleNote)ruleNote.hidden=ok&&!second;
 if(current.pair)document.querySelectorAll('[data-compare]').forEach(button=>{
  button.onclick=()=>playRecording(contrastRecording(button.dataset.compare));
 });
 autoSpeak(spokenAnswer());
 $('#next').onclick=()=>{session.index++;session.locked=false;renderCurrent()};
 $('#next').focus?.({preventScroll:true});feedback.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
function bonusXp(reward){state.xp+=reward;session.roundXp=(session.roundXp||0)+reward}
function countAnswer(ok,reward){
 state.answered++;
 session.roundAnswered=(session.roundAnswered||0)+1;
 if(session.type==='grammar')session.answered=(session.answered||0)+1;
 if(ok){state.correct++;session.roundCorrect++;session.roundXp=(session.roundXp||0)+reward;state.xp+=reward}
 state.activity[new Date().getDay()?new Date().getDay()-1:6]++;recordActivity();
}
// Word-order puzzles reuse complete grammar sentences: every A1 topic plus any topic already started.
function orderSentences(){
 const seen=new Set();
 return RULES.filter(rule=>rule.level==='A1'||ruleStatus(rule.id).attempts).flatMap(rule=>rule.qs.map(q=>({rule,sentence:grammarSpeech(q[0],q[1])}))).filter(({sentence})=>{
  const size=sentence.split(' ').length;
  if(seen.has(sentence)||!/^[A-ZÄÖÜ].*[.!?]$/.test(sentence)||/[_…—/()":;]/.test(sentence)||size<4||size>9)return false;
  seen.add(sentence);return true;
 });
}
function startOrder(){const pool=orderSentences();startOrderRound(shuffle(pool).slice(0,8),pool)}
function startOrderRound(items,pool,options={}){
 beginSession({type:'order',pool,items,index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[],...options});
}
function renderOrderQuestion(){
 if(session.index>=session.items.length)return finishSession();
 const {rule,sentence}=session.items[session.index],end=sentence.slice(-1),words=sentence.slice(0,-1).split(' ');
 let opts=shuffle(words);
 while(opts.join(' ')===words.join(' '))opts=shuffle(words);
 // ponytail: accepts only orders found in the sentence bank; a valid but unlisted order (e.g. swapped objects) counts as wrong.
 const tokens=s=>normalise(s).split(' ').sort().join(' ');
 const accept=new Set(session.pool.filter(other=>other.sentence.slice(-1)===end&&tokens(other.sentence)===tokens(sentence)).map(other=>normalise(other.sentence)));
 session.current={answer:sentence,kind:'letters',sep:' ',opts,accept:accept.add(normalise(sentence))};
 practiceShell(`<div class="prompt-label">${session.retry?'Mistake retry · ':''}Build the ${{'?':'question','!':'command'}[end]||'sentence'} · ${esc(rule.title)}</div>${firstTip('order')?'<p class="prompt-hint">Tap the words in order.</p>':''}${tileBoard(opts,true)}`);
 bindLetters(session.current,end==='.'?'':end);
}
// Matching reviews words already met (topped up with new A1 words) and never repeats an English meaning.
const MATCH_BOARDS=3,MATCH_PAIRS=5;
function matchBoards(){
 const pool=[...shuffle(WORDS.filter(word=>wordCorrect(word)>0&&!isWordKnown(word))),...shuffle(pendingWords(WORDS).filter(word=>!wordCorrect(word)&&word.level==='A1'))];
 const used=new Set(),picked=[];
 for(const word of pool){
  const meanings=meaningsOf(word,word.en);
  if(meanings.some(meaning=>used.has(meaning)))continue;
  meanings.forEach(meaning=>used.add(meaning));
  if(picked.push(word)===MATCH_BOARDS*MATCH_PAIRS)break;
 }
 return Array.from({length:MATCH_BOARDS},(_,i)=>picked.slice(i*MATCH_PAIRS,(i+1)*MATCH_PAIRS)).filter(board=>board.length>1);
}
function startMatch(){
 const items=matchBoards();
 if(!items.length)return startWords();
 beginSession({type:'match',items,index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[]});
}
function renderMatchBoard(){
 if(session.index>=session.items.length)return finishSession();
 const board=session.items[session.index];
 const column=side=>`<div class="match-column"${side==='de'?' lang="de"':''}>${shuffle(board).map(word=>`<button class="match-tile" data-side="${side}" data-id="${word.id}">${esc(word[side])}</button>`).join('')}</div>`;
 session.current={kind:'match',pick:null,left:board.length};
 practiceShell(`<div class="prompt-label">Match the pairs · tap a German word, then its meaning</div><div class="match-grid">${column('de')}${column('en')}</div>`);
 document.querySelectorAll('.match-tile').forEach(button=>button.onclick=()=>pickMatch(button));
}
function pickMatch(button){
 const current=session.current,picked=current.pick;
 if(button.disabled||current.left===0)return;
 if(!picked||picked.dataset.side===button.dataset.side){picked?.classList.remove('selected');button.classList.add('selected');current.pick=button;return}
 current.pick=null;picked.classList.remove('selected');
 const ok=picked.dataset.id===button.dataset.id,german=picked.dataset.side==='de'?picked:button;
 const word=WORDS.find(w=>String(w.id)===german.dataset.id);
 countAnswer(ok,XP_REWARDS.choice);logAnswer('x','match',ok);
 if(ok){
  [picked,button].forEach(tile=>{tile.classList.remove('wrong');tile.classList.add('correct');tile.disabled=true});
  current.left--;autoSpeak(word.de);
 }else{
  [picked,button].forEach(tile=>{tile.classList.add('wrong');setTimeout(()=>tile.classList.remove('wrong'),700)});
  const line=`${germanWord(word.de)} ${speakButton(word.de)} — ${esc(word.en)}`;
  if(!session.missed.includes(line))session.missed.push(line);
 }
 save();
 if(current.left)return;
 const feedback=$('#feedback');feedback.className='feedback good';
 feedback.innerHTML=`<div><strong>All matched!</strong></div><button class="primary" id="next" title="Enter">Continue</button>`;
 $('#next').onclick=()=>{session.index++;renderMatchBoard()};$('#next').focus?.({preventScroll:true});
}
// Keep the score and next action visible. Details include mistakes, topic scores and word steps.
function finishSession(){
 if(session.type==='grammar')return finishGrammar();
 if(session.type!=='match')clearSession();
 const {type}=session,attempted=session.roundAnswered??session.items.length;
 const allRight=attempted&&session.roundCorrect===attempted,mostlyRight=session.roundCorrect*5>=attempted*4;
 const eyebrow=session.retry?'Mistake retry complete':type==='guided'?'Today’s practice complete':type==='unit'?`${allRight?'✓ Completed':'Round finished'} · ${esc(session.unit.title)}`:session.filters?.challenge?'Listening round complete':type==='extra'||type==='recall'?esc(sessionTitle(session))+' complete':type==='dictation'?'Listening complete':'Round complete';
 const grammarItems=type==='guided'&&!session.retry?session.items.filter(item=>item.rule):[];
 const grammarRule=grammarItems[0]?.rule,review=Boolean(grammarItems[0]?.review);
 const grammarSummary=grammarRule&&!review?`<p class="grammar-score"><span class="meter-label">Topic score · ${esc(grammarRule.title)}</span>${ruleScore(ruleStatus(grammarRule.id))}</p>`:'';
 const followUp=type==='extra'&&LESSONS[session.lesson].followUp;
 const challenge=!session.retry&&(session.filters?.challenge
  ?session.items.some(item=>item.reading)?'Transcript used. Try again by ear to finish the listening challenge.':'Listening challenge complete · all six by ear.'
  :session.mode==='fixes'?plural(session.roundCorrect,'grammar mistake')+' corrected out of three.':'');
 const details=grammarSummary+(followUp?`<p class="dialogue"><strong>Try saying it aloud</strong><br>${esc(followUp)}</p>`:'')+conversationCard();
 const again={guided:'Next round',extra:session.filters?'Next round':'Practise again',unit:'Practise this unit again',dictation:'Listen again'}[type]||'Practise again';
 content.innerHTML=`<div class="practice-wrap"><section class="practice session-end"><span class="eyebrow">${eyebrow}</span><h1>${!attempted?'All set.':session.retry&&allRight?'Mistakes revisited!':mostlyRight?'Sehr gut!':'Keep building.'}</h1>${roundScore(attempted)}${challenge?`<p class="mastery-note">${esc(challenge)}</p>`:''}${roundDetails(details)}<div class="session-actions">${retryButton()}<button class="${session.missedItems?.length?'secondary':'primary'}" id="again">${again}</button><button class="secondary" id="done">Done</button></div></section></div>`;
 if(type==='recall'&&['missed','fixes','articles'].includes(session.mode))$('#again').hidden=!personalChallenges(state.answerLog,state.knownWordIds)[session.mode].length;
 const nextPlan=type==='guided'?planRound():null;
 if(nextPlan)$('#again').hidden=!roundItems(nextPlan).length;
 $('#again').onclick=()=>type==='recall'?startRecall(session.mode):type==='order'?startOrder():type==='match'?startMatch():type==='guided'?startGuidedRound(nextPlan):type==='unit'?startUnit(session.unit.id):type==='dictation'?startDictation():type==='extra'?session.filters?startPractice(session.filters):startExtra(session.lesson):session.weak?startWeakRound():startWords(session.pool,session.graduated);
 $('#done').onclick=()=>go(type==='order'?'grammar':session.guided||type==='recall'||type==='extra'||type==='unit'||type==='dictation'?'today':session.weak||session.graduated?'progress':'words');bindRetry();bindConversation();
}
// A unit: a few of its words recalled (the ones you know best first, since a unit uses known words),
// then gaps in context, sentences from English and a short conversation.
function unitItems(unit){
 const words=unit.words.map(de=>WORDS.find(word=>word.de===de)).filter(Boolean).sort((a,b)=>wordCorrect(b)-wordCorrect(a)).slice(0,UNIT_WORDS_ASKED);
 return [...words.map(word=>({step:'word',word})),...unit.cloze.map(item=>({step:'cloze',...item})),...unit.build.map(item=>({step:'build',...item})),...unit.talk.map(item=>({step:'talk',...item}))];
}
function startUnit(id){const unit=UNITS.find(entry=>entry.id===id);if(unit)beginSession({type:'unit',unit,items:unitItems(unit),index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[]})}
const UNIT_STEPS={word:'Words',cloze:'In context',build:'Say it in German',talk:'Conversation'};
function renderUnitQuestion(){
 if(session.index>=session.items.length)return finishSession();
 const item=session.items[session.index],label=`<div class="prompt-label">${roundLabel()}${esc(session.unit.title)} · ${UNIT_STEPS[item.step]}</div>`,typedHint='Capitals and punctuation don’t matter · ae, oe, ue and ss accepted';
 let body=label;
 if(item.step==='word'){session.current={kind:'type',answer:item.word.de,word:item.word,vocab:true,strict:true};body+=promptBox(meaningCue(item.word))+(promptClue(item.word)?`<p class="prompt-hint">${esc(promptClue(item.word))}</p>`:'')+typedInput('Type in German…',WORD_HINT)}
 if(item.step==='cloze'){session.current={kind:'choice',answer:item.answer,prompt:item.de,why:item.why};body+=promptBox(item.de,'de')+choiceButtons(shuffle([item.answer,...item.options]),'de')}
 if(item.step==='build'){session.current={kind:'type',answer:item.accept[0],sentences:item.accept};body+='<p class="prompt-hint">Write this in German:</p>'+promptBox(item.en)+typedInput('Type the German sentence…',typedHint)}
 if(item.step==='talk'){session.current={kind:'type',answer:item.accept[0],sentences:item.accept};body+=`<div class="dialogue" id="prompt"><p class="npc" lang="de"><span class="npc-label" lang="en">They say</span>${esc(item.npc)} ${speakButton(item.npc)}</p><p class="translation" lang="en">${esc(item.npcEn)}</p><p class="task"><strong>Your turn:</strong> ${esc(item.task)}</p></div>`+typedInput('Reply in German…',typedHint)}
 practiceShell(body);bindAnswerInputs();
 if(item.step==='talk')autoSpeak(item.npc);
}
// Optional rounds share the usual answer, retry and resume paths. Save only question
// references, so a resumed card still uses the reviewed content and recordings.
const RECALL_TITLES={
 pictures:'Picture vocabulary',sounds:'Sound contrasts',clues:'Guess the word',compounds:'Compound words',
 missed:'Revisit five missed words',articles:'Recall ten articles',fixes:'Correct three grammar mistakes',listening:'Finish a listening round',
};
function challengeCards(card){
 const goals=personalChallenges(state.answerLog,state.knownWordIds);
 const goal=(key,icon,reason)=>goals[key]?.length||goals[key]===true?card(icon,key,RECALL_TITLES[key],reason):'';
 return [
  goal('missed','5','Words you missed in vocabulary or spaced checks'),
  goal('fixes','3','Try the exact questions you missed again'),
  goal('articles','10','Choose der, die or das for nouns you’ve practised'),
  goal('listening','♪','Six questions by ear · AI voice'),
 ].filter(Boolean);
}
function recallMenu(card){
 const game=(key,icon,text)=>card(`<span class="topic-icon">${icon?topicIcon(icon):speakerIcon(false)}</span>`,key,RECALL_TITLES[key],text);
 return `<div class="section-head"><h2>Recognise and recall</h2></div>
 <div class="lesson-grid">
 ${game('pictures','Colors',`${PICTURES.flat().length} nouns · 8 per round`)}
 ${game('sounds',null,'Which word did you hear? · 5 sound pairs · AI voice')}
 ${game('clues','Questions','Name 5 things from German clues')}
 ${game('compounds','Connectors','Join nouns and choose their articles · 6 questions')}
 </div>`;
}
function startRecall(mode){
 const goals=personalChallenges(state.answerLog,state.knownWordIds);
 if(mode==='listening')return goals.listening?startPractice({bank:'cafe',challenge:true}):go('today');
 const ids=mode==='articles'?shuffle(goals.articles).slice(0,10):goals[mode]||recallDeck(mode,state.answerLog,shuffle);
 if(!ids.length)return go('today');
 beginSession({type:'recall',mode,items:ids.map(id=>({id})),index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[]});
}
function recallFeedback(q,compare=false){
 if(q.fix){
  const sentence=completedSentence(q.prompt,q.answer);
  return (sentence||`<span lang="de">${esc(q.prompt)}</span> → <strong lang="de">${esc(q.answer)}</strong>`)+translationLine(grammarEnglish(q.prompt,q.answer))+`<p class="mistake-note">${esc(q.why)}</p>`;
 }
 if(q.pair){
  const choices=q.pair.words.map((word,i)=>{
   const label=`<span lang="de">${esc(word)}</span> · ${esc(q.pair.meanings[i])}`;
   return compare&&q.audio?`<button class="secondary" data-compare="${esc(word)}">${speakerIcon(false)}${label}</button>`:label;
  });
  return `${germanWord(q.answer)}<p class="mistake-note">${esc(q.why)}</p><div class="listen">${choices.join(compare&&q.audio?'':' / ')}</div>`;
 }
 return `${germanWord(q.solution)} ${speakButton(q.spoken)}${translationLine(q.en)}${q.why?`<p class="mistake-note">${esc(q.why)}</p>`:''}`;
}
const PICTURE_SYNONYMS={'das Fahrrad':'das Rad','die Orange':'die Apfelsine','der Bus':'der Omnibus','die Kartoffel':'der Erdapfel'};
function pictureCue(word,view){
 return `<div class="picture-cue" id="pictureCue" aria-live="polite"><img width="256" height="192" alt="Object to name. Use the English prompt for a text description." src="/pictures/${word.id}-${view}.svg"${session.textMode?' hidden':''}><span${session.textMode?'':' hidden'} lang="en">${esc(meaningCue(word))}</span></div>
   <button id="asText" class="link cue-toggle">${session.textMode?'Use picture':'Use English instead'}</button>`;
}
function bindPicture(q){
 const image=$('#pictureCue img'),text=$('#pictureCue span'),toggle=$('#asText');
 const switchCue=useText=>{
  session.textMode=useText;image.hidden=useText;text.hidden=!useText;
  toggle.textContent=useText?'Use picture':'Use English instead';
  if(!session.locked)persistSession();
 };
 toggle.onclick=()=>switchCue(!session.textMode);
 image.onerror=()=>{if(session?.current===q){image.hidden=true;text.hidden=false;toggle.hidden=true}};
 if(image.complete&&!image.naturalWidth)image.onerror();
}
function renderRecall(){
 stopPlayback();
 if(session.index>=session.items.length)return finishSession();
 const ref=session.items[session.index],id=ref.id;
 const q=session.current={kind:'choice'};
 const articleChoices=['der','die','das'];
 let task='',body='';
 if(id.startsWith('pic-')){
  const [,key,step]=id.split('-'),word=WORD_BY_ID.get(Number(key));
  const [article,noun]=word.de.split(' ');
  task={pick:'Choose the German word',article:'Choose the article',build:'Build the noun',type:'Type the German noun'}[step];
  q.solution=q.spoken=word.de;q.en=word.en;
  body=pictureCue(word,step==='type'?2:1);
  if(step==='pick'){
   q.answer=word.de;
   const others=PICTURES.find(group=>group.includes(word.id)).filter(n=>n!==word.id);
   body+=choiceButtons(shuffle([word.id,...shuffle(others).slice(0,3)].map(n=>WORD_BY_ID.get(n).de)),'de');
  }else if(step==='article'){
   q.answer=article;
   body+=promptBox('___ '+noun,'de')+choiceButtons(articleChoices,'de');
  }else if(step==='build'){
   q.kind='letters';q.answer=noun;q.opts=shuffle([...noun]);
   body+=tileBoard(q.opts);
  }else{
   q.kind='type';q.answer=word.de;q.nouns=[word.de,...equivalents(word).map(other=>other.de)];
   if(PICTURE_SYNONYMS[word.de])q.nouns.push(PICTURE_SYNONYMS[word.de]);
   body+=typedInput('Singular noun…',WORD_HINT,'pictureCue');
  }
 }else if(id.startsWith('clue-')){
  const item=CLUES.find(entry=>entry.id===id);
  task='What am I?';
  q.kind='type';q.answer=q.solution=q.spoken=item.de;q.en=item.en;q.nouns=[item.de,...(item.accept||[])];
  body=`<ol id="prompt" class="passage clue-list" lang="de">${item.clues.map(line=>`<li>${esc(line)}</li>`).join('')}</ol>`+
   typedInput('German noun…',WORD_HINT);
 }else if(id.startsWith('join-')){
  const article=id.endsWith('-article'),item=COMPOUNDS.find(entry=>entry.id===(article?id.slice(0,-8):id));
  const [gender,noun]=item.de.split(' ');
  task=article?'Which article fits?':'Join the nouns in this order';
  q.en=item.en;
  q.answer=article?gender:noun;
  q.solution=q.spoken=article?item.de:noun;
  // Save the gender explanation until the article has been answered.
  if(article)q.why=item.why;
  const prompt=article?'___ '+noun:item.parts.map(part=>part.slice(4)).join(' + ');
  body=promptBox(prompt,'de')+`<p class="prompt-hint">${esc(q.en)}</p>`+choiceButtons(article?articleChoices:shuffle([noun,...item.wrong]),'de');
 }else if(id.startsWith('sound-')||id.startsWith('meaning-')){
  const file=id.split('-')[1],pair=CONTRASTS.find(entry=>entry.words.some(w=>soundFile(w)===file));
  const i=pair.words.findIndex(w=>soundFile(w)===file);
  q.answer=q.solution=pair.words[i];q.pair=pair;q.why=pair.tip;
  q.reading=id.startsWith('meaning-');
  task=q.reading?'Text practice · choose the matching word':'Which word did you hear?';
  if(q.reading)body=promptBox(pair.meanings[i],'en');
  else{
   q.audio=contrastRecording(q.answer);
   body=listeningControls('Use meaning instead');
  }
  body+=choiceButtons(shuffle(pair.words),'de');
 }else if(id.startsWith('fix:')){
  const [,ruleId,number]=id.split(':'),rule=RULES.find(r=>r.id===ruleId);
  const [prompt,answer,wrong]=grammarQuestion(ruleId,Number(number));
  task=rule.title;
  Object.assign(q,{fix:true,prompt,answer,why:rule.tip,spoken:grammarSpeech(prompt,answer)});
  body=promptBox(prompt,'de')+(prompt.split('___').length===3?'<p class="prompt-hint">Fill both gaps. A dash (—) leaves a gap empty.</p>':'')+choiceButtons(shuffle([answer,...wrong]),'de');
 }else{
  const word=WORD_BY_ID.get(Number(id.split(':')[1])),article=id.startsWith('article:');
  q.solution=q.spoken=word.de;q.en=word.en;
  if(article){
   task='Choose the article';q.answer=word.de.split(' ')[0];
   body=promptBox('___ '+word.de.slice(4),'de')+`<p class="prompt-hint">${esc(meaningCue(word))}</p>`+choiceButtons(articleChoices,'de');
  }else{
   task='Type the German word';q.kind='type';q.answer=word.de;q.vocab=true;q.word=word;
   body=promptBox(meaningCue(word),'en')+`<p class="prompt-hint">${esc(promptClue(word))}</p>`+typedInput('Type in German…',WORD_HINT);
  }
 }
 practiceShell(`<div class="prompt-label">${roundLabel()}${esc(RECALL_TITLES[session.mode])}</div><h2 class="recall-task">${esc(task)}</h2>${body}`);
 bindAnswerInputs();
 if(q.kind==='letters')bindLetters(q);
 if(id.startsWith('pic-'))bindPicture(q);
 if(q.audio)bindListening(q.audio,()=>{
  if(session.locked)return;
  ref.id=id.replace('sound-','meaning-');renderRecall();
 });
}

function startPractice(filters){
 const {bank,level,topic}=filters;
 const pool=shuffle(practicePool(bank,level,topic));
 const known=new Set(WORDS.filter(w=>isWordKnown(w)||isWordLearned(w)).map(w=>w.id));
 const picks=selectPractice(pool,bank,state.answerLog,known);
 if(!picks.length)return renderToday();
 if(bank==='reading')return startExtra(picks[0].id,filters);
 startExtra(bank,filters,shuffle(picks));
}
function startExtra(lesson,filters,items=LESSONS[lesson].items){
 beginSession({type:'extra',lesson,filters,items:items.map(({id,clip})=>filters?.challenge&&clip<=6?{id,otherVoice:true}:{id}),index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[]});
}
let recording=null;
function stopPlayback(){
 recording?.pause();recording=null;
 speech?.cancel();
}
function listeningControls(alternative,voices=false){
 return `<div class="listen"><button class="primary" id="playAudio">${speakerIcon(false)} Play</button><button class="secondary" id="playSlow">Play slowly</button>${voices?'<button class="secondary" id="otherVoice">Other voice</button>':''}<button class="link" id="readInstead">${alternative}</button></div><div id="audioStatus" role="status"></div>`;
}
function contrastRecording(de){return {de,file:'/audio/phase2/'+soundFile(de)+'.mp3'}}
function bindListening(item,alternative){
 const ref=session.items[session.index];
 session.current.awaitingAudio=true;
 document.querySelectorAll('.choice').forEach(button=>button.disabled=true);
 $('#playAudio').onclick=()=>playRecording(item);
 $('#playSlow').onclick=()=>playRecording(item,true);
 $('#readInstead').onclick=alternative;
 if(item.clip<=6)$('#otherVoice').onclick=()=>{
  ref.otherVoice=!ref.otherVoice;
  if(!session.locked)persistSession();
  playRecording(item);
 };
 if(ref.reading)alternative();
 else playRecording(item);
}
// Once graded, reviewing the transcript must leave the listening result and saved next question alone.
function bindTranscript(item){
 const button=$('#readInstead'),text=$('#transcript');
 text.textContent=item.de;
 button.setAttribute('aria-controls','transcript');
 const show=visible=>{
  text.hidden=!visible;
  button.textContent=visible?'Hide transcript':'Show transcript';
  button.setAttribute('aria-expanded',String(visible));
 };
 show(Boolean(item.reading));
 button.onclick=()=>show(text.hidden);
}
function enableListeningAnswers(current){
 if(session?.current!==current||session.locked)return;
 current.awaitingAudio=false;
 document.querySelectorAll('.choice').forEach(button=>button.disabled=false);
}
function playRecording(item,slow=false){
 stopPlayback();
 const current=session.current;
 const status=message=>{if(session?.current===current&&!current.reading)$('#audioStatus').textContent=message};
 const unavailable=()=>status(session?.locked?'Audio unavailable.':item.file?'Audio unavailable. Switch to meaning practice.':'Audio unavailable. Choose Read instead to continue.');
 status('');
 const fallback=()=>{
  if(!canDictate())return unavailable();
  status('Using your device’s German voice.');
  speak(item.de,slow?0.6:0.9,()=>enableListeningAnswers(current),event=>{
   if(event.error!=='canceled'&&event.error!=='interrupted')unavailable();
  });
 };
 if(!window.Audio)return fallback();
 const other=item.clip<=6&&session.items[session.index].otherVoice;
 const clip=recording=new window.Audio(item.file||`/audio/${other?'phase2/':''}${item.clip<=6?'cafe':'listen'}-${item.clip}.mp3`);
 clip.onplaying=()=>{if(clip===recording)enableListeningAnswers(current)};
 clip.playbackRate=slow?0.75:1;
 clip.play().catch(error=>{
  if(clip!==recording)return;
  if(error.name==='NotAllowedError')status('Press Play to hear the question.');
  else fallback();
 });
}
function extraFeedback(item){
 const answer=item.clip||item.evidence?`<br>Answer · <strong lang="${item.english?'en':'de'}">${esc(item.answer)}</strong>`:'';
 return `<strong lang="de">${esc(item.solution)}</strong>${translationLine(item.en)}${answer}<p class="mistake-note">${esc(item.why)}</p>`;
}
function renderExtra(){
 if(session.index>=session.items.length){stopPlayback();return finishSession()}
 const lesson=LESSONS[session.lesson],item=EXERCISES.get(session.items[session.index].id).item;
 const {de,options,gaps,error,clip}=item;
 let solution=item.evidence||item.answer;
 if(clip)solution=de;
 else if(gaps){let i=0;solution=de.replaceAll('___',()=>gaps[i++])}
 else if(de&&(options||error))solution=de.replace(error||'___',item.answer);
 session.current={...item,answer:gaps?gaps.join(' '):item.answer,solution,kind:options||gaps?'choice':'type'};
 const label=clip?(session.filters?.challenge?'By ear · '+item.topic:item.topic):lesson.text?lesson.topic:error?'Find the mistake':options||gaps?'Fill the gaps':'Rewrite';
 let body=`<div class="prompt-label">${roundLabel()}${esc(lesson.title)} · ${esc(item.level||lesson.level)} · ${esc(label)}</div>`;
 if(lesson.text){
  const source=lesson.url?` · <a href="${esc(lesson.url)}" target="_blank" rel="noopener noreferrer">${esc(lesson.source)}</a>`:'';
  const fiction=lesson.topic==='Everyday'||session.lesson==='neighbours'?' · Fictional scene':'';
  const help=lesson.gloss.map(([de,en])=>de+' · '+en).join(' · ');
  body+=`<article class="passage"><p lang="de" id="passage">${esc(lesson.text)}</p><small>${esc(help)}${fiction}${source}</small> ${speakButton(lesson.text)}</article>`;
 }
 if(clip)body+=listeningControls('Read instead',clip<=6)+'<div class="passage" id="transcript" lang="de" hidden></div>';
 if(lesson.text||clip)body+=promptBox(item.task,item.german||lesson.text&&options?'de':'en');
 else body+=`<p class="task">${esc(item.task)}</p>`;
 if(gaps){
  const words=shuffle(gaps).map(word=>`<option>${esc(word)}</option>`).join('');
  let gap=0;
  body+=`<form id="gapForm"><p class="passage" lang="de">${esc(de).replaceAll('___',()=>`<select required aria-label="Gap ${++gap}"><option value="">…</option>${words}</select>`)}</p><button class="primary">Check</button></form>`;
 }else{
  if(error)body+=`<div id="prompt" class="repair" lang="de">${de.split(' ').map(word=>`<button class="secondary" aria-pressed="false">${esc(word)}</button>`).join(' ')}</div>`;
  else if(!clip&&!lesson.text)body+=promptBox(de,'de');
  body+=options?choiceButtons(shuffle([item.answer,...options]),item.english?'en':'de'):typedInput(error?'Replacement word…':'Type in German…','Capitals and punctuation don’t matter · ae, oe, ue and ss accepted');
 }
 practiceShell(body);
 if(gaps){
  $('#gapForm').onsubmit=event=>{
   event.preventDefault();
   const selects=[...event.target.querySelectorAll('select')];
   answer(selects.map(select=>select.value).join(' '));
   selects.forEach(select=>select.disabled=true);event.target.querySelector('button').disabled=true;
  };
 }else if(!error)bindAnswerInputs();
 if(error){
  const buttons=document.querySelectorAll('.repair button'),input=$('#typed'),check=$('#answerForm button');
  input.disabled=check.disabled=true;
  buttons.forEach(button=>button.onclick=()=>{
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   session.current.selected=button.textContent;
   input.disabled=check.disabled=false;bindAnswerInputs();
  });
 }
 if(clip)bindListening(item,()=>{
   stopPlayback();session.current.reading=true;
   enableListeningAnswers(session.current);
   session.items[session.index].reading=true;persistSession();
   $('#audioStatus').textContent='';
   bindTranscript(session.current);
 });
}
// Listening: familiar words and short sentences from topics you know, heard and typed.
// The text stays out of the page until the answer is checked.
const DICTATION_SIZE=8;
function dictationItems(){
 const words=shuffle(WORDS.filter(word=>wasPractised(word)&&!isWordKnown(word))).slice(0,DICTATION_SIZE/2).map(word=>({de:word.de,en:word.en,word}));
 const short=shuffle(orderSentences().filter(({sentence})=>sentence.split(' ').length<=6));
 const familiar=short.filter(({rule})=>ruleStatus(rule.id).attempts);
 const count=DICTATION_SIZE-words.length;
 const sentences=(familiar.length>=count?familiar:short).slice(0,count).map(({sentence})=>({de:sentence,en:GRAMMAR_EN[sentence]||''}));
 return shuffle([...words,...sentences]);
}
function startDictation(){if(!canDictate())return renderToday();beginSession({type:'dictation',items:dictationItems(),index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[]})}
function renderDictation(){
 if(session.index>=session.items.length)return finishSession();
 const item=session.items[session.index];
 session.current={kind:'type',answer:item.de,word:item.word,vocab:Boolean(item.word),strict:true,dictation:item};
 practiceShell(`<div class="prompt-label">${roundLabel()}Listening · type what you hear</div><div class="listen" id="prompt" role="group" aria-label="Listen to the German"><button class="primary listen-play" id="playAudio" type="button">${speakerIcon(false)} Play</button><button class="secondary" id="playSlow" type="button">Play slowly</button></div>${typedInput(item.word?'Type the word…':'Type the sentence…',item.word?WORD_HINT:'Capitals and punctuation don’t matter · ae, oe, ue and ss accepted')}`);
 $('#playAudio').onclick=()=>speak(item.de);$('#playSlow').onclick=()=>speak(item.de,0.6);
 bindAnswerInputs();speak(item.de);
}
// Keyboard shortcuts for practice: number keys answer, Enter continues, and
// letter-building accepts typed letters with Backspace to undo.
function practiceKeys(event){
 if(!session||event.ctrlKey||event.metaKey||event.altKey||event.defaultPrevented)return;
 const tag=event.target?.tagName;
 if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
 const next=document.querySelector('#next');
 if(event.key==='Enter'&&next&&tag!=='BUTTON'){event.preventDefault();next.click();return}
 if(session.locked)return;
 if(/^[1-9]$/.test(event.key)){const choice=document.querySelectorAll('.choice')[Number(event.key)-1];if(choice&&!choice.disabled){event.preventDefault();choice.click()}return}
 if(session.current?.kind!=='letters')return;
 if(event.key==='Backspace'){event.preventDefault();session.current.undo?.();return}
 if(event.key==='Enter'&&tag!=='BUTTON'){event.preventDefault();document.querySelector('#checkBuilt')?.click();return}
 if(event.key.length===1){const tile=[...document.querySelectorAll('.letter')].find(b=>!b.disabled&&b.dataset.letter.toLowerCase()===event.key.toLowerCase());if(tile){event.preventDefault();tile.click()}}
}
async function loadAccount(){
  const copy=readDeviceCopy();
  try{
    const response=await fetch('/api/auth/me',{cache:'no-store'}).catch(()=>null);
    if(!response&&!copy?.account)throw new Error('You’re offline. Connect once while signed in to use the app offline.');
    if(response&&!response.ok)throw new Error('Cannot load your account.');
    account=response?(await response.json()).user:copy.account;
    if(account){
      [draft=null,...otherDrafts]=await claimDrafts(account.id);
      const data=response?await fetchAccountProgress():null;
      if(data)loadSavedProgress(data);
      const local=draft?.copy??(data||copy?.dirty||!copy?.state?null:copy);
      if(!data&&!local)throw new Error('Your unsent progress is open in another tab. Continue there, or close it and reload.');
      // An offline launch from a legacy copy has no account cache yet. Record the account without a saved base,
      // so later offline launches still find its drafts once the legacy copy has moved into one.
      if(!data&&!readStored(DEVICE_COPY))cacheProgress(null,local.revision);
      if(local){
        state={...structuredClone(defaultState),...upgradeProgress(local.state)};
        revision=local.revision;sent=local.sent??null;dirty=Boolean(draft);draftSaved=dirty;
      }
      if(draft&&data&&revision!==data.revision){
        // The tab closed before its last save answered, but that save reached the account.
        if(landed(sent,data)){revision=data.revision;sent=null;if(sameProgress(state,data.progress))finishDraft()}
        else conflict=true;
      }
      offlineStart=!response;
      const name=document.createElement('span');name.textContent=account.email;
      const button=document.createElement('button');button.className='sound-toggle';button.textContent='Sign out';button.onclick=signOut;
      $('#account').replaceChildren(name,button);
    }else{
      // Signed out elsewhere: forget the account copy unless it still holds answers to send after signing in.
      dropDeviceCache();
      try{
        const stored=JSON.parse(localStorage.getItem('wortwerk-guest-progress')||'null');
        state=stored?{...structuredClone(defaultState),...upgradeProgress(stored)}:structuredClone(defaultState);
        // Persist the upgrade through the normal save path so storage failures surface once.
        if(stored&&(stored.xpVersion!==XP_VERSION||stored.grammarVersion!==GRAMMAR_VERSION||stored.vocabularyVersion!==VOCABULARY_VERSION)){scheduleLearnedWords();save()}
      }catch{state=structuredClone(defaultState)}
      $('#account').innerHTML='<a class="sound-toggle" href="/sign-in">Sign in<span class="account-register">&nbsp;/ Register</span></a>';
    }
    scheduleLearnedWords();
    ready=true;updateChrome();go(currentView);
    if(conflict)showConflict();
    else{syncNotice(offlineStart?OFFLINE:'');if(dirty)void flushProgress()}
  }catch(error){content.innerHTML='<section class="page"><h2>Unable to load your progress</h2><p>Please try again before starting a practice round.</p><button id="retryLoad" class="primary">Retry</button></section>';$('#retryLoad').onclick=loadAccount;syncNotice(error.message)}
}
async function signOut(){
  if(!await flushProgress()){if(conflict)showConflict();else syncNotice('Progress has not been saved yet. Resolve the sync error before signing out.',!syncBlocked);return}
  ready=false;
  try{const response=await fetch('/api/auth/logout',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});if(!response.ok)throw new Error('Sign out failed. Please retry.');dropDeviceCache();state=structuredClone(defaultState);account=null;location.assign('/')}
  catch(error){ready=true;syncNotice(error.message)}
}
function registerLearningTool(){const context=document.modelContext;if(!context?.registerTool)return;Promise.resolve(context.registerTool({name:'start_german_practice',title:'Start German practice',description:'Open a vocabulary round or a specific A1–A2 grammar rule in Wortwerk.',inputSchema:{type:'object',properties:{kind:{type:'string',enum:['words','grammar']},ruleId:{type:'string'}},required:['kind'],additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:false},execute(input){if(!ready)throw new Error('Wait until your account and progress have loaded.');if(!input||!['words','grammar'].includes(input.kind))throw new Error('kind must be words or grammar');if(input.kind==='words'){startWords();return{started:'words',questions:WORD_ROUND}}const rule=RULES.find(r=>r.id===input.ruleId);if(!rule)throw new Error('Provide a valid ruleId: '+RULES.map(r=>r.id).join(', '));startRule(rule.id);return{started:'grammar',ruleId:rule.id,title:rule.title,questions:rule.qs.length}}})).catch(()=>{});}
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>go(b.dataset.view));
document.querySelectorAll('.brand').forEach(link=>link.onclick=event=>{event.preventDefault();go('today')});
window.addEventListener('keydown',practiceKeys);
window.addEventListener('click',event=>{const button=event.target?.closest?.('[data-speak]');if(button){event.preventDefault();speak(button.dataset.speak)}const link=event.target?.closest?.('[data-view-link]');if(link){event.preventDefault();go(link.dataset.viewLink)}});
$('#soundBtn').onclick=toggleSound;
const helpButton=$('#helpBtn');if(helpButton)helpButton.onclick=()=>go('help');
if(speech){loadVoices();speech.addEventListener?.('voiceschanged',loadVoices)}
window.addEventListener('beforeunload',event=>{if(dirty&&!draftSaved){event.preventDefault();event.returnValue=''}});
window.addEventListener('online',()=>void reconnect());
window.addEventListener('storage',event=>{
 if(event.key===ACCOUNT_DELETED&&account&&event.newValue===account.id){
  ready=false;dirty=false;session=null;location.replace('/');
 }
});
window.addEventListener('pageshow',event=>{
 if(event.persisted&&account&&(!dirty||draftSaved)&&readDeviceCopy()?.account?.id!==account.id)location.reload();
});
// The service worker keeps an offline copy of the app; see sw.js. On the first visit this page loaded
// before the worker existed, so it hands over the files it already fetched to be kept as well.
const worker=window.navigator?.serviceWorker;
if(worker){
 const cacheFiles=shell=>worker.controller?.postMessage({shell,media:offlineMedia()});
 worker.addEventListener('controllerchange',()=>cacheFiles(['/',...performance.getEntriesByType('resource').map(entry=>entry.name)]));
 if(worker.controller)cacheFiles([]); // Resume interrupted media downloads on return visits.
 worker.register('/sw.js').catch(()=>{});
}
loadAccount().then(registerLearningTool);
