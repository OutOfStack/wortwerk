import { separatedOptions } from './grammar-options.js';

const q = (prompt, answer, choices) => [prompt, answer, [...new Set(choices)].filter(option => option !== answer)];

const localAdverbs = [
  ['Bleib ___. (here, where I am)', 'hier', ['dort', 'dorthin', 'woher']],
  ['Paul ist ___. (there, away from me)', 'dort', ['hierher', 'wohin', 'heraus']],
  ['Komm zu mir ___. (to here)', 'hierher', ['hier', 'woher', 'dort']],
  ['Geh zu Paul ___. (to there)', 'dorthin', ['dort', 'hierher', 'woher']],
  ['Es regnet. Wir bleiben ___. (inside; position)', 'drinnen', ['draußen', 'hinein', 'hinaus']],
  ['Die Kinder spielen im Garten ___. (outside; position)', 'draußen', ['drinnen', 'hinein', 'heraus']],
  ['Ich stehe vor dem Haus und gehe ___. (in, away from the speaker outside)', 'hinein', ['drinnen', 'hinaus', 'heraus']],
  ['Ich bin im Haus und gehe ___. (out, away from the speaker inside)', 'hinaus', ['draußen', 'hinein', 'herein']],
  ['Ich bin im Haus. Komm zu mir ___. (in, toward the speaker)', 'herein', ['hinein', 'hinaus', 'drinnen']],
  ['Ich bin draußen. Komm zu mir ___. (out, toward the speaker)', 'heraus', ['hinaus', 'herein', 'draußen']],
  ['Die Wohnung liegt im obersten Stock, ganz ___. (upstairs / at the top)', 'oben', ['unten', 'hinauf', 'herunter']],
  ['Der Keller ist ganz ___. (downstairs / at the bottom)', 'unten', ['oben', 'hinunter', 'herauf']],
  ['Ich stehe unten und gehe die Treppe ___. (up, away from the speaker below)', 'hinauf', ['oben', 'hinunter', 'herunter']],
  ['Ich stehe oben und gehe die Treppe ___. (down, away from the speaker above)', 'hinunter', ['unten', 'hinauf', 'herauf']],
  ['Ich stehe oben. Komm zu mir ___. (up, toward the speaker above)', 'herauf', ['hinauf', 'herunter', 'oben']],
  ['Ich stehe unten. Komm zu mir ___. (down, toward the speaker below)', 'herunter', ['hinunter', 'herauf', 'unten']],
  ['Biege an der Ampel ___ ab. (left)', 'links', ['rechts', 'geradeaus', 'oben']],
  ['Biege an der Kreuzung ___ ab. (right)', 'rechts', ['links', 'geradeaus', 'unten']],
  ['Geh immer ___. Nicht abbiegen! (straight ahead)', 'geradeaus', ['links', 'rechts', 'zurück']],
  ['Du hast den Schlüssel vergessen. Geh ___. (back)', 'zurück', ['geradeaus', 'hinauf', 'hinaus']],
  ['Der Fahrer sitzt im Bus ___. (at the front)', 'vorn', ['hinten', 'oben', 'draußen']],
  ['Wir sitzen in der letzten Reihe, ganz ___. (at the back)', 'hinten', ['vorn', 'drinnen', 'oben']],
  ['Der Schlüssel kann ___ im Zimmer liegen. (anywhere / somewhere, unspecified)', 'irgendwo', ['nirgendwo', 'überall', 'wohin']],
  ['Ich habe alles abgesucht. Der Schlüssel ist ___. (nowhere)', 'nirgendwo', ['irgendwo', 'überall', 'hierher']],
];

