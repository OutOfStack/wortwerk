// Additional A1–A2 topics, with a curated exercise count for each topic.
import { pluralOptions } from './grammar-options.js';
const key = value => value.toLowerCase().trim();
const q = (prompt, answer, choices) => {
  const options = [...new Map(choices.map(value => [key(value), value])).values()].filter(value => key(value) !== key(answer));
  // Sentence-initial capitalization must not reveal the correct option.
  const cap = value => value[0].toUpperCase() + value.slice(1);
  return prompt.startsWith('___') ? [prompt, cap(answer), options.map(cap)] : [prompt, answer, options];
};
const nouns = [
  ['der', 'Tisch'], ['die', 'Tasche'], ['das', 'Buch'], ['der', 'Stuhl'],
  ['die', 'Lampe'], ['das', 'Fenster'], ['der', 'Schrank'], ['die', 'Jacke'],
  ['das', 'Auto'], ['der', 'Ball'], ['die', 'Uhr'], ['das', 'Bild'],
  ['der', 'Mantel'], ['die', 'Tür'], ['das', 'Fahrrad'], ['der', 'Schlüssel'],
  ['die', 'Brille'], ['das', 'Hemd'], ['der', 'Hut'], ['die', 'Zeitung'],
];
const pluralNouns = [
  ['der Apfel', 'Äpfel'], ['das Brot', 'Brote'], ['das Buch', 'Bücher'], ['das Haus', 'Häuser'],
  ['das Kind', 'Kinder'], ['der Mann', 'Männer'], ['die Frau', 'Frauen'], ['der Tisch', 'Tische'],
  ['der Stuhl', 'Stühle'], ['das Fenster', 'Fenster'], ['die Tür', 'Türen'], ['das Bett', 'Betten'],
  ['das Zimmer', 'Zimmer'], ['die Küche', 'Küchen'], ['die Lampe', 'Lampen'], ['die Tasche', 'Taschen'],
  ['das Auto', 'Autos'], ['das Foto', 'Fotos'], ['das Sofa', 'Sofas'], ['das Hotel', 'Hotels'],
  ['der Lehrer', 'Lehrer'], ['der Schüler', 'Schüler'], ['der Bruder', 'Brüder'], ['die Schwester', 'Schwestern'],
  ['die Mutter', 'Mütter'], ['der Vater', 'Väter'], ['die Tochter', 'Töchter'], ['der Sohn', 'Söhne'],
  ['der Freund', 'Freunde'], ['die Freundin', 'Freundinnen'], ['die Stadt', 'Städte'], ['der Zug', 'Züge'],
  ['der Bus', 'Busse'], ['das Fahrrad', 'Fahrräder'], ['der Tag', 'Tage'], ['die Woche', 'Wochen'],
  ['der Monat', 'Monate'], ['das Jahr', 'Jahre'], ['die Uhr', 'Uhren'], ['das Ei', 'Eier'],
];

