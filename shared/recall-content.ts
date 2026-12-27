// IDs also identify past attempts in the answer log.
export const CLUES: { id: string; de: string; en: string; clues: string[]; accept?: string[] }[] = [
  {
    id: 'clue-kuh', de: 'die Kuh', en: 'cow',
    clues: ['Ich bin ein Tier.', 'Ich gebe Milch.', 'Ich mache „Muh“.'],
  },
  {
    id: 'clue-banane', de: 'die Banane', en: 'banana',
    clues: ['Ich bin eine Frucht.', 'Ich bin lang und krumm.', 'Meine Schale ist erst grün und dann gelb.'],
  },
  {
    id: 'clue-schluessel', de: 'der Schlüssel', en: 'key',
    clues: ['Ich bin klein und aus Metall.', 'Du trägst mich oft in der Tasche.', 'Du drehst mich im Schloss, um die Haustür zu öffnen.'],
    accept: ['der Haustürschlüssel', 'der Türschlüssel', 'der Hausschlüssel', 'der Wohnungsschlüssel'],
  },
  {
    id: 'clue-ampel', de: 'die Ampel', en: 'traffic light',
    clues: ['Ich stehe an der Straße.', 'Bei Rot musst du vor mir warten.', 'Meine drei Farben sind Rot, Gelb und Grün.'],
    accept: ['die Verkehrsampel'],
  },
  {
    id: 'clue-elefant', de: 'der Elefant', en: 'elephant',
    clues: ['Ich habe vier Beine.', 'Ich bin groß und grau und habe große Ohren.', 'Mit meiner langen Nase, dem Rüssel, hole ich Wasser.'],
  },
  {
    id: 'clue-schere', de: 'die Schere', en: 'scissors',
    clues: ['Du benutzt mich oft in der Schule.', 'Du steckst die Finger durch zwei Löcher.', 'Du öffnest und schließt mich, um Papier zu schneiden.'],
    accept: ['die Papierschere', 'die Bastelschere'],
  },
  {
    id: 'clue-schnee', de: 'der Schnee', en: 'snow',
    clues: ['Ich falle vom Himmel.', 'Auf deiner warmen Hand werde ich zu Wasser.', 'Du kannst aus mir weiße Bälle machen und sie werfen.'],
  },
  {
    id: 'clue-bahnhof', de: 'der Bahnhof', en: 'train station',
    clues: ['Viele Menschen kommen mit einem Koffer zu mir.', 'Bei mir findest du den Fahrplan.', 'In meiner Halle siehst du, von welchem Gleis dein Zug abfährt.'],
    accept: ['der Hauptbahnhof'],
  },
  {
    id: 'clue-karotte', de: 'die Karotte', en: 'carrot',
    clues: ['Ich bin ein Gemüse.', 'Ich wachse unter der Erde.', 'Ich bin lang, orange und oben grün.'],
    accept: ['die Möhre', 'die Mohrrübe', 'die gelbe Rübe', 'das Rüebli', 'die Wurzel'],
  },
  {
    id: 'clue-spiegel', de: 'der Spiegel', en: 'mirror',
    clues: ['Ich hänge an der Wand im Bad.', 'Du schaust morgens in mich hinein.', 'In mir siehst du dein eigenes Gesicht.'],
    accept: ['der Badezimmerspiegel', 'der Wandspiegel', 'der Badspiegel'],
  },
  {
    id: 'clue-fahrrad', de: 'das Fahrrad', en: 'bicycle',
    clues: ['Du fährst mit mir durch die Stadt.', 'Ich habe zwei Räder und keinen Motor.', 'Du sitzt auf einem Sattel und trittst in die Pedale.'],
    accept: ['das Rad', 'das Velo', 'das Bike'],
  },
  {
    id: 'clue-biene', de: 'die Biene', en: 'bee',
    clues: ['Ich bin ein kleines Insekt.', 'Ich fliege von Blume zu Blume.', 'Zusammen mit vielen anderen mache ich Honig.'],
    accept: ['die Honigbiene'],
  },
  {
    id: 'clue-gabel', de: 'die Gabel', en: 'fork',
    clues: ['Ich liege neben dem Teller.', 'Ich habe oft vier Spitzen.', 'Mit mir wickelst du Spaghetti auf.'],
    accept: ['die Essgabel'],
  },
  {
    id: 'clue-mond', de: 'der Mond', en: 'moon',
    clues: ['Du siehst mich oft am Nachthimmel.', 'Manchmal sehe ich aus wie eine Banane, manchmal wie ein Ball.', 'Ich kreise um die Erde und leuchte im Licht der Sonne.'],
  },
  {
    id: 'clue-klavier', de: 'das Klavier', en: 'piano',
    clues: ['Ich bin ein Musikinstrument.', 'Du spielst mich mit beiden Händen auf schwarzen und weißen Tasten.', 'In mir schlagen kleine Hämmer auf Saiten.'],
    accept: ['das Piano', 'der Flügel'],
  },
  {
    id: 'clue-kuehlschrank', de: 'der Kühlschrank', en: 'fridge',
    clues: ['Ich stehe in der Küche.', 'Wenn du meine Tür öffnest, geht das Licht an.', 'Ich halte Milch und Käse kalt, aber sie gefrieren nicht.'],
    accept: ['der Eisschrank'],
  },
];

