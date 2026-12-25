import { EXTRA_THEORY } from './grammar-topics.js';
import { MORE_THEORY } from './grammar-more.js';
import { WORDS } from './vocabulary.js';

// [pattern, article, clue, examples], checked in order. Measured on the vocabulary: the ending clues
// hold for 13/14 to 61/62 matching nouns; -in (10/19) and -e (137/163) are spelling matches that
// genderTip uses only when they agree, except that it names -e exceptions.
export const GENDER_CUES=[
 [/(ung|heit|keit|schaft|[st]ion|tät|ik|ei|ie)$/,'die','Endings ‑ung, ‑heit, ‑keit, ‑schaft, ‑ion, ‑tät, ‑ik, ‑ei, ‑ie','die Zeitung, die Freiheit, die Information, die Bäckerei'],
 [/(chen|lein)$/,'das','Diminutives (small things): ‑chen, ‑lein','das Mädchen, das Brötchen'],
 [/(ment|nis|zeug|[^a]um)$/,'das','Endings ‑ment, ‑nis, ‑zeug, ‑um','das Dokument, das Ergebnis, das Museum'],
 [/(^(Mittwoch|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Sommer|Herbst|Winter)|tag)$/,'der','Days, months and seasons','der Montag, der Mai, der Winter'],
 [/(ling|ismus|ist|or|ig)$/,'der','Endings ‑ling, ‑ismus, ‑ist, ‑or, ‑ig','der Frühling, der Tourist, der Motor, der Honig'],
 [/in$/,'die','Women and female roles: ‑in','die Lehrerin, die Ärztin'],
 [/e$/,'die','Most nouns ending in ‑e','die Lampe, die Straße (but der Name, das Auge)'],
];
const NOUNS=WORDS.filter(w=>/^(der|die|das) \S+$/.test(w.de)).map(w=>w.de.split(' '));
// Spelling matches that are not compounds of the matched noun.
const NOT_COMPOUNDS=new Set(['Beispiel']);
// The clue that explains why a noun has this article; '' when none applies. A clue that
// predicts the wrong gender stays silent, except the famous -e rule, whose exceptions are worth naming.
export function genderTip(noun,article){
 article=article.toLowerCase();
 // Compound: the longest known noun the word ends with, leaving at least three letters before it.
 const head=NOT_COMPOUNDS.has(noun)?null:NOUNS.filter(([,n])=>n.length>=3&&noun.length-n.length>=3&&noun.toLowerCase().endsWith(n.toLowerCase())).sort((a,b)=>b[1].length-a[1].length)[0];
 if(head?.[0]===article)return `${noun.slice(0,-head[1].length)}·${head[1].toLowerCase()}: a compound noun takes the gender of its last part, ${head[0]} ${head[1]}.`;
 const cue=GENDER_CUES.find(([pattern])=>pattern.test(noun));
 if(cue?.[1]===article)return `${cue[2]} → ${article}.`;
 if(cue&&/e$/.test(noun))return `Exception: most nouns ending in ‑e are die, but this one is ${article}.`;
 return '';
}