// [infinitive, prefix, ich form, du form, context, English meaning]
const separableVerbs = [
  ['aufstehen', 'auf', 'stehe', 'stehst', 'um sieben Uhr', 'get up'],
  ['ankommen', 'an', 'komme', 'kommst', 'morgen', 'arrive'],
  ['einkaufen', 'ein', 'kaufe', 'kaufst', 'heute', 'shop'],
  ['anrufen', 'an', 'rufe', 'rufst', 'Anna', 'call Anna'],
  ['aufräumen', 'auf', 'räume', 'räumst', 'das Zimmer', 'tidy the room'],
  ['mitkommen', 'mit', 'komme', 'kommst', 'heute', 'come along'],
  ['abfahren', 'ab', 'fahre', 'fährst', 'um acht Uhr', 'depart'],
  ['aufmachen', 'auf', 'mache', 'machst', 'die Tür', 'open the door'],
  ['zumachen', 'zu', 'mache', 'machst', 'das Fenster', 'close the window'],
  ['fernsehen', 'fern', 'sehe', 'siehst', 'abends', 'watch television'],
  ['aufhören', 'auf', 'höre', 'hörst', 'um fünf Uhr', 'stop'],
  ['ausfüllen', 'aus', 'fülle', 'füllst', 'das Formular', 'fill in the form'],
  ['einsteigen', 'ein', 'steige', 'steigst', 'in den Bus', 'get on the bus'],
  ['aussteigen', 'aus', 'steige', 'steigst', 'am Bahnhof', 'get off at the station'],
  ['umsteigen', 'um', 'steige', 'steigst', 'in Köln', 'change trains in Cologne'],
  ['aufwachen', 'auf', 'wache', 'wachst', 'früh', 'wake up early'],
  ['einschlafen', 'ein', 'schlafe', 'schläfst', 'schnell', 'fall asleep quickly'],
  ['mitnehmen', 'mit', 'nehme', 'nimmst', 'einen Regenschirm', 'take an umbrella'],
  ['kennenlernen', 'kennen', 'lerne', 'lernst', 'neue Leute', 'meet new people'],
  ['anmachen', 'an', 'mache', 'machst', 'den Fernseher', 'switch on the TV'],
];

// [subject, conjugated verb, rest]: the pronoun goes in the gap; the answer follows the subject.
const REFLEXIVE = { Ich: 'mich', Du: 'dich', Wir: 'uns', Ihr: 'euch' };
const reflexiveSentences = [
  ['Ich', 'freue', 'auf das Wochenende'], ['Du', 'beeilst', ', um den Bus zu erreichen'], ['Anna', 'entspannt', 'zu Hause'],
  ['Wir', 'erinnern', 'an den Termin'], ['Ihr', 'interessiert', 'für Musik'], ['Die Kinder', 'fühlen', 'heute gut'],
  ['Ich', 'ärgere', 'über den Lärm'], ['Du', 'beschäftigst', 'mit Musik'], ['Tom', 'bedankt', 'bei der Lehrerin'],
  ['Wir', 'rasieren', 'jeden Morgen'], ['Ihr', 'duscht', 'nach dem Sport'], ['Meine Eltern', 'erholen', 'im Urlaub'],
  ['Ich', 'setze', 'auf den Stuhl'], ['Du', 'kämmst', 'vor dem Spiegel'], ['Mein Bruder', 'entschuldigt', 'bei Anna'],
  ['Wir', 'verabreden', 'für Samstag'], ['Ihr', 'langweilt', 'im Unterricht'], ['Die Gäste', 'beschweren', 'über das Essen'],
  ['Ich', 'verliebe', 'in Paris'], ['Du', 'gewöhnst', 'an den Lärm'], ['Lena', 'kümmert', 'um die Katze'],
  ['Wir', 'konzentrieren', 'auf die Arbeit'], ['Ihr', 'informiert', 'über den Kurs'], ['Die Schüler', 'melden', 'für den Kurs an'],
  ['Ich', 'ziehe', 'schnell an'], ['Du', 'stellst', 'der Gruppe vor'], ['Paul', 'zieht', 'für die Party um'],
  ['Wir', 'ruhen', 'nach dem Essen aus'], ['Ihr', 'legt', 'kurz hin'], ['Die Kinder', 'waschen', 'vor dem Essen'],
  ['Ich', 'treffe', 'mit Freunden'], ['Du', 'unterhältst', 'mit dem Nachbarn'], ['Frau Weber', 'irrt', ''],
  ['Wir', 'bewegen', 'zu wenig'], ['Ihr', 'versteckt', 'hinter dem Baum'], ['Meine Freunde', 'freuen', 'über das Geschenk'],
  ['Ich', 'wasche', 'jeden Abend'], ['Du', 'verletzt', 'beim Sport'], ['Opa', 'fühlt', 'heute müde'],
  ['Wir', 'treffen', 'vor dem Kino'], ['Ihr', 'beeilt', 'heute sehr'], ['Die Studenten', 'bewerben', 'um eine Stelle'],
  ['Ich', 'erinnere', 'an den Urlaub'], ['Du', 'interessierst', 'für Sport'], ['Die Katze', 'versteckt', 'unter dem Bett'],
  ['Wir', 'setzen', 'an den Tisch'], ['Ihr', 'ärgert', 'über den Regen'], ['Die Nachbarn', 'entschuldigen', 'für den Lärm'],
  ['Ich', 'dusche', 'nach der Arbeit'], ['Du', 'ziehst', 'warm an'], ['Das Kind', 'freut', 'auf Weihnachten'],
  ['Wir', 'entspannen', 'am Wochenende'], ['Ihr', 'erholt', 'am Meer'], ['Die Touristen', 'informieren', 'im Hotel'],
  ['Ich', 'melde', 'morgen wieder'], ['Du', 'langweilst', 'nie'], ['Herr Braun', 'rasiert', 'jeden Morgen'],
  ['Wir', 'kümmern', 'um den Garten'], ['Ihr', 'konzentriert', 'auf den Test'], ['Meine Eltern', 'verabschieden', 'am Bahnhof'],
  ['Ich', 'beschäftige', 'mit Geschichte'], ['Du', 'bedankst', 'für die Hilfe'], ['Mia', 'gewöhnt', 'an die neue Schule'],
  ['Wir', 'stellen', 'kurz vor'], ['Ihr', 'zieht', 'nächste Woche um'], ['Die Kinder', 'streiten', 'oft'],
  ['Ich', 'lege', 'auf das Sofa'], ['Du', 'verliebst', 'schnell'], ['Lena', 'beschwert', 'beim Chef'],
  ['Wir', 'verspäten', 'leider'], ['Ihr', 'trefft', 'im Park'], ['Die Freunde', 'verabreden', 'zum Kaffee'],
];
const reflexiveQuestion = ([subject, verb, rest]) =>
  q(`${subject} ${verb} ___${rest.startsWith(',') || !rest ? '' : ' '}${rest}. (reflexive)`, REFLEXIVE[subject] || 'sich', ['mich', 'dich', 'sich', 'uns', 'euch']);