const personalReferences = [
  ['I am talking about myself', 'ich', 'bin'], ['I am talking to one friend', 'du', 'bist'],
  ['Paul', 'er', 'ist'], ['Anna', 'sie', 'ist'], ['das Kind', 'es', 'ist'],
  ['Paul und ich', 'wir', 'sind'], ['Anna und du', 'ihr', 'seid'], ['die Kinder', 'sie', 'sind'],
  ['das Buch', 'es', 'ist'], ['I am addressing an adult formally', 'Sie', 'sind'],
];
// All predicates also make sense for the book (gender agreement uses es).
const personalPlaces = ['hier', 'dort', 'im Haus', 'im Garten', 'in Berlin', 'im Büro', 'in der Schule', 'zu Hause'];
const owners = [
  { stem: 'mein', article: 'my', pronoun: 'mine', neuter: 'meins' },
  { stem: 'dein', article: 'your (one friend)', pronoun: 'yours (one friend)', neuter: 'deins' },
  { stem: 'sein', article: 'his', pronoun: 'his', neuter: 'seins' },
  { stem: 'ihr', article: 'her', pronoun: 'hers', neuter: 'ihres' },
  { stem: 'unser', article: 'our', pronoun: 'ours', neuter: 'unseres' },
  { stem: 'euer', article: 'your (several friends)', pronoun: 'yours (several friends)', neuter: 'eures' },
  { stem: 'ihr', article: 'their', pronoun: 'theirs', neuter: 'ihres' },
  { stem: 'Ihr', article: 'your (formal)', pronoun: 'yours (formal)', neuter: 'Ihres' },
];
const definite = ['der', 'die', 'das', 'den', 'dem'];
const indefinite = ['ein', 'eine', 'einen', 'einem', 'einer'];
const demonstratives = ['dieser', 'diese', 'dieses', 'diesen', 'diesem'];
const names = ['Anna', 'Paul', 'Lea', 'Tom'];
const indefiniteSubjectFrames = ['Das ist', 'Hier ist', 'Dort ist', 'Da ist', 'Im Zimmer ist', 'Links ist', 'Rechts ist'];
const indefiniteObjectFrames = ['Ich sehe', 'Wir kaufen', 'Lena sucht', 'Ich brauche', 'Tom hat', 'Wir möchten', 'Ich nehme', 'Du findest', 'Paul verkauft', 'Die Kinder malen'];
// A wider noun pool for possessives: each of the 40 owner/noun pairs uses a different noun.
const possessiveNouns = [...nouns,
  ['der', 'Koffer'], ['die', 'Tasse'], ['das', 'Radio'], ['der', 'Rucksack'], ['die', 'Flasche'],
  ['das', 'Heft'], ['der', 'Pullover'], ['die', 'Wohnung'], ['das', 'Zimmer'], ['der', 'Hund'],
  ['die', 'Brieftasche'], ['das', 'Kleid'], ['der', 'Kuli'], ['die', 'Kamera'], ['das', 'Sofa'],
  ['der', 'Teller'], ['die', 'Mütze'], ['das', 'Wörterbuch'], ['der', 'Kalender'], ['die', 'Handtasche'],
];
const possessiveFrames = ['Das ist ___ {noun}.', 'Hier ist ___ {noun}.', 'Wo ist ___ {noun}?'];
const ownerQuestions = ['Wem gehört {article} {noun}? — Das ist ___.', 'Wessen {noun} ist das? — Das ist ___.'];
// Demonstrative frames: nominative subject, accusative object, dative after mit / an / von, and a “which one” answer.
const demoSubject = ['ist neu', 'gefällt mir', 'ist sehr schön', 'ist zu teuer', 'ist schon alt'];
const demoObject = ['Ich nehme', 'Wir kaufen', 'Ich möchte', 'Siehst du', 'Magst du'];
const demoDative = ['Was ist mit ___ {noun}?', 'Ich bin mit ___ {noun} zufrieden.', 'Das Preisschild hängt an ___ {noun}.', 'Ich spreche von ___ {noun}.'];
const demoWhich = [['meinst', 'meine'], ['nimmst', 'nehme'], ['möchtest', 'möchte'], ['kaufst', 'kaufe']];

// English cues disambiguate prepositions that could otherwise fit a sentence.
const prepositionContexts = [
  ['fährt ___ dem Bus.', 'mit', 'by bus'], ['trinkt Tee ___ Zucker.', 'ohne', 'without sugar'],
  ['kauft ein Geschenk ___ die Mutter.', 'für', 'for the mother'], ['geht ___ den Park.', 'durch', 'through the park'],
  ['spielt ___ eine andere Mannschaft.', 'gegen', 'against another team'], ['läuft ___ das Haus herum.', 'um', 'around the house'],
  ['kommt ___ Spanien.', 'aus', 'from Spain (origin)'], ['wohnt ___ den Eltern.', 'bei', 'at the parents’ home'],
  ['fährt ___ Berlin.', 'nach', 'to Berlin'], ['geht ___ der Ärztin.', 'zu', 'to the doctor'],
  ['bekommt einen Brief ___ der Freundin.', 'von', 'from the friend'], ['lernt ___ einem Jahr Deutsch.', 'seit', 'for a year, continuing now'],
  ['bleibt ___ Freitag.', 'bis', 'until Friday'], ['arbeitet ___ Montag wieder.', 'ab', 'starting Monday'],
  ['kommt ___ acht Uhr.', 'um', 'at eight o’clock'], ['kommt ___ Montag.', 'am', 'on Monday'],
  ['kommt ___ Juli.', 'im', 'in July'], ['kommt ___ dem Essen.', 'nach', 'after the meal'],
  ['wartet ___ dem Haus.', 'vor', 'in front of the house'], ['wohnt ___ Berlin.', 'in', 'location: inside a city'],
];

