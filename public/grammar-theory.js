import { EXTRA_THEORY } from './grammar-topics.js';
import { MORE_THEORY } from './grammar-more.js';
import { WORDS } from './vocabulary.js';

// [pattern, article, clue, examples]. Prefer a calendar name over a guessed split like Mon·tag.
const CALENDAR=/^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Sommer|Herbst|Winter)$/;
export const GENDER_CUES=[
 [CALENDAR,'der','Weekdays, months and seasons','der Montag, der Mai, der Winter'],
 [/(ung|heit|keit|schaft|[st]ion|tät|ik|ei|ie)$/,'die','Usually ‑ung, ‑heit, ‑keit, ‑schaft, ‑tion, ‑sion, ‑tät, ‑ik, ‑ei, ‑ie','die Zeitung, die Freiheit, die Information, die Bäckerei (but das Knie)'],
 [/(chen|lein)$/,'das','Diminutives (small things): ‑chen, ‑lein','das Mädchen, das Brötchen'],
 [/(ment|nis|zeug|[^a]um)$/,'das','Often ‑ment, ‑nis, ‑zeug, ‑um','das Dokument, das Ergebnis, das Museum (but der Moment, die Kenntnis, der Raum)'],
 [/(ling|ismus|ist|or|ig)$/,'der','Often ‑ling, ‑ismus, ‑ist, ‑or, ‑ig','der Frühling, der Tourist, der Motor, der Honig (but das Labor)'],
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
 const cue=GENDER_CUES.find(([pattern])=>pattern.test(noun));
 if(cue?.[0]===CALENDAR&&article==='der')return `${cue[2]} → der.`;
 // Compound: the longest known noun the word ends with, leaving at least three letters before it.
 const head=NOT_COMPOUNDS.has(noun)?null:NOUNS.filter(([,n])=>n.length>=3&&noun.length-n.length>=3&&noun.toLowerCase().endsWith(n.toLowerCase())).sort((a,b)=>b[1].length-a[1].length)[0];
 if(head?.[0]===article)return `${noun.slice(0,-head[1].length)}·${head[1].toLowerCase()}: a compound noun takes the gender of its last part, ${head[0]} ${head[1]}.`;
 if(cue?.[1]===article)return `${cue[2]} → ${article}.`;
 if(cue&&/e$/.test(noun))return `Exception: most nouns ending in ‑e are die, but this one is ${article}.`;
 return '';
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
  headers:['Verb pattern','Infinitive','Past participle'],rows:[['Regular: ge- + stem + -t','lernen','gelernt'],['Often irregular: ge- … -en','trinken','getrunken'],['Separable prefix: ge in the middle','einkaufen','eingekauft'],['Inseparable prefix: no ge','besuchen','besucht'],['Verbs in -ieren: no ge','studieren','studiert']],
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