export const COMPOUNDS: {
  id: string; de: string; en: string; parts: [string, string]; wrong: [string, string]; why: string;
}[] = [
  {
    id: 'join-sonnenbrille', de: 'die Sonnenbrille', en: 'sunglasses',
    parts: ['die Sonne', 'die Brille'], wrong: ['Sonnebrille', 'Brillensonne'],
    why: 'Sonne takes a linking -n- here, giving Sonnenbrille. The last noun is die Brille, so the compound takes die.',
  },
  {
    id: 'join-handschuh', de: 'der Handschuh', en: 'glove',
    parts: ['die Hand', 'der Schuh'], wrong: ['Handeschuh', 'Händeschuh'],
    why: 'Join Hand directly to Schuh. This “shoe for the hand” takes der from the last noun, der Schuh.',
  },
  {
    id: 'join-kinderzimmer', de: 'das Kinderzimmer', en: 'children’s room',
    parts: ['das Kind', 'das Zimmer'], wrong: ['Kindzimmer', 'Kindszimmer'],
    why: 'Use Kinder, the plural of Kind, even for one child’s room. The last noun, das Zimmer, gives the compound das.',
  },
  {
    id: 'join-arbeitsplatz', de: 'der Arbeitsplatz', en: 'workplace',
    parts: ['die Arbeit', 'der Platz'], wrong: ['Arbeitplatz', 'Arbeitenplatz'],
    why: 'Add a linking -s- after Arbeit to make Arbeitsplatz. The last noun is der Platz, so use der.',
  },
  {
    id: 'join-hausnummer', de: 'die Hausnummer', en: 'house number',
    parts: ['das Haus', 'die Nummer'], wrong: ['Hausesnummer', 'Häusernummer'],
    why: 'Join Haus directly to Nummer, with no linking letters. The last noun is die Nummer, so use die.',
  },
  {
    id: 'join-zahnarzt', de: 'der Zahnarzt', en: 'dentist',
    parts: ['der Zahn', 'der Arzt'], wrong: ['Zähnearzt', 'Zahnenarzt'],
    why: 'Use the singular Zahn and join it directly to Arzt. The last noun is der Arzt, so use der.',
  },
  {
    id: 'join-reisebuero', de: 'das Reisebüro', en: 'travel agency',
    parts: ['die Reise', 'das Büro'], wrong: ['Reisenbüro', 'Reisbüro'],
    why: 'Keep the final e of Reise and add Büro directly. The last noun is das Büro, so use das.',
  },
  {
    id: 'join-fussball', de: 'der Fußball', en: 'football',
    parts: ['der Fuß', 'der Ball'], wrong: ['Füßeball', 'Fußesball'],
    why: 'Join the singular Fuß directly to Ball. The last noun is der Ball, so use der.',
  },
  {
    id: 'join-wochentag', de: 'der Wochentag', en: 'day of the week',
    parts: ['die Woche', 'der Tag'], wrong: ['Wochetag', 'Wochstag'],
    why: 'Woche takes a linking -n- here, giving Wochentag. The last noun is der Tag, so use der.',
  },
  {
    id: 'join-haustier', de: 'das Haustier', en: 'pet',
    parts: ['das Haus', 'das Tier'], wrong: ['Häusertier', 'Hausentier'],
    why: 'Join Haus directly to Tier. A pet is a kind of animal, so it takes das from the last noun, das Tier.',
  },
  {
    id: 'join-postkarte', de: 'die Postkarte', en: 'postcard',
    parts: ['die Post', 'die Karte'], wrong: ['Postenkarte', 'Postekarte'],
    why: 'Post keeps its final t and joins directly to Karte. The last noun is die Karte, so use die.',
  },
  {
    id: 'join-geldautomat', de: 'der Geldautomat', en: 'cash machine',
    parts: ['das Geld', 'der Automat'], wrong: ['Geldsautomat', 'Gelderautomat'],
    why: 'Keep the d in Geld and add Automat directly. The last noun is der Automat, so use der.',
  },
  {
    id: 'join-arbeitszeit', de: 'die Arbeitszeit', en: 'working hours',
    parts: ['die Arbeit', 'die Zeit'], wrong: ['Arbeitzeit', 'Arbeitenzeit'],
    why: 'Use Arbeits- with a linking -s-, just as in Arbeitsplatz. The last noun is die Zeit, so use die.',
  },
  {
    id: 'join-spielplatz', de: 'der Spielplatz', en: 'playground',
    parts: ['das Spiel', 'der Platz'], wrong: ['Spielsplatz', 'Spielesplatz'],
    why: 'Join Spiel directly to Platz. A playground is a kind of place, so it takes der from the last noun, der Platz.',
  },
  {
    id: 'join-hausaufgabe', de: 'die Hausaufgabe', en: 'homework assignment',
    parts: ['das Haus', 'die Aufgabe'], wrong: ['Häuseraufgabe', 'Hauseaufgabe'],
    why: 'Keep Haus unchanged and add Aufgabe directly. The last noun is die Aufgabe, so use die.',
  },
  {
    id: 'join-telefonnummer', de: 'die Telefonnummer', en: 'phone number',
    parts: ['das Telefon', 'die Nummer'], wrong: ['Telefonummer', 'Telefonsnummer'],
    why: 'Keep both n’s where Telefon and Nummer meet. The last noun is die Nummer, so use die.',
  },
];