// Static location versus a new destination with all nine Wechselpräpositionen.
// Between-contexts supply the second noun separately for each case.
// [preposition, gender, noun, where (subject + position verb), where to (subject + verb + object),
//  dative tail, accusative tail]: every place has its own objects and fitting verbs.
const localPlaces = [
  ['in', 'der', 'Schrank', 'Die Jacke hängt', 'Ich hänge den Mantel'],
  ['in', 'das', 'Zimmer', 'Das Kind spielt', 'Wir tragen den Tisch'],
  ['in', 'die', 'Küche', 'Mama kocht', 'Paul bringt die Einkäufe'],
  ['auf', 'der', 'Tisch', 'Die Vase steht', 'Ich lege das Handy'],
  ['auf', 'das', 'Sofa', 'Die Katze schläft', 'Lena legt das Kissen'],
  ['auf', 'die', 'Bank', 'Opa sitzt', 'Ich lege die Tasche'],
  ['unter', 'der', 'Tisch', 'Der Hund liegt', 'Das Kind legt den Ball'],
  ['unter', 'das', 'Bett', 'Der Koffer liegt', 'Ich stelle die Schuhe'],
  ['unter', 'die', 'Bank', 'Der Rucksack liegt', 'Anna stellt die Flasche'],
  ['neben', 'der', 'Schrank', 'Der Stuhl steht', 'Wir stellen die Lampe'],
  ['neben', 'das', 'Fenster', 'Das Bild hängt', 'Ich hänge den Kalender'],
  ['neben', 'die', 'Tür', 'Der Regenschirm steht', 'Papa stellt das Fahrrad'],
  ['vor', 'das', 'Haus', 'Das Auto steht', 'Die Kinder stellen die Fahrräder'],
  ['hinter', 'die', 'Tür', 'Der Besen steht', 'Ich hänge die Jacke'],
  ['über', 'der', 'Tisch', 'Die Lampe hängt', 'Wir hängen die Lampe'],
  ['an', 'die', 'Wand', 'Das Foto hängt', 'Anna hängt die Uhr'],
  ['vor', 'der', 'Schrank', 'Der Teppich liegt', 'Ich stelle den Koffer'],
  ['hinter', 'das', 'Sofa', 'Das Spielzeug liegt', 'Tom legt die Zeitung'],
  ['zwischen', 'der', 'Stuhl', 'Die Tasche steht', 'Ich stelle die Pflanze', ' und dem Tisch', ' und den Tisch'],
  ['zwischen', 'das', 'Fenster', 'Das Regal steht', 'Wir stellen das Sofa', ' und der Tür', ' und die Tür'],
];
const localMeanings = { in: 'inside', auf: 'on top of', unter: 'under', neben: 'next to', vor: 'in front of', hinter: 'behind', über: 'above', an: 'at / against the vertical surface of', zwischen: 'between' };

const wQuestions = [
  ['___ wohnt {name}? — In Berlin.', 'Wo', ['Wann', 'Wer', 'Wohin']],
  ['___ kommt {name}? — Aus Spanien.', 'Woher', ['Wohin', 'Wann', 'Wer']],
  ['___ fährt {name}? — Nach Hamburg.', 'Wohin', ['Woher', 'Wer', 'Wie oft']],
  ['___ kommt {name}? — Morgen.', 'Wann', ['Wo', 'Wer', 'Woher']],
  ['___ bleibt {name} zu Hause? — Weil es regnet.', 'Warum', ['Wo', 'Wer', 'Wohin']],
  ['___ heißt die Person auf {name}s Foto? — Alex.', 'Wie', ['Wo', 'Wann', 'Wohin']],
  ['___ alt ist {name}? — Zwanzig Jahre.', 'Wie', ['Wer', 'Wo', 'Wann']],
  ['___ bezahlt {name}? — Zwölf Euro.', 'Wie viel', ['Wie viele', 'Wie oft', 'Wie lange']],
  ['___ Bücher hat {name}? — Drei.', 'Wie viele', ['Wie viel', 'Wie lange', 'Wann']],
  ['___ kocht heute? — {name}.', 'Wer', ['Wen', 'Wem', 'Wann']],
  ['___ liest {name}? — Ein Buch.', 'Was', ['Wer', 'Wem', 'Wohin']],
  ['___ besucht {name}? — Den Bruder.', 'Wen', ['Wer', 'Wem', 'Wessen']],
  ['___ hilft {name}? — Der Schwester.', 'Wem', ['Wer', 'Wen', 'Wessen']],
  ['___ Tasche ist das? — {name}s Tasche.', 'Wessen', ['Wer', 'Wem', 'Wen']],
  ['___ bleibt {name}? — Zwei Wochen.', 'Wie lange', ['Wie oft', 'Woher', 'Wohin']],
  ['___ übt {name}? — Jeden Tag.', 'Wie oft', ['Wie lange', 'Woher', 'Wohin']],
  ['___ fährt {name} zur Arbeit? — Mit dem Bus.', 'Womit', ['Wohin', 'Wer', 'Wem']],
  ['___ lernt {name}? — Mit Alex.', 'Mit wem', ['Für wen', 'Wessen', 'Woher']],
  ['___ kocht {name}? — Für Alex.', 'Für wen', ['Mit wem', 'Wessen', 'Woher']],
  ['___ Sprache lernt {name}? — Deutsch.', 'Welche', ['Welcher', 'Welches', 'Welchem']],
];

