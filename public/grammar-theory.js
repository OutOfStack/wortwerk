import { EXTRA_THEORY } from './grammar-topics.js';
import { MORE_THEORY } from './grammar-more.js';
import { MODAL_MEANINGS } from './grammar-extra.js';
import { WORDS } from './vocabulary.js';

// [pattern, article, clue, examples, optional required noun form].
const CALENDAR=/^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Sommer|Herbst|Winter)$/;
export const GENDER_CUES=[
 [CALENDAR,'der','Weekdays, months and seasons','der Montag, der Mai, der Winter'],
 [/(ung|heit|keit|schaft|[st]ion|tät|ik|ei|ie)$/,'die','Usually ‑ung, ‑heit, ‑keit, ‑schaft, ‑tion, ‑sion, ‑tät, ‑ik, ‑ei, ‑ie','die Zeitung, die Freiheit, die Information, die Bäckerei (but das Knie)'],
 [/(chen|lein)$/,'das','Diminutives (small things): ‑chen, ‑lein','das Mädchen, das Brötchen','diminutive'],
 [/(ment|nis|zeug|(?<!a)um)$/,'das','Often ‑ment, ‑nis, ‑zeug, ‑um','das Dokument, das Ergebnis, das Museum (but der Moment, die Kenntnis, der Raum)'],
 [/(ling|ismus|ist|or|ig)$/,'der','Often ‑ling, ‑ismus, ‑ist, ‑or, ‑ig','der Frühling, der Tourist, der Motor, der Honig (but das Labor)'],
 [/in$/,'die','Women and female roles: ‑in','die Lehrerin, die Ärztin','femaleRole'],
 [/e$/,'die','Most nouns ending in ‑e','die Lampe, die Straße (but der Name, das Auge)'],
];
// Use only reviewed heads. Adding Spiel must never turn Beispiel into Bei·spiel.
const NOUNS=new Map(WORDS.filter(w=>w.pos==='noun').map(w=>[w.de,w]));
function genderCue(noun,nounForm){
 return GENDER_CUES.find(([pattern,,,,form])=>(!form||form===nounForm)&&pattern.test(noun));
}
// The clue that explains why a noun has this article, or '' when none applies.
export function genderTip(noun,article){
 article=article.toLowerCase();
 const {nounForm,head,genderException}=NOUNS.get(`${article} ${noun}`)||{};
 if(nounForm==='plural')return 'Nominative plural for all genders → die.';
 if(nounForm==='male'||nounForm==='female')return `The cue specifies a ${nounForm} person → ${article}.`;
 if(head&&NOUNS.has(`${article} ${head}`))return `${noun.slice(0,-head.length)}·${head.toLowerCase()}: a compound noun takes the gender of its last part, ${article} ${head}.`;
 const cue=genderCue(noun,nounForm);
 if(genderException&&cue)return `Exception: nouns ending in ‑${noun.match(cue[0])[0]} often take ${cue[1]}, but this one is ${article}.`;
 if(cue?.[1]===article)return `${cue[2]} → ${article}.`;
 if(cue&&/e$/.test(noun))return `Exception: most nouns ending in ‑e are die, but this one is ${article}.`;
 return '';
}