const participles = [
  ['lernen', 'gelernt'], ['kaufen', 'gekauft'], ['machen', 'gemacht'], ['spielen', 'gespielt'],
  ['kochen', 'gekocht'], ['hören', 'gehört'], ['suchen', 'gesucht'], ['arbeiten', 'gearbeitet'],
  ['antworten', 'geantwortet'], ['warten', 'gewartet'], ['öffnen', 'geöffnet'], ['reisen', 'gereist'],
  ['trinken', 'getrunken'], ['essen', 'gegessen'], ['lesen', 'gelesen'], ['schreiben', 'geschrieben'],
  ['sehen', 'gesehen'], ['finden', 'gefunden'], ['gehen', 'gegangen'], ['fahren', 'gefahren'],
  ['kommen', 'gekommen'], ['bleiben', 'geblieben'], ['schlafen', 'geschlafen'], ['sprechen', 'gesprochen'],
  ['nehmen', 'genommen'], ['helfen', 'geholfen'], ['bringen', 'gebracht'], ['denken', 'gedacht'],
  ['besuchen', 'besucht'], ['bezahlen', 'bezahlt'], ['erzählen', 'erzählt'], ['verkaufen', 'verkauft'],
  ['aufstehen', 'aufgestanden'], ['einkaufen', 'eingekauft'], ['anrufen', 'angerufen'], ['aufräumen', 'aufgeräumt'],
  ['studieren', 'studiert'], ['telefonieren', 'telefoniert'], ['reparieren', 'repariert'], ['fotografieren', 'fotografiert'],
];

