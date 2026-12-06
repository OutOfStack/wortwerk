import { WORDS, VOCABULARY_VERSION } from './vocabulary.js';
import { RULES } from './grammar.js';
import { THEORY, genderTip } from './grammar-theory.js';
import { GRAMMAR_EN } from './grammar-translations.js';
import { GRAMMAR_VERSION, grammarStatus, recordGrammarAnswer, exerciseDeck } from './grammar-progress.js';
import { topicIcon } from './topic-icons.js';
import { RANK_TITLES, MAX_LEVEL, xpForLevel, rankTitle, rankMeaning, levelProgress, XP_REWARDS, XP_VERSION, upgradeProgress } from './levels.js';


function ruleTheory(rule){const t=THEORY[rule.id];return `<details class="rule-theory"><summary>Theory &amp; examples<span class="theory-rule-name"> · ${esc(rule.title)}</span></summary><div class="theory-body"><p>${esc(t.explanation)}</p><div class="theory-table" role="region" aria-label="${esc(rule.title)} forms" tabindex="0"><table><thead><tr>${t.headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row=>`<tr>${row.map((cell,i)=>i===0?`<th scope="row">${esc(cell)}</th>`:`<td lang="de">${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.tips?`<h4>Shortcuts</h4><ul class="theory-tips">${t.tips.map(tip=>`<li>${esc(tip).replace(/(^|[\s(/])-(?=\p{L})/gu,'$1‑')}</li>`).join('')}</ul>`:''}<h4>Examples</h4><ul class="theory-examples">${t.examples.map(([de,en])=>`<li><strong lang="de">${esc(de)} ${speakButton(de)}</strong><span>${esc(en)}</span></li>`).join('')}</ul><p class="theory-note"><strong>Remember:</strong> ${esc(t.note)}</p></div></details>`}

const WORD_TARGET=6;
const WORD_ROUND=10;
// Learned words return as typed checks: 3, 7 and 21 days apart, then every 60 days.
// A miss brings the check back the next day; passing the 21-day check makes a word known.
const REVIEW_DAYS=[3,7,21,60],CHECKS_PER_ROUND=5;
// A grammar visit is a short set; the topic's full round continues on the next visit.
const GRAMMAR_SET=10;
const ACTIVITY_DAYS=60;
const defaultState={xp:0,xpVersion:XP_VERSION,answered:0,correct:0,wordMastery:{},wordCorrectCounts:{},wordReviews:{},vocabularyVersion:VOCABULARY_VERSION,knownWordIds:[],grammarVersion:GRAMMAR_VERSION,grammarProgress:{},streak:1,sound:true,activity:[0,0,0,0,0,0,0],activityLog:{}};
let state=structuredClone(defaultState);
let currentView='today', session=null;
const $=s=>document.querySelector(s), content=$('#content');
let account=null, ready=false, revision=0, dirty=false, saving=null, changeNumber=0, syncBlocked=false;
const LEGACY_COPY='wortwerk-account-progress', DEVICE_COPY='wortwerk-account-cache';
const DRAFT_PREFIX='wortwerk-account-draft:', DRAFT_TAB='wortwerk-active-draft';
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
// A save whose response never arrived may still have reached the server. `sent` remembers what was sent from
// the current revision, so finding exactly that progress one revision later counts as this device's own save.
const canonical=value=>JSON.stringify(value,(key,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v);
function digest(value){
  const text=canonical(value);let a=2166136261,b=0x9747b28c;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x5bd1e995);b^=b>>>15}
  return (a>>>0).toString(36)+'.'+(b>>>0).toString(36);
}
// Loaded progress gets missing defaults filled in, so compare with those defaults on both sides.
const sameProgress=(a,b)=>canonical({...defaultState,...a})===canonical({...defaultState,...b});
function noteSend(progress){
  const hash=digest(progress);
  if(sent?.revision!==revision)sent={revision,hashes:[]};
  if(!sent.hashes.includes(hash))sent.hashes=[...sent.hashes,hash].slice(-50);
}
const landed=data=>Boolean(sent&&data.revision===sent.revision+1&&sent.hashes.includes(digest(data.progress)));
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
    loadSavedProgress(data);go(currentView);
  });
  resolve('Keep this device’s progress','Replace the progress saved in your account with the progress on this device? The account’s newer progress will be lost.',async data=>{
    // The other copies go once this one is saved, which may only happen after a Retry or reconnect.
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
      noteSend(payload.progress);keepDraft();
      try{
        const response=await fetch('/api/progress',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>null);
        if(!response){syncNotice(OFFLINE+' Your unsaved progress is '+draftLocation(),true);return false}
        const result=await response.json();
        if(!response.ok){
          if(response.status===409){
            const latest=await fetchAccountProgress().catch(()=>null);
            // An earlier send of this progress did land; carry on from its revision.
            if(latest&&landed(latest)){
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

// Pronunciation uses the browser's built-in speech synthesis: no API or audio files.
// Buttons hide when the browser has no speech support or reports no German voice.
const speech=window.speechSynthesis&&window.SpeechSynthesisUtterance?window.speechSynthesis:null;
let germanVoice=null;
function loadVoices(){
 if(!speech)return;
 const voices=speech.getVoices(),german=voices.filter(voice=>/^de([-_]|$)/i.test(voice.lang));
 // Online and "natural" voices usually sound better than the basic local ones.
 germanVoice=german.find(voice=>/de[-_]DE/i.test(voice.lang)&&/natural|online|google/i.test(voice.name))||german.find(voice=>/de[-_]DE/i.test(voice.lang))||german[0]||null;
 document.documentElement?.classList.toggle('no-speech',voices.length>0&&!germanVoice);
}
function speak(text){
 if(!speech||!text)return;
 speech.cancel();
 const utterance=new window.SpeechSynthesisUtterance(text);
 utterance.lang=germanVoice?.lang||'de-DE';
 if(germanVoice)utterance.voice=germanVoice;
 utterance.rate=0.9;
 speech.speak(utterance);
}
// Lucide volume icons (ISC licence), drawn with currentColor like the rest of the UI.
const speakerIcon=muted=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/>${muted?'<path d="m22 9-6 6"/><path d="m16 9 6 6"/>':'<path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/>'}</svg>`;
function speakButton(text){return speech&&text?`<button type="button" class="speak" data-speak="${esc(text)}" aria-label="Listen: ${esc(text)}" title="Listen">${speakerIcon(false)}</button>`:''}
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
 button.hidden=!speech;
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
function go(view){if(!ready)return;session=null;speech?.cancel();currentView=view;document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));({today:renderToday,words:renderWords,grammar:renderGrammar,progress:renderProgress,help:renderHelp}[view]||renderToday)();window.scrollTo?.(0,0)}
// Revisit familiar words, then introduce A1 words before moving on to A2.
// Due spaced checks come first, oldest first.
function guidedWords(){
 const checks=WORDS.filter(isCheckDue).sort((a,b)=>state.wordReviews[a.id][0]-state.wordReviews[b.id][0]).slice(0,CHECKS_PER_ROUND),room=WORD_ROUND-checks.length;
 const pending=pendingWords(WORDS);
 const reviews=shuffle(pending.filter(wasPractised));
 const fresh=shuffle(pending.filter(word=>!wasPractised(word))).sort((a,b)=>a.level.localeCompare(b.level));
 return [...checks,...[...reviews.slice(0,Math.floor(room/2)),...fresh,...reviews.slice(Math.floor(room/2))].slice(0,room)];
}
function startGuidedRound(){
 const items=guidedWords();
 if(items.length)startWordRound(items,WORDS,{guided:true});
 else startRule(nextRule().id);
}
function wasPractised(word){return wordCorrect(word)>0||Object.hasOwn(state.wordMastery,word.id)}
// Whole days since the last practice before today, or 0 when there is none.
function daysAway(){
 const last=Object.keys(state.activityLog||{}).filter(day=>day<dayKey()&&state.activityLog[day]).sort().pop();
 return last?Math.round((daysAgo(0)-new Date(`${last}T12:00:00`))/86400000):0;
}
// Today leads with what is due; lifetime totals live on Progress.
function renderToday(){
 const today=answersOn(daysAgo(0)),streak=currentStreak(),items=guidedWords(),rule=nextRule(),progress=ruleStatus(rule.id),away=today?0:daysAway();
 const checks=items.filter(isCheckDue).length,reviews=items.filter(word=>wasPractised(word)&&!isCheckDue(word)).length,newWords=items.filter(word=>!wasPractised(word));
 const plan=items.length?[checks?`${checks} spaced check${checks===1?'':'s'}`:'',reviews?`${reviews} practised word${reviews===1?'':'s'}`:'',newWords.length?`${newWords.length} new ${newWords.every(word=>word.level==='A1')?'A1 ':''}words`:'','a few minutes'].filter(Boolean):[`Continue ${rule.title}`,'your place is saved'];
 const title=checks?`${checks} word${checks===1?' is':'s are'} due for a check.`:items.length?'Your next small win.':'Keep your German growing.';
 content.innerHTML=`<section class="page"><span class="eyebrow">Your German workshop</span><h1>${away>=2?'Willkommen zurück.':'Guten Tag.'}</h1><p class="intro">${away>=2?`Your last practice was ${away} days ago. Pick up where you left off.`:'A little German, a little more confidence. Let’s take the next step.'}</p>
 <section class="guided-practice" aria-labelledby="guidedTitle"><div><span class="eyebrow">Picked for you</span><h2 id="guidedTitle">${title}</h2>${checks?`<p>Words you learned come back after ${REVIEW_DAYS[0]}, ${REVIEW_DAYS[1]} and ${REVIEW_DAYS[2]} days, so they stay learned.</p>`:''}<ul class="plan-chips">${plan.map(part=>`<li>${esc(part)}</li>`).join('')}</ul></div><button class="primary" id="guidedStart">${items.length?'Start guided practice':'Continue grammar'} <span aria-hidden="true">→</span></button></section>
 <div class="section-head"><div><span class="eyebrow">Explore</span><h2>Choose your practice</h2></div><p>${today?`${today} answer${today===1?'':'s'} today · ${streak}-day streak`:streak?`Practise today to keep your ${streak}-day streak`:'Answer once today to start a streak'}</p></div><div class="lesson-grid"><button class="lesson-card" data-start="words"><span class="lesson-icon">Aa</span><span><h3>Mixed vocabulary</h3><p>Meaning, recall, spelling and articles · ${WORD_ROUND} words</p></span><span class="score">→</span></button><button class="lesson-card" data-start="match"><span class="lesson-icon">⇄</span><span><h3>Match pairs</h3><p>Pair German words with their meanings · quick review</p></span><span class="score">→</span></button><button class="lesson-card" data-start="order"><span class="lesson-icon">¶</span><span><h3>Word order</h3><p>Put the words of a sentence in the right order · 8 sentences</p></span><span class="score">→</span></button><button class="lesson-card" data-rule="${rule.id}"><span class="lesson-icon">§</span><span><h3>${rule.title}</h3><p>${rule.desc}</p><p>${progress.passed?'Passed':progress.answered?`${progress.answered}/${progress.size} first-round answers`:'Ready to start'}</p></span><span class="score" aria-hidden="true">→</span></button></div>${state.answered?'':'<div class="mastery-note"><strong>New here?</strong> Scores, XP, levels and streaks are explained in <button class="link" data-view-link="help">Help</button>.</div>'}</section>`;
 $('#guidedStart').onclick=()=>items.length?startWordRound(items,WORDS,{guided:true}):startRule(rule.id);
 bindLessonButtons();
}
function renderHelp(){
 const levelRows=[2,5,10,15,20,25,MAX_LEVEL].map(level=>`<tr><th scope="row">Level ${level} · ${esc(rankTitle(level))}</th><td>${xpForLevel(level).toLocaleString('en')} XP</td></tr>`).join('');
 const card=(title,body)=>`<section class="help-card"><h2>${title}</h2>${body}</section>`;
 content.innerHTML=`<section class="page"><span class="eyebrow">Help</span><h1>How Wortwerk works.</h1><div class="help-grid">
${card('XP',`<table class="help-table"><tbody><tr><th scope="row">Choosing an option or building from letters</th><td>${XP_REWARDS.choice} XP</td></tr><tr><th scope="row">Typing the answer</th><td>${XP_REWARDS.typed} XP</td></tr><tr><th scope="row">Typing it with one slipped letter</th><td>${XP_REWARDS.choice} XP</td></tr><tr><th scope="row">Learning a word</th><td>+${XP_REWARDS.wordLearned} XP</td></tr><tr><th scope="row">Passing a grammar topic</th><td>+${XP_REWARDS.rulePassed} XP</td></tr><tr><th scope="row">Wrong answers and “I know this”</th><td>0 XP</td></tr></tbody></table><p>Every correct answer counts, including grammar topics you have already passed.</p>`)}
${card('Levels &amp; ranks',`<p>Level 2 takes 30 XP. Each further level takes 40% more XP than the previous step. Ranks climb through nine materials, from Holz (wood) to Diamant (diamond), three steps each.</p><table class="help-table"><tbody>${levelRows}</tbody></table><p>Level ${MAX_LEVEL} is the top level. XP keeps counting after that. Ranks measure practice, not your German level. The full ladder is on <button class="link" data-view-link="progress">Progress</button>.</p>`)}
${card('Vocabulary',`<p>Rounds have ${WORD_ROUND} words. A word is learned after ${WORD_TARGET} correct answers, which cycle through: choosing the English meaning, choosing the German word, building it from letters, typing the German and, for nouns, choosing the article.</p><p><strong>Spaced checks</strong> bring learned words back as typing questions after ${REVIEW_DAYS[0]}, ${REVIEW_DAYS[1]} and ${REVIEW_DAYS[2]} days, then every ${REVIEW_DAYS[3]} days. A miss brings the check back the next day. A word that passes its ${REVIEW_DAYS[2]}-day check counts as known. Guided practice starts with up to ${CHECKS_PER_ROUND} due checks.</p><p><strong>Match pairs</strong> reviews words you have already met, five pairs per board. Each correct pair earns XP but does not count toward learning the word.</p><p>“I know this” hides a word without XP. Bring it back from Progress.</p>`)}
${card('Grammar',`<p>Each topic has a round of 20–80 exercises, practised in sets of 10; your place is saved between sets. Scores show how many you got right, how many you have answered and how many a round has. Pass by reaching the topic’s required number of correct answers across a full round. A passed topic stays passed.</p><p>Later rounds shuffle in new sentences. Switch between <strong>Choose</strong> and <strong>Type</strong> during practice. With two gaps, “—” leaves a gap empty.</p><p><strong>Word order</strong> builds whole sentences from shuffled words, taken from A1 topics and any topic you have started. It earns XP and leaves topic scores unchanged.</p>`)}
${card('Mistake retries',`<p>After a round, choose <strong>Practise mistakes again</strong> to retry only the items you missed. You can repeat this until you feel confident. Correct retries earn normal XP. Vocabulary retries count toward learning the word; grammar retries are extra practice and leave your topic assessment and saved place unchanged.</p>`)}
${card('Typing',`<p>Capitalization is flexible. You can type ä, ö, ü as ae, oe, ue and ß as ss. In vocabulary the article is optional; in grammar it counts.</p><p>In vocabulary, one slipped letter in a word of five or more letters still counts and shows the right spelling, unless it is in the last two letters or spells another word. Grammar answers must be exact.</p>`)}
${card('Keyboard',`<p><kbd>1</kbd>–<kbd>9</kbd> choose an answer · <kbd>Enter</kbd> continues. When building words, type letters and use <kbd>Backspace</kbd> to undo.</p>`)}
${card('Translation',`<p>After every grammar answer, you see what the German means in English.</p>`)}
${card('Pronunciation',`<p>The speaker button next to German text reads it aloud with your browser’s German voice. The speaker in the top bar turns automatic read-aloud after each answer on or off. Voice quality depends on your device.</p>`)}
${card('Streaks &amp; saving',`<p>Your streak counts consecutive days with at least one answer, by your device’s calendar. One missed day a week is forgiven if you practise the next day; missing more restarts it.</p><p>Guest progress stays on this device. Sign in to keep it in your account and use it on other devices. If your account has newer progress, your unsent copy stays on this device instead of overwriting it.</p>`)}
</div></section>`;
}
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
 return `<div class="grammar-meter" role="img" aria-label="${correct} correct, ${incorrect} incorrect, ${unanswered} not answered. Pass requires ${target} correct and a full ${size}-answer window.${passed?' Already passed.':''}"><div class="grammar-track" aria-hidden="true"><span class="grammar-correct" style="width:${correct/size*100}%"></span><span class="grammar-incorrect" style="width:${incorrect/size*100}%"></span><span class="grammar-unanswered" style="width:${unanswered/size*100}%"></span><span class="grammar-pass" style="left:${target/size*100}%">Pass</span></div></div>`;
}
function nextRule(){return RULES.find(r=>!ruleStatus(r.id).passed)||RULES[0]}
function renderWords(level='all'){const list=level==='all'?WORDS:WORDS.filter(w=>w.level===level);content.innerHTML=`<section class="page"><span class="eyebrow">Vocabulary</span><h1>Words in motion.</h1><p class="intro">A word is learned after ${WORD_TARGET} correct answers, then guided practice brings it back for spaced checks. Already know one? Choose “I know this”.</p><div class="filters">${['all','A1','A2'].map(x=>`<button class="filter ${x===level?'active':''}" data-level="${x}">${x==='all'?'All levels':x}</button>`).join('')}</div><div class="section-head word-section"><div><h2>${list.length-pendingWords(list).length}/${list.length} words complete</h2><p>Learned through practice or marked known · Colours show gender: <span class="g-der">der</span> · <span class="g-die">die</span> · <span class="g-das">das</span></p></div><div class="head-actions"><button class="secondary" data-start="match">Match pairs</button><button class="primary" data-start="words" data-word-level="${level}">Start mixed practice</button></div></div><div class="lesson-grid">${Object.entries(groupBy(list,'topic')).map(([topic,arr])=>{const done=arr.length-pendingWords(arr).length,steps=arr.reduce((sum,word)=>sum+(isWordKnown(word)?WORD_TARGET:wordCorrect(word)),0);return `<button class="lesson-card" data-topic="${topic}"><span class="lesson-icon topic-icon">${topicIcon(topic)}</span><span><h3>${topic}</h3><p>${done}/${arr.length} complete · ${[...new Set(arr.map(x=>x.level))].join(' / ')}</p><span class="bar topic-bar" aria-hidden="true"><span style="width:${steps/(arr.length*WORD_TARGET)*100}%"></span></span></span><span class="score">→</span></button>`}).join('')}</div></section>`;document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>renderWords(b.dataset.level));bindLessonButtons();document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>startWords(list.filter(w=>w.topic===b.dataset.topic)))}
function groupBy(a,k){return a.reduce((o,x)=>((o[x[k]]??=[]).push(x),o),{})}
function renderGrammar(level='A1'){
 const list=RULES.filter(r=>r.level===level).sort((a,b)=>Number(ruleStatus(a.id).passed)-Number(ruleStatus(b.id).passed));
 content.innerHTML=`<section class="page"><span class="eyebrow">Grammar gym</span><h1>Repeat until it sticks.</h1><p class="intro">Choose a topic and practise at your own pace. Your place is saved after every answer.</p><p class="side-practice">Build whole sentences from topics you know: <button class="link" data-start="order">Practise word order</button></p><div class="filters">${['A1','A2'].map(x=>`<button class="filter ${x===level?'active':''}" data-level="${x}">${x}</button>`).join('')}</div><div class="rule-list">${list.map(r=>{
  const progress=ruleStatus(r.id);
  return `<article class="rule${progress.passed?' passed':''}"><div><span class="eyebrow">${r.level} · ${progress.passed?'<span class="passed-badge">✓ Passed</span>':progress.attempts?'In progress':'Not started'}</span><h2 class="rule-title">${r.title}</h2><div class="meta">${r.desc}</div>${grammarBar(progress)}</div><button class="rule-start" data-rule="${r.id}" aria-label="${progress.passed?'Practise':progress.attempts?'Continue':'Start'} ${esc(r.title)}"></button>${ruleTheory(r)}</article>`;
 }).join('')}</div></section>`;
 document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>renderGrammar(b.dataset.level));bindLessonButtons();
}
function wordProgress(){return `<details class="rule-theory word-record"><summary>Your word progress</summary><div class="theory-table" role="region" aria-label="Word learning progress" tabindex="0"><table><thead><tr><th scope="col">German</th><th scope="col">English</th><th scope="col">Correct answers</th></tr></thead><tbody>${WORDS.filter(w=>wordCorrect(w)>0).map(w=>`<tr><th scope="row">${germanWord(w.de)}</th><td>${esc(w.en)}</td><td>${wordCorrect(w)}/${WORD_TARGET}${isWordKnown(w)?' · Marked known':isWordLearned(w)?` · ${state.wordReviews?.[w.id]?.[1]>=3?'Known':'Learned'} · ${checkWhen(w)}`:''}</td></tr>`).join('')||'<tr><td colspan="3">No word progress yet. Answer a word correctly to add it here.</td></tr>'}</tbody></table></div></details>`}
function activityChart(){
 const days=[6,5,4,3,2,1,0].map(daysAgo).map(date=>({date,count:answersOn(date)}));
 const max=Math.max(...days.map(day=>day.count),1),week=days.reduce((sum,day)=>sum+day.count,0);
 return `<div class="chart"><h3>Last 7 days</h3><p class="meta">${week} answer${week===1?'':'s'} this week · ${currentStreak()}-day streak</p><div class="bars" role="list">${days.map(({date,count},i)=>{const label=date.toLocaleDateString('en',{weekday:'long',month:'short',day:'numeric'});return `<span class="daybar${i===6?' today':''}${count?'':' empty'}" role="listitem" style="height:${Math.max(5,count/max*100)}%" title="${label}: ${count} answers" aria-label="${label}: ${count} answers">${count?`<b>${count}</b>`:''}<small>${i===6?'Today':date.toLocaleDateString('en',{weekday:'short'})}</small></span>`}).join('')}</div></div>`;
}
function renderProgress(){const best=bestRule();const mastered=RULES.filter(rule=>ruleStatus(rule.id).passed).length;const a1=WORDS.filter(word=>word.level==='A1');content.innerHTML=`<section class="page"><span class="eyebrow">Learning record</span><h1>Your progress.</h1>${rankOverview()}<div class="stats"><div class="stat"><strong>${WORDS.filter(isWordLearned).length}</strong><small>words learned · ${a1.filter(isWordLearned).length} of ${a1.length} A1</small></div><div class="stat"><strong>${mastered} of ${RULES.length}</strong><small>grammar rules passed</small></div><div class="stat"><strong>${state.correct.toLocaleString('en')}</strong><small>correct of ${state.answered.toLocaleString('en')} answers</small></div></div>${wordProgress()}${knownWords()}<div class="progress-grid${best?'':' single'}">${activityChart()}${best?`<div class="summary-card"><span class="eyebrow">Strongest rule</span><h2>${esc(best.title)}</h2><p class="intro">${ruleScore(ruleStatus(best.id))}</p></div>`:''}</div><div class="reset-row"><button class="secondary" id="resetBtn">Reset progress</button><span>Clears all ${account?'progress in this account':'guest progress on this device'}. You’ll be asked to confirm.</span></div></section>`;document.querySelectorAll('[data-restore-word]').forEach(b=>b.onclick=()=>restoreWord(b.dataset.restoreWord));$('#resetBtn').onclick=()=>{if(confirm(account?'Reset all saved progress for this account?':'Reset all guest progress on this device?')){state=structuredClone(defaultState);save();renderProgress()}}}
// A rule needs a real record before it is called strongest.
const STRONGEST_MIN_CORRECT=10;
function bestRule(){return RULES.filter(rule=>ruleStatus(rule.id).correct>=STRONGEST_MIN_CORRECT).sort((a,b)=>ruleStatus(b.id).correct/ruleStatus(b.id).size-ruleStatus(a.id).correct/ruleStatus(a.id).size)[0]}
function bindLessonButtons(){document.querySelectorAll('[data-start="order"]').forEach(b=>b.onclick=()=>startOrder());document.querySelectorAll('[data-start="match"]').forEach(b=>b.onclick=()=>startMatch());document.querySelectorAll('[data-start="words"]').forEach(b=>b.onclick=()=>startWords(b.dataset.wordLevel&&b.dataset.wordLevel!=='all'?WORDS.filter(w=>w.level===b.dataset.wordLevel):WORDS));document.querySelectorAll('[data-rule]').forEach(b=>b.onclick=()=>startRule(b.dataset.rule))}
// Counts saved under the earlier eight-answer target cap at the current target.
function wordCorrect(word){return Math.min(WORD_TARGET,state.wordCorrectCounts?.[word.id]||0)}
function isWordKnown(word){return (state.knownWordIds||[]).includes(String(word.id))}
function pendingWords(pool){return pool.filter(word=>wordCorrect(word)<WORD_TARGET&&!isWordKnown(word))}
function isWordLearned(word){return wordCorrect(word)>=WORD_TARGET}
function isCheckDue(word){const entry=state.wordReviews?.[word.id];return Boolean(entry)&&entry[0]<=dayNumber()&&isWordLearned(word)&&!isWordKnown(word)}
function checkWhen(word){const days=state.wordReviews?.[word.id]?.[0]-dayNumber();return days>1?`next check in ${days} days`:days===1?'next check tomorrow':'check due'}
function scheduleCheck(word,ok,wasLearned){
 const reviews=state.wordReviews??={},today=dayNumber(),entry=reviews[word.id];
 if(!wasLearned){if(isWordLearned(word))reviews[word.id]=[today+REVIEW_DAYS[0],0];return}
 // Only a due check moves the schedule; retries and extra practice leave it alone.
 if(!entry||entry[0]>today)return;
 const step=ok?Math.min(entry[1]+1,REVIEW_DAYS.length-1):0;
 reviews[word.id]=[today+(ok?REVIEW_DAYS[step]:1),step];
}
// Words learned before spaced checks existed get their first check spread over two weeks.
function scheduleLearnedWords(){
 const reviews=state.wordReviews??={},today=dayNumber();
 for(const word of WORDS)if(isWordLearned(word)&&!isWordKnown(word)&&!reviews[word.id])reviews[word.id]=[today+1+word.id%14,0];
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
 if(!session||session.type!=='words'||session.locked)return;
 session.locked=true;
 const word=session.current.word;
 state.knownWordIds=[...new Set([...(state.knownWordIds||[]),String(word.id)])];
 session.skipped=(session.skipped||0)+1;
 document.querySelectorAll('.choice,.letter,#checkBuilt,#undoLetter,#clearLetters,#answerForm button,#typed,#knowWord').forEach(b=>b.disabled=true);
 const feedback=$('#feedback');feedback.className='feedback good';
 feedback.innerHTML=`<div><strong>Marked known</strong><br>${germanWord(word.de)} ${speakButton(word.de)} — ${esc(word.en)}<br>This word leaves practice. Restore it from Progress. No XP awarded.</div><button class="primary" id="next">Continue</button>`;
 save();$('#next').onclick=()=>{session.index++;session.locked=false;renderWordQuestion()};$('#next').focus?.();
}
function startWords(pool=WORDS){
 const items=shuffle(pendingWords(pool)).slice(0,WORD_ROUND);
 if(!items.length){session=null;content.innerHTML=`<div class="practice-wrap"><section class="practice"><span class="eyebrow">Vocabulary complete</span><h1>All words complete.</h1><p class="intro">Every word in this selection has been answered correctly ${WORD_TARGET} times or marked known. Learned words come back in guided practice for spaced checks.</p><button class="primary" id="backToWords">Back to vocabulary</button></section></div>`;$('#backToWords').onclick=()=>go('words');return}
 startWordRound(items,pool);
}
function startWordRound(items,pool,options={}){
 session={type:'words',pool,items,index:0,roundCorrect:0,roundAnswered:0,skipped:0,missed:[],missedItems:[],...options};
 renderWordQuestion();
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
 if(correctCount>=WORD_TARGET)return {label:'Type the German translation',prompt:word.en,answer:word.de,kind:'type'};
 // New words start with two recognition choices; typing waits until the fourth answer.
 const step=correctCount===1?3:correctCount===3?1:correctCount,mode=step%3;
 // The second correct answer recognises German from English; the sixth drills noun gender.
 if(step===3){
  const opts=germanChoices(word);
  if(opts.length===4)return {label:'Choose the German word',prompt:word.en,answer:word.de,kind:'choice',opts,optsLang:'de'};
 }
 if(correctCount===5&&word.pos==='noun'){
  const [article,...noun]=word.de.split(' ');
  return {label:'Choose the article',prompt:`___ ${noun.join(' ')}`,promptLang:'de',hint:word.en,answer:article,kind:'choice',opts:['der','die','das'],optsLang:'de'};
 }
 if(mode===0){
  const opts=wordChoices(word);
  if(opts.length===4)return {label:'Choose the English meaning',prompt:word.de,promptLang:'de',answer:word.en,kind:'choice',opts};
 }
 // Sparse future categories use recall instead of obvious or duplicate options.
 if(mode!==2)return {label:'Type the German translation',prompt:word.en,answer:word.de,kind:'type'};
 const clean=word.de.replace(/^(der|die|das) /,'');
 return {label:'Build the German word',prompt:word.en,answer:clean,kind:'letters',opts:shuffle(clean.split(''))};
}
function setProgress(){
 if(!session.limit)return [session.index,session.items.length];
 const done=session.answered||0;
 return [done,Math.min(session.limit,done+session.items.length-session.index)];
}
function practiceShell(inner,after=''){const [done,total]=setProgress();content.innerHTML=`<div class="practice-wrap"><section class="practice"><div class="practice-top"><button class="secondary" id="quit">Exit</button><div class="bar"><span style="width:${done/total*100}%"></span></div><strong>${done+1}/${total}</strong></div>${inner}<div id="feedback" class="feedback hidden" role="status"></div>${after}</section></div>`;$('#quit').onclick=()=>go(session.guided?'today':['words','match'].includes(session.type)?'words':'grammar');
 // Keyboard and screen-reader users start each question at the prompt, not back at Exit.
 const start=content.querySelector?.('.prompt')||content.querySelector?.('.prompt-label');if(start){start.tabIndex=-1;start.focus?.({preventScroll:true})}}
function choiceButtons(opts,lang){return `<div class="choices">${opts.map((o,i)=>`<button class="choice" data-answer="${esc(o)}"${lang?` lang="${lang}"`:''}><span class="key" aria-hidden="true">${i+1}</span>${esc(o)}</button>`).join('')}</div>`}
// Long sentences and long single German words step down a size so a 320px phone never scrolls sideways.
function promptBox(text,lang,spoken=''){const longest=Math.max(...text.split(/\s+/).map(word=>word.length));return `<div id="prompt" class="prompt${text.length>34?' long':longest>=13?' long-word':''}${lang==='de'?'':' prompt-en'}"${lang?` lang="${lang}"`:''}>${esc(text)}${speakButton(spoken)}</div>`}
function renderWordQuestion(){if(session.index>=session.items.length)return finishSession();let w=session.items[session.index],q=wordForm(w,wordCorrect(w));session.current={...q,word:w};let body=`<div class="prompt-label">${session.retry?'Mistake retry · ':session.guided?'Guided practice · ':''}${q.label} · ${isWordLearned(w)?'spaced check':`${wordCorrect(w)}/${WORD_TARGET} correct`}</div>${promptBox(q.prompt,q.promptLang,q.promptLang==='de'?q.prompt.replace(/^___ /,''):'')}${q.hint?`<p class="prompt-hint">${esc(q.hint)}</p>`:''}`;if(q.kind==='choice')body+=choiceButtons(q.opts,q.optsLang);if(q.kind==='type')body+=`<form class="type-row" id="answerForm"><input id="typed" autocomplete="off" autocapitalize="off" spellcheck="false" lang="de" placeholder="Type in German…" aria-label="Your answer" aria-describedby="prompt answerHint"><button class="primary">Check</button></form><p class="answer-hint" id="answerHint">Article optional · ae, oe, ue and ss accepted</p>`;if(q.kind==='letters')body+=tileBoard(q.opts);practiceShell(body,`<div class="word-actions"><button class="secondary" id="knowWord">I know this</button><span>Skips this word for good · no XP · undo in Progress</span></div>`);$('#knowWord').onclick=markWordKnown;if(q.kind==='choice')document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answer(b.dataset.answer,b));if(q.kind==='type'){$('#answerForm').onsubmit=e=>{e.preventDefault();answer($('#typed').value)};$('#typed').focus?.()}if(q.kind==='letters')bindLetters(q)}
// Tiles are letters for a word, or whole words for a sentence (joined with spaces).
function tileBoard(opts,words=false){return `<div class="answer-slots${words?' sentence':''}" id="built" lang="de" aria-live="polite"></div><div class="letters" lang="de">${opts.map((o,i)=>`<button class="letter${words?' word-tile':''}" data-letter="${esc(o)}" data-i="${i}"${o===' '?' aria-label="space"':''}>${o===' '?'␣':esc(o)}</button>`).join('')}</div><div class="type-row letter-actions"><button class="primary" id="checkBuilt">Check</button><button class="secondary" id="undoLetter">Undo</button><button class="secondary" id="clearLetters">Clear</button></div>`}
function bindLetters(q){
 const picked=[],sep=q.sep??'';
 const show=()=>{$('#built').textContent=picked.map(i=>q.opts[i]).join(sep)};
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
 session={type:'grammar',rule,cycle,items:exerciseDeck(rule,cycle),index:progress.next,limit:GRAMMAR_SET,roundCorrect:0,answered:0,missed:[],missedItems:[]};
 renderRuleQuestion();
}
// Typing suits short answers; sentence-order and two-option questions stay multiple choice.
function canType(q){return q[1].split(' ').length<=2&&q[2].length>=2}
function grammarInput(){try{return localStorage.getItem('wortwerk-grammar-input')==='type'?'type':'choice'}catch{return 'choice'}}
function setGrammarInput(mode){try{localStorage.setItem('wortwerk-grammar-input',mode)}catch{/* The choice still applies to this question. */}if(!session.locked)renderRuleQuestion(mode)}
function renderRuleQuestion(mode=grammarInput()){
 if(session.justPassed||session.index>=session.items.length||(session.limit&&session.answered>=session.limit))return finishGrammar();
 const q=session.items[session.index],typed=mode==='type'&&canType(q);
 session.current={answer:q[1],prompt:q[0],kind:typed?'type':'choice'};
 const input=typed?`<form class="type-row" id="answerForm"><input id="typed" autocomplete="off" autocapitalize="off" spellcheck="false" lang="de" placeholder="Type the missing part…" aria-label="Your answer" aria-describedby="prompt answerHint"><button class="primary">Check</button></form><p class="answer-hint" id="answerHint">ae, oe, ue and ss accepted</p>`:choiceButtons(shuffle([q[1],...q[2]]),'de');
 const toggle=`<div class="input-toggle" role="group" aria-label="Answer mode"><button class="filter ${mode==='type'?'':'active'}" data-input="choice" aria-pressed="${mode!=='type'}">Choose</button><button class="filter ${mode==='type'?'active':''}" data-input="type" aria-pressed="${mode==='type'}">Type</button>${mode==='type'&&!typed?'<span>This one is multiple choice.</span>':''}</div>`;
 practiceShell(`<div class="prompt-label">${session.retry?'Mistake retry · ':''}${esc(session.rule.title)}</div><div id="grammarProgress" role="status">${grammarBar(ruleStatus(session.rule.id))}</div>${toggle}${promptBox(q[0],'de')}${q[0].split('___').length===3?'<p class="prompt-hint">Fill both gaps; — leaves a gap empty.</p>':''}${input}`,`<div class="mastery-note" id="ruleNote" hidden><strong>Rule</strong> — ${esc(session.rule.tip)}</div>${ruleTheory(session.rule)}`);
 document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answer(b.dataset.answer,b));
 document.querySelectorAll('[data-input]').forEach(b=>b.onclick=()=>setGrammarInput(b.dataset.input));
 if(typed){$('#answerForm').onsubmit=e=>{e.preventDefault();answer($('#typed').value)};$('#typed').focus?.()}
}
function movesList(){const moves=session.moves||[];return moves.length?`<section class="moves" aria-labelledby="movesTitle"><h2 id="movesTitle">What moved</h2><ul>${moves.map(move=>`<li>${move}</li>`).join('')}</ul></section>`:''}
function savedNote(){return account?'':'<p class="save-note">Saved on this device. <a href="/sign-in">Sign in</a> to keep your progress on every device.</p>'}
function reviewList(missed){return missed.length?`<details class="rule-theory review" open><summary>Review your mistakes (${missed.length})</summary><ul class="review-list">${missed.map(item=>`<li>${item}</li>`).join('')}</ul></details>`:''}
function retryButton(){
 const count=session.missedItems?.length||0;
 return count?`<button class="primary" id="retryMistakes">Practise ${count} mistake${count===1?'':'s'} again</button>`:'';
}
function bindRetry(){
 if(session.missedItems?.length){$('#retryMistakes').onclick=retryMistakes;$('#retryMistakes').focus?.()}
 else $('#again').focus?.();
}
function retryMistakes(){
 const previous=session,items=previous?.missedItems;
 if(!items?.length)return;
 speech?.cancel();
 if(previous.type==='words')startWordRound([...items],previous.pool,{retry:true,guided:previous.guided});
 else if(previous.type==='order')startOrderRound([...items],previous.pool,{retry:true});
 else{
  session={type:'grammar',rule:previous.rule,cycle:previous.cycle,items:[...items],index:0,roundCorrect:0,answered:0,missed:[],missedItems:[],retry:true};
  renderRuleQuestion();
 }
}
function finishGrammar(){
 const progress=ruleStatus(session.rule.id),answered=session.answered||0;
 const title=session.retry?(session.missedItems.length?'Keep building.':'Mistakes revisited!'):session.justPassed?'Rule passed!':session.index<session.items.length?'Set complete.':progress.passed?'Practice complete.':'Round complete.';
 const intro=session.retry?`You answered ${session.roundCorrect} of ${answered} correctly on retry. Continue the topic from where you left off.`:session.index<session.items.length&&!session.justPassed?'Your place is saved. Continue for the next set of exercises.':progress.passed?'You earned a pass for this topic. It stays passed.':'Continue with your recent answers carried over; new answers replace the oldest.';
 content.innerHTML=`<div class="practice-wrap"><section class="practice session-end"><span class="eyebrow">${session.retry?'Mistake retry · ':''}${esc(session.rule.title)}</span><h1>${title}</h1><p class="intro">${answered?`${session.roundCorrect} of ${answered} right this ${session.retry?'retry':'set'} · +${session.roundXp||0} XP. `:''}${intro}</p><p class="grammar-score">${session.retry?'<span class="grammar-detail">Topic assessment · unchanged by retries</span>':''}${ruleScore(progress)}</p>${savedNote()}${reviewList(session.missed||[])}<div class="session-actions">${retryButton()}<button class="${session.missedItems?.length?'secondary':'primary'}" id="again">${progress.passed?'Practise topic again':'Continue topic'}</button><button class="secondary" id="done">Back to grammar</button></div></section></div>`;
 $('#again').onclick=()=>startRule(session.rule.id);$('#done').onclick=()=>go('grammar');bindRetry();
}
function normalise(s){return s.normalize('NFC').toLowerCase().trim().replace(/[.!?]/g,'').replace(/\s+/g,' ')}
function normaliseWord(s){return normalise(s).replace(/^(der|die|das)\s+/,'').replace(/ß/g,'ss')}
function spellingVariants(text){return [...text].reduce((forms,char)=>forms.flatMap(form=>({ä:['ä','a','ae'],ö:['ö','o','oe'],ü:['ü','u','ue']}[char]||[char]).map(letter=>form+letter)),[''])}
function matchesAnswer(value){
 if(session.current.accept)return session.current.accept.has(normalise(value));
 const kind=session.current.kind;
 if(kind==='choice'||(session.type!=='words'&&kind!=='type'))return normalise(value)===normalise(session.current.answer);
 // Typed grammar answers keep their articles; vocabulary makes them optional.
 const clean=session.type==='words'?normaliseWord:s=>normalise(s).replace(/ß/g,'ss');
 return spellingVariants(clean(session.current.answer)).includes(clean(value));
}
// One slipped letter in a typed single word of 5+ letters still counts, except in the
// last two letters (endings are grammar) or when the slip spells another listed word.
let lexicon=null;
function isSlip(value){
 if(session.type!=='words'||session.current.kind!=='type')return false;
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
function answerFeedback(ok,value=''){
 if(session.type==='words'){const word=session.current.word;return `${ok?'':'Correct answer: '}${germanWord(word.de)} ${speakButton(word.de)} — ${esc(word.en)}${ok||session.current.label!=='Choose the article'?'':genderLine(word.de.split(' ')[1],word.de.split(' ')[0])}<br><span class="word-progress">${wordCorrect(word)}/${WORD_TARGET} correct${isWordLearned(word)?` · ${session.current.justLearned?`Learned! +${XP_REWARDS.wordLearned} XP · `:''}${checkWhen(word)}`:''}</span>`}
 const {answer:correct,prompt=''}=session.current,sentence=completedSentence(prompt,correct);
 const exact=ok&&session.current.kind==='type'&&value.trim()!==correct?`<br>Exact form: <strong lang="de">${esc(correct)}</strong>`:'';
 const spoken=grammarSpeech(prompt,correct);
 return (ok?'Well done.':'Correct answer: <strong lang="de">'+esc(correct)+'</strong>')+exact+(sentence?`<br>${sentence} ${speakButton(spoken)}`:spoken?` ${speakButton(spoken)}`:'')+translationLine(grammarEnglish(prompt,correct))+(ok||session.rule?.id!=='articles'?'':genderLine(prompt.match(/^___ (\S+)/)?.[1],correct))+(session.justPassed?`<br><strong>Rule passed: ${ruleStatus(session.rule.id).correct} of ${ruleStatus(session.rule.id).size} correct! +${XP_REWARDS.rulePassed} XP</strong>`:'');
}
function answer(value,button){
 if(session.locked)return;
 // A blank typed answer or an empty build is a mis-tap: it must not cost a check day.
 if(session.current.kind!=='choice'&&!String(value).trim()){$('#typed')?.focus?.();return}
 session.locked=true;
 const exact=matchesAnswer(value),slip=!exact&&isSlip(value),ok=exact||slip;
 countAnswer(ok,session.current.kind==='type'&&!slip?XP_REWARDS.typed:XP_REWARDS.choice);
 if(session.type==='words'){
  $('#knowWord').disabled=true;
  session.roundAnswered=(session.roundAnswered||0)+1;
  const word=session.current.word,wasLearned=isWordLearned(word),before=wordCorrect(word),wasDue=isCheckDue(word);
  state.wordCorrectCounts??={};
  if(ok)state.wordCorrectCounts[word.id]=Math.min(WORD_TARGET,wordCorrect(word)+1);
  state.wordMastery[word.id]=Math.round(wordCorrect(word)/WORD_TARGET*100);
  session.current.justLearned=!wasLearned&&isWordLearned(word);
  if(session.current.justLearned)bonusXp(XP_REWARDS.wordLearned);
  scheduleCheck(word,ok,wasLearned);
  // The round summary lists what actually moved, not a percentage.
  const move=session.current.justLearned?`Learned · +${XP_REWARDS.wordLearned} XP`:wasDue?(ok?`Check passed · ${checkWhen(word)}`:'Check missed · back tomorrow'):ok&&!wasLearned?`${before}/${WORD_TARGET} → ${wordCorrect(word)}/${WORD_TARGET} correct`:'';
  if(move)(session.moves??=[]).push(`${germanWord(word.de)} <span>${esc(move)}</span>`);
  if(!ok){
   session.missed?.push(`${germanWord(word.de)} ${speakButton(word.de)} — ${esc(word.en)}`);
   session.missedItems?.push(word);
  }
 }else if(session.type==='order'){
  session.roundAnswered=(session.roundAnswered||0)+1;
  if(!ok){
   const sentence=session.current.answer;
   session.missed.push(`<span lang="de">${esc(sentence)}</span> ${speakButton(sentence)}${translationLine(GRAMMAR_EN[sentence])}`);
   session.missedItems.push(session.items[session.index]);
  }
 }else{
  const id=session.rule.id;
  // Extra retries do not consume exercises in the saved assessment deck.
  if(!session.retry){
   const wasPassed=ruleStatus(id).passed;
   state.grammarProgress??={};
   state.grammarProgress[id]=recordGrammarAnswer(state.grammarProgress[id],ok,id);
   session.justPassed=!wasPassed&&ruleStatus(id).passed;
   if(session.justPassed)bonusXp(XP_REWARDS.rulePassed);
  }
  session.answered=(session.answered||0)+1;
  $('#grammarProgress').innerHTML=grammarBar(ruleStatus(id));
  if(!ok){
   const {prompt='',answer:correct}=session.current,completed=completedSentence(prompt,correct),spoken=grammarSpeech(prompt,correct);
   session.missed?.push((completed?`${completed} ${speakButton(spoken)}`:`<span lang="de">${esc(prompt)}</span> → <strong lang="de">${esc(correct)}</strong>`)+translationLine(grammarEnglish(prompt,correct)));
   session.missedItems?.push(session.items[session.index]);
  }
 }
 if(button){
  button.classList.add(ok?'correct':'wrong');
  document.querySelectorAll('.choice').forEach(b=>{if(matchesAnswer(b.dataset.answer))b.classList.add('correct');b.disabled=true});
 }
 document.querySelectorAll('.letter,#checkBuilt,#undoLetter,#clearLetters,#answerForm button,#typed').forEach(b=>b.disabled=true);
 const feedback=$('#feedback');feedback.className='feedback '+(ok?'good':'bad');
 feedback.innerHTML=`<div><strong>${slip?'Almost — mind the spelling':ok?'Richtig!':'Not quite'}</strong><br>${slip?`You typed <span lang="de">${esc(value.trim())}</span>. `:''}${answerFeedback(ok,value)}</div><button class="primary" id="next" title="Enter">Continue</button>`;
 const ruleNote=$('#ruleNote');if(ruleNote)ruleNote.hidden=false;
 save();autoSpeak(session.type==='words'?session.current.word.de:grammarSpeech(session.current.prompt||'',session.current.answer));
 $('#next').onclick=()=>{session.index++;session.locked=false;({words:renderWordQuestion,order:renderOrderQuestion}[session.type]||renderRuleQuestion)()};
 $('#next').focus?.({preventScroll:true});feedback.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
function bonusXp(reward){state.xp+=reward;session.roundXp=(session.roundXp||0)+reward}
function countAnswer(ok,reward){
 state.answered++;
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
 session={type:'order',pool,items,index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[],...options};
 renderOrderQuestion();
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
 practiceShell(`<div class="prompt-label">${session.retry?'Mistake retry · ':''}Build the ${{'?':'question','!':'command'}[end]||'sentence'} · ${esc(rule.title)}</div><p class="prompt-hint">Tap the words in order. Ends with “${end}”</p>${tileBoard(opts,true)}`);
 bindLetters(session.current);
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
 session={type:'match',items,index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[]};
 renderMatchBoard();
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
 countAnswer(ok,XP_REWARDS.choice);session.roundAnswered++;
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
function finishSession(){
 if(session.type==='grammar')return finishGrammar();
 const attempted=session.roundAnswered??session.items.length;
 const allRight=attempted&&session.roundCorrect===attempted,mostlyRight=session.roundCorrect*5>=attempted*4;
 const {type}=session,unit={order:'sentences',match:'pairs'}[type]||'answers';
 content.innerHTML=`<div class="practice-wrap"><section class="practice session-end"><span class="eyebrow">${session.retry?'Mistake retry complete':'Round complete'}</span><h1>${!attempted?'All set.':session.retry&&allRight?'Mistakes revisited!':mostlyRight?'Sehr gut!':'Keep building.'}</h1><p class="intro">${attempted?`${session.roundCorrect} of ${attempted} ${unit} right · +${session.roundXp||0} XP.`:'No answers submitted.'}${session.skipped?` ${session.skipped} marked known without XP.`:''}</p>${movesList()}${savedNote()}${reviewList(session.missed||[])}<div class="session-actions">${retryButton()}<button class="${session.missedItems?.length?'secondary':'primary'}" id="again">${session.guided?'Another guided round':'Practise again'}</button><button class="secondary" id="done">Done</button></div></section></div>`;
 $('#again').onclick=()=>type==='order'?startOrder():type==='match'?startMatch():session.guided?startGuidedRound():startWords(session.pool);
 $('#done').onclick=()=>go(type==='order'?'grammar':session.guided?'today':'words');bindRetry();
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
        if(landed(data)){revision=data.revision;sent=null;if(sameProgress(state,data.progress))finishDraft()}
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
        if(stored&&(stored.xpVersion!==XP_VERSION||stored.grammarVersion!==GRAMMAR_VERSION||stored.vocabularyVersion!==VOCABULARY_VERSION))save();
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
$('#soundBtn').onclick=()=>{state.sound=!state.sound;save();if(state.sound)speak('Ton an')};
if(speech){loadVoices();speech.addEventListener?.('voiceschanged',loadVoices)}
window.addEventListener('beforeunload',event=>{if(dirty&&!draftSaved){event.preventDefault();event.returnValue=''}});
window.addEventListener('online',()=>void reconnect());
// The service worker keeps an offline copy of the app; see sw.js. On the first visit this page loaded
// before the worker existed, so it hands over the files it already fetched to be kept as well.
const worker=window.navigator?.serviceWorker;
if(worker){worker.register('/sw.js').catch(()=>{});if(!worker.controller)worker.ready.then(registration=>registration.active?.postMessage(['/',...performance.getEntriesByType('resource').map(entry=>entry.name)]))}
loadAccount().then(registerLearningTool);