function pluralHint(prompt,answer,retry){
 const [,article,noun]=prompt.match(/(der|die|das) (\p{L}+)[”)]/u)||[];
 if(!noun)return '';
 if(answer.endsWith('s'))return retry?'This is a borrowed noun. Think of the plural ending shared by Auto and Foto.':'Many borrowed nouns add ‑s in the plural, as in Auto → Autos and Hotel → Hotels.';
 if(article!=='die'&&/(er|el|en)$/.test(noun)&&answer.length===noun.length)return retry?'This type of noun often keeps its ending. Check whether the vowel changes.':'Masculine and neuter nouns in ‑er, ‑el or ‑en often keep the same ending. The vowel can still change, as in Vater → Väter.';
 if(answer.endsWith('innen'))return retry?'Double the final n of ‑in before adding the plural ending.':'Female roles in ‑in double the n before adding ‑en. Freundin → Freundinnen.';
 if(noun==='Bus')return retry?'Keep the vowel short by doubling the last consonant before the ending.':'Bus doubles the s before ‑e to keep the u short.';
 if(article==='die'){
  if(answer.endsWith('n'))return retry?'Many feminine plurals end in ‑n. Nouns ending in ‑e often need just one extra letter.':'Feminine nouns often add ‑n or ‑en, as in Lampe → Lampen and Frau → Frauen.';
  if(retry)return answer.endsWith('e')?'Change the stem vowel and add a single vowel at the end.':'Change the stem vowel and keep the ending.';
  return 'Mutter and Tochter only take an umlaut. Stadt, Nacht and Hand take an umlaut and add ‑e.';
 }
 if(retry)return answer.startsWith(noun)?'Keep the whole singular noun, including its vowel, and add an ending.':'This plural changes the stem vowel and adds an ending.';
 if(article==='der'&&answer.endsWith('e'))return 'Many masculine nouns add ‑e. Some also take an umlaut, as in Stuhl → Stühle.';
 if(article==='das'&&answer.endsWith('er'))return 'Some neuter nouns add ‑er. Compare Kind → Kinder with Buch → Bücher and Haus → Häuser.';
 return '';
}

function prepositionHint(prompt,answer,retry){
 if(prompt.includes('___ Hause'))return retry?'Is someone going home or already there? The preposition changes.':'Nach Hause describes going home. Zu Hause describes being at home.';
 if(/^(ab|seit|bis)$/.test(answer))return retry?'Does the time phrase mark a start, an endpoint or a period continuing now?':'Ab marks a start, bis an endpoint and seit a period that continues into the present.';
 if(/^(am|im)$/.test(answer)||answer==='um'&&!prompt.includes('herum'))return retry?'Clock times, days and months use different prepositions. Which time unit follows?':'Use um for clock times, am for days and im for months and seasons.';
 if(/^(durch|ohne|gegen|für|um)$/.test(answer))return retry?'Think of the five accusative prepositions in DOGFU.':'DOGFU stands for durch, ohne, gegen, für and um. All five take the accusative.';
 if(/___ (Berlin|Österreich|die Schweiz)/.test(prompt))return retry?'Is this a location or a destination? For a destination, check whether the place name has an article.':'Compare in Berlin (location) with nach Berlin (destination). For a country with an article, say Ich fahre in die Schweiz.';
 if(answer==='auf'&&prompt.includes('wartet ___'))return retry?'The verb for waiting has a fixed preposition. It takes the accusative here.':'Warten auf takes the accusative for the person or thing you are waiting for.';
 if(answer==='zum'||answer==='zu')return retry?'Use the preposition for going to a person. Does it need to combine with an article here?':'Use zu when going to a person. Zu dem becomes zum and zu der becomes zur.';
 if(answer==='aus'||answer==='von')return retry?'Is the starting point a country, a person or a workplace?':'Compare aus Italien (country of origin), von der Arbeit (from work) and von der Freundin (from a friend).';
 if(answer==='vor'||answer==='über')return retry?'Is the person staying on one side of a landmark or crossing it?':'Vor dem Haus describes a position in front of the house. Über die Brücke describes a path across the bridge.';
 if(answer==='mit')return retry?'The preposition for “with” also describes a means of transport. It takes the dative.':'Mit takes the dative. Compare mit Milch (with milk) and mit dem Bus (by bus).';
 if(answer==='bei'||answer==='nach')return retry?'The missing preposition takes the dative. Is the cue about a place or a time?':'Bei den Eltern describes a place (at the parents’ home). Nach dem Essen describes a time (after the meal). Both use the dative.';
 return '';
}