const countNouns = [
  ['das Buch', 'Bücher', 'Das Buch liegt auf dem Tisch.'], ['der Apfel', 'Äpfel', 'Der Apfel liegt im Korb.'],
  ['der Stuhl', 'Stühle', 'Der Stuhl steht am Fenster.'], ['das Auto', 'Autos', 'Das Auto steht vor dem Haus.'],
  ['die Flasche', 'Flaschen', 'Die Flasche ist leer.'], ['das Ticket', 'Tickets', 'Das Ticket liegt in meiner Tasche.'],
  ['das Ei', 'Eier', 'Das Ei liegt im Kühlschrank.'], ['die Tasche', 'Taschen', 'Die Tasche hängt an der Tür.'],
];
const massNouns = [
  ['Wasser', 'Wasser fließt aus dem Hahn.'], ['Milch', 'Ich gieße Milch ins Glas.'],
  ['Mehl', 'Mehl liegt auf der Arbeitsfläche.'], ['Zucker', 'Zucker löst sich im Tee auf.'],
  ['Salz', 'Salz ist in der Suppe.'], ['Reis', 'Reis kocht im Topf.'],
  ['Öl', 'Öl schwimmt auf dem Wasser.'], ['Butter', 'Butter schmilzt in der Pfanne.'],
];
const quantityHints = ['a lot', 'a little / a few', 'some'];
const quantities = ['viel', 'viele', 'wenig', 'wenige', 'etwas', 'einige'];

// Sentence practice complements direct participle recall, including auxiliaries
// supplied in the prompt so this topic still tests participle formation.
const participleContexts = [
  'habe Deutsch', 'habe Brot', 'habe eine Pause', 'habe Tennis',
  'habe Suppe', 'habe Musik', 'habe den Schlüssel', 'habe im Büro',
  'habe auf die Frage', 'habe auf den Bus', 'habe das Fenster', 'bin nach Berlin',
  'habe Tee', 'habe einen Apfel', 'habe ein Buch', 'habe einen Brief',
  'habe einen Film', 'habe die Tasche', 'bin nach Hause', 'bin nach Berlin',
  'bin zu spät', 'bin zu Hause', 'habe gut', 'habe mit Anna',
  'habe den Bus', 'habe dem Kind', 'habe das Buch', 'habe an dich',
  'habe das Museum', 'habe die Rechnung', 'habe eine Geschichte', 'habe das Auto',
  'bin früh', 'habe im Supermarkt', 'habe Anna', 'habe das Zimmer',
  'habe Medizin', 'habe mit Paul', 'habe das Fahrrad', 'habe den Garten',
];

// Two gaps, verb then prefix: the infinitive cue cannot give away the answer,
// because the task is where each part goes. "—" leaves a gap empty.
const gaps = (verb, end = '—') => `${verb} … ${end}`;
// Several options fill both gaps; learners must check the split and placement.
const separated = (subject, context, infinitive, prefix, form) =>
  q(`${subject} ___ ${context} ___. (${infinitive})`, gaps(form, prefix), separatedOptions(form, prefix));

// Explicit forms keep irregular verbs and separable prefixes unambiguous.
// [infinitive, du, ihr, Sie, sentence ending, short du form]
const imperativeVerbs = [
  ['machen', 'Mach', 'Macht', 'Machen', 'bitte die Hausaufgaben', true],
  ['kommen', 'Komm', 'Kommt', 'Kommen', 'bitte morgen', true],
  ['gehen', 'Geh', 'Geht', 'Gehen', 'nicht so schnell', true],
  ['lernen', 'Lern', 'Lernt', 'Lernen', 'jeden Tag Deutsch', true],
  ['warten', 'Warte', 'Wartet', 'Warten', 'bitte hier', false],
  ['arbeiten', 'Arbeite', 'Arbeitet', 'Arbeiten', 'nicht zu lange', false],
  ['öffnen', 'Öffne', 'Öffnet', 'Öffnen', 'bitte das Fenster', false],
  ['lesen', 'Lies', 'Lest', 'Lesen', 'bitte den Text', false],
  ['nehmen', 'Nimm', 'Nehmt', 'Nehmen', 'bitte das Buch', false],
  ['sprechen', 'Sprich', 'Sprecht', 'Sprechen', 'bitte langsam', false],
  ['helfen', 'Hilf', 'Helft', 'Helfen', 'bitte dem Kind', false],
  ['fahren', 'Fahr', 'Fahrt', 'Fahren', 'bitte vorsichtig', true],
  ['schlafen', 'Schlaf', 'Schlaft', 'Schlafen', 'gut', true],
  ['sein', 'Sei', 'Seid', 'Seien', 'bitte leise', false],
  ['aufstehen', 'Steh', 'Steht', 'Stehen', 'bitte früh auf', true],
  ['anrufen', 'Ruf', 'Ruft', 'Rufen', 'bitte Anna an', true],
];

