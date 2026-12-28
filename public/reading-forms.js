// Names and standalone articles have no vocabulary card. Count contractions by their preposition.
export const READING_NAMES = new Set([
 'amir','anna','ben','bentz','eva','ina','jo','kim','krause','lea','lena','leo','melitta','mia','mimi','nils','paul','sam','sara',
 'bayern','berlin','bern','bornholmer','bremen','deutschland','deutschschweiz','dresden','hamburg','italien','köln',
 'österreich','reichstag','schweiz','südtirol','vohwinkel','wupper','wuppertal','zürich',
]);
export const READING_ARTICLES = new Set(['der','die','das','den','dem','des','ein','eine','einen','einem','einer','eines']);

// Only forms used in these passages. Values match normaliseWord on the vocabulary card.
export const READING_FORMS = {
 angenommen:'annehmen', klingelt:'klingeln', klingt:'klingen', absagt:'absagen', übernimmt:'übernehmen',
 steckt:'stecken', entstand:'entstehen', löcher:'loch', staaten:'staat', bundesländer:'bundesland',
 amtssprachen:'amtssprache', straßenschildern:'strassenschild', arbeitstagen:'arbeitstag', dualen:'dual',
 landessprachen:'landessprache', aprikosen:'aprikose',
 am:'an', beim:'bei', im:'in', ins:'in', zum:'zu', zur:'zu',
 äpfel:'apfel', flaschen:'flasche', freunden:'freund', gäste:'gast', hause:'haus', jahre:'jahr', karten:'karte',
 menschen:'mensch', orten:'ort', sohnes:'sohn', sprachen:'sprache', tage:'tag', topfes:'topf', wörter:'wort', zeitungen:'zeitung',
 alter:'alt', beiden:'beide', blauen:'blau', deutsche:'deutsch', deutschen:'deutsch', ganze:'ganz', großen:'gross',
 ihm:'er', ihn:'er', jedem:'jeder', jeden:'jeder', kleinste:'klein', neuen:'neu', roten:'rot', viele:'viel', vielen:'viel', zweiten:'zweite',
 arbeitet:'arbeiten', backt:'backen', bezahlt:'bezahlen', bleibt:'bleiben', braucht:'brauchen', bringt:'bringen', fährt:'fahren',
 feierten:'feiern', findet:'finden', fragt:'fragen', frühstückt:'frühstücken', gab:'geben', geht:'gehen', geplant:'planen',
 geteilt:'teilen', gibt:'geben', gingen:'gehen', hat:'haben', hatte:'haben', heißt:'heissen', hört:'hören', hörten:'hören',
 isst:'essen', ist:'sein', kam:'kommen', kamen:'kommen', kann:'können', kauft:'kaufen', kommt:'kommen', kostet:'kosten',
 läuft:'laufen', legte:'legen', lernt:'lernen', liebt:'lieben', liegt:'liegen', liest:'lesen', machte:'machen',
 möchte:'mögen', möchten:'mögen', muss:'müssen', öffnet:'öffnen', öffnete:'öffnen', regnet:'regnen', ruft:'rufen',
 sagt:'sagen', schläft:'schlafen', schreibt:'schreiben', sieht:'sehen', sind:'sein', soll:'sollen', steht:'stehen',
 stellt:'stellen', sucht:'suchen', teilte:'teilen', trinkt:'trinken', war:'sein', wartet:'warten', wohnt:'wohnen',
 wollte:'wollen', wollten:'wollen', wurden:'werden', wünscht:'wünschen',
};

// Only the senses reviewed in these readings. Null means the catalogue teaches
// another meaning. Keep this independent of the learner's current vocabulary.
export const READING_SENSES = {
  sunday: { isst: 74 },
  berlin: { teilte: null },
  platform: { auf: null },
  cinema: { karten: null, läuft: null, möchten: null },
  parcel: { ihr: null },
  picnic: { morgen: 275, ihr: null, möchte: null, wie: null },
  unity: { geteilt: null },
  filter: { ihr: null, boden: null },
  training: { praxis: null },
};