// Only show a short rule when it helps with the part the learner had to supply.
export function ruleTip(rule,prompt,answer){
 switch(rule.id){
  case 'present':
   if(answer==='est'||answer==='et')return 'Insert an extra e before ‑st or ‑t after stems like arbeit-, find-, öffn- and rechn-.';
   if(/\bdu\b/i.test(prompt)&&(answer==='t'||answer==='heißt'))return 'After s, ß, x or z, the du form adds just ‑t. Compare du tanzt with du lernst.';
   break;
  case 'personal':
   if(answer==='wir')return 'A group that includes the speaker takes wir. Anna und ich → wir.';
   if(['du','ihr','Sie'].includes(answer))return 'Use du for one friend, ihr for several friends and Sie for formal address.';
   if(answer==='ich')return 'Ich refers to the speaker. Regular verbs usually end in ‑e with ich, but sein becomes bin.';
   break;
  case 'modal':{
   const {headers,rows}=THEORY.modal;
   const col=headers.findIndex(verb=>prompt.endsWith(`(${MODAL_MEANINGS[verb]})`));
   if(col<1)return '';
   return `For “${MODAL_MEANINGS[headers[col]]}”, use ${headers[col]}. Compare ${rows.map(row=>row[0].replaceAll(' / ','/')+' '+row[col]).join(', ')}.`;
  }
  case 'perfect':
   if(prompt.endsWith('(Perfekt)'))return rule.tip;
   // Falls through when the helper is already present.
  case 'participle':
   if(/^(be|er|ver)/.test(answer))return 'Inseparable prefixes such as be-, er- and ver- block ge-. Compare besuchen → besucht.';
   if(/ieren[”,]/.test(prompt))return 'Verbs with the suffix ‑ieren form the participle without ge-. Compare studieren → studiert.';
   if(/^(ab|an|auf|ein|mit|um)ge/.test(answer))return 'Put ge- between the separable prefix and the verb stem, as in ein + ge + kauf + t.';
   if(/^(gebracht|gedacht|gekannt|gewusst)$/.test(answer))return 'Mixed verbs change the stem but keep the regular ‑t ending. Compare bringen → gebracht and denken → gedacht.';
   return 'Regular participles usually end in ‑t or ‑et (gelernt, gearbeitet). Strong verbs usually take ‑en (geschrieben).';
  case 'plural':return pluralHint(prompt,answer,false);
  case 'prepositions':return prepositionHint(prompt,answer,false);
  case 'local':
   if(prompt.includes('(Wo'))return rule.tip;
   if(answer==='an'||answer==='auf'||answer==='in')return 'Compare in der Tasche (inside), auf dem Tisch (on top) and an der Wand (against a surface).';
   if(answer==='vor'||answer==='hinter')return 'Vor dem Haus means in front of the house. Hinter dem Haus means behind it.';
   if(answer==='neben'||answer==='zwischen')return 'Neben means next to something. Zwischen locates something between two or more things.';
   if(answer==='über'||answer==='unter')return 'Compare über dem Tisch (above the table) with unter dem Tisch (under it).';
   return '';
  case 'wquestions':
   if(answer==='Wie')return 'Use wie with an adjective or adverb, as in wie alt, wie spät or wie lange. Also use it in Wie heißt du? and Wie geht es dir?';
   if(answer.startsWith('Welch'))return 'For “which”, borrow the ending from the article. Der → welcher, die → welche, das → welches.';
   if(answer==='Mit wem'||answer==='Für wen')return 'Mit takes the dative (wem). Für takes the accusative (wen).';
   for(const [meaning,forms] of THEORY.wquestions.rows){
    if(forms.split(' / ').includes(answer.toLowerCase()))return `${meaning} → ${forms}.`;
   }
   return '';
 }
 return rule.tip||'';
}