const banks = {
  imperativ: imperativeVerbs.flatMap(([infinitive, du, ihr, formal, ending, short]) => [
    q(`___ ${ending}! (du${short ? ', short form' : ''}; ${infinitive})`, du, [ihr, formal, `${du}st`]),
    q(`___ ${ending}! (ihr; ${infinitive})`, ihr, [du, formal, `${ihr}en`]),
    q(`___ Sie ${ending}! (Sie; ${infinitive})`, formal, [du, ihr, `${formal}t`]),
  ]),
  localadverbs: localAdverbs.map(([prompt, answer, choices]) => q(prompt, answer, choices)),
  // Each verb gets four exercises; verbs alternate between two sets of subjects and clause types.
  separable: separableVerbs.flatMap(([infinitive, prefix, ich, du, context, meaning], i) => {
    const plural = infinitive.slice(prefix.length);
    return i % 2 === 0 ? [
      separated('Ich', context, infinitive, prefix, ich),
      separated('Du', context, infinitive, prefix, du),
      q(`Ich muss ${context} ___. (${meaning})`, infinitive, [`${ich} ${prefix}`, `${prefix}${ich}`, `${prefix}zu${plural}`]),
      q(`Ich sage, dass ich ${context} ___. (${infinitive})`, `${prefix}${ich}`, [`${ich} ${prefix}`, `${prefix} ${ich}`, infinitive]),
    ] : [
      separated('Paul', context, infinitive, prefix, du.replace(/st$/, 't')),
      separated('Wir', context, infinitive, prefix, plural),
      q(`Du willst ${context} ___. (${meaning})`, infinitive, [`${du} ${prefix}`, `${prefix}${du}`, `${prefix}zu${plural}`]),
      q(`Ich weiß, dass du ${context} ___. (${infinitive})`, `${prefix}${du}`, [`${du} ${prefix}`, `${prefix} ${du}`, infinitive]),
    ];
  }),
  reflexive: [
    ...reflexiveSentences.slice(0, 36).map(reflexiveQuestion),
    q('Ich wasche ___ die Hände. (my own hands)', 'mir', ['mich', 'dir', 'sich']),
    q('Du wäschst ___ die Hände. (your own hands)', 'dir', ['dich', 'mir', 'sich']),
    q('Ich putze ___ die Zähne. (my own teeth)', 'mir', ['mich', 'dir', 'sich']),
    q('Du putzt ___ die Zähne. (your own teeth)', 'dir', ['dich', 'mir', 'sich']),
  ],
  participle: participles.map(([infinitive, participle]) => {
    const stem = infinitive.slice(0, -2);
    return q(`Choose the Partizip II of “${infinitive}”.`, participle, [infinitive, `${stem}t`, `ge${infinitive}`, `${stem}ten`]);
  }),
  countable: [
    ...countNouns.flatMap(([singular, plural, sentence], i) => [
      q(`“${sentence}” Is “${singular.split(' ').slice(1).join(' ')}” countable here?`, 'Zählbar', ['Unzählbar']),
      q(`Ich habe ___ ${plural}. (${quantityHints[i % 3]})`, ['viele', 'wenige', 'einige'][i % 3], quantities),
    ]),
    ...massNouns.flatMap(([noun, sentence], i) => [
      q(`“${sentence}” Is “${noun}” countable here?`, 'Unzählbar', ['Zählbar']),
      q(`Ich habe ___ ${noun}. (${quantityHints[i % 3]})`, ['viel', 'wenig', 'etwas'][i % 3], quantities),
    ]),
  ],
};

banks.reflexive.push(
  ...reflexiveSentences.slice(36).map(reflexiveQuestion),
  q('Ich kaufe ___ ein Buch. (for myself)', 'mir', ['mich', 'dir', 'sich']),
  q('Du kaufst ___ ein Buch. (for yourself)', 'dir', ['dich', 'mir', 'sich']),
  q('Ich merke ___ die Adresse. (I memorize it)', 'mir', ['mich', 'dir', 'sich']),
  q('Du merkst ___ die Adresse. (you memorize it)', 'dir', ['dich', 'mir', 'sich']),
);
banks.participle.push(...participles.map(([infinitive, participle], i) => {
  const stem = infinitive.slice(0, -2);
  return q(`Ich ${participleContexts[i]} ___. (${infinitive}, Perfekt)`, participle, [infinitive, `${stem}t`, `ge${infinitive}`, `${stem}ten`]);
}));

