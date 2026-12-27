// Practical units: everyday situations that put known words and grammar to use. Each unit runs
// vocabulary recall, gap sentences in context, sentence building from English, and a short scripted
// conversation with set replies. No AI or speech recognition: every answer is checked against
// curated German, and `accept` lists the other valid ways to say it.
// Units are optional practice: they earn XP but never change word ladders, checks or grammar scores.
// `icon` names a topic icon from topic-icons.js. IDs are permanent progress keys (practice['unit:<id>']). Words are exact `de` forms from vocabulary.js.

export const UNITS = [
  {
    id: 'cafe', icon: 'Food', title: 'At the café', can: 'Order a drink and a snack, and pay', scene: 'cafe',
    words: ['der Kaffee', 'der Tee', 'die Milch', 'der Kuchen', 'bezahlen', 'die Rechnung'],
    cloze: [
      { de: 'Ich möchte ___ Kaffee, bitte.', answer: 'einen', options: ['ein', 'eine'], en: 'I would like a coffee, please.', why: 'der Kaffee is masculine, and the thing you order is accusative: einen.' },
      { de: 'Ich nehme ___ Stück Kuchen.', answer: 'ein', options: ['einen', 'eine'], en: 'I’ll have a piece of cake.', why: 'das Stück is neuter; neuter ein stays ein in the accusative.' },
      { de: 'Kann ich mit Karte ___?', answer: 'zahlen', options: ['zahle', 'zahlt'], en: 'Can I pay by card?', why: 'After kann, the second verb goes to the end in its infinitive form.' },
    ],
    build: [
      { en: 'A tea with milk, please.', accept: ['Einen Tee mit Milch, bitte.', 'Ich möchte einen Tee mit Milch.', 'Ich hätte gern einen Tee mit Milch.', 'Ich hätte gerne einen Tee mit Milch.', 'Ich nehme einen Tee mit Milch.'] },
      { en: 'The bill, please.', accept: ['Die Rechnung, bitte.', 'Ich möchte bezahlen.', 'Ich möchte zahlen.', 'Zahlen, bitte.'] },
    ],
    talk: [
      { npc: 'Guten Morgen! Was darf es sein?', npcEn: 'Good morning! What can I get you?', task: 'Order a coffee to go.', accept: ['Einen Kaffee zum Mitnehmen, bitte.', 'Ich möchte einen Kaffee zum Mitnehmen.', 'Ich hätte gern einen Kaffee zum Mitnehmen.', 'Ich hätte gerne einen Kaffee zum Mitnehmen.', 'Ich nehme einen Kaffee zum Mitnehmen.'] },
      { npc: 'Gern. Mit Milch und Zucker?', npcEn: 'Sure. With milk and sugar?', task: 'Say: just with milk.', accept: ['Nur mit Milch, bitte.', 'Mit Milch, aber ohne Zucker.', 'Mit Milch, ohne Zucker.', 'Nur Milch, bitte.', 'Ja, nur mit Milch.', 'Nein, nur mit Milch.', 'Nur mit Milch, danke.'] },
      { npc: 'Das macht drei Euro zwanzig.', npcEn: 'That’s three euros twenty.', task: 'Ask whether you can pay by card.', accept: ['Kann ich mit Karte zahlen?', 'Kann ich mit Karte bezahlen?', 'Kann ich mit Kreditkarte zahlen?', 'Kann ich mit Kreditkarte bezahlen?', 'Kann man mit Karte zahlen?', 'Kann man mit Karte bezahlen?', 'Nehmen Sie Karte?', 'Geht Karte?'] },
    ],
  },
  {
    id: 'shopping', icon: 'Clothing', title: 'Shopping for clothes', can: 'Ask for an item, its size and its price', scene: 'clothes',
    words: ['die Jacke', 'die Größe', 'kosten', 'der Preis', 'teuer', 'billig'],
    cloze: [
      { de: 'Was ___ die Jacke?', answer: 'kostet', options: ['kosten', 'kostest'], en: 'How much is the jacket?', why: 'die Jacke is one thing, so the verb takes the er/sie/es form: kostet.' },
      { de: 'Die Schuhe ___ zu teuer.', answer: 'sind', options: ['ist', 'bist'], en: 'The shoes are too expensive.', why: 'die Schuhe is plural, so sein becomes sind.' },
      { de: 'Kann ich ___ Pullover anprobieren?', answer: 'den', options: ['der', 'dem'], en: 'Can I try on the jumper?', why: 'der Pullover is masculine, and the thing you try on is accusative: den.' },
    ],
    build: [
      { en: 'How much does the jacket cost?', accept: ['Was kostet die Jacke?', 'Wie viel kostet die Jacke?', 'Wieviel kostet die Jacke?'] },
      { en: 'Can I pay in cash?', accept: ['Kann ich bar bezahlen?', 'Kann ich bar zahlen?', 'Kann ich mit Bargeld bezahlen?', 'Kann ich mit Bargeld zahlen?'] },
    ],
    talk: [
      { npc: 'Guten Tag! Kann ich Ihnen helfen?', npcEn: 'Hello! Can I help you?', task: 'Say you’re looking for a jacket.', accept: ['Ich suche eine Jacke.', 'Ja, ich suche eine Jacke.', 'Ich brauche eine Jacke.', 'Ja, ich brauche eine Jacke.', 'Ich möchte eine Jacke.', 'Ja, ich möchte eine Jacke.'] },
      { npc: 'Welche Größe haben Sie?', npcEn: 'What size are you?', task: 'Say you’re a size 40.', accept: ['Ich habe Größe 40.', 'Ich habe Größe vierzig.', 'Größe 40.', 'Größe vierzig.', 'Ich brauche Größe 40.', 'Ich trage Größe 40.', '40.', 'Vierzig.'] },
      { npc: 'Diese hier kostet 89 Euro.', npcEn: 'This one costs 89 euros.', task: 'Say that’s too expensive.', accept: ['Das ist zu teuer.', 'Das ist mir zu teuer.', 'Das ist leider zu teuer.', 'Die ist zu teuer.', 'Die ist mir zu teuer.', 'Die ist leider zu teuer.', 'Oh, das ist zu teuer.'] },
    ],
  },
  {
    id: 'introductions', icon: 'Pronouns', title: 'Introducing yourself', can: 'Say who you are, where you’re from and what you like', scene: 'neighbour',
    words: ['heißen', 'kommen', 'wohnen', 'arbeiten', 'die Familie', 'das Hobby'],
    cloze: [
      { de: 'Ich ___ Anna.', answer: 'heiße', options: ['heißt', 'heißen'], en: 'My name is Anna.', why: 'With ich, the verb ends in -e.' },
      { de: 'Woher ___ du?', answer: 'kommst', options: ['kommt', 'komme'], en: 'Where are you from?', why: 'With du, the verb ends in -st.' },
      { de: 'Ich wohne ___ Berlin.', answer: 'in', options: ['im', 'nach'], en: 'I live in Berlin.', why: 'Cities take plain in; nach is for going there.' },
    ],
    build: [
      { en: 'I come from England.', accept: ['Ich komme aus England.', 'Ich bin aus England.'] },
      { en: 'I work as a teacher.', accept: ['Ich arbeite als Lehrer.', 'Ich arbeite als Lehrerin.', 'Ich bin Lehrer.', 'Ich bin Lehrerin.'] },
    ],
    talk: [
      { npc: 'Hallo! Ich bin Jonas. Wie heißt du?', npcEn: 'Hi! I’m Jonas. What’s your name?', task: 'Say your name is Sam.', accept: ['Ich heiße Sam.', 'Ich bin Sam.', 'Mein Name ist Sam.', 'Hallo, ich heiße Sam.', 'Hallo, ich bin Sam.', 'Hallo Jonas, ich heiße Sam.', 'Hallo Jonas, ich bin Sam.', 'Sam.'] },
      { npc: 'Freut mich! Woher kommst du?', npcEn: 'Nice to meet you! Where are you from?', task: 'Say you come from Canada.', accept: ['Ich komme aus Kanada.', 'Aus Kanada.', 'Ich bin aus Kanada.'] },
      { npc: 'Und was machst du in deiner Freizeit?', npcEn: 'And what do you do in your free time?', task: 'Say you like swimming.', accept: ['Ich schwimme gern.', 'Ich schwimme gerne.', 'Ich gehe gern schwimmen.', 'Ich gehe gerne schwimmen.', 'In meiner Freizeit schwimme ich gern.', 'In meiner Freizeit schwimme ich gerne.', 'Mein Hobby ist Schwimmen.'] },
    ],
  },
  {
    id: 'directions', icon: 'City', title: 'Asking the way', can: 'Ask for a place and understand simple directions', scene: 'directions',
    words: ['der Bahnhof', 'die Straße', 'links', 'rechts', 'geradeaus', 'die Haltestelle'],
    cloze: [
      { de: 'Entschuldigung, wo ist ___ Bahnhof?', answer: 'der', options: ['die', 'das'], en: 'Excuse me, where is the station?', why: 'der Bahnhof is masculine, and after wo ist it stays in the nominative.' },
      { de: 'Gehen Sie hier ___ links.', answer: 'nach', options: ['zu', 'in'], en: 'Go left here.', why: 'Directions use nach: nach links, nach rechts.' },
      { de: 'Die Apotheke ist neben ___ Bank.', answer: 'der', options: ['die', 'dem'], en: 'The pharmacy is next to the bank.', why: 'neben for a location takes the dative; feminine die becomes der.' },
    ],
    build: [
      { en: 'Where is the bus stop?', accept: ['Wo ist die Haltestelle?', 'Wo ist hier die Haltestelle?', 'Entschuldigung, wo ist die Haltestelle?', 'Wo ist die Bushaltestelle?'] },
      { en: 'Turn right at the traffic light.', accept: ['Gehen Sie an der Ampel rechts.', 'Gehen Sie an der Ampel nach rechts.', 'Biegen Sie an der Ampel rechts ab.', 'An der Ampel rechts.', 'An der Ampel nach rechts.', 'Geh an der Ampel rechts.', 'Geh an der Ampel nach rechts.', 'Bieg an der Ampel rechts ab.'] },
    ],
    talk: [
      { npc: 'Ja, bitte? Kann ich helfen?', npcEn: 'Yes? Can I help?', task: 'Ask the way to the train station.', accept: ['Wo ist der Bahnhof?', 'Wo ist hier der Bahnhof?', 'Entschuldigung, wo ist der Bahnhof?', 'Wie komme ich zum Bahnhof?', 'Entschuldigung, wie komme ich zum Bahnhof?', 'Ich suche den Bahnhof.', 'Entschuldigung, ich suche den Bahnhof.'] },
      { npc: 'Gehen Sie geradeaus und dann die zweite Straße links.', npcEn: 'Go straight on, then take the second street on the left.', task: 'Ask whether it’s far.', accept: ['Ist es weit?', 'Ist das weit?', 'Ist es weit von hier?', 'Ist das weit von hier?', 'Wie weit ist das?', 'Wie weit ist es?'] },
      { npc: 'Nein, nur fünf Minuten zu Fuß.', npcEn: 'No, only five minutes on foot.', task: 'Say thank you.', accept: ['Danke!', 'Danke schön!', 'Dankeschön!', 'Danke sehr!', 'Vielen Dank!', 'Vielen Dank für Ihre Hilfe!', 'Danke für Ihre Hilfe!', 'Okay, danke!', 'Super, danke!', 'Danke, tschüss!'] },
    ],
  },
  {
    id: 'appointments', icon: 'Health', title: 'Making an appointment', can: 'Book a doctor’s appointment and say what’s wrong', scene: 'doctor',
    words: ['der Termin', 'der Arzt', 'die Praxis', 'krank', 'der Kopf', 'der Montag'],
    cloze: [
      { de: 'Ich brauche einen ___ beim Arzt.', answer: 'Termin', options: ['Termine', 'Termins'], en: 'I need an appointment with the doctor.', why: 'einen goes with one masculine noun in the accusative: einen Termin.' },
      { de: 'Mein Kopf ___ weh.', answer: 'tut', options: ['tun', 'tust'], en: 'My head hurts.', why: 'mein Kopf is the subject, so wehtun takes the er/sie/es form and splits: tut … weh.' },
      { de: 'Haben Sie ___ Montag Zeit?', answer: 'am', options: ['im', 'um'], en: 'Are you free on Monday?', why: 'Days take am; months take im and clock times take um.' },
    ],
    build: [
      { en: 'I am ill.', accept: ['Ich bin krank.', 'Ich bin leider krank.', 'Ich fühle mich krank.'] },
      { en: 'At ten o’clock?', accept: ['Um zehn Uhr?', 'Um 10 Uhr?', 'Um zehn?', 'Um 10?'] },
    ],
    talk: [
      { npc: 'Praxis Dr. Weber, guten Tag.', npcEn: 'Dr Weber’s practice, hello.', task: 'Say you need an appointment.', accept: ['Ich brauche einen Termin.', 'Guten Tag, ich brauche einen Termin.', 'Ich möchte einen Termin.', 'Guten Tag, ich möchte einen Termin.', 'Ich möchte einen Termin machen.', 'Guten Tag, ich möchte einen Termin machen.', 'Ich hätte gern einen Termin.', 'Ich hätte gerne einen Termin.'] },
      { npc: 'Was fehlt Ihnen denn?', npcEn: 'What seems to be the problem?', task: 'Say you have a headache.', accept: ['Ich habe Kopfschmerzen.', 'Ich habe Kopfweh.', 'Mein Kopf tut weh.', 'Mir tut der Kopf weh.', 'Der Kopf tut mir weh.'] },
      { npc: 'Geht es morgen um neun Uhr?', npcEn: 'Does nine o’clock tomorrow work?', task: 'Say yes, that works.', accept: ['Ja, das geht.', 'Ja, das passt.', 'Ja, das ist gut.', 'Ja, gut.', 'Ja, sehr gut.', 'Ja, perfekt.', 'Ja, gern.', 'Ja, gerne.', 'Ja, danke.', 'Ja.'] },
    ],
  },
  {
    id: 'yesterday', icon: 'Time', title: 'Talking about yesterday', can: 'Say what you did, using the Perfekt', scene: null,
    words: ['gestern', 'machen', 'kochen', 'spielen', 'besuchen', 'der Film'],
    cloze: [
      { de: 'Gestern ___ ich Pizza gegessen.', answer: 'habe', options: ['bin', 'hat'], en: 'Yesterday I ate pizza.', why: 'essen forms its Perfekt with haben; with ich that is habe.' },
      { de: 'Am Abend sind wir ins Kino ___.', answer: 'gegangen', options: ['gegeht', 'gingen'], en: 'In the evening we went to the cinema.', why: 'gehen is irregular: its participle is gegangen, and it takes sein.' },
      { de: 'Ich habe meine Oma ___.', answer: 'besucht', options: ['gebesucht', 'besuchen'], en: 'I visited my grandma.', why: 'Verbs starting with be- take no ge- in the participle.' },
    ],
    build: [
      { en: 'I worked yesterday.', accept: ['Ich habe gestern gearbeitet.', 'Gestern habe ich gearbeitet.'] },
      { en: 'We cooked together.', accept: ['Wir haben zusammen gekocht.', 'Zusammen haben wir gekocht.', 'Wir haben gestern zusammen gekocht.'] },
    ],
    talk: [
      { npc: 'Na, was hast du gestern gemacht?', npcEn: 'So, what did you do yesterday?', task: 'Say you played football.', accept: ['Ich habe Fußball gespielt.', 'Ich habe gestern Fußball gespielt.', 'Gestern habe ich Fußball gespielt.'] },
      { npc: 'Cool! Und am Abend?', npcEn: 'Cool! And in the evening?', task: 'Say you watched a film.', accept: ['Ich habe einen Film gesehen.', 'Ich habe am Abend einen Film gesehen.', 'Am Abend habe ich einen Film gesehen.', 'Ich habe einen Film geguckt.', 'Am Abend habe ich einen Film geguckt.', 'Ich habe einen Film angesehen.', 'Ich habe einen Film angeschaut.'] },
      { npc: 'Und wie war der Film?', npcEn: 'And how was the film?', task: 'Say it was very good.', accept: ['Er war sehr gut.', 'Der Film war sehr gut.', 'Der war sehr gut.', 'Es war sehr gut.', 'Sehr gut.'] },
    ],
  },
];
export const UNIT_IDS = UNITS.map(unit => unit.id);
export const UNIT_WORDS_ASKED = 3;
export const UNIT_SIZES = new Map(UNITS.map(unit => [
  'unit:' + unit.id, UNIT_WORDS_ASKED + unit.cloze.length + unit.build.length + unit.talk.length,
]));

// German written for comparison: case, punctuation and spacing are ignored, ß may be ss, and umlauts
// may be typed as ae, oe and ue. A plain vowel never replaces an umlaut (Apfel is not Äpfel).
export function germanKey(text) {
  return text.normalize('NFC').toLowerCase().replace(/[.,!?;:"„“”‚‘’'()–—-]/g, ' ')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
}
// Sentences and replies also forgive a missing or extra "bitte".
export const sentenceKey = text => germanKey(text).split(' ').filter(word => word !== 'bitte').join(' ');
export const acceptsSentence = (accept, value) => accept.some(form => sentenceKey(form) === sentenceKey(value));