const banks = {
  plural: pluralNouns.flatMap(([singular, plural]) => {
    const noun = singular.split(' ').slice(1).join(' ');
    const wrong = pluralOptions(noun, plural);
    return [q(`Choose the plural of “${singular}”.`, plural, wrong), q(`Ich sehe zwei ___. (${singular})`, plural, wrong)];
  }),
  // Frames rotate across nouns; the last of each group is an accusative object.
  indefinite: nouns.flatMap(([article, noun], n) => [0, 1, 2, 3].map(i => {
    const frame = i === 3 ? indefiniteObjectFrames[n % indefiniteObjectFrames.length] : indefiniteSubjectFrames[(n * 3 + i) % indefiniteSubjectFrames.length];
    const answer = article === 'die' ? 'eine' : article === 'der' && i === 3 ? 'einen' : 'ein';
    return q(`${frame} ___ ${noun}. (a / an)`, answer, indefinite);
  })),
  personal: personalReferences.flatMap(([reference, pronoun, verb]) => personalPlaces.map(place =>
    q(`Use a subject pronoun for “${reference}”: ___ ${verb} ${place}.`, pronoun, ['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr']))),
  possessive: owners.flatMap((owner, o) => [0, 1, 2, 3, 4].flatMap(k => {
    const n = o * 5 + k, [article, noun] = possessiveNouns[n % possessiveNouns.length];
    const inflectedStem = owner.stem === 'euer' ? 'eur' : owner.stem;
    const beforeNoun = article === 'die' ? `${inflectedStem}e` : owner.stem;
    const standalone = article === 'der' ? `${inflectedStem}er` : article === 'die' ? `${inflectedStem}e` : owner.neuter;
    const forms = [owner.stem, `${inflectedStem}e`, `${inflectedStem}er`, `${inflectedStem}en`, `${inflectedStem}em`, owner.neuter];
    return [
      q(`${possessiveFrames[n % possessiveFrames.length].replace('{noun}', noun)} (${owner.article})`, beforeNoun, forms),
      q(`${ownerQuestions[n % ownerQuestions.length].replace('{article}', article).replace('{noun}', noun)} (${owner.pronoun})`, standalone, forms),
    ];
  })),
  nominative: nouns.flatMap(([article, noun], n) => {
    const capitalized = article[0].toUpperCase() + article.slice(1);
    const sentence = [`${capitalized} ${noun} ist vor dem Haus.`, `Vor dem Haus ist ${article} ${noun}.`, `Heute ist ${article} ${noun} vor dem Haus.`][n % 3];
    return [
      q(`___ ${noun} ist hier. (the; subject)`, capitalized, definite),
      q(`___ ${noun} ist dort. (a / an; subject)`, article === 'die' ? 'Eine' : 'Ein', indefinite),
      q(`Which phrase is nominative? “${sentence}”`, `${article} ${noun}`, ['dem Haus', 'vor dem Haus', 'ist']),
      q(`Das ist ___ ${noun}. (the; after sein)`, article, definite),
    ];
  }),
  demonstrative: nouns.flatMap(([article, noun], n) => {
    const nom = { der: 'dieser', die: 'diese', das: 'dieses' }[article];
    const acc = { der: 'diesen', die: 'diese', das: 'dieses' }[article];
    const dat = article === 'die' ? 'dieser' : 'diesem';
    const which = { der: 'Welchen', die: 'Welche', das: 'Welches' }[article];
    const [askVerb, answerVerb] = demoWhich[n % demoWhich.length], objectFrame = demoObject[n % demoObject.length];
    return [
      q(`___ ${noun} ${demoSubject[n % demoSubject.length]}. (this; subject)`, nom[0].toUpperCase() + nom.slice(1), demonstratives),
      q(`${objectFrame} ___ ${noun}${objectFrame.endsWith('du') ? '?' : '.'} (this)`, acc, demonstratives),
      q(`${demoDative[n % demoDative.length].replace('{noun}', noun)} (this)`, dat, demonstratives),
      q(`${which} ${noun} ${askVerb} du? — Ich ${answerVerb} ___. (this one)`, acc, demonstratives),
    ];
  }),
  prepositions: prepositionContexts.flatMap(([sentence, answer, hint], index) => names.map(name => {
    // Rotate through the list so each context offers different distractors.
    const others = ['mit', 'ohne', 'für', 'durch', 'gegen', 'um', 'aus', 'bei', 'nach', 'zu', 'von', 'seit', 'bis', 'ab', 'am', 'im', 'vor', 'in'].filter(value => value !== answer);
    return q(`${name} ${sentence} (${hint})`, answer, [0, 1, 2].map(k => others[(index * 3 + k * 5) % others.length]));
  })),
  local: localPlaces.flatMap(([prep, article, noun, where, whereTo, datTail = '', accTail = ''], index) => {
    const dat = article === 'die' ? 'der' : 'dem';
    const acc = article === 'der' ? 'den' : article;
    const hint = localMeanings[prep];
    const others = Object.keys(localMeanings).filter(value => value !== prep);
    const options = [0, 1, 2].map(k => others[(index * 3 + k * 3) % others.length]);
    return [
      q(`${where} ${prep} ___ ${noun}${datTail}. (Wo?)`, dat, definite),
      q(`${whereTo} ${prep} ___ ${noun}${accTail}. (Wohin? New position.)`, acc, definite),
      q(`${where} ___ ${dat} ${noun}${datTail}. (${hint}; location)`, prep, options),
      q(`${whereTo} ___ ${acc} ${noun}${accTail}. (${hint}; destination)`, prep, options),
    ];
  }),
  wquestions: wQuestions.flatMap(([prompt, answer, choices]) => names.map(name => q(prompt.replaceAll('{name}', name), answer, choices))),
};