// Before a second try, point to a decision without quoting the solution or the learner's input.
export function retryHint(id,prompt,answer,slip){
 if(slip==='umlaut')return 'Check the vowel. Do you need the umlaut, or did you add it by mistake?';
 switch(id){
  case 'sein':return 'Find the subject. Are you speaking about someone, addressing them, or including yourself?';
  case 'present':
   if(/\p{L}___/u.test(prompt))return 'The stem is already there. Match just the ending to the subject and check the last sound of the stem.';
   return 'Find the subject, even if it comes after the verb. Which ending goes with it?';
  case 'articles':{
   const noun=prompt.split(' ')[1];
   const {nounForm,head,genderException}=NOUNS.get(`${answer.toLowerCase()} ${noun}`)||{};
   if(CALENDAR.test(noun))return 'Recall the article shared by weekdays, months and seasons.';
   if(nounForm==='male'||nounForm==='female')return 'Check who the English cue refers to. The final letter alone can be misleading here.';
   if(nounForm==='plural')return 'This noun is plural here. Which article works for every gender in the plural?';
   if(head)return `The last noun in this compound is ${head}. Its gender decides the article.`;
   if(nounForm==='diminutive')return 'This is a diminutive. Think of the gender shared by small forms in ‑chen and ‑lein.';
   if(nounForm==='femaleRole')return 'The ending ‑in marks a female role here.';
   const cue=genderCue(noun,nounForm);
   if(!cue)return '';
   const ending=noun.match(cue[0])[0];
   if(genderException||cue[1]!==answer.toLowerCase())return `This noun is an exception to the usual pattern for ‑${ending}.`;
   return `The ending ‑${ending} is a gender clue. Which article usually goes with it?`;
  }
  case 'accusative':return 'Find the direct object. Only masculine singular articles change from the subject form here.';
  case 'dative':return 'Find the word that calls for the dative. Check the noun’s gender and whether the cue asks for “the” or “a”.';
  case 'indefinite':return 'Check the noun’s gender first. For a direct object, only the masculine article changes from its subject form.';
  case 'nominative':return prompt.includes('___')?'Check the gender of the noun. A noun identifying the subject after “to be” keeps the subject case.':'Find the phrase that agrees with the verb. It may come after the verb. Type the whole phrase.';
  case 'personal':return 'Are you speaking to someone or about them? Check the number and the verb ending.';
  case 'possessive':return /___[.?!]/.test(prompt)?'The noun is missing. Which ending shows the gender of the thing owned?':'Choose the stem for the owner, then match the ending to the thing owned.';
  case 'demonstrative':return 'Imagine the definite article before the noun. Use its case and gender to choose the ending for “this” or “which”.';
  case 'modal':return 'Choose the modal from the English cue. Ich and er/sie/es share a form. Look for ‑st with du, ‑t with ihr and ‑en with wir, plural sie or formal Sie.';
  case 'perfect':
   if(prompt.endsWith('(Perfekt)')){
    if(prompt.includes('geblieben'))return 'The verb meaning “stay” is an exception. Recall its usual helper and match it to the subject.';
    return 'Does the verb describe a change of place or state? Choose the helper, then match it to the subject.';
   }
   // Falls through when the helper is already present.
  case 'participle':
   if(prompt.includes('verlieren'))return 'The prefix is inseparable. This strong verb also changes its stem vowel.';
   if(/ieren[”,]/.test(prompt))return 'Check what happens to the usual participle prefix when the verb ends in -ieren.';
   if(slip==='ending')return 'Check the participle ending. Is this a regular verb or a strong one?';
   return 'Look for a prefix on the original verb. Does the participle need ge-, and where would it go?';
  case 'plural':return pluralHint(prompt,answer,true);
  case 'comparative':
   if(prompt.includes('comparison word'))return 'Are the two things equal, or does one have more of a quality? Choose the linking word.';
   if(prompt.includes('; equal'))return 'An equality comparison uses the basic adjective. Check whether you added an ending.';
   if(prompt.includes('superlative'))return prompt.includes('am ___')?'The word before the adjective is already there. Type only the highest degree of the adjective.':'Use the two-word form for the highest degree. Check the ending and the vowel.';
   if(prompt.includes('teuer'))return 'Check whether the final e of the stem drops out before the comparative ending.';
   if(prompt.includes('Sprich bitte'))return 'The sleeping baby is a clue about volume. How does the comparative ending fit after the final e?';
   return 'Compare two things. Check the comparative ending and whether the vowel changes.';
  case 'prepositions':return prepositionHint(prompt,answer,true);
  case 'local':return prompt.includes('(Wo')?'Is this a location or a new destination? Choose the case, then check the gender.':'The article is already there. Picture the position described by the English cue and supply the preposition.';
  case 'wquestions':return 'Read the reply first. What information does it give? For a person, check their role in the sentence.';
  case 'localadverbs':return 'Is this a position or a direction? For movement, picture where the speaker is standing.';
  case 'separable':return prompt.includes('dass')?'In this clause the prefix stays attached. Match the verb ending to the subject.':'The modal already carries the subject ending. Which form of the whole verb goes last?';
  case 'reflexive':return 'Match the pronoun to the subject. Is there a separate direct object, such as a body part?';
  case 'countable':return /\b(?:zwei|eine?) ___/i.test(prompt)?'The quantity is given. Which unit fits the cue, and do you need one or several?':'Are you counting separate items or describing an amount of something?';
  case 'imperativ':
   if(prompt.includes('; sein)'))return 'The command for “to be” is irregular. Check who is being addressed.';
   if(prompt.includes('(ihr;'))return 'Use the present form for a group of friends. Leave out the pronoun.';
   if(prompt.includes('(Sie;'))return 'The formal pronoun is already there. Which verb form goes before it?';
   if(prompt.includes('short form'))return 'Start with the familiar singular present form. Drop the personal ending and check whether an umlaut should stay.';
   return 'Check the stem vowel for a change from e to i or ie. Otherwise consider whether the command needs a final vowel.';
  case 'wordorder':return 'Find the verb that changes with the subject. Is this a statement or a question?';
  case 'because':return 'Find the verb that changes with the subject. Where does it go in a subordinate clause?';
  default:return '';
 }
}

