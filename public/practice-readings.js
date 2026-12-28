// Everyday stories are fictional. Each evidence span is highlighted verbatim after grading.
export const READINGS = {
 market: {
  title:'At the market', icon:'Shopping', level:'A1', topic:'Everyday', description:'A1 · Fruit for a cake',
  text:'Mia braucht Äpfel für einen Kuchen. Auf dem Markt kostet ein Kilo zwei Euro. Mia kauft zwei Kilo. Zu Hause backt sie mit Oma.',
  gloss:[
   ['brauchen', 'to need', 'braucht'],
   ['backen', 'to bake', 'backt'],
  ], followUp:'Ask the price of a fruit you like. Try “Was kostet ein Kilo …?”',
  items:[
   {id:'market-1', task:'Wie viel kostet ein Kilo Äpfel?', answer:'Zwei Euro', options:['Ein Euro','Vier Euro'], evidence:'Auf dem Markt kostet ein Kilo zwei Euro.', en:'At the market, a kilo costs two euros.', why:'The question asks about ein Kilo. Mia buys twice that amount.'},
   {id:'market-2', task:'Mit wem backt Mia?', answer:'Mit Oma', options:['Mit Mama','Mit Papa'], evidence:'Zu Hause backt sie mit Oma.', en:'At home she bakes with Grandma.', why:'Mit wem asks about the person joining her. Oma is a familiar word for Großmutter.'},
   {id:'market-3', task:'Name the fruit in the plural. “Für den Kuchen kauft Mia ___.”', answer:'Äpfel', evidence:'Mia braucht Äpfel für einen Kuchen.', en:'Mia needs apples for a cake.', why:'One apple is ein Apfel. The plural changes A to Ä.'},
  ],
 },
 platform: {
  title:'A change at the station', icon:'Travel', level:'A1', topic:'Everyday', description:'A1 · A message for a friend',
  text:'Ben wartet auf den Zug nach Köln. Er steht an Gleis drei. Heute fährt der Zug aber von Gleis fünf ab. Ben schreibt seiner Freundin eine Nachricht. Dann geht er zu Gleis fünf.',
  gloss:[
   ['warten auf', 'to wait for', 'wartet', 'auf'],
   ['das Gleis', 'track', 'gleis'],
   ['abfahren', 'to depart', 'abfahren'],
   ['seiner', 'his', 'seiner'],
  ], followUp:'Tell a friend where to meet. Begin “Ich warte an Gleis …”',
  items:[
   {id:'platform-1', task:'Wohin möchte Ben fahren?', answer:'Nach Köln', options:['Nach Bonn','Nach Berlin'], evidence:'Ben wartet auf den Zug nach Köln.', en:'Ben is waiting for the train to Cologne.', why:'Nach before a city gives the destination.'},
   {id:'platform-2', task:'Was macht Ben an Gleis drei?', answer:'Er schreibt seiner Freundin.', options:['Er kauft eine Fahrkarte.','Er ruft seine Freundin an.'], evidence:'Ben schreibt seiner Freundin eine Nachricht.', en:'Ben writes his friend a message.', why:'Schreibt signals a written message. Dann introduces what he does next.'},
   {id:'platform-3', task:'Write the track number as a word. “Der Zug fährt heute von Gleis ___ ab.”', answer:'fünf', evidence:'Heute fährt der Zug aber von Gleis fünf ab.', en:'Today, though, the train leaves from track five.', why:'Aber signals the change from the track where Ben was waiting.'},
  ],
 },
 scarf: {
  title:'A winter present', icon:'Clothing', level:'A1', topic:'Everyday', description:'A1 · A choice of colours',
  text:'Am Freitag hat Paul Geburtstag. Seine Schwester sucht ein Geschenk für ihn. Im Laden sieht sie einen roten und einen blauen Schal. Paul liebt Blau. Sie kauft den blauen Schal.',
  gloss:[
   ['das Geschenk', 'gift', 'geschenk'],
   ['der Schal', 'scarf', 'schal'],
   ['seine', 'his', 'seine'],
  ], followUp:'Suggest a present for a friend. Begin “Ich kaufe …”',
  items:[
   {id:'scarf-1', task:'Wer sucht ein Geschenk?', answer:'Pauls Schwester', options:['Pauls Vater','Pauls Freundin'], evidence:'Seine Schwester sucht ein Geschenk für ihn.', en:'His sister is looking for a present for him.', why:'Seine Schwester is doing the shopping. Für ihn tells you who will get the present.'},
   {id:'scarf-2', task:'Was kauft sie?', answer:'Einen blauen Schal', options:['Einen roten Schal','Eine blaue Jacke'], evidence:'Sie kauft den blauen Schal.', en:'She buys the blue scarf.', why:'Sieht introduces the two possibilities. Kauft tells you her final choice.'},
   {id:'scarf-3', task:'Supply the day of the week. “Paul hat am ___ Geburtstag.”', answer:'Freitag', evidence:'Am Freitag hat Paul Geburtstag.', en:'Paul’s birthday is on Friday.', why:'Use am with days of the week. Geburtstag haben means to have a birthday.'},
  ],
 },
 cat: {
  title:'Where is Mimi?', icon:'Home', level:'A1', topic:'Everyday', description:'A1 · A search around the house',
  text:'Lena sucht ihre Katze Mimi. Das Fenster in der Küche ist offen. Lena geht in den Garten und ruft Mimi. Da hört sie ein Geräusch im Haus. Mimi schläft unter dem Tisch in der Küche.',
  gloss:[
   ['das Geräusch', 'noise', 'geräusch'],
   ['rufen', 'to call out', 'ruft'],
   ['ihre', 'her', 'ihre'],
  ], followUp:'Say where a pet might sleep. Try “Die Katze schläft neben …”',
  items:[
   {id:'cat-1', task:'Wo ruft Lena ihre Katze?', answer:'Im Garten', options:['In der Küche','Im Bad'], evidence:'Lena geht in den Garten und ruft Mimi.', en:'Lena goes into the garden and calls Mimi.', why:'In den Garten describes where Lena goes. Im Garten describes where she is when she calls.'},
   {id:'cat-2', task:'Wo schläft Mimi?', answer:'Unter dem Tisch', options:['Auf dem Tisch','Unter dem Bett'], evidence:'Mimi schläft unter dem Tisch in der Küche.', en:'Mimi is asleep under the kitchen table.', why:'Unter describes a position below something. Dem Tisch is dative here because it tells you where Mimi is.'},
   {id:'cat-3', task:'What is open? Use the noun from the story. “Das ___ in der Küche ist offen.”', answer:'Fenster', evidence:'Das Fenster in der Küche ist offen.', en:'The kitchen window is open.', why:'Das Fenster is a window. Offen describes its state.'},
  ],
 },
 park: {
  title:'An afternoon outside', icon:'Hobbies', level:'A1', topic:'Everyday', description:'A1 · Plans after school',
  text:'Nach der Schule treffen sich Amir und Jo im Park. Amir bringt einen Ball mit. Jo hat zwei Flaschen Wasser dabei. Sie spielen eine Stunde Fußball. Um fünf Uhr fahren sie mit dem Rad nach Hause.',
  gloss:[
   ['sich treffen', 'to meet up', 'sich treffen'],
   ['dabeihaben', 'to have with you', 'dabeihaben'],
  ], followUp:'Invite a friend to play a sport. Start with “Hast du nach der Schule Zeit für …?”',
  items:[
   {id:'park-1', task:'Was bringt Amir mit?', answer:'Einen Ball', options:['Zwei Flaschen Wasser','Eine Tasche'], evidence:'Amir bringt einen Ball mit.', en:'Amir brings a ball along.', why:'Bringt and mit belong together. The person named before bringt is carrying the ball.'},
   {id:'park-2', task:'Wie lange spielen die beiden Fußball?', answer:'Eine Stunde', options:['Zwei Stunden','Fünf Stunden'], evidence:'Sie spielen eine Stunde Fußball.', en:'They play football for an hour.', why:'Wie lange asks for a duration. Um fünf Uhr gives a time on the clock.'},
   {id:'park-3', task:'Use the short word for bicycle from the story. “Wir fahren mit dem ___ nach Hause.”', answer:'Rad', evidence:'Um fünf Uhr fahren sie mit dem Rad nach Hause.', en:'At five they cycle home.', why:'Mit dem Rad fahren is a common way to say you travel by bike.'},
  ],
 },
 cinema: {
  title:'A night at the cinema', icon:'Time', level:'A2', topic:'Everyday', description:'A2 · Finding a time that works',
  text:'Nils und Eva möchten am Samstag ins Kino gehen. Der Film läuft um sechs und um acht. Eva muss bis sieben arbeiten.\n\nDeshalb kauft Nils zwei Karten für acht Uhr. Eva kommt direkt von der Arbeit. Die beiden treffen sich eine Viertelstunde vor dem Film am Eingang.',
  gloss:[
   ['der Film läuft', 'the film is showing', 'film', 'läuft'],
   ['die Viertelstunde', 'quarter of an hour', 'viertelstunde'],
   ['Karten', 'tickets', 'karten'],
   ['möchten', 'would like', 'möchten'],
  ], followUp:'Agree on a meeting time. Start with “Treffen wir uns um …?”',
  items:[
   {id:'cinema-1', task:'Warum gehen die beiden erst um acht ins Kino?', answer:'Eva arbeitet bis sieben.', options:['Um sechs gibt es keine Karten mehr.','Nils muss bis sieben arbeiten.'], evidence:'Eva muss bis sieben arbeiten.', en:'Eva has to work until seven.', why:'Bis introduces the end of Eva’s shift. Deshalb links it to the choice of film time.'},
   {id:'cinema-2', task:'Wann treffen sich Nils und Eva?', answer:'Um Viertel vor acht', options:['Um Viertel nach acht','Um halb acht'], evidence:'Deshalb kauft Nils zwei Karten für acht Uhr. Eva kommt direkt von der Arbeit. Die beiden treffen sich eine Viertelstunde vor dem Film am Eingang.', en:'So Nils buys two tickets for eight. Eva comes straight from work. The two meet at the entrance a quarter of an hour before the film.', why:'The film starts at eight. A quarter of an hour earlier is 7.45.'},
   {id:'cinema-3', task:'Where will they meet? Complete the message with the place in the story. “Ich warte am ___.”', answer:'Eingang', evidence:'am Eingang', en:'at the entrance', why:'Am is short for an dem. Use am Eingang to arrange a meeting at the entrance.'},
  ],
 },
 parcel: {
  title:'A parcel next door', icon:'Home', level:'A2', topic:'Everyday', description:'A2 · A note in the letterbox',
  text:'Als Sara nach Hause kommt, findet sie einen Zettel im Briefkasten. Ihr Nachbar Herr Krause hat ein Paket für sie angenommen. Er wohnt im zweiten Stock.\n\nSara klingelt bei ihm, aber niemand öffnet. Später ruft Herr Krause Sara an. Jetzt kann Sara das Paket abholen.',
  gloss:[
   ['der Zettel', 'note', 'zettel'],
   ['annehmen', 'to accept', 'angenommen'],
   ['abholen', 'to collect', 'abholen'],
   ['ihr', 'her', 'ihr'],
  ], followUp:'Thank a neighbour. Begin “Vielen Dank für …”',
  items:[
   {id:'parcel-1', task:'Was findet Sara im Briefkasten?', answer:'Einen Zettel', options:['Ein Paket','Einen Schlüssel'], evidence:'Als Sara nach Hause kommt, findet sie einen Zettel im Briefkasten.', en:'When Sara comes home, she finds a note in the letterbox.', why:'The first part tells you when she arrives. Findet introduces what she discovers.'},
   {id:'parcel-2', task:'Was macht Herr Krause später?', answer:'Er ruft Sara an.', options:['Er bringt das Paket zu Sara.','Er schreibt eine E-Mail.'], evidence:'Später ruft Herr Krause Sara an.', en:'Later Mr Krause calls Sara.', why:'Ruft … an comes from anrufen, to phone someone. Später places the call after Sara rings the bell.'},
   {id:'parcel-3', task:'Use the floor number from the story in words. “Herr Krause wohnt im ___ Stock.”', answer:'zweiten', evidence:'Er wohnt im zweiten Stock.', en:'He lives on the second floor.', why:'Im zweiten Stock means on the second floor. After im, the ordinal ends in -en.'},
  ],
 },
 picnic: {
  title:'A change of plan', icon:'Weather', level:'A2', topic:'Everyday', description:'A2 · A birthday by the lake',
  text:'Zum Geburtstag möchte Kim mit Freunden am See feiern. Am Morgen regnet es so stark, dass Kim das Picknick absagt.\n\nZum Glück hat ihr Bruder eine Idee. Er stellt einen großen Tisch ins Wohnzimmer. Die Gäste bringen wie geplant Salat und Brot mit. Am Ende tanzen alle in der Küche.',
  gloss:[
   ['absagen', 'to cancel', 'absagt'],
   ['zum Glück', 'luckily', 'zum glück'],
   ['wie geplant', 'as planned', 'wie', 'geplant'],
   ['ihr', 'her', 'ihr'],
   ['möchte', 'would like', 'möchte'],
  ], followUp:'Move a party indoors. Begin “Es regnet. Kommt doch …”',
  items:[
   {id:'picnic-1', task:'Warum sagt Kim das Picknick ab?', answer:'Es regnet stark.', options:['Ihr Bruder ist krank.','Die Gäste haben keine Zeit.'], evidence:'Am Morgen regnet es so stark, dass Kim das Picknick absagt.', en:'In the morning it rains so hard that Kim cancels the picnic.', why:'So … dass links the heavy rain to its consequence.'},
   {id:'picnic-2', task:'Wohin stellt Kims Bruder den Tisch?', answer:'Ins Wohnzimmer', options:['In die Küche','In den Garten'], evidence:'Er stellt einen großen Tisch ins Wohnzimmer.', en:'He puts a large table in the living room.', why:'Ins is short for in das. With stellt it gives the destination of the table.'},
   {id:'picnic-3', task:'Name the room where the party ends. “Am Ende tanzen alle in der ___.”', answer:'Küche', evidence:'Am Ende tanzen alle in der Küche.', en:'At the end everyone dances in the kitchen.', why:'Am Ende introduces the last event. In der Küche describes where it happens.'},
  ],
 },
 shift: {
  title:'Swapping shifts', icon:'Work', level:'A2', topic:'Everyday', description:'A2 · Helping a colleague',
  text:'Am Montag soll Leo morgens in der Bäckerei arbeiten. Er hat aber um neun einen Termin beim Zahnarzt. Deshalb fragt er seine Kollegin Ina, ob sie mit ihm tauschen kann.\n\nIna sagt ja und übernimmt die Frühschicht. Dafür arbeitet Leo am Nachmittag bis sechs Uhr. So muss er den Termin nicht absagen.',
  gloss:[
   ['tauschen', 'to swap', 'tauschen'],
   ['übernehmen', 'to take over', 'übernimmt'],
   ['dafür', 'in return', 'dafür'],
   ['seine', 'his', 'seine'],
  ], followUp:'Ask a colleague for a favour. Begin “Kannst du am Montag …?”',
  items:[
   {id:'shift-1', task:'Warum möchte Leo tauschen?', answer:'Er muss zum Zahnarzt.', options:['Er hat einen Deutschkurs.','Er möchte länger schlafen.'], evidence:'Er hat aber um neun einen Termin beim Zahnarzt.', en:'But he has a dentist’s appointment at nine.', why:'Beim is short for bei dem. Ein Termin beim Zahnarzt is a dentist’s appointment.'},
   {id:'shift-2', task:'Wer arbeitet am Montagmorgen nach dem Tausch?', answer:'Ina', options:['Leo','Ina und Leo zusammen'], evidence:'Ina sagt ja und übernimmt die Frühschicht.', en:'Ina agrees and takes the early shift.', why:'Früh means early. The person who takes the Frühschicht works in the morning.'},
   {id:'shift-3', task:'Copy the finishing time from the story. “Leo arbeitet am Montag bis ___ Uhr.”', answer:'sechs', evidence:'Dafür arbeitet Leo am Nachmittag bis sechs Uhr.', en:'In return Leo works in the afternoon until six.', why:'Bis marks the end of the shift. Um neun gives the time of the appointment.'},
  ],
 },
 states: {
  title:'Cities on the map', icon:'City', level:'A1', topic:'Culture', description:'A1 · A closer look at Germany’s states',
  text:'Deutschland hat sechzehn Bundesländer. Bayern ist besonders groß. Bremen ist das kleinste Bundesland. Bremen, Hamburg und Berlin sind Stadtstaaten. Berlin ist auch die Hauptstadt von Deutschland.',
  gloss:[
   ['das Bundesland', 'federal state', 'bundesland', 'bundesländer'],
   ['der Stadtstaat', 'city-state', 'stadtstaaten'],
  ],
  followUp:'Introduce a capital city. Try “Die Hauptstadt von … ist …”',
  source:'Deutschland.de', url:'https://www.deutschland.de/de/topic/politik/deutschland-die-foederale-republik', checked:'2026-12-26',
  items:[
   {id:'states-1', task:'Welches Bundesland ist am kleinsten?', answer:'Bremen', options:['Bayern','Berlin'], evidence:'Bremen ist das kleinste Bundesland.', en:'Bremen is the smallest federal state.', why:'Am kleinsten and das kleinste both express the smallest size. The second form comes before a noun.'},
   {id:'states-2', task:'Welcher Stadtstaat ist auch die Hauptstadt von Deutschland?', answer:'Berlin', options:['Bremen','Hamburg'], evidence:'Berlin ist auch die Hauptstadt von Deutschland.', en:'Berlin is also the capital of Germany.', why:'Auch adds a second role for Berlin. Hauptstadt means capital city.'},
   {id:'states-3', task:'Write the number as a word. “Deutschland hat ___ Bundesländer.”', answer:'sechzehn', evidence:'Deutschland hat sechzehn Bundesländer.', en:'Germany has sixteen federal states.', why:'Sechs loses the final s in sechzehn. The ending -zehn signals a number in the teens.'},
  ],
 },
 dumplings: {
  title:'A sweet surprise', icon:'Food', level:'A1', topic:'Culture', description:'A1 · A summer dish in Austria',
  text:'In Österreich heißen Aprikosen auch Marillen. Im Sommer gibt es dort Marillenknödel. In jedem Knödel steckt eine ganze Aprikose. Die Knödel gibt es als Hauptgericht oder als Nachtisch.',
  gloss:[
   ['es gibt', 'you can get', 'es gibt'],
   ['die Aprikose', 'apricot', 'aprikose', 'aprikosen'],
   ['der Knödel', 'dumpling', 'knödel'],
   ['das Hauptgericht', 'main course', 'hauptgericht'],
   ['der Nachtisch', 'dessert', 'nachtisch'],
   ['der Marillenknödel', 'apricot dumpling', 'marillenknödel'],
  ],
  followUp:'Order a dessert in German. Begin “Als Nachtisch möchte ich …”',
  source:'Austrian National Tourist Office', url:'https://b2b.austria.info/en-us/media/story-ideas/6-austrian-foods-to-know/', checked:'2026-12-26',
  items:[
   {id:'dumplings-1', task:'Wann gibt es laut Text Marillenknödel?', answer:'Im Sommer', options:['Im Winter','Im Frühling'], evidence:'Im Sommer gibt es dort Marillenknödel.', en:'In summer you can get apricot dumplings there.', why:'Im introduces the season. Dort points back to Austria.'},
   {id:'dumplings-2', task:'Was steckt in einem Knödel?', answer:'Eine ganze Aprikose', options:['Eine halbe Aprikose','Ein ganzer Apfel'], evidence:'In jedem Knödel steckt eine ganze Aprikose.', en:'There is a whole apricot inside each dumpling.', why:'Ganze describes the whole fruit. Jedem means each one.'},
   {id:'dumplings-3', task:'Use the Austrian word from the text. “Aprikosen heißen auch ___.”', answer:'Marillen', evidence:'In Österreich heißen Aprikosen auch Marillen.', en:'In Austria apricots are also called Marillen.', why:'Die Marille is singular. Die Marillen is plural, like die Aprikosen.'},
  ],
 },
 river: {
  title:'A ride above the water', icon:'Travel', level:'A1', topic:'Culture', description:'A1 · An unusual train in Wuppertal',
  text:'In Wuppertal gibt es eine Schwebebahn. Die Wagen hängen hoch in der Luft. In Vohwinkel fährt die Bahn über der Straße. Dann fährt sie über einem Fluss. Er heißt Wupper.',
  gloss:[
   ['es gibt', 'there is', 'es gibt'],
   ['die Schwebebahn', 'suspension railway', 'schwebebahn'],
   ['hängen', 'to hang', 'hängen'],
  ],
  followUp:'Name a river near you. Begin “Der Fluss heißt …”',
  source:'Wuppertaler Stadtwerke', url:'https://schwebebahn.de/cms/uploads/WSW_Schwebebahn_Flyer_Schwebebahn_Auf_Tour_14b1548441.pdf#page=2', checked:'2026-12-26',
  items:[
   {id:'river-1', task:'Wo gibt es die Schwebebahn aus dem Text?', answer:'In Wuppertal', options:['In Dresden','In München'], evidence:'In Wuppertal gibt es eine Schwebebahn.', en:'There is a suspension railway in Wuppertal.', why:'In gives the location. Es gibt introduces what you can find there.'},
   {id:'river-2', task:'Was ist in Vohwinkel unter der Bahn?', answer:'Eine Straße', options:['Ein See','Ein Wald'], evidence:'In Vohwinkel fährt die Bahn über der Straße.', en:'In Vohwinkel the train travels above the street.', why:'Über der Straße describes the train’s position. The street is below it.'},
   {id:'river-3', task:'Supply the name. “Der Fluss heißt ___.”', answer:'Wupper', evidence:'Dann fährt sie über einem Fluss. Er heißt Wupper.', en:'Then it travels above a river. The river is called the Wupper.', why:'Er refers to der Fluss. Sie in the previous sentence refers to die Bahn.'},
  ],
 },
 signs: {
  title:'Reading the signs', icon:'Prepositions', level:'A1', topic:'Culture', description:'A1 · Languages in South Tyrol',
  text:'Südtirol liegt in Italien. Dort gibt es drei Amtssprachen. Das sind Deutsch, Italienisch und Ladinisch. Auf vielen Straßenschildern stehen Wörter in zwei Sprachen. Manchmal sind es sogar drei.',
  gloss:[
   ['es gibt', 'there are', 'es gibt'],
   ['die Amtssprache', 'official language', 'amtssprachen'],
   ['das Straßenschild', 'street sign', 'straßenschildern'],
   ['Italienisch', 'Italian', 'italienisch'],
  ],
  followUp:'Describe a sign near your home. Try “Auf dem Schild steht …”',
  source:'IDM Südtirol', url:'https://www.suedtirol.info/en/en/information/about-south-tyrol/language-diversity', checked:'2026-12-26',
  items:[
   {id:'signs-1', task:'In welchem Land liegt Südtirol?', answer:'In Italien', options:['In Österreich','In Deutschland'], evidence:'Südtirol liegt in Italien.', en:'South Tyrol is in Italy.', why:'When talking about a place, liegen tells you where it is located.'},
   {id:'signs-2', task:'Wo sieht man laut Text mehrere Sprachen?', answer:'Auf Straßenschildern', options:['Auf Briefmarken','Auf Fahrkarten'], evidence:'Auf vielen Straßenschildern stehen Wörter in zwei Sprachen.', en:'Many street signs have words in two languages.', why:'Stehen can describe words printed on something. Auf tells you where to look.'},
   {id:'signs-3', task:'Complete the list of official languages. “Deutsch, Italienisch und ___.”', answer:'Ladinisch', evidence:'Das sind Deutsch, Italienisch und Ladinisch.', en:'They are German, Italian and Ladin.', why:'Ladinisch is the German name of the language Ladin. Und introduces the last item in the list.'},
  ],
 },
 unity: {
  title:'A bell at midnight', icon:'Time', level:'A2', topic:'Culture', description:'A2 · German reunification in 1990',
  text:'Viele Jahre lang war Deutschland geteilt. Am 3. Oktober 1990 wurden die beiden deutschen Staaten wieder ein Land.\n\nIn Berlin feierten viele Menschen vor dem Reichstag die deutsche Einheit. Um Mitternacht hörten sie die Freiheitsglocke. Über dem Reichstag gab es ein Feuerwerk.',
  gloss:[
   ['es gab', 'there was', 'es gab'],
   ['geteilt', 'divided', 'geteilt'],
   ['die Einheit', 'unity', 'einheit'],
   ['das Feuerwerk', 'fireworks', 'feuerwerk'],
   ['die Freiheitsglocke', 'Freedom Bell', 'freiheitsglocke'],
  ],
  followUp:'Describe the night in two steps. Start with “Um Mitternacht …” and continue with “Über dem Reichstag …”',
  source:'German Federal Government', url:'https://www.bundesregierung.de/breg-de/schwerpunkte/deutsche-einheit/die-einheit-ist-wirklichkeit-432814', checked:'2026-12-26',
  items:[
   {id:'unity-1', task:'Wann wurden die beiden Staaten wieder ein Land?', answer:'Am 3. Oktober 1990', options:['Am 3. Oktober 1989','Am 9. November 1990'], evidence:'Am 3. Oktober 1990 wurden die beiden deutschen Staaten wieder ein Land.', en:'On 3 October 1990 the two German states became one country again.', why:'Wurden is the past form of werden here. Wieder means again.'},
   {id:'unity-2', task:'Was hörten die Menschen um Mitternacht laut Text?', answer:'Die Freiheitsglocke', options:['Ein Klavier','Eine Gitarre'], evidence:'Um Mitternacht hörten sie die Freiheitsglocke.', en:'At midnight they heard the Freedom Bell.', why:'Hörten is the past tense of hören. Sie refers to the people celebrating outside.'},
   {id:'unity-3', task:'Name the building below the fireworks. “Über dem ___ gab es ein Feuerwerk.”', answer:'Reichstag', evidence:'Über dem Reichstag gab es ein Feuerwerk.', en:'There were fireworks above the Reichstag.', why:'The Reichstag is a parliament building in Berlin. Es gab is the past of es gibt.'},
  ],
 },
 filter: {
  title:'An idea for better coffee', icon:'Food', level:'A2', topic:'Culture', description:'A2 · An invention in Dresden',
  text:'Melitta Bentz wollte Kaffee ohne Kaffeesatz in der Tasse. Im Jahr 1908 hatte sie in Dresden eine Idee.\n\nMit einem Hammer und einem Nagel machte sie Löcher in den Boden eines Topfes. Dann legte sie ein Stück Papier hinein. Das Papier kam aus dem Schulheft ihres Sohnes. So entstand ihr Kaffeefilter.',
  gloss:[
   ['der Kaffeesatz', 'coffee grounds', 'kaffeesatz'],
   ['der Nagel', 'nail', 'nagel'],
   ['das Schulheft', 'school exercise book', 'schulheft'],
   ['ihr / ihres', 'her', 'ihr', 'ihres'],
   ['der Boden', 'bottom of a container', 'boden'],
  ],
  followUp:'Describe the first step of the experiment. Begin “Zuerst nahm sie …”',
  source:'German Patent and Trade Mark Office', url:'https://www.dpma.de/docs/postergalerieneu/14_kaffeefilter.pdf', checked:'2026-12-26',
  items:[
   {id:'filter-1', task:'Womit machte Melitta Bentz die Löcher?', answer:'Mit einem Hammer und einem Nagel', options:['Mit einem Messer','Mit einer Schere'], evidence:'Mit einem Hammer und einem Nagel machte sie Löcher in den Boden eines Topfes.', en:'She used a hammer and a nail to make holes in the bottom of a pot.', why:'Womit asks what she used. Mit introduces both tools.'},
   {id:'filter-2', task:'Woher kam das Papier?', answer:'Aus dem Schulheft ihres Sohnes', options:['Aus einer Zeitung','Aus einem Brief'], evidence:'Das Papier kam aus dem Schulheft ihres Sohnes.', en:'The paper came from her son’s exercise book.', why:'Aus tells us the source. Ihres Sohnes tells us whose exercise book it was.'},
   {id:'filter-3', task:'Use the compound noun from the last sentence. “So entstand ihr ___.”', answer:'Kaffeefilter', evidence:'So entstand ihr Kaffeefilter.', en:'That is how her coffee filter came about.', why:'So means in this way. Entstand is the past tense of entstehen, to come into being.'},
  ],
 },
 training: {
  title:'Two places to learn', icon:'Work', level:'A2', topic:'Culture', description:'A2 · Vocational training in Germany',
  text:'Bei einer dualen Ausbildung in Deutschland lernt man an zwei Orten. Im Betrieb lernt man den Beruf in der Praxis. In der Berufsschule lernt man die Theorie.\n\nOft ist man ein oder zwei Tage pro Woche in der Schule. An den anderen Arbeitstagen ist man im Betrieb. Der Betrieb bezahlt die Auszubildenden jeden Monat.',
  gloss:[
   ['die Ausbildung', 'vocational training', 'ausbildung'],
   ['der Betrieb', 'company', 'betrieb'],
   ['die Berufsschule', 'vocational school', 'berufsschule'],
   ['die Auszubildenden', 'trainees', 'auszubildenden'],
   ['in der Praxis', 'in practice', 'praxis'],
   ['anderen', 'other', 'anderen'],
  ],
  followUp:'Name a profession you would like to try. Start with “Ich würde gern eine Ausbildung als … machen.”',
  source:'Make it in Germany', url:'https://www.make-it-in-germany.com/en/study-vocational-training/training-in-germany/what-is-it', checked:'2026-12-26',
  items:[
   {id:'training-1', task:'Wo lernt man laut Text die Theorie?', answer:'In der Berufsschule', options:['In der Bibliothek','An der Universität'], evidence:'In der Berufsschule lernt man die Theorie.', en:'You learn the theory at vocational school.', why:'The word Berufsschule combines Beruf, a profession, and Schule, a school.'},
   {id:'training-2', task:'Wie oft bezahlt der Betrieb die Auszubildenden?', answer:'Jeden Monat', options:['Jede Woche','Jeden Tag'], evidence:'Der Betrieb bezahlt die Auszubildenden jeden Monat.', en:'The company pays the trainees every month.', why:'Wie oft asks about frequency. Jeden Monat means every month.'},
   {id:'training-3', task:'Use the number word from the first sentence. “Man lernt an ___ Orten.”', answer:'zwei', evidence:'Bei einer dualen Ausbildung in Deutschland lernt man an zwei Orten.', en:'In dual vocational training in Germany you learn in two places.', why:'Dual refers to the two parts of the training. An zwei Orten describes the two places where it happens.'},
  ],
 },
};