export const EXTRA_RULES = [
  { id: 'plural', level: 'A1', title: 'Pluralformen', desc: 'Plural endings, umlauts and unchanged forms', tip: 'Learn the plural with each noun. Common patterns include -e, -(e)n, -er, -s and no ending.' },
  { id: 'indefinite', level: 'A1', title: 'Unbestimmte Artikel', desc: 'ein, eine and einen', tip: 'Nominative: ein / eine / ein. In the accusative only masculine ein changes to einen.' },
  { id: 'personal', level: 'A1', title: 'Personalpronomen', desc: 'ich, du, er, sie, es, wir, ihr, Sie', tip: 'Choose the subject pronoun for the reference. Formal Sie uses the same verb forms as plural sie.' },
  { id: 'possessive', level: 'A1', title: 'Possessivpronomen', desc: 'mein Buch, meine Tasche; das ist meins', tip: 'Choose the stem for the owner, then the ending for the noun’s gender. Before a noun and standing alone can require different forms.' },
  { id: 'nominative', level: 'A1', title: 'Nominativ', desc: 'Subjects and nouns after sein', tip: 'The subject is nominative. A noun identifying the subject after sein is also nominative.' },
  { id: 'demonstrative', level: 'A2', title: 'Demonstrativpronomen', desc: 'dieser, diese, dieses and their case forms', tip: 'Dieser points to a specific person or thing. Its ending follows gender and case, like a definite article.' },
  { id: 'prepositions', level: 'A1', title: 'Präpositionen', desc: 'Time, origin, destination and relationships', tip: 'Use the English cue to choose the relationship. Learn each preposition with its case and context.' },
  { id: 'local', level: 'A2', title: 'Lokalpräpositionen', desc: 'Wo? versus Wohin?', tip: 'With these nine two-way prepositions, location (Wo?) takes dative; a new destination (Wohin?) takes accusative.' },
  { id: 'wquestions', level: 'A1', title: 'W-Fragen', desc: 'wer, was, wo, wann, warum and more', tip: 'Match the question word to the answer. For people use wer (subject), wen (accusative) or wem (dative). For “which”, match the ending of welch- to the noun and its case.' },
].map(rule => {
  const retained = (_, i) => ({
  plural: i % 2 === 0, indefinite: i % 4 === 0 || i % 4 === 3,
  personal: i % 8 < 2, possessive: i < 48, nominative: i < 32,
  demonstrative: i < 40, prepositions: i % 4 === 0,
  local: i % 4 < 2, wquestions: i % 4 === 0,
  })[rule.id];
  const previous = banks[rule.id].filter(retained);
  const expanded = ['plural', 'possessive', 'demonstrative', 'local'].includes(rule.id);
  return { ...rule, qs: expanded ? previous.concat(banks[rule.id].filter((q, i) => !retained(q, i))) : previous };
});