export const MORE_RULES = [
  { id: 'localadverbs', level: 'A2', title: 'Lokaladverbien', desc: 'hier, dort, drinnen, hinaus and more', tip: 'Position answers Wo? Direction answers Wohin? Her- points toward the speaker; hin- points away.' },
  { id: 'separable', level: 'A1', title: 'Trennbare Verben', desc: 'aufstehen, anrufen, einkaufen…', tip: 'In a main clause, the prefix goes to the end. Keep the verb together after a modal or at the end of a dass-clause.' },
  { id: 'reflexive', level: 'A2', title: 'Reflexive Verben', desc: 'mich, dich, sich, uns, euch; mir and dir', tip: 'Match the pronoun to the subject. With a separate direct object, compare ich wasche mich with ich wasche mir die Hände. For du, dich becomes dir.' },
  { id: 'participle', level: 'A2', title: 'Partizip II — Partizip Perfekt', desc: 'Regular, irregular, prefixed and -ieren verbs', tip: 'Look at the base verb. If it takes ge-, put ge- after a separable prefix (einkaufen → eingekauft). Inseparable prefixes and the suffix -ieren normally block ge-.' },
  { id: 'countable', level: 'A1', title: 'Zählbare & unzählbare Nomen', desc: 'viele Bücher, viel Wasser', tip: 'Count individual objects with numbers and viele. For substances as a whole, use viel or a measure such as ein Glas Wasser.' },
  { id: 'imperativ', level: 'A1', title: 'Der Imperativ', desc: 'Requests, instructions and advice with du, ihr and Sie', tip: 'Start with the verb. Omit du and ihr; keep Sie after the verb. Separable prefixes go at the end.' },
].map(rule => ({ ...rule, qs: banks[rule.id] }));

