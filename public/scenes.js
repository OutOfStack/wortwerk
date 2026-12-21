// Everyday conversations a vocabulary round can lead into, tried in any text or voice chat.
// Each scene lists German words from vocabulary.js (exact `de` forms) that fit it naturally;
// a round fits a scene when at least SCENE_MIN_WORDS of its words are on that list.
// Goals vary the same situation, so a later visit brings a fresh version of it.
export const SCENE_MIN_WORDS = 2;
export const SCENE_WORDS_SHOWN = 3;

export const SCENES = [
  {
    id: 'cafe', title: 'Order at a café', minutes: 3, role: 'a German café worker',
    goals: [
      'order a coffee to go and find out whether you can pay by card',
      'order breakfast for two and find out what it costs',
      'order a tea and a piece of cake, then ask for the bill',
    ],
    words: ['der Kaffee', 'der Tee', 'die Milch', 'der Zucker', 'das Wasser', 'der Saft', 'der Kuchen', 'die Torte', 'die Sahne', 'das Brötchen', 'die Butter', 'die Marmelade', 'das Ei', 'das Frühstück', 'die Tasse', 'das Getränk', 'das Stück', 'das Café', 'bestellen', 'mitnehmen', 'bezahlen', 'zahlen', 'die Rechnung', 'die Karte', 'das Bargeld'],
  },
  {
    id: 'restaurant', title: 'Order a meal at a restaurant', minutes: 4, role: 'a waiter in a German restaurant',
    goals: [
      'order a main course and a drink, and find out whether the soup has meat in it',
      'order dinner for two and ask what the waiter recommends',
      'tell the waiter your dish is cold, then ask for the bill',
    ],
    words: ['das Restaurant', 'das Lokal', 'die Speisekarte', 'das Gericht', 'die Portion', 'die Suppe', 'der Salat', 'das Fleisch', 'der Fisch', 'das Hähnchen', 'das Gemüse', 'die Kartoffel', 'der Reis', 'die Nudel', 'die Pizza', 'der Nachtisch', 'das Eis', 'das Bier', 'der Wein', 'das Glas', 'die Flasche', 'das Mittagessen', 'das Abendessen', 'der Teller', 'das Messer', 'die Gabel', 'der Löffel', 'das Besteck', 'bestellen', 'empfehlen', 'schmecken', 'probieren', 'die Rechnung', 'bezahlen'],
  },
  {
    id: 'market', title: 'Shop at a market stall', minutes: 3, role: 'a stallholder at a German market',
    goals: [
      'buy fruit and vegetables for dinner and find out what they cost',
      'buy a kilo of apples and ask whether anything is on special offer',
      'buy what you need for a salad and pay in cash',
    ],
    words: ['der Markt', 'das Obst', 'das Gemüse', 'der Apfel', 'die Banane', 'die Birne', 'die Erdbeere', 'die Traube', 'die Kirsche', 'die Orange', 'die Zitrone', 'die Tomate', 'die Gurke', 'die Karotte', 'die Zwiebel', 'die Kartoffel', 'der Pilz', 'der Knoblauch', 'der Käse', 'das Brot', 'die Wurst', 'der Schinken', 'das Kilo', 'das Stück', 'die Tüte', 'kosten', 'der Preis', 'das Angebot', 'günstig', 'preiswert', 'teuer', 'billig', 'der Euro', 'das Bargeld', 'das Wechselgeld'],
  },
  {
    id: 'clothes', title: 'Buy clothes', minutes: 3, role: 'a shop assistant in a German clothes shop',
    goals: [
      'find a jacket in your size and ask whether you can try it on',
      'buy a jumper as a present and find out whether it can be exchanged later',
      'find trousers that fit and ask whether they come in another colour',
    ],
    words: ['die Kleidung', 'die Hose', 'die Jeans', 'das Hemd', 'das T-Shirt', 'die Bluse', 'das Kleid', 'der Rock', 'die Jacke', 'der Mantel', 'der Pullover', 'der Schuh', 'der Stiefel', 'die Socke', 'der Hut', 'die Mütze', 'der Schal', 'der Handschuh', 'der Gürtel', 'die Größe', 'die Farbe', 'anprobieren', 'passen', 'eng', 'umtauschen', 'das Geschenk', 'der Verkäufer', 'die Kasse', 'kosten', 'der Preis', 'der Rabatt'],
  },
  {
    id: 'return', title: 'Take something back to a shop', minutes: 3, role: 'a sales assistant at the till in a German shop',
    goals: [
      'return a lamp that doesn’t work and get your money back',
      'exchange a present you don’t need for something else',
      'return shoes that are too small, even though you’ve lost the receipt',
    ],
    words: ['zurückgeben', 'zurückbringen', 'umtauschen', 'die Quittung', 'die Rechnung', 'die Kasse', 'das Geld', 'das Bargeld', 'die Kreditkarte', 'das Geschäft', 'der Laden', 'der Kunde', 'das Produkt', 'die Qualität', 'die Packung', 'das Geschenk', 'die Lampe', 'kaputt', 'das Problem', 'die Tasche', 'die Tüte', 'der Schuh', 'die Größe'],
  },
  {
    id: 'tickets', title: 'Buy a train ticket', minutes: 3, role: 'a ticket clerk at a German train station',
    goals: [
      'buy a ticket to Munich and find out which platform the train leaves from',
      'buy a return ticket for tomorrow and find out whether you have to change trains',
      'find out how to get to Berlin today now that your train has been cancelled',
    ],
    words: ['der Bahnhof', 'die Bahn', 'der Zug', 'die S-Bahn', 'die Fahrkarte', 'das Ticket', 'der Fahrplan', 'das Gleis', 'der Bahnsteig', 'die Abfahrt', 'die Ankunft', 'abfahren', 'ankommen', 'umsteigen', 'einsteigen', 'aussteigen', 'die Verspätung', 'die Verbindung', 'der Anschluss', 'die Rückfahrt', 'die Durchsage', 'die Auskunft', 'der Fahrgast', 'reservieren', 'der Koffer', 'das Gepäck', 'die Uhr'],
  },
  {
    id: 'directions', title: 'Ask for directions', minutes: 3, role: 'a friendly local in a German town',
    goals: [
      'find out how to walk to the train station',
      'find the nearest pharmacy and ask how long it takes to walk there',
      'find out which bus goes to the town centre and where it stops',
    ],
    words: ['die Straße', 'der Weg', 'links', 'rechts', 'geradeaus', 'nah', 'weit', 'die Ecke', 'die Kreuzung', 'die Ampel', 'die Brücke', 'der Platz', 'das Zentrum', 'die Innenstadt', 'der Stadtplan', 'das Schild', 'der Bahnhof', 'die Apotheke', 'der Supermarkt', 'der Park', 'die Bank', 'die Post', 'das Krankenhaus', 'das Museum', 'die Kirche', 'das Rathaus', 'die Bäckerei', 'das Hotel', 'die Haltestelle', 'der Bus', 'die Straßenbahn', 'die U-Bahn', 'suchen', 'finden'],
  },
  {
    id: 'doctor', title: 'See a doctor', minutes: 4, role: 'a doctor at a German practice',
    goals: [
      'explain that you have a fever and a cough, and find out how often to take the medicine',
      'tell the doctor your back hurts and find out whether you can go to work',
      'say that your stomach hurts and find out what you should eat',
    ],
    words: ['der Arzt', 'die Ärztin', 'der Doktor', 'die Praxis', 'der Patient', 'der Termin', 'krank', 'gesund', 'müde', 'das Fieber', 'der Husten', 'husten', 'niesen', 'die Erkältung', 'die Krankheit', 'der Schmerz', 'wehtun', 'der Kopf', 'der Bauch', 'der Magen', 'der Hals', 'der Rücken', 'das Ohr', 'der Zahn', 'das Auge', 'der Arm', 'das Bein', 'das Knie', 'der Fuß', 'die Hand', 'das Medikament', 'die Tablette', 'das Rezept', 'untersuchen', 'sich fühlen', 'sich ausruhen', 'die Apotheke', 'arbeiten'],
  },
  {
    id: 'hotel', title: 'Check in at a hotel', minutes: 3, role: 'a receptionist at a German hotel',
    goals: [
      'check in for two nights and find out when breakfast is served',
      'book a single room for tonight and ask whether breakfast is included',
      'tell reception the heating in your room doesn’t work and ask for another room',
    ],
    words: ['das Hotel', 'die Rezeption', 'die Unterkunft', 'das Zimmer', 'das Einzelzimmer', 'das Doppelzimmer', 'die Halbpension', 'die Nacht', 'übernachten', 'reservieren', 'buchen', 'der Schlüssel', 'das Frühstück', 'der Aufzug', 'der Stock', 'das Erdgeschoss', 'die Heizung', 'die Dusche', 'das Bad', 'das Handtuch', 'der Koffer', 'das Gepäck', 'der Reisepass', 'der Ausweis', 'ausfüllen', 'der Gast', 'kaputt', 'die Rechnung', 'die Kreditkarte'],
  },
  {
    id: 'neighbour', title: 'Meet a new neighbour', minutes: 3, role: 'my new neighbour in a German block of flats',
    goals: [
      'introduce yourself and find out what your neighbour does in their free time',
      'tell your neighbour about your family and find out whether they have children',
      'invite your neighbour for coffee at the weekend and agree on a day',
    ],
    words: ['der Nachbar', 'die Wohnung', 'das Haus', 'der Stock', 'die Treppe', 'der Garten', 'der Balkon', 'der Vermieter', 'wohnen', 'umziehen', 'einziehen', 'der Umzug', 'die Familie', 'die Eltern', 'die Geschwister', 'der Bruder', 'die Schwester', 'das Kind', 'die Tochter', 'der Sohn', 'verheiratet', 'ledig', 'der Partner', 'die Partnerin', 'arbeiten', 'die Freizeit', 'das Hobby', 'einladen', 'besuchen', 'das Wochenende'],
  },
  {
    id: 'plans', title: 'Make plans with a friend', minutes: 3, role: 'my German friend',
    goals: [
      'agree on something to do together on Saturday and settle on a time and place',
      'suggest going to the cinema and find out which film your friend wants to see',
      'plan a walk for Sunday and find out what the weather will be like',
    ],
    words: ['das Wochenende', 'der Samstag', 'der Sonntag', 'die Uhr', 'die Zeit', 'die Freizeit', 'das Hobby', 'das Kino', 'der Film', 'das Konzert', 'die Ausstellung', 'das Museum', 'das Schwimmbad', 'der Park', 'die Party', 'das Fest', 'der Fußball', 'der Sport', 'schwimmen', 'tanzen', 'wandern', 'joggen', 'sich treffen', 'unternehmen', 'mitmachen', 'die Eintrittskarte', 'der Eintritt', 'das Wetter', 'die Sonne', 'der Regen', 'regnen', 'sonnig', 'warm', 'kalt', 'der Schirm', 'einladen'],
  },
];

