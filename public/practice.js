// Optional short rounds. Lesson IDs appear in the answer log. Evidence is a literal span of the passage.
export const LESSONS = {
 cafe: {
  title:'Listen and understand', icon:'Food', description:'At the café · hear an order, catch a detail and reply',
  items:[
   {clip:1, de:'Ich möchte einen Tee ohne Zucker.', en:'I’d like a tea without sugar.', task:'What would they like?', answer:'Tea without sugar', options:['Tea with sugar','Coffee without sugar'], english:true, why:'Ohne means “without”.'},
   {clip:2, de:'Ich nehme ein Stück Apfelkuchen.', en:'I’ll have a slice of apple cake.', task:'What are they ordering?', answer:'A slice of apple cake', options:['A slice of chocolate cake','A glass of apple juice'], english:true, why:'Ein Stück is one piece. Kuchen means cake.'},
   {clip:3, de:'Der Kaffee kostet drei Euro. Der Kuchen kostet vier Euro.', en:'The coffee costs three euros. The cake costs four euros.', task:'Was kostet der Kuchen?', german:true, answer:'4 €', options:['3 €','7 €'], why:'Listen for the price after der Kuchen.'},
   {clip:4, de:'Wir öffnen um acht Uhr und schließen um sechs.', en:'We open at eight and close at six.', task:'Wann öffnet das Café?', german:true, answer:'Um acht Uhr.', options:['Um sechs Uhr.','Um sieben Uhr.'], why:'Öffnen means to open. Schließen means to close.'},
   {clip:5, de:'Hier oder zum Mitnehmen?', en:'For here or to go?', task:'You want to take your drink away. How do you reply?', answer:'Zum Mitnehmen, bitte.', options:['Für hier, bitte.','Mit Milch, bitte.'], why:'Zum Mitnehmen means “to go”.'},
   {clip:6, de:'Möchten Sie noch etwas?', en:'Would you like anything else?', task:'You’ve finished ordering. What do you say?', answer:'Nein, danke. Das ist alles.', options:['Ja, noch einen Tee, bitte.','Was kostet der Kuchen?'], why:'Das ist alles means “that’s all”.'},
  ],
 },
 sentences: {
  title:'Sentence workshop', icon:'Verbs', description:'Fill gaps, fix a mistake and rewrite sentences',
  items:[
   {task:'Choose the word that fits.', de:'Ich habe Hunger. Ich möchte etwas ___.', answer:'essen', options:['trinken','lesen','kaufen'], en:'I’m hungry. I’d like something to eat.', why:'Hunger tells you the speaker wants to eat.'},
   {task:'Choose the word that fits.', de:'Der Zug fährt gleich ab. Wir müssen zum ___.', answer:'Bahnhof', options:['Schwimmbad','Supermarkt','Hotel'], en:'The train leaves soon. We have to go to the station.', why:'Der Zug is the clue. Trains leave from the station.'},
   {task:'Use each word once.', de:'Heute ___ ich früh aufgestanden. Dann habe ich Kaffee ___ und bin zur Arbeit ___.', gaps:['bin','getrunken','gefahren'], en:'Today I got up early. Then I drank coffee and went to work.', why:'Ich bin pairs with aufgestanden. Habe … getrunken describes the drink and bin … gefahren describes the trip.'},
   {task:'Select the incorrect word, then type its replacement.', de:'Ich habe gestern nach Berlin gefahren.', error:'habe', answer:'bin', en:'I went to Berlin yesterday.', why:'For a journey to a destination, fahren takes sein in the Perfekt.'},
   {task:'Rewrite in the Perfekt. Start with Ich.', de:'Ich kaufe Brot.', retryHint:'Put the helper after the subject. Which form of the action verb belongs at the end?', answer:'Ich habe Brot gekauft.', en:'I bought bread.', why:'Put habe second and the participle gekauft at the end.'},
   {task:'Make this negative using kein.', de:'Ich habe ein Auto.', retryHint:'Replace the article. Keep its ending for a neuter direct object.', answer:'Ich habe kein Auto.', en:'I don’t have a car.', why:'Kein replaces ein before the neuter noun Auto.'},
   {task:'Rewrite in the plural. Keep the definite article.', de:'Das Kind spielt.', retryHint:'Check all three words. The article, noun and verb must agree in number.', answer:'Die Kinder spielen.', en:'The children are playing.', why:'The plural uses die, Kinder and the verb ending -en.'},
   {task:'Make a yes/no question. Start with the verb.', de:'Du wohnst hier.', retryHint:'Swap the subject and verb. Keep the place word last.', answer:'Wohnst du hier?', en:'Do you live here?', why:'Put the verb before the subject in a yes/no question.'},
   {task:'Replace Ich with Er and adjust the verb.', de:'Ich fahre nach Hause.', retryHint:'With the new subject, check both the vowel and the ending of the verb.', answer:'Er fährt nach Hause.', en:'He’s going home.', why:'Fahren changes a to ä with du and er, sie or es.'},
  ],
 },
 neighbours: {
  title:'New neighbours', icon:'Home', description:'A1 · A German housewarming tradition',
  text:'Lea und Sam sind neu im Haus. Ihre Nachbarin kommt zu Besuch. Sie bringt Brot und Salz mit. Das ist ein alter Brauch. Sie wünscht den beiden Glück im neuen Zuhause.',
  gloss:'der Brauch · custom', followUp:'Greet a new neighbour. Try “Willkommen im Haus!”',
  source:'German Commission for UNESCO', url:'https://www.unesco.de/staette/deutsche-brotkultur/',
  items:[
   {task:'Wer kommt zu Besuch?', answer:'Die Nachbarin', options:['Der Vermieter','Die Schwester'], evidence:'Ihre Nachbarin kommt zu Besuch.', en:'Their neighbour comes to visit.', why:'Zu Besuch kommen means to come for a visit.'},
   {task:'Was bringt sie mit?', answer:'Brot und Salz', options:['Milch und Brot','Salz und Zucker'], evidence:'Sie bringt Brot und Salz mit.', en:'She brings bread and salt.', why:'Bringt … mit comes from mitbringen. Some people give bread and salt to wish new neighbours good luck.'},
   {task:'Welcome the new neighbours. Complete “Willkommen im ___!”', answer:'Haus', evidence:'neu im Haus', en:'new to the building', why:'Im combines in and dem. The noun is das Haus.'},
  ],
 },
 berlin: {
  title:'One evening in Berlin', icon:'City', description:'A2 · The border opens in 1989',
  text:'Viele Jahre lang teilte eine Mauer Berlin. Am Abend des 9. November 1989 kamen viele Menschen aus Ost-Berlin zur Bornholmer Straße. Sie wollten nach West-Berlin. Noch am selben Abend öffnete sich dort die Grenze. Die Menschen gingen über die Brücke.',
  gloss:'die Grenze · border · die Brücke · bridge', followUp:'Retell the evening in order. Start with “Zuerst kamen die Menschen …”, then use “danach” and “zum Schluss”.',
  source:'City of Berlin', url:'https://www.berlin.de/landesdenkmalamt/denkmale/highlight-berliner-mauer/mauer-denkmale/bornholmer-strasse-647238.php',
  items:[
   {task:'Wohin wollten die Menschen?', answer:'Nach West-Berlin', options:['Nach Ost-Berlin','Nach Hamburg'], evidence:'Sie wollten nach West-Berlin.', en:'They wanted to go to West Berlin.', why:'Nach gives the destination. Aus gives the starting point.'},
   {task:'Was passierte an diesem Abend?', answer:'Die Grenze öffnete sich.', options:['Eine neue Mauer entstand.','Die Brücke wurde geschlossen.'], evidence:'Noch am selben Abend öffnete sich dort die Grenze.', en:'The border opened there that same evening.', why:'Am selben Abend means that very evening.'},
   {task:'What happened after the border opened? Complete “Die Menschen gingen über die ___.”', answer:'Brücke', evidence:'Die Menschen gingen über die Brücke.', en:'The people crossed the bridge.', why:'Über die Brücke describes movement across the bridge.'},
  ],
 },
 swiss: {
  title:'German in Switzerland', icon:'Travel', description:'A2 · Spoken dialects and written German',
  text:'In der Schweiz gibt es vier Landessprachen. In der Deutschschweiz sprechen viele Menschen im Alltag Schweizerdeutsch. Das klingt in Bern anders als in Zürich. In Zeitungen liest man meistens Standarddeutsch.',
  gloss:'im Alltag · in everyday life', followUp:'Which languages do you hear where you live? Finish “In meiner Stadt hört man oft …”',
  source:'Swiss Federal Department of Foreign Affairs', url:'https://www.aboutswitzerland.eda.admin.ch/en/languages-and-dialects',
  items:[
   {task:'Was sprechen viele Menschen in der Deutschschweiz im Alltag?', answer:'Schweizerdeutsch', options:['Französisch','Italienisch'], evidence:'In der Deutschschweiz sprechen viele Menschen im Alltag Schweizerdeutsch.', en:'Many people in German-speaking Switzerland speak Swiss German in everyday life.', why:'Schweizerdeutsch covers several dialects. They sound different from place to place.'},
   {task:'Was liest man dort meistens in Zeitungen?', answer:'Standarddeutsch', options:['Schweizerdeutsch','Englisch'], evidence:'In Zeitungen liest man meistens Standarddeutsch.', en:'Newspapers usually use Standard German.', why:'Meistens means usually.'},
   {task:'Write the number as a word. “Die Schweiz hat ___ Landessprachen.”', answer:'vier', evidence:'vier Landessprachen', en:'four national languages', why:'Landessprachen combines Land and Sprachen.'},
  ],
 },
 sunday: {
  title:'Sunday breakfast', icon:'Time', description:'A1 · A slow morning with Anna’s family',
  text:'Anna steht normalerweise um sieben Uhr auf. Heute ist Sonntag. Sie bleibt bis neun Uhr im Bett. Dann frühstückt sie mit ihrer Familie. Sie isst Brot mit Honig und trinkt Tee.',
  gloss:'bleiben · to stay', followUp:'Describe your breakfast. Start with “Zum Frühstück esse ich …”',
  items:[
   {task:'Wann steht Anna heute auf?', answer:'Um neun Uhr', options:['Um sieben Uhr','Um acht Uhr'], evidence:'Sie bleibt bis neun Uhr im Bett.', en:'She stays in bed until nine.', why:'Bis means until. Sunday is different from her usual routine.'},
   {task:'Mit wem frühstückt Anna?', answer:'Mit ihrer Familie', options:['Mit Freunden','Mit ihrer Nachbarin'], evidence:'Dann frühstückt sie mit ihrer Familie.', en:'Then she has breakfast with her family.', why:'Mit wem asks who is with her.'},
   {task:'Complete the sentence. “Anna isst Brot mit ___.”', answer:'Honig', evidence:'Brot mit Honig', en:'bread with honey', why:'Mit names what goes with the bread.'},
  ],
 },
};