export const MORE_THEORY = {
  imperativ: {
    explanation: 'Use the imperative for instructions, advice and requests. Start with the verb. Bitte makes the request more polite.',
    choose: 'Who are you speaking to? Use du for one friend, ihr for several friends and Sie for a formal request. Only the formal command keeps the pronoun.',
    headers: ['Verb', 'du', 'ihr', 'Sie'],
    rows: [['machen', 'Mach! / Mache!', 'Macht!', 'Machen Sie!'], ['warten', 'Warte!', 'Wartet!', 'Warten Sie!'], ['lesen', 'Lies!', 'Lest!', 'Lesen Sie!'], ['nehmen', 'Nimm!', 'Nehmt!', 'Nehmen Sie!'], ['fahren', 'Fahr! / Fahre!', 'Fahrt!', 'Fahren Sie!'], ['sein', 'Sei!', 'Seid!', 'Seien Sie!'], ['aufstehen', 'Steh auf! / Stehe auf!', 'Steht auf!', 'Stehen Sie auf!']],
    tips: ['For du, start with the present form and usually drop -st. Du kommst → Komm! After a stem ending in s, ß, x or z, drop only the final t. Du liest → Lies! Du tanzt → Tanz!', 'Keep e → i or ie, as in Nimm! Sprich! Lies! Drop the extra umlaut in Fahr! Schlaf! Lauf! Compare du läufst and Lauf!', 'For ihr, keep the verb and drop ihr. Ihr kommt → Kommt! For formal Sie, reverse the order. Sie kommen → Kommen Sie!', 'Learn the forms of sein together. Sei! Seid! Seien Sie! Separable parts still go last, as in Steh auf!'],
    examples: [['Öffne bitte das Fenster!', 'Please open the window. (du)'], ['Lest bitte den Text!', 'Please read the text. (ihr)'], ['Seien Sie bitte leise!', 'Please be quiet. (formal)'], ['Ruf bitte Anna an!', 'Please call Anna. (du, short form)'], ['Fahr nicht so schnell!', 'Do not drive so fast. (du, short form)']],
    note: 'Mach! and Mache! both work. Use the short form when the prompt asks for it. Keep the e in Warte!, Arbeite! and Öffne! Leave it off Nimm! and Lies!',
  },
  localadverbs: {
    explanation: 'Local adverbs describe a place or direction without needing a following noun phrase. Compare dort (there) with dorthin (to there). The perspective of the speaker matters for her- and hin-.',
    choose: 'Picture yourself where the speaker is. Is someone staying in one place, moving towards you or moving away? Then choose the direction, such as inside, outside, up or down.',
    headers: ['Use', 'Examples'], rows: [['Position', 'hier, dort, drinnen, draußen, oben, unten'], ['Destination', 'hierher, dorthin, hinein, hinaus'], ['Toward the speaker', 'herein, heraus, herauf, herunter'], ['Away from the speaker', 'hinein, hinaus, hinauf, hinunter'], ['Orientation', 'links, rechts, vorn, hinten, geradeaus'], ['Unspecified / absent location', 'irgendwo / nirgendwo']],
    tips: ['Wo? asks about position. Drinnen and draußen mean inside and outside. Oben and unten mean up above and down below.', 'Her- points towards the speaker. If you are inside, invite a friend in with Komm herein! If you are outside, call them out with Komm heraus!', 'Hin- points away. Stay outside and send a friend in with Geh hinein! From inside, send them out with Geh hinaus!'],
    examples: [['Ich bin drinnen. Komm herein!', 'I am inside. Come in toward me!'], ['Ich bin unten. Komm herunter!', 'I am downstairs. Come down toward me!'], ['Geh geradeaus und dann nach links.', 'Go straight ahead and then to the left.']],
    note: 'Dort says where someone is. Dorthin says where they are going. In conversation rein and raus often leave the speaker’s position implicit.',
  },
  separable: {
    explanation: 'Some verbs have a separable prefix. In a normal main clause, conjugate the main part of the verb and place the prefix at the end. In a subordinate clause, the complete conjugated verb comes last. With a modal, the complete infinitive comes last.',
    choose: 'Look for a modal or a word like dass. With a modal keep the whole infinitive together. After dass, join the prefix to the verb at the end. In a simple statement, move the prefix to the end.',
    headers: ['Structure', 'Example'], rows: [['Main clause', 'Ich rufe Anna an.'], ['Modal + infinitive', 'Ich muss Anna anrufen.'], ['Subordinate clause', 'Ich sage, dass ich Anna anrufe.'], ['Perfekt', 'Ich habe Anna angerufen.']],
    tips: ['Common separable parts include ab-, an-, auf-, aus-, ein-, mit-, vor-, weg-, zu- and zurück-. Listen for stress on the first part, as in ANrufen.', 'The first part can also be a word. Compare fernsehen → ich sehe fern and kennenlernen → ich lerne Anna kennen.', 'Be-, emp-, ent-, er-, ge-, miss-, ver- and zer- are normally inseparable. Durch-, über-, um-, unter- and wieder- can work either way. Learn them with their meaning and stress.', 'When you need zu, put it between the parts, as in anzurufen. If the participle takes ge, that goes in the same place, as in angerufen.'],
    examples: [['Du stehst früh auf.', 'You get up early.'], ['Wir kaufen heute ein.', 'We shop today.'], ['Paul sagt, dass er heute mitkommt.', 'Paul says that he is coming along today.']],
    note: 'The prefix returns to the verb after dass. Compare Ich stehe früh auf and Sie weiß, dass ich früh aufstehe. After a modal, keep the infinitive intact, as in Ich muss früh aufstehen.',
  },
  reflexive: {
    explanation: 'Use a reflexive pronoun when an action points back to the subject. Some German verbs need one even when English has no “myself” or “yourself”.',
    choose: 'Who is doing the action? What receives it? In Ich wasche mich, I wash myself. In Ich wasche mir die Hände, the hands are what I wash. That leaves mir for the person.',
    headers: ['Subject', 'Accusative reflexive', 'Dative reflexive'], rows: [['ich', 'mich', 'mir'], ['du', 'dich', 'dir'], ['er / sie / es', 'sich', 'sich'], ['wir', 'uns', 'uns'], ['ihr', 'euch', 'euch'], ['sie / Sie', 'sich', 'sich']],
    tips: ['With ich and du, check for a separate direct object. Compare Ich ziehe mich an and Ich ziehe mir die Jacke an. Die Jacke is the object in the second sentence.', 'For “for myself” or “for yourself”, try mir or dir. Ich kaufe mir ein Buch. Du kaufst dir ein Buch.', 'Only the ich and du forms change between these two cases. Wir takes uns, ihr takes euch, and er, sie, es, plural sie and formal Sie take sich.'],
    examples: [['Ich freue mich auf den Urlaub.', 'I am looking forward to the holiday.'], ['Wir interessieren uns für Musik.', 'We are interested in music.'], ['Ich wasche mich. Ich wasche mir die Hände.', 'I wash myself. I wash my hands.'], ['Ich kaufe mir ein Buch.', 'I’m buying myself a book.'], ['Du merkst dir die Adresse.', 'You memorise the address.']],
    note: 'A noun after a preposition is a different clue. In Ich freue mich auf den Urlaub, den Urlaub belongs to auf. Keep mich. Learn sich freuen auf, sich erinnern an and sich interessieren für together.',
  },
  participle: {
    explanation: 'The Partizip II is the form used with haben or sein to build the Perfekt. This topic focuses on forming and recognizing the participle; the Perfekt topic also practises auxiliaries and sentence structure.',
    choose: 'Check for a prefix or the ending -ieren first. Decide where ge belongs, if anywhere. Then choose the ending. Regular verbs usually take -t or -et, while strong verbs usually take -en.',
    headers: ['Pattern', 'Infinitive', 'Partizip II'], rows: [['Regular', 'lernen', 'gelernt'], ['Extra e after the stem', 'arbeiten', 'gearbeitet'], ['Strong, often with a vowel change', 'trinken', 'getrunken'], ['Mixed', 'bringen', 'gebracht'], ['Separable prefix', 'anrufen', 'angerufen'], ['Inseparable prefix', 'besuchen', 'besucht'], ['-ieren', 'studieren', 'studiert']],
    tips: ['Start with ge- and the stem for a simple regular verb. Machen → gemacht. Add an extra e for easier pronunciation in gearbeitet, geöffnet and geregnet.', 'Strong verbs often change their vowel. Compare trinken → getrunken, finden → gefunden and schreiben → geschrieben.', 'Mixed verbs change the stem but end in -t. Learn bringen → gebracht, denken → gedacht, kennen → gekannt and wissen → gewusst.', 'Skip ge- with unstressed be-, emp-, ent-, er-, ge-, miss-, ver- and zer-, and with the suffix -ieren. Compare besucht and studiert.'],
    examples: [['Ich habe Deutsch gelernt.', 'I studied German.'], ['Anna ist früh aufgestanden.', 'Anna got up early.'], ['Wir haben telefoniert.', 'We spoke on the telephone.']],
    note: 'With a separable verb, build the participle of the second part first. Kaufen → gekauft → eingekauft. Bereiten → bereitet → vorbereitet. A separable verb does not automatically need ge.',
  },
  countable: {
    explanation: 'Countability depends on meaning and context. Individual objects can usually be counted: ein Buch, zwei Bücher. Substances used as a whole are usually uncountable: Wasser, Milch, Mehl. Use the sentence to decide how the noun is being used.',
    choose: 'Ask what the sentence means. Are you counting individual things, measuring a substance or ordering portions? Try putting zwei directly before the noun in that meaning.',
    headers: ['Use', 'Countable objects', 'Substances as a whole'], rows: [['A large quantity', 'viele Bücher', 'viel Wasser'], ['A small quantity', 'wenige Bücher', 'wenig Wasser'], ['Number / measure', 'zwei Bücher', 'zwei Gläser Wasser'], ['Indefinite quantity', 'einige Bücher', 'etwas Wasser']],
    tips: ['For individual items use viele or wenige with a plural. Compare viele Bücher and wenige Äpfel.', 'For an amount use viel or wenig with the singular. Compare viel Wasser and wenig Mehl. To count the amount, name a unit such as zwei Gläser Wasser.'],
    examples: [['Ich habe viele Bücher.', 'I have many books.'], ['Wir brauchen viel Mehl.', 'We need a lot of flour.'], ['Zwei Flaschen Wasser, bitte.', 'Two bottles of water, please.'], ['Wir trinken viel Wasser.', 'We drink a lot of water.'], ['Zwei Kaffee, bitte.', 'Two coffees, please.']],
    note: 'In a café, zwei Kaffee means two servings. In Ich trinke viel Kaffee the same word describes a substance. Use the meaning in the question.',
  },
};