const BASE_THEORY={
 sein:{
  explanation:'Sein means “to be”. Use it to say who someone is, how they feel, or where they are. It is irregular: learn each form rather than adding regular verb endings.',
  headers:['Subject','Form of sein'],rows:[['ich','bin'],['du','bist'],['er / sie / es','ist'],['wir','sind'],['ihr','seid'],['sie / Sie','sind']],
  tips:['wir, sie and Sie share one form: sind.','Watch the spelling: ihr seid (you are) has a d; seit (since) has a t.'],
  examples:[['Ich bin müde.','I am tired.'],['Anna ist in Berlin.','Anna is in Berlin.'],['Sind Sie Lehrerin?','Are you a teacher? (formal, to a woman)']],
  note:'Lowercase sie can mean “she” or “they”: sie ist = she is; sie sind = they are. Capitalized Sie is the formal “you” and takes sind.'
 },
 present:{
  explanation:'For most regular verbs, remove -en from the infinitive and add the ending for the subject. Lernen → lern-. The present tense can mean both “I learn” and “I am learning”; German does not need a separate continuous form.',
  headers:['Subject','Ending','Example'],rows:[['ich','-e','lerne'],['du','-st','lernst'],['er / sie / es','-t','lernt'],['wir','-en','lernen'],['ihr','-t','lernt'],['sie / Sie','-en','lernen']],
  tips:['wir, sie and Sie always look like the infinitive: wir lernen, Sie fahren. Only sein breaks this: wir sind.','In stem-changing verbs, the vowel changes only with du and er / sie / es: ich spreche, du sprichst, er spricht, but wir sprechen, ihr sprecht.','Common vowel changers: e → i (sprechen, geben, nehmen, essen, helfen, treffen), e → ie (lesen, sehen), a → ä (fahren, schlafen, tragen, waschen), au → äu (laufen).'],
  examples:[['Ich lerne Deutsch.','I am learning German.'],['Wir kaufen Brot.','We buy bread.'],['Du arbeitest heute.','You are working today.']],
  note:'Stems ending in -t or -d usually need an extra e: du arbeitest, er arbeitet. After -s, -ß, -x or -z, du usually takes -t: du heißt. Some common verbs change their vowel: du sprichst, er spricht.'
 },
 articles:{
  explanation:'Every German noun is masculine (der), feminine (die) or neuter (das). In the nominative, every plural takes die. No rule predicts the gender of every noun, so learn each noun with its article. These clues still predict many nouns; the most reliable ones come first.',
  headers:['Clue','Gender','Examples'],rows:[['Compound noun: the last part decides','= last part','das Wohnzimmer (das Zimmer), die Fahrkarte (die Karte)'],...GENDER_CUES.map(([,article,clue,examples])=>[clue,article,examples])],
  examples:[['Die Zeitung ist neu.','The newspaper is new. (-ung → die)'],['Das Mädchen ist klein.','The girl is small. (-chen → das)'],['Der Montag ist lang.','Monday is long. (days → der)'],['Das Wohnzimmer ist groß.','The living room is big. (das Zimmer → das Wohnzimmer)']],
  note:'Grammatical gender is not always natural gender: das Mädchen = the girl, because the diminutive ending -chen always makes das (der Kuchen is not a diminutive). Watch the -e trap: der Name, der Junge, der Käse, das Auge and das Ende break it. The indefinite articles are ein (der), eine (die) and ein (das). Articles change with case: der Tisch becomes den Tisch when it is a direct object.'
 },
 accusative:{
  explanation:'The accusative often marks the direct object: the person or thing that someone sees, buys, has, or needs. Ask “whom?” or “what?” after the verb. The subject stays in the nominative.',
  headers:['Gender / number','Nominative','Accusative'],rows:[['Masculine','der / ein','den / einen'],['Feminine','die / eine','die / eine'],['Neuter','das / ein','das / ein'],['Plural','die','die']],
  tips:['The masculine accusative articles and ihn end in -n: den, einen, keinen, meinen, diesen, ihn. The noun itself usually stays the same: den Hund.','Accusative prepositions, “DOGFU”: durch, ohne, gegen, für, um.','haben, brauchen, kaufen, sehen, möchten and es gibt take an accusative object: Es gibt einen Park.','sein never takes the accusative: Das ist ein Tisch, not einen Tisch.'],
  examples:[['Der Mann kauft einen Apfel.','The man buys an apple. (Der Mann = subject; einen Apfel = object.)'],['Ich habe eine Katze.','I have a cat.'],['Wir brauchen das Buch.','We need the book.']],
  note:'Among these articles, only the masculine forms change. Pronouns also change: ich → mich, du → dich, er → ihn. The prepositions für, ohne, durch, gegen and um take the accusative too.'
 },
 modal:{
  explanation:'A modal verb adds meaning such as ability (können), necessity (müssen), intention (wollen), permission (dürfen), an instruction from someone else (sollen) or a polite wish (möchten). Conjugate the modal verb for the subject. Put the other verb in its infinitive form at the end of the clause.',
  headers:['Subject','können','müssen','wollen','dürfen','sollen','möchten'],rows:[['ich','kann','muss','will','darf','soll','möchte'],['du','kannst','musst','willst','darfst','sollst','möchtest'],['er / sie / es','kann','muss','will','darf','soll','möchte'],['wir','können','müssen','wollen','dürfen','sollen','möchten'],['ihr','könnt','müsst','wollt','dürft','sollt','möchtet'],['sie / Sie','können','müssen','wollen','dürfen','sollen','möchten']],
  tips:['ich and er / sie / es are the same and have no ending: ich kann, er kann (never er kannt). Only möchte has an -e.','Most modals change the vowel in the singular only: ich kann / wir können, ich muss / wir müssen, ich will / wir wollen, ich darf / wir dürfen. sollen and möchten keep theirs.','Think of a bracket: the modal in position 2, the infinitive at the very end. Ich muss heute lange arbeiten.','Ich möchte sounds polite; ich will can sound blunt.'],
  examples:[['Ich kann Deutsch sprechen.','I can speak German.'],['Du musst heute arbeiten.','You have to work today.'],['Könnt ihr kommen?','Can you come? (informal plural)'],['Hier darf man nicht parken.','You are not allowed to park here.'],['Ich möchte einen Kaffee trinken.','I would like to drink a coffee.']],
  note:'Do not conjugate both verbs: ich kann sprechen, not ich kann spreche. Do not add zu after these modals. Nicht müssen means “not have to”; “must not” is nicht dürfen.'
 },
 wordorder:{
  explanation:'In a normal statement, the conjugated verb is the second sentence element. The first element can be the subject, a time phrase, or a place phrase. A phrase such as am Montag counts as one element, even though it contains two words.',
  headers:['First element','Conjugated verb','Rest of the sentence'],rows:[['Ich','lerne','heute Deutsch.'],['Heute','lerne','ich Deutsch.'],['Am Montag','haben','wir frei.']],
  tips:['In the middle of the sentence the usual order is “TeKaMoLo”: time, cause, manner, place. Ich fahre heute wegen der Arbeit mit dem Zug nach Berlin.','und, aber, oder, denn and sondern (“ADUSO”) do not count as the first element: Ich bin müde, aber ich lerne.','Position 1 can hold a long phrase; the verb still comes second: Am Montag nach der Arbeit gehe ich schwimmen.'],
  examples:[['Heute lerne ich Deutsch.','Today I am learning German.'],['Wann lernst du Deutsch?','When do you study German?'],['Lernst du Deutsch?','Are you learning German?']],
  note:'When something other than the subject comes first, put the subject after the verb: heute lerne ich. In yes/no questions the verb comes first. In questions with a question word, it normally comes second. With a modal, put the other verb in the infinitive at the end, without zu: Ich möchte heute Deutsch lernen. Wann möchtest du Deutsch lernen?'
 },
 perfect:{
  explanation:'The Perfekt is commonly used to talk about completed past events, especially in conversation. Use a present-tense form of haben or sein plus a past participle at the end. Most verbs use haben. Many intransitive verbs describing a change of place or state use sein; sein and bleiben also use sein.',
  headers:['Verb pattern','Infinitive','Past participle'],rows:[['Regular: ge- + stem + -t','lernen','gelernt'],['Often irregular: ge- … -en','trinken','getrunken'],['Separable prefix: ge in the middle','einkaufen','eingekauft'],['Inseparable prefix: no ge','besuchen','besucht'],['Verbs in -ieren: no ge','studieren','studiert']],
  tips:['sein for movement from A to B (gehen, kommen, fahren, fliegen, laufen, reisen) and for a change of state (aufstehen, aufwachen, einschlafen, werden, sterben), plus sein, bleiben and passieren.','A verb with an accusative object usually takes haben: Ich habe das Auto gefahren, but Ich bin nach Berlin gefahren.','No ge- after be-, emp-, ent-, er-, ge-, miss-, ver- and zer-, or in -ieren verbs: besucht, verstanden, studiert.','haben or sein goes in position 2, the participle at the end: Ich habe gestern lange gearbeitet.'],
  examples:[['Ich habe Kaffee getrunken.','I drank coffee.'],['Wir sind nach Berlin gefahren.','We travelled to Berlin.'],['Sie ist spät gekommen.','She arrived late.'],['Er hat Deutsch gelernt.','He studied German.']],
  note:'Match the auxiliary to the subject: ich habe, du hast, wir haben; ich bin, du bist, wir sind. The participle stays the same. Movement alone is not a reliable test: learn the auxiliary together with each verb.'
 },
 dative:{
  explanation:'The dative often marks the recipient of something. It is also required by verbs such as helfen and danken and by the prepositions aus, bei, mit, nach, seit, von and zu. For static locations, auf, neben, vor and hinter take the dative when answering “where?”, rather than movement toward a destination.',
  headers:['Gender / number','Definite article','Indefinite article'],rows:[['Masculine','dem','einem'],['Feminine','der','einer'],['Neuter','dem','einem'],['Plural','den','No indefinite article']],
  tips:['The endings run -m, -r, -m, -n: dem / der / dem / den and einem / einer / einem. dies- and mein- copy them: diesem, meiner.','Always dative: aus, bei, mit, nach, seit, von, zu. Say them as one chant: aus-bei-mit-nach-seit-von-zu.','Common dative verbs: helfen, danken, gefallen, gehören, gratulieren, antworten, schmecken, passen. Das Buch gehört mir.','With two objects, the person is usually dative and the thing accusative: Ich gebe dem Kind (wem?) den Ball (was?).','Dative pronouns: mir, dir, ihm, ihr, ihm, uns, euch, ihnen, Ihnen.'],
  examples:[['Er gibt dem Mann das Buch.','He gives the man the book. (Recipient: dem Mann; direct object: das Buch.)'],['Ich fahre mit dem Bus.','I travel by bus.'],['Wir helfen dem Kind.','We help the child.'],['Ich wohne bei meinen Eltern.','I live with my parents.']],
  note:'Dative plural nouns usually add -n unless the plural already ends in -n or -s: mit den Kindern, mit den Eltern, mit den Autos. Common contractions: zu dem → zum, zu der → zur, bei dem → beim.'
 },
 because:{
  explanation:'Weil means “because” and gives a reason. Dass means “that” and introduces what someone says, thinks, or knows. Both introduce a subordinate clause. In standard written German, the conjugated verb goes at the end of that clause. Separate it from the main clause with a comma.',
  headers:['Main clause','Connector','Subordinate clause'],rows:[['Ich bleibe hier,','weil','ich müde bin.'],['Sie sagt,','dass','sie Deutsch lernt.'],['Ich weiß,','dass','er kommen kann.']],
  tips:['aber, denn, und, sondern and oder (“ADUSO”) leave the word order unchanged: Ich bleibe hier, denn ich bin müde.','denn and weil both mean “because”: denn ich bin müde (normal order), weil ich müde bin (verb at the end).','wenn, ob, obwohl, als and damit send the verb to the end, just like weil and dass.','A separable verb joins up again at the end: …, dass er heute mitkommt.'],
  examples:[['Ich bleibe hier, weil ich müde bin.','I am staying here because I am tired.'],['Sie sagt, dass sie Deutsch lernt.','She says that she is learning German.'],['Weil ich müde bin, bleibe ich hier.','Because I am tired, I am staying here.']],
  note:'With a modal, the conjugated modal comes last: weil ich arbeiten muss. If the subordinate clause comes first, the main clause starts with its verb: Weil …, bleibe ich … . Do not confuse dass (“that”) with das (“the” / “that” as a pronoun).'
 },
 comparative:{
  explanation:'Use the comparative to compare two things: usually adjective + -er, followed by als (“than”). Use the superlative for the highest degree. When describing how someone does something, or after sein without a following noun, use am …-sten. Before a noun, use a superlative stem with the appropriate adjective ending.',
  headers:['Base form','Comparative','Superlative with am'],rows:[['schnell','schneller','am schnellsten'],['groß','größer','am größten'],['kurz','kürzer','am kürzesten'],['gut','besser','am besten'],['viel','mehr','am meisten'],['gern (gladly)','lieber','am liebsten']],
  tips:['Many one-syllable adjectives with a, o or u add an umlaut: alt → älter, jung → jünger, kalt → kälter, warm → wärmer, lang → länger, stark → stärker. Some do not: laut → lauter, voll → voller.','After -d, -t, -s, -ß, -sch, -x or -z the superlative usually adds -est-: am ältesten, am kürzesten, am heißesten. Exceptions: am größten, and adjectives in -end such as spannend → am spannendsten.','Learn the irregular ones: gut → besser, viel → mehr, gern → lieber, hoch → höher → am höchsten, nah → näher → am nächsten.'],
  examples:[['Berlin ist größer als Bonn.','Berlin is bigger than Bonn.'],['Anna läuft am schnellsten.','Anna runs fastest.'],['Das ist der kürzeste Weg.','That is the shortest route.'],['Anna ist so groß wie ich.','Anna is as tall as I am.']],
  note:'Some short adjectives add an umlaut (groß → größer), but not all do. Some superlatives need -est- (kurz → kürzest-). Use als for unequal comparisons and so … wie for equal ones. Learn irregular forms such as gut → besser → am besten.'
 }
};

export const THEORY = { ...BASE_THEORY, ...EXTRA_THEORY, ...MORE_THEORY };