export const EXTRA_THEORY = {
  plural: {
    explanation: 'German nouns have several plural patterns. The nominative plural article is always die, regardless of singular gender. Some plurals add an umlaut; others keep the same form. Learn the singular and plural together.',
    choose: 'Recall the plural with its noun. If you are unsure, check the last syllable first, then the gender. Look for an umlaut even if the ending stays the same.',
    headers: ['Pattern', 'Singular', 'Plural'], rows: [['-e', 'der Tisch', 'die Tische'], ['Umlaut + -e', 'der Stuhl', 'die Stühle'], ['-(e)n', 'die Frau', 'die Frauen'], ['Umlaut + -er', 'das Buch', 'die Bücher'], ['-s', 'das Auto', 'die Autos'], ['Unchanged', 'das Fenster', 'die Fenster']],
    tips: ['Feminine nouns often add -n or -en. Compare Lampe → Lampen, Frau → Frauen and Freundin → Freundinnen. Learn Mutter → Mütter, Tochter → Töchter, Stadt → Städte, Nacht → Nächte and Hand → Hände separately.', 'Many masculine nouns add -e, sometimes with an umlaut. Tisch → Tische, Stuhl → Stühle. Many ending in -e add -n, as in Junge → Jungen.', 'Some short neuter nouns add -er. Look for an umlaut in Buch → Bücher and Haus → Häuser. Kind becomes Kinder.', 'Masculine and neuter nouns in -er, -el or -en often keep the same ending. Compare Lehrer → Lehrer and Vater → Väter. An exception is Muskel → Muskeln. Diminutives in -chen or -lein stay unchanged.', 'Many borrowed words and nouns ending in -a, -i, -o, -u or -y add -s. Auto → Autos, Handy → Handys, Hotel → Hotels. Learn Thema → Themen and Konto → Konten separately.'],
    examples: [['Das ist ein Buch. Hier sind zwei Bücher.', 'That is a book. Here are two books.'], ['Ich sehe drei Kinder.', 'I see three children.']],
    note: 'Even if the noun looks the same, the article and verb can change. Das Fenster ist offen becomes Die Fenster sind offen. There is no plural of ein meaning “a”.',
  },
  indefinite: {
    explanation: 'Ein and eine mean “a” or “an”. German chooses the form by the noun’s gender and case, regardless of the sound it starts with.',
    choose: 'Is the noun the subject or does it identify someone after sein? Start with ein, eine, ein. For a direct object, change only masculine ein to einen.',
    headers: ['Gender', 'Nominative', 'Accusative'], rows: [['Masculine', 'ein Tisch', 'einen Tisch'], ['Feminine', 'eine Tasche', 'eine Tasche'], ['Neuter', 'ein Buch', 'ein Buch']],
    tips: ['Compare ein Mann, eine Frau and ein Kind with Ich sehe einen Mann, eine Frau und ein Kind.', 'In the dative use einem, einer, einem. Compare mit der Frau and mit einer Frau.'],
    examples: [['Das ist ein Tisch.', 'That is a table.'], ['Ich sehe einen Tisch.', 'I see a table.'], ['Hier ist eine Tasche.', 'Here is a bag.']],
    note: 'Der has more than one job. Der Mann becomes ein Mann, but mit der Frau becomes mit einer Frau. For a plural, leave out the indefinite article. Ein Buch becomes Bücher.',
  },
  personal: {
    explanation: 'Personal pronouns replace a person or noun. A subject pronoun is nominative. For a noun, use grammatical gender: der Tisch → er, die Tasche → sie, das Buch → es. People addressed directly use du, ihr or formal Sie.',
    choose: 'Are you talking to someone or about them? Use du for one friend, ihr for several and Sie for formal address. When talking about a noun, check its gender and whether it is plural.',
    headers: ['Reference', 'Subject pronoun', 'sein'], rows: [['Myself', 'ich', 'bin'], ['One friend addressed', 'du', 'bist'], ['Masculine / feminine / neuter', 'er / sie / es', 'ist'], ['A group including me', 'wir', 'sind'], ['Several friends addressed', 'ihr', 'seid'], ['Other people / things', 'sie', 'sind'], ['Formal address', 'Sie', 'sind']],
    tips: ['For one thing, use its article as a clue. Der Löffel → er, die Gabel → sie, das Messer → es. For several things use sie.', 'A group including you as the speaker is wir. Anna und ich sind hier becomes Wir sind hier.', 'For a direct object, compare ich → mich, du → dich and er → ihn (Er sieht mich). After helfen use dative forms such as mir, dir and ihm (Er hilft mir).'],
    examples: [['Paul ist hier. Er ist hier.', 'Paul is here. He is here.'], ['Das Buch ist dort. Es ist dort.', 'The book is there. It is there.'], ['Anna und ich sind hier. Wir sind hier.', 'Anna and I are here. We are here.']],
    note: 'The verb helps distinguish sie ist (she is) from sie sind (they are). Formal Sie also takes sind. At the start of a sentence use context, since every sentence starts with a capital letter.',
  },
  possessive: {
    explanation: 'Possessive words identify an owner. Before a noun they act as possessive articles; alone they replace the noun. Choose the stem for the owner, then the ending for the gender and case of what is owned. These exercises use nominative forms.',
    choose: 'First ask who owns it. Paul gives sein-, Anna gives ihr-. Then check the noun’s gender and whether the noun is still there. Compare mein Tisch and Das ist meiner.',
    headers: ['Owner', 'Before masculine / feminine / neuter noun', 'Alone: masculine / feminine / neuter'], rows: [['I', 'mein / meine / mein', 'meiner / meine / meins'], ['You (one friend)', 'dein / deine / dein', 'deiner / deine / deins'], ['He', 'sein / seine / sein', 'seiner / seine / seins'], ['She / they', 'ihr / ihre / ihr', 'ihrer / ihre / ihres'], ['We', 'unser / unsere / unser', 'unserer / unsere / unseres'], ['You (several friends)', 'euer / eure / euer', 'eurer / eure / eures'], ['You (formal)', 'Ihr / Ihre / Ihr', 'Ihrer / Ihre / Ihres']],
    tips: ['With the noun present, try mein Tisch, meine Tasche, mein Buch. These exercises use the nominative.', 'When the noun is missing, let the ending stand in for it. Der Tisch → meiner, die Tasche → meine, das Buch → meins.', 'Change the owner and keep the same pattern. Pauls Tasche → seine Tasche, Annas Bruder → ihr Bruder.'],
    examples: [['Das ist mein Tisch. Das ist meiner.', 'That is my table. That is mine.'], ['Das ist meine Tasche. Das ist meine.', 'That is my bag. That is mine.'], ['Das ist mein Buch. Das ist meins.', 'That is my book. That is mine.']],
    note: 'Euer usually drops its second e before an ending. Compare euer Buch and eure Tasche. Formal Ihr starts with a capital letter.',
  },
  nominative: {
    explanation: 'The nominative marks the subject: who or what performs the action or has the stated quality. It also appears with nouns that identify the subject after sein. Word position alone does not determine the case.',
    choose: 'Find the verb and ask who or what does the action. In Den Mann sieht der Hund, who sees? The dog. Der Hund is the subject even though it comes last.',
    headers: ['Gender / number', 'Definite', 'Indefinite'], rows: [['Masculine', 'der', 'ein'], ['Feminine', 'die', 'eine'], ['Neuter', 'das', 'ein'], ['Plural', 'die', 'No article']],
    tips: ['Check whether the verb is singular or plural. In Den Hund sehen die Kinder, sehen agrees with die Kinder.', 'A noun that identifies the subject after sein, werden or bleiben also takes the nominative. Das ist der Lehrer. Er wird Arzt.'],
    examples: [['Der Tisch ist hier.', 'The table is here. Der Tisch is the subject.'], ['Das ist ein Tisch.', 'That is a table. Ein Tisch is nominative after sein.'], ['Den Mann sieht der Hund.', 'The dog sees the man. Der Hund is the nominative subject even though it comes later.']],
    note: 'The first noun can be an object. Compare Der Hund sieht den Mann and Den Mann sieht der Hund. The dog sees the man in both sentences.',
  },
  demonstrative: {
    explanation: 'Demonstratives point to a particular person or thing. Dieser can stand before a noun or replace it, like “this” or “this one”. These exercises practise its nominative, accusative and dative forms. The question word welcher (“which”) takes the same endings.',
    choose: 'Imagine the definite article in the gap. If you would say mit dem Tisch, use mit diesem Tisch. If you would say den Tisch, use diesen Tisch.',
    headers: ['Case', 'Masculine', 'Feminine', 'Neuter', 'Plural'], rows: [['Nominative', 'dieser', 'diese', 'dieses', 'diese'], ['Accusative', 'diesen', 'diese', 'dieses', 'diese'], ['Dative', 'diesem', 'dieser', 'diesem', 'diesen']],
    tips: ['Add the full ending to dies-. Der → dieser, die → diese, das → dieses, den → diesen, dem → diesem.', 'Use the same pattern for welch-. Welchen Tisch meinst du? Diesen. The same singular endings also work with jed-, manch- and jen- in these cases.'],
    examples: [['Dieser Tisch ist neu.', 'This table is new.'], ['Ich sehe diesen Tisch.', 'I see this table.'], ['Welchen Tisch meinst du? Diesen.', 'Which table do you mean? This one.']],
    note: 'In the nominative and accusative, use dieses before a neuter noun. Compare das Buch, dieses Buch and mit diesem Buch.',
  },
  prepositions: {
    explanation: 'Prepositions express relationships such as time, place, origin, purpose or company. They often require a particular case. Use the meaning cue and the noun phrase together; several prepositions may otherwise fit the same sentence.',
    choose: 'Read the meaning cue. Is it about time, a starting point, a destination or a fixed expression? Choose the preposition first, then check the case of the words after it.',
    headers: ['Use', 'Examples', 'Case / pattern'], rows: [['Company / origin', 'mit, aus, von', 'Dative'], ['Recipient / person or place', 'zu, bei', 'Dative'], ['Purpose / route / absence', 'für, durch, ohne, gegen, um', 'Accusative'], ['Continuing since', 'seit einem Jahr', 'Dative'], ['Clock time', 'um acht Uhr', 'um + time'], ['Days / months', 'am Montag / im Juli', 'am = an dem; im = in dem']],
    tips: ['Dative prepositions include aus, bei, mit, nach, seit, von, zu and gegenüber. Use aus for an origin like aus Italien and von for von der Arbeit.', 'DOGFU stands for durch, ohne, gegen, für, um. These take the accusative.', 'Use nach for cities and countries without an article, zu for people and in for countries with an article. Compare nach Wien, zum Arzt and in die Schweiz.', 'For time, compare um acht Uhr, am Montag, am Abend, in der Nacht and im Sommer. Seit marks a period continuing now, ab a start and bis an endpoint.', 'Learn common contractions together. Zu dem → zum, zu der → zur, bei dem → beim, von dem → vom, in dem → im, an dem → am, in das → ins.'],
    examples: [['Ich fahre mit dem Bus.', 'I travel by bus.'], ['Anna lernt seit einem Jahr Deutsch.', 'Anna has been learning German for a year.'], ['Paul fährt nach Berlin.', 'Paul is travelling to Berlin.'], ['Ich gehe nach Hause. Ich bin zu Hause.', 'I’m going home. I’m at home.'], ['Ich warte auf den Bus.', 'I’m waiting for the bus.']],
    note: 'Some verbs come with their own preposition. Learn warten auf for “wait for”. Compare nach Hause for going home with zu Hause for being at home.',
  },
  local: {
    explanation: 'The nine two-way prepositions are an, auf, hinter, in, neben, über, unter, vor and zwischen. Use dative to describe a location (Wo?), and accusative to describe a new destination (Wohin?). These exercises keep full articles visible rather than contractions.',
    choose: 'First check that the preposition is one of the nine above. Is the action happening in a place, or does someone or something end up in a new place?',
    headers: ['Meaning', 'Location: dative', 'Destination: accusative'], rows: [['Inside', 'in dem Zimmer', 'in das Zimmer'], ['On top of', 'auf dem Tisch', 'auf den Tisch'], ['Next to', 'neben der Tür', 'neben die Tür'], ['At a vertical surface', 'an der Wand', 'an die Wand'], ['Between', 'zwischen dem Stuhl und dem Tisch', 'zwischen den Stuhl und den Tisch']],
    tips: ['Wo? asks where the action happens. Use the dative with these nine prepositions. Ich laufe im Park means I run within the park.', 'Wohin? asks about a destination. Use the accusative with these nine. Ich laufe in den Park means I run into the park.', 'Pair placing and position. Legen / liegen, stellen / stehen, setzen / sitzen and hängen / hängen. Ich lege das Buch auf den Tisch. Das Buch liegt auf dem Tisch.'],
    examples: [['Die Lampe ist auf dem Tisch.', 'The lamp is on the table.'], ['Ich stelle die Lampe auf den Tisch.', 'I put the lamp onto the table.'], ['Ich laufe im Park.', 'I run within the park: movement, but still a location.']],
    note: 'Wohin? alone cannot tell you the case. Zu always takes the dative, even in Ich gehe zum Arzt. Common short forms include im, ins, am and ans.',
  },
  wquestions: {
    explanation: 'A W-question asks for a specific missing piece of information. Usually the question phrase comes first, followed by the conjugated verb and the subject. If wer is itself the subject, do not add another subject.',
    choose: 'Read the reply first. A place suggests wo, a destination wohin and an origin woher. For a person, check their role in the sentence before choosing wer, wen or wem.',
    headers: ['Information', 'Question word'], rows: [['Person: subject / accusative / dative', 'wer / wen / wem'], ['Possessor / thing', 'wessen / was'], ['Place / destination / origin', 'wo / wohin / woher'], ['Time / reason', 'wann / warum'], ['Method / means', 'wie / womit'], ['Amount / count', 'wie viel / wie viele'], ['Duration / frequency', 'wie lange / wie oft']],
    tips: ['Wer, wen and wem mirror der, den and dem. Der Mann kommt → wer? Ich sehe den Mann → wen? Ich helfe dem Mann → wem?', 'For “which”, match welch- to the noun and case. Der Tag → welcher Tag, die Sprache → welche Sprache, das Buch → welches Buch.', 'For things, combine wo- with the preposition. Add r before a vowel. Mit dem Bus → womit? An den Urlaub → woran? For people, keep the preposition separate. Mit wem? Für wen?'],
    examples: [['Wo wohnst du? In Berlin.', 'Where do you live? In Berlin.'], ['Wem hilfst du? Meiner Schwester.', 'Whom do you help? My sister.'], ['Wie viele Bücher hast du? Drei.', 'How many books do you have? Three.'], ['Welcher Tag ist heute? Montag.', 'What day is it today? Monday.'], ['Welche Sprache lernst du? Deutsch.', 'Which language are you learning? German.']],
    note: 'Watch for a number in the reply. Wie viel Wasser? asks for an amount. Wie viele Flaschen? asks for a count. Wie oft? asks how often and wie lange? asks how long.',
  },
};