const BASE_THEORY={
 sein:{
  explanation:'Sein means “to be”. Use it to say who someone is, how they feel, or where they are. It is irregular: learn each form rather than adding regular verb endings.',
  choose:'Replace the subject with a pronoun. Anna is one person, so use sie ist. Anna und Paul are two people, so use sie sind.',
  headers:['Subject','Form of sein'],rows:[['ich','bin'],['du','bist'],['er / sie / es','ist'],['wir','sind'],['ihr','seid'],['sie / Sie','sind']],
  tips:['Wir, sie (they) and formal Sie all take sind. For a group you address as friends, use ihr seid.', 'Spell it ihr seid with d. Seit with t means “since” or “for”.'],
  examples:[['Ich bin müde.','I am tired.'],['Anna ist in Berlin.','Anna is in Berlin.'],['Sind Sie Lehrerin?','Are you a teacher? (formal, to a woman)']],
  note:'At the start of a sentence, a capital S alone tells you very little. “Sie ist …” means “she is …”. “Sie sind …” can mean “they are” or formal “you are”.'
 },
 present:{
  explanation:'For regular verbs such as lernen, remove -en to find the stem lern-. Add the ending that matches the subject. Ich lerne covers both “I learn” and “I am learning”.',
  choose:'Find the subject first. For du, start with -st. Check the last sound of the stem before you attach it. Compare du lernst, du arbeitest and du heißt.',
  headers:['Subject','Ending','Example'],rows:[['ich','-e','lerne'],['du','-st','lernst'],['er / sie / es','-t','lernt'],['wir','-en','lernen'],['ihr','-t','lernt'],['sie / Sie','-en','lernen']],
  tips:['Wir, sie (they) and Sie usually use the infinitive form. Compare wir lernen and wir sind.', 'With many common verbs only du and er/sie/es change the vowel. Compare ich spreche, du sprichst, er spricht and ihr sprecht.', 'Listen for e → i in geben, nehmen, essen, helfen and treffen, e → ie in lesen and sehen, a → ä in fahren, schlafen, tragen and waschen, and au → äu in laufen.'],
  examples:[['Ich lerne Deutsch.','I am learning German.'],['Wir kaufen Brot.','We buy bread.'],['Du arbeitest heute.','You are working today.']],
  note:'Before -st or -t, regular stems ending in t or d usually need an extra e. So do öffnen and rechnen, but lernen and wohnen give du lernst and du wohnst. After s, ß, x or z add just -t for du, as in du heißt.'
 },
 articles:{
  explanation:'In the nominative, singular nouns take der, die or das. The plural takes die for all three genders. Learn the article with the noun.',
  choose:'Check for a plural first. For a singular compound, find the last noun. Die Fahrkarte ends in die Karte. For a simple noun, use a clue below or recall its article.',
  tips:['A real diminutive in -chen or -lein takes das. Der Kuchen is a cake, not a smaller form of another noun.', 'The ending -in marks a female role in die Lehrerin. The same letters in der Wein or das Bein have no such meaning.'],
  headers:['Clue','Gender','Examples'],rows:[['Compound noun: the last part decides','= last part','das Wohnzimmer (das Zimmer), die Fahrkarte (die Karte)'],...GENDER_CUES.map(([,article,clue,examples])=>[clue,article,examples])],
  examples:[['Die Zeitung ist neu.','The newspaper is new. (-ung → die)'],['Das Mädchen ist klein.','The girl is small. (-chen → das)'],['Der Montag ist lang.','Monday is long. (days → der)'],['Das Wohnzimmer ist groß.','The living room is big. (das Zimmer → das Wohnzimmer)']],
  note:'Treat spelling as a clue. Many nouns ending in -e take die, but learn der Name, der Junge, der Käse, das Auge and das Ende with their articles.'
 },
 accusative:{
  explanation:'The accusative often marks the direct object: the person or thing that someone sees, buys, has, or needs. Ask “whom?” or “what?” after the verb. The subject stays in the nominative.',
  choose:'In Der Mann sieht den Hund, who sees? Der Mann is the subject. Whom does he see? Den Hund is the direct object. Check its gender, then choose “the” or “a”.',
  headers:['Gender / number','Nominative','Accusative'],rows:[['Masculine','der / ein','den / einen'],['Feminine','die / eine','die / eine'],['Neuter','das / ein','das / ein'],['Plural','die','die']],
  tips:['Masculine forms often end in -n: den, einen, keinen, meinen, diesen, ihn. The noun usually stays the same, as in den Hund.', 'DOGFU helps you remember five accusative prepositions. Durch, ohne, gegen, für, um.', 'Haben, brauchen, kaufen, sehen, möchten and es gibt often introduce an accusative object. Es gibt einen Park.'],
  examples:[['Der Mann kauft einen Apfel.','The man buys an apple. (Der Mann = subject; einen Apfel = object.)'],['Ich habe eine Katze.','I have a cat.'],['Wir brauchen das Buch.','We need the book.']],
  note:'When sein identifies someone or something, use the nominative. Compare Das ist ein Hund with Ich sehe einen Hund.'
 },
 modal:{
  explanation:'A modal verb adds meaning such as ability (können), necessity (müssen), intention (wollen), permission (dürfen), an instruction from someone else (sollen) or a polite wish (möchten). Conjugate the modal verb for the subject. Put the other verb in its infinitive form at the end of the clause.',
  choose:'Choose the meaning first. For permission use dürfen, for necessity müssen, for ability können. Match that verb to the subject and leave the action in its infinitive form.',
  headers:['Subject','können','müssen','wollen','dürfen','sollen','möchten'],rows:[['ich','kann','muss','will','darf','soll','möchte'],['du','kannst','musst','willst','darfst','sollst','möchtest'],['er / sie / es','kann','muss','will','darf','soll','möchte'],['wir','können','müssen','wollen','dürfen','sollen','möchten'],['ihr','könnt','müsst','wollt','dürft','sollt','möchtet'],['sie / Sie','können','müssen','wollen','dürfen','sollen','möchten']],
  tips:['ich and er / sie / es are the same and have no ending: ich kann, er kann (never er kannt). Only möchte has an -e.','Most modals change the vowel in the singular only: ich kann / wir können, ich muss / wir müssen, ich will / wir wollen, ich darf / wir dürfen. sollen and möchten keep theirs.','Think of a bracket: the modal in position 2, the infinitive at the very end. Ich muss heute lange arbeiten.','Ich möchte sounds polite; ich will can sound blunt.'],
  examples:[['Ich kann Deutsch sprechen.','I can speak German.'],['Du musst heute arbeiten.','You have to work today.'],['Könnt ihr kommen?','Can you come? (informal plural)'],['Hier darf man nicht parken.','You are not allowed to park here.'],['Ich möchte einen Kaffee trinken.','I would like to drink a coffee.'], ['Du musst nicht kommen.', 'You don’t have to come.'], ['Du darfst nicht kommen.', 'You’re not allowed to come.']],
  note:'Only the modal changes with the subject. Say ich kann sprechen. Leave out zu and keep sprechen in its dictionary form.'
 },
 wordorder:{
  explanation:'In a normal statement, the conjugated verb is the second sentence element. The first element can be the subject, a time phrase, or a place phrase. A phrase such as am Montag counts as one element, even though it contains two words.',
  choose:'Decide what kind of sentence you have. For a statement or W-question, put one complete phrase first, then the verb. For a yes/no question, start with the verb.',
  headers:['First element','Conjugated verb','Rest of the sentence'],rows:[['Ich','lerne','heute Deutsch.'],['Heute','lerne','ich Deutsch.'],['Am Montag','haben','wir frei.']],
  tips:['Count phrases, not words. Am Montag nach der Arbeit is one time phrase in Am Montag nach der Arbeit gehe ich schwimmen.', 'ADUSO stands for aber, denn, und, sondern, oder. These connectors sit outside the count. Ich bin müde, aber ich lerne.', 'TeKaMoLo is a useful default for extra details in the middle. Think time, reason, manner, place. Ich fahre heute wegen der Arbeit mit dem Zug nach Berlin.'],
  examples:[['Heute lerne ich Deutsch.','Today I am learning German.'],['Wann lernst du Deutsch?','When do you study German?'],['Lernst du Deutsch?','Are you learning German?']],
  note:'When a time phrase comes first, move the subject behind the verb. Ich lerne heute becomes Heute lerne ich. With a modal, keep the action last, as in Heute muss ich arbeiten.'
 },
 perfect:{
  explanation:'To talk about the past in conversation, combine a present form of haben or sein with a past participle such as gelernt or gegangen.',
  choose:'Start with haben. For a change of place or state without a direct object, check whether the verb takes sein. Match the helper to the subject, then put the participle last in a statement.',
  headers:['Verb pattern','Infinitive','Past participle'],rows:[['Regular: ge- + stem + -t','lernen','gelernt'],['Often irregular: ge- … -en','trinken','getrunken'],['Separable prefix: ge goes after it if needed','einkaufen','eingekauft'],['Inseparable prefix: no ge','besuchen','besucht'],['Suffix -ieren: no ge','studieren','studiert']],
  tips:['Journeys often use sein, as in gehen, kommen, fahren, fliegen and reisen. Changes of state include aufstehen, aufwachen and einschlafen.', 'Learn these with sein too. Ich bin geblieben, ich bin gewesen and Was ist passiert? (What happened?)', 'A direct object usually points to haben. Compare Ich habe das Auto gefahren with Ich bin nach Berlin gefahren.'],
  examples:[['Ich habe gut geschlafen.', 'I slept well.'], ['Ich bin sofort eingeschlafen.', 'I fell asleep straight away.'], ['Wir sind nach Berlin gefahren.', 'We travelled to Berlin.'], ['Wir sind zu Hause geblieben.', 'We stayed at home.'], ['Er hat Deutsch gelernt.', 'He studied German.']],
  note:'Movement alone is a poor guide. Learn each verb with its helper. The helper changes with the subject, but the participle stays the same.'
 },
 dative:{
  explanation:'The dative often marks the recipient of something. It is also required by verbs such as helfen and danken and by the prepositions aus, bei, mit, nach, seit, von and zu. For static locations, auf, neben, vor and hinter take the dative when answering “where?”, rather than movement toward a destination.',
  choose:'Look for a preposition or verb that needs the dative. With geben, ask who receives the thing. In Ich gebe dem Kind den Ball, the child receives the ball.',
  headers:['Gender / number','Definite article','Indefinite article'],rows:[['Masculine','dem','einem'],['Feminine','der','einer'],['Neuter','dem','einem'],['Plural','den','No indefinite article']],
  tips:['Read across masculine, feminine, neuter, plural. The endings are -m, -r, -m, -n in dem, der, dem, den.', 'Chant these dative prepositions together. Aus, bei, mit, nach, seit, von, zu.', 'Helfen, danken, gefallen, gehören, gratulieren, antworten, schmecken and passen take a dative person. Das Buch gehört mir.', 'Dative pronouns follow the same order as ich, du, er, sie, es, wir, ihr, sie, Sie. Use mir, dir, ihm, ihr, ihm, uns, euch, ihnen, Ihnen.'],
  examples:[['Er gibt dem Mann das Buch.','He gives the man the book. (Recipient: dem Mann; direct object: das Buch.)'],['Ich fahre mit dem Bus.','I travel by bus.'],['Wir helfen dem Kind.','We help the child.'],['Ich wohne bei meinen Eltern.','I live with my parents.']],
  note:'In the dative plural, usually add -n to the noun unless it ends in -n or -s. Compare mit den Kindern, mit den Eltern and mit den Autos.'
 },
 because:{
  explanation:'Weil means “because” and gives a reason. Dass means “that” and introduces what someone says, thinks, or knows. Both introduce a subordinate clause. In standard written German, the conjugated verb goes at the end of that clause. Separate it from the main clause with a comma.',
  choose:'Are you giving a reason or reporting an idea? Use weil for a reason and dass for an idea. Move the verb that changes with the subject to the end of that clause.',
  headers:['Main clause','Connector','Subordinate clause'],rows:[['Ich bleibe hier,','weil','ich müde bin.'],['Sie sagt,','dass','sie Deutsch lernt.'],['Ich weiß,','dass','er kommen kann.']],
  tips:['ADUSO means aber, denn, und, sondern, oder. These leave main-clause word order intact.', 'Compare two ways to say “because”. Ich bleibe hier, denn ich bin müde. Ich bleibe hier, weil ich müde bin.', 'Wenn, ob, obwohl, als and damit can introduce clauses with the verb last too.', 'Separable verbs join up at the end, as in …, dass er heute mitkommt.'],
  examples:[['Ich bleibe hier, weil ich müde bin.','I am staying here because I am tired.'],['Sie sagt, dass sie Deutsch lernt.','She says that she is learning German.'],['Weil ich müde bin, bleibe ich hier.','Because I am tired, I am staying here.'], ['Ich bleibe hier, denn ich bin müde.', 'I’m staying here because I’m tired.'], ['Ich weiß, dass er müde ist.', 'I know that he is tired.']],
  note:'With a modal, the conjugated modal comes last: weil ich arbeiten muss. If the subordinate clause comes first, the main clause starts with its verb: Weil …, bleibe ich … . Do not confuse dass (“that”) with das (“the” / “that” as a pronoun).'
 },
 comparative:{
  explanation:'Use the comparative to compare two things: usually adjective + -er, followed by als (“than”). Use the superlative for the highest degree. When describing how someone does something, or after sein without a following noun, use am …-sten. Before a noun, use a superlative stem with the appropriate adjective ending.',
  choose:'Look for als when comparing two things. For the highest degree after sein, try am …-sten. Before a noun, use the adjective ending instead, as in der kürzeste Weg.',
  headers:['Base form','Comparative','Superlative with am'],rows:[['schnell','schneller','am schnellsten'],['groß','größer','am größten'],['kurz','kürzer','am kürzesten'],['gut','besser','am besten'],['viel','mehr','am meisten'],['gern (gladly)','lieber','am liebsten']],
  tips:['Many one-syllable adjectives with a, o or u add an umlaut: alt → älter, jung → jünger, kalt → kälter, warm → wärmer, lang → länger, stark → stärker. Some do not: laut → lauter, voll → voller.','After -d, -t, -s, -ß, -sch, -x or -z the superlative usually adds -est-: am ältesten, am kürzesten, am heißesten. Exceptions: am größten, and adjectives in -end such as spannend → am spannendsten.','Learn the irregular ones: gut → besser, viel → mehr, gern → lieber, hoch → höher → am höchsten, nah → näher → am nächsten.'],
  examples:[['Berlin ist größer als Bonn.','Berlin is bigger than Bonn.'],['Anna läuft am schnellsten.','Anna runs fastest.'],['Das ist der kürzeste Weg.','That is the shortest route.'],['Anna ist so groß wie ich.','Anna is as tall as I am.']],
  note:'Watch for a disappearing e in teuer → teurer and dunkel → dunkler. For equal things, use so … wie. For unequal things, use the comparative with als.'
 }
};

export const THEORY = { ...BASE_THEORY, ...EXTRA_THEORY, ...MORE_THEORY };