// The scene sharing the most words with the round, or null when none shares enough.
// Missed words break ties and come first in the words shown, so the conversation revisits them.
export function pickScene(roundWords, missedWords = [], random = Math.random) {
  const missed = new Set(missedWords.map(word => word.de));
  const round = [...new Map(roundWords.map(word => [word.de, word])).values()];
  const ranked = SCENES.map(scene => {
    const list = new Set(scene.words), shared = round.filter(word => list.has(word.de));
    return { scene, shared, missed: shared.filter(word => missed.has(word.de)).length, tie: random() };
  }).filter(entry => entry.shared.length >= SCENE_MIN_WORDS)
    .sort((a, b) => b.shared.length - a.shared.length || b.missed - a.missed || a.tie - b.tie);
  if (!ranked.length) return null;
  const { scene, shared } = ranked[0];
  const words = [...shared].sort((a, b) => Number(missed.has(b.de)) - Number(missed.has(a.de)) || random() - 0.5).slice(0, SCENE_WORDS_SHOWN);
  return { scene, goal: scene.goals[Math.floor(random() * scene.goals.length)], words, level: words.every(word => word.level === 'A1') ? 'A1' : 'A2' };
}

// Goals address the learner on the card ("Your goal: …"); the prompt speaks as the learner.
// Goals use "you" only as a subject, so it always becomes "I" ("you’ve" becomes "I’ve").
export function firstPerson(goal) {
  return goal.replace(/\byourself\b/g, 'myself').replace(/\byour\b/g, 'my').replace(/\byou\b/g, 'I');
}

// The instructions a learner pastes into a chat. The tutor gives the goal's words no head start:
// the learner finds their own, and corrections come after the scene, as one change to reuse.
export function scenePrompt({ scene, goal, words, level }) {
  return [
    `Play ${scene.role}. I’m learning German at ${level} level. My goal is to ${firstPerson(goal)}.`,
    'Speak only German during the scene, in short, simple sentences. Ask one question at a time and wait for my reply. Let me choose my own words: if you understand me, keep the conversation going. If I ask you to repeat or rephrase something, do that in simpler German.',
    `Where it fits, give me a chance to use these words from my practice, but don’t say them before I do: ${words.map(word => word.de).join(', ')}.`,
    'When I’ve reached my goal, step out of the role. In English, explain one useful correction from what I said, then give me a new goal in the same situation so I can use it in a fresh sentence.',
    'Start by greeting me in German.',
  ].join('\n\n');
}
