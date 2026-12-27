# Exercises, missions and learning about Germany

**1B.1, 1C and Phase 2 are implemented.** [1B.2](#1b2-second-content-batch) is the next planned content expansion. A German speaker should review the exercises before wider publication. The learning outcomes below still need evaluation.

## Roadmap at a glance

| Phase | First thing to try | What would justify expanding it? |
| --- | --- | --- |
| [1A. Exercise mechanics](#phase-1a-exercise-mechanics) | Six café listening questions, nine sentence exercises and four readings | Learners can complete a short round and explain what helped them answer. |
| [G1. Correct the guidance](#g1-correct-the-guidance) | Match short feedback and theory to the exercises | No example contradicts its own rule. |
| [G2. Explain the decision](#g2-explain-the-decision) | Give each topic a short decision guide and contrasting examples | Learners can explain which clue decides a new example. |
| [G3. Improve retry hints](#g3-improve-retry-hints) | Point to a useful clue after a first miss | Learners can correct the mistake without seeing the answer. |
| [G4. Check the full bank](#g4-check-the-full-bank) | Test the hints, examples and scoring before 1B | Every exercise has appropriate guidance, including prompts without gaps. |
| [1B.1. First content batch](#phase-1b-content-expansion) | Grow to 50 listening questions, 100 sentence exercises and 20 readings | Learners understand a fresh example a week later. |
| [1C. Exercise selection](#phase-1c-exercise-selection) | Build short rounds by level, topic and recent mistakes | Learners improve on fresh questions without seeing the same few items repeatedly. |
| [1B.2. Second content batch](#1b2-second-content-batch) | Reach 100 listening questions, 250 sentence exercises and 40 readings | Learners can apply what they practised to unfamiliar questions a week later. |
| [2. Recognise and recall](#phase-2-recognise-and-recall) | Pictures, word games and sound contrasts | Learners can name an object in a different picture or follow a different speaker. |
| [3. Complete a mission](#phase-3-complete-a-mission) | Take a café order and fill a tray | Learners can complete a changed order without opening a hint. |
| [4. Explore and revisit](#phase-4-explore-and-revisit) | A city collection, postcards and a personal weekly challenge | Learners voluntarily revisit material and improve on unfamiliar questions. |

Evaluate the first batch and selection together before continuing towards the larger targets. Illustration and map work can wait until the exercises prove useful.

### Initial estimates

These are relative estimates for planning. Actual costs depend on how much new content needs writing, recording, illustration and review.

| Phase | Activity | Effort | Expected learning value |
| --- | --- | --- | --- |
| 1 | Recorded listening with device speech fallback | Medium | Very high |
| 1 | Meaning-based gaps, mistake correction and short readings | Low to medium | High |
| 1 | Sentence transformations | Medium | Very high |
| 2 | Picture vocabulary and sound contrasts | Medium | High |
| 2 | Word games and personal challenges | Low to medium | High |
| 3 | Scene descriptions | Medium to high | Very high |
| 3 | Interactive missions, shopping and directions | High | High to very high |
| 4 | City map and collectibles | High | Medium |

### What Wortwerk already does

[Current practice](../README.md#what-is-implemented) includes word choices in both directions, letter building, typed recall, articles, spaced checks, matching, word order and mistake retries. Grammar already has German sentence gaps with chosen or typed answers and English feedback afterwards. The six practical units also have German gaps and scripted replies. Dictation uses the device’s German voice.

Keep the existing short phone rounds, keyboard controls, XP, ranks and forgiving streak. Offer the new activities as optional practice. Correct choices and typed answers can earn the usual XP and count towards activity. Keep word steps, spaced checks and grammar assessments independent. Reading a story, opening a postcard or using a replay earns no extra XP.

## Phase 1. Understand and respond

### Phase 1A. Exercise mechanics

The [pilot lessons](../public/practice.js) introduced six optional rounds with 27 graded questions. The café round tests meaning, details and replies. The sentence workshop covers four exercise types. Each of the four readings has two comprehension questions, one typed response and an optional speaking prompt. Learners can resume a round and retry misses.

Today shows each short lesson’s best score. A perfect round earns a completion mark. Repeating missed items does not change that score.

### G1. Correct the guidance

**First pass implemented.** Check the short rule shown after an answer alongside the full theory. Distinguish reliable rules from patterns with exceptions. For example, compare *du öffnest* with *du lernst* and *ich habe geschlafen* with *ich bin eingeschlafen*. Show all four dative articles, including plural *den*. Limit the location and destination shortcut to the nine two-way prepositions.

Check noun and plural clues against the app’s vocabulary. Prefer a known calendar word such as *Montag* over a guessed compound. For reference, see IDS grammis on [present forms](https://grammis.ids-mannheim.de/systematische-grammatik/439), [Perfekt](https://grammis.ids-mannheim.de/kontrastive-grammatik/4147) and [two-way prepositions](https://grammis.ids-mannheim.de/progr%40mm/6858).

### G2. Explain the decision

**First pass implemented for all 25 topics.** Each expandable card has a plain-English **How to choose** guide before its table, shortcuts, translated examples and a common pitfall. Teach the learner what to look for first. For instance, identify who receives the ball in *Ich gebe dem Kind den Ball*, then choose the article. Explain what mnemonics such as DOGFU, ADUSO and TeKaMoLo help with and where they apply.

### G3. Improve retry hints

**Implemented.** [Retry hints](../public/grammar-theory.js) use the topic, prompt and type of mistake. In the Perfekt, a missing helper prompts a check for a change of place or state. When the helper is already there, the hint focuses on the participle. The 190 typed questions without blanks use task-specific instructions. All 29 sentence rewrites across the [pilot](../public/practice.js) and [expanded bank](../public/practice-sentences.js) have their own clues about word order, agreement or form.

Only the first answer counts for assessment, XP and lesson scores. The correction stays hidden until the second attempt. Leaving during a retry resumes after the graded item. Multiple-choice exercises still give immediate feedback.

### G4. Check the full bank

**Automated and browser checks implemented.** Run `pnpm test` after changing questions or hints. [Grammar tests](../tests/grammar.test.mjs) check the 25 theory cards, tables, translated examples, exercises and spelling clues. [Client tests](../tests/progress-client.test.mjs) cover translations for all 2,698 exercises. They try every distractor on the 2,408 typeable questions, checking for a repeated solution or an instruction about a nonexistent gap. They also cover corrections, second misses and exiting during a retry.

The first audit found 137 feminine entries among 163 nouns ending in *-e*. Of 22 feminine nouns in the plural exercises, 17 have plurals ending in *-n*. Both patterns need exceptions. The audit also clarified the intended person in article prompts such as *Erwachsene*, the plural reading of *Möbel* and the comparative requested in *Sprich bitte …!*.

For each release, try a correction and a second miss with the keyboard on desktop and a narrow phone. Check that the input, clue and score remain readable, the theory table scrolls within its card, and Enter continues after grading. The initial browser check covered 320 and 1,280 px. **Before wider publication**, have a German speaker check the ambiguous prompts and exceptions. Reference checks include [IDS on participles](https://grammis.ids-mannheim.de/kontrastive-grammatik/3823) and [nominalised adjectives](https://deutschegrammatik20.de/das-substantiv-nomen/deklination-nominalisierte-adjektive/).

### Phase 1B. Content expansion

**1B.1 is implemented.** The counts are **cumulative**, including the pilot. Count each paragraph as one exercise and each reading as one text, regardless of how many gaps or follow-up questions it contains.

| Content | 1A pilot | 1B.1 implemented | 1B.2 planned | Longer-term target |
| --- | ---: | ---: | ---: | ---: |
| Listening questions | 6 | 50 | 100 | 300 |
| Sentence exercises | 9 | 100 | 250 | 850 |
| Readings | 4 | 20 | 40 | 120 |

The first batch adds [44 listening questions](../public/practice-listening.js), [91 sentence exercises](../public/practice-sentences.js) and [16 readings](../public/practice-readings.js). The new recordings use the pilot voice. Independent AI reviewers checked all 50 recordings against the scripts, reviewed the 100 sentence exercises and checked the 20 readings and their 60 questions. The resulting edits included stronger distractors for spoken questions, alternative rewrites and clearer reading evidence. The [bank tests](../tests/practice.test.mjs) check IDs, recordings, choices, translations and evidence.

| Sentence exercise | 1A pilot | 1B.1 implemented | Longer-term target |
| --- | ---: | ---: | ---: |
| Choose a word by meaning | 2 | 35 | 300 |
| Complete a paragraph with several gaps | 1 | 12 | 100 |
| Find and fix a mistake | 1 | 24 | 200 |
| Transform a sentence | 5 | 29 | 250 |

**Listening.** Aim for 20 everyday situations with 15 recordings each. Start with the café, shopping, transport and appointments. Vary the speakers’ requests, quantities, prices and times so that a familiar situation still requires careful listening. Generate clips in batches with OpenAI Sound during development. Reuse the saved German voice for continuity, then introduce additional speakers. Listen to each clip alongside its transcript before publishing it locally. Keep replay, slow playback, device voice fallback and the labelled reading alternative.

**Readings.** The pilot included one everyday story and three cultural texts. 1B.1 has 10 of each, with a longer-term goal of 60 of each. Balance everyday stories with geography and federal states, history and reunification, traditions and holidays, regional food, daily life and etiquette, people and inventions, education and work, German-speaking countries, dialects and regional vocabulary, and surprising local facts. Pair each text with comprehension questions, vocabulary help and a short response. Link factual claims to checked sources. See [Learning about Germany](#learning-about-germany) for examples.

**Before publishing a batch.** Keep separate, curated banks by format with stable item IDs, level and topic. Reuse the existing UI and grading rules. Store the content and audio with the app so practice needs no live generation service. Automate checks for duplicate IDs, missing recordings, duplicate choices, missing translations and evidence absent from the passage. Review the German for natural phrasing, level, ambiguous answers and valid alternatives. Try a complete round on both phone and desktop.

#### 1B.2. Second content batch

**Planned.** After evaluating 1B.1 and [1C](#phase-1c-exercise-selection) on unseen questions a week later, add **50 listening questions, 150 sentence exercises and 20 readings**. This brings the totals to **100 listening questions, 250 sentence exercises and 40 readings**.

### Phase 1C. Exercise selection

**Implemented in [Short practice](practice.md#optional-practice).** The [selector](../shared/practice-selection.ts) builds a short round for the chosen activity, level and topic. Evaluate the following goals with learners.

1. Prefer familiar vocabulary. For graded readings, try at least 95% familiar words with 98% as the target. Explain unfamiliar terms and check whether these thresholds suit short texts.
2. Bring back recent mistakes alongside fresh examples. Randomise the remaining choices without repeating a question in the same round. Keep related gaps and questions with their passage.
3. Avoid recently completed items. If the pool is small, reuse the oldest eligible items or offer a shorter round. Preserve the chosen items and order on resume.
4. Introduce harder prompts gradually as first-attempt accuracy improves. Show correct and attempted counts by exercise type. Keep listening separate from reading and first attempts separate from retries.

The [v6 answer log](progress.md#grammar-and-short-lessons) preserves older history and identifies new questions for guests and signed-in accounts. Optional practice stays separate from FSRS and grammar assessment. Compare performance on unseen items after a week before starting [1B.2](#1b2-second-content-batch).

## Phase 1 exercise examples

### Listen and understand

The optional café round uses six locally hosted clips generated with OpenAI Sound. Each pair has a different job. The learner hears the German and sees only the question and choices. The examples below include the audio script for the author.

| Items | Audio example | Learner’s task |
| --- | --- | --- |
| 1–2. Meaning | *Ich möchte einen Tee ohne Zucker.* | Choose “Tea without sugar” over “Tea with sugar” or “Coffee without sugar”. |
| 3–4. Detail | *Der Kaffee kostet drei Euro. Der Kuchen kostet vier Euro.* | *Was kostet der Kuchen?* Choose €3, €4 or €7. |
| 5–6. Reply | *Hier oder zum Mitnehmen?* | The learner wants a small coffee with milk to go. Choose *Zum Mitnehmen, bitte* over *Einen kleinen, bitte* or *Mit Milch, bitte*. |

Allow replay and slow playback without penalty. Reveal the transcript, English translation and the decisive phrase after answering. Keep dictation available separately. If sound is unavailable, offer a reading exercise and label it accordingly.

Build towards four levels of listening comprehension. Start with a spoken word and English meanings, then a sentence and English translations. Once pictures exist, match speech to an image. Finally, follow a short conversation and answer a question. Vary details across appointments, prices, dates, phone numbers, addresses and announcements. For example, after *Der Zug fährt um halb acht von Gleis drei ab*, ask separately for the time and platform.

### Work with whole sentences

| Exercise | Example | Design rule |
| --- | --- | --- |
| Choose by meaning | *Ich habe Hunger. Ich möchte etwas ___.* Choose *essen, trinken, lesen* or *schlafen*. | Make every option grammatical. The situation should decide the answer. |
| Fill several gaps | *Heute ___ ich früh aufgestanden. Dann habe ich Kaffee ___ und bin zur Arbeit ___.* Use *bin, getrunken, gefahren*. | Keep the whole passage visible and explain each gap afterwards. |
| Find and fix a mistake | *Ich habe gestern nach Berlin gefahren.* Tap *habe* and replace it with *bin*. | Put one deliberate error in each sentence. Explain the correction and show a clean example. |
| Transform a sentence | *Ich kaufe Brot.* Change to the Perfekt → *Ich habe Brot gekauft.* | Name the exact change. Accept valid alternatives or constrain the task with tiles. |

Other transformations include negation (*Ich habe kein Auto*), plural (*Die Kinder spielen*), a yes/no question (*Wohnst du hier?*) and changing the subject (*Ich fahre* → *Er fährt*). Start with curated pairs from familiar grammar topics.

### Learning about Germany

Offer a short, optional German reading alongside everyday stories. An A1 story about Anna’s Sunday breakfast can ask when she gets up, what she eats and who joins her. A cultural reading uses the same format to answer a question someone might actually have about the country or language.

Start with three to five sentences at A1. At A2, try two short paragraphs with a sequence of events or a contrast. Choose mostly familiar vocabulary. Gloss difficult place names and essential new terms without giving away the answer. Let learners read for pleasure or try two questions and a short German response. Keep the text visible. After a response, highlight the evidence, offer English and explain one useful expression.

#### Three pilot readings

**A1 · Why bread and salt?**

> Lea und Sam sind neu im Haus. Ihre Nachbarin kommt zu Besuch. Sie bringt Brot und Salz mit. Das ist ein alter Brauch. Sie wünscht den beiden Glück im neuen Zuhause.

Ask *Wer kommt zu Besuch?* and *Was bringt sie mit?* Then let the learner welcome a neighbour with *Willkommen im Haus!* Explain that some people give this gift when someone moves in. Lea and Sam are fictional. The custom is documented by the [German Commission for UNESCO](https://www.unesco.de/staette/deutsche-brotkultur/).

**A2 · One evening in Berlin**

> Viele Jahre lang teilte eine Mauer Berlin. Am Abend des 9. November 1989 kamen viele Menschen aus Ost-Berlin zur Bornholmer Straße. Sie wollten nach West-Berlin. Noch am selben Abend öffnete sich dort die Grenze. Die Menschen gingen über die Brücke.

Ask *Wohin wollten die Menschen?* and *Was passierte an diesem Abend?* Have the learner put the arrival, opening and crossing in order. A follow-up can distinguish the opening of the border from the later demolition of the Wall. See the City of Berlin’s accounts of [Bornholmer Straße](https://www.berlin.de/landesdenkmalamt/denkmale/highlight-berliner-mauer/mauer-denkmale/bornholmer-strasse-647238.php) and the [opening of the Wall](https://www.berlin.de/en/history/8482274-8619314-opening-and-fall-of-the-berlin-wall.en.html).

**A2 · What might I hear in Switzerland?**

> In der Schweiz gibt es vier Landessprachen. In der Deutschschweiz sprechen viele Menschen im Alltag Schweizerdeutsch. Das klingt in Bern anders als in Zürich. In Zeitungen liest man meistens Standarddeutsch.

Ask *Was sprechen viele Menschen in der Deutschschweiz im Alltag?* and *Was liest man dort meistens in Zeitungen?* Invite the learner to finish *In meiner Stadt hört man oft …* Explain that Swiss German covers many dialects. See the Swiss government’s [languages and dialects guide](https://www.aboutswitzerland.eda.admin.ch/en/languages-and-dialects).

#### Where the reading collection could go next

| Theme | Possible reading | Follow-up in German |
| --- | --- | --- |
| Geography and facts | Follow a river through several towns or compare two federal states. | Find the next stop on a map and say where it lies. |
| Everyday culture | Read a bakery sign, a recycling notice or an invitation to a local celebration. | Choose what to buy, where to put a bottle or how to reply. |
| History and people | Read a museum label, a short biography or a second account of life in divided Berlin. | Put events in order or match a person to their work. |
| Arts and society | Explore a local library, a neighbourhood football club or a multilingual family’s day. | Pick an event and invite a friend. |
| German beyond Germany | Compare a greeting, a bakery order or a station sign in two places. | Identify where each expression appeared and use one in a reply. |

Begin the language map with Germany, Austria and Switzerland. Add Liechtenstein, Luxembourg, eastern Belgium and South Tyrol in Italy. For each place, explain where someone might hear, read or use German. Distinguish daily use, regional varieties, official functions and languages spoken at home. Later include German-speaking communities outside Europe through specific, sourced stories. The [Goethe-Institut’s overview](https://www.goethe.de/ins/be/en/spr/mgs/22674328.html) gives a starting point for regional variation.

Use an institutional or local source for each factual reading, record when it was checked and revisit changing details. Label invented scenes, avoid treating a custom as universal and give difficult history context. Keep all questions answerable from the passage. A learner should be able to arrive knowing nothing about Germany and still succeed.

## Phase 2. Recognise and recall

**Implemented.** [Today → Recognise and recall](practice.md#recognise-and-recall) has 250 picture nouns with two views each, five recorded sound pairs, 16 clue puzzles and 16 compounds. [Personal challenges](../shared/recall.ts) use the last 14 days of actual answers. The six café prompts have two takes apiece across three voices. See the [audio review](phase2-audio.md) for transcripts and production notes.

Check whether learners recognise the second image without a text prompt and understand a familiar request from a different speaker.

- **Prerecorded German.** Record the café pilot with several speakers at natural speed. Check every clip against its transcript, confirm usage rights and keep the device voice as a fallback. Try sound contrasts such as *Kirche/Kirsche, Stadt/Staat, bieten/bitten, schon/schön* and *Ofen/offen*. Check that the selected speaker makes the intended distinction clearly.
- **Picture vocabulary.** Show an apple and offer *der Apfel, die Birne, die Orange, die Kartoffel*. Later ask for the article, then letter building, then typed recall from a different image. The [picture bank](../public/picture-bank.js) covers food, clothing, animals, furniture, transport, household items and other everyday topics.
- **Guess the word.** Reveal clues one at a time. *Ich bin ein Tier. Ich gebe Milch. Ich mache „Muh“.* The target is *die Kuh*. Allow another clue for free. Show how many clues the learner used. Consider a small early-solve bonus only where the clues support a fair answer.
- **Compound words.** Combine *Sonne* and *Brille*, choose *Sonnenbrille* over *Sonnebrille* or *Brillensonne*, then ask for *die*. Explain the linking *-n-* in this word and how the final noun determines gender.
- **Personal challenges.** Offer a choice based on recent practice. Revisit five missed words, finish a listening round, recall ten articles, correct three grammar mistakes or later finish a mission without a hint. Only offer goals the learner’s history can support.

Use clear images that work at phone size. Provide an equivalent text activity when a visual task is inaccessible. Let learners switch without losing progress. Each new or changed illustration needs an independent visual check at both sizes and an updated [review entry](picture-review.tsv).

## Phase 3. Complete a mission

### Describe a scene

Show a woman riding a bicycle. Ask *Was passiert auf dem Bild?* with *Die Frau fährt Fahrrad*, *Die Frau repariert das Fahrrad*, *Die Frau schiebt das Fahrrad* and *Die Frau wartet auf den Bus*. Make the action clear enough that only one answer fits.

Reuse the scene on later visits for *Wer fährt Fahrrad?*, *Was macht die Frau?* and *Die Frau ___ Fahrrad.* Try spatial contrasts too, such as a cat *auf dem Tisch* or *unter dem Tisch*. Change one detail between pictures so the learner has to look again.

### Everyday missions

Build on the six units and [conversation practice proposal](conversation-practice.md). Start with **At the café**. Recognise a pastry, hear the server, choose a reply, complete the order in German, listen for the total, select the right amount and type a request for the bill. On a return visit, switch roles. Hear an order and put the correct items on a tray. Change quantities or milk preferences next time.

| Mission | Goal |
| --- | --- |
| Station | Buy a ticket, understand a platform change and find the train. |
| Supermarket | Pick *zwei Äpfel, eine Flasche Milch, drei Brötchen, ein Stück Käse* from shelves and pay. Later hear the list instead. |
| Hotel | Check in and find out when breakfast starts. |
| Doctor’s office | Describe a symptom and agree on an appointment time. |
| Moving in | Identify furniture and place it by following instructions. |
| Post office | Send a parcel and ask about the price. |
| Restaurant | Order a meal, respond to a follow-up and request the bill. |
| Directions | Follow *Gehen Sie geradeaus. Biegen Sie an der zweiten Straße links ab.* Find the pharmacy beside the bank on a town map. |

Offer tap and keyboard choices for maps, shelves and trays. At A2, let a choice change the next turn. Summarise what the learner accomplished and offer a retry with one detail changed.

## Phase 4. Explore and revisit

**Explore Germany.** Let learners choose a city on a map or from a list. Pair a local reading with a mission. Try Hamburg for transport, Berlin for shopping, Munich for food, Frankfurt for appointments and Cologne for leisure. Completing a city’s missions earns a postcard with a place, a short German fact and a phrase to reuse. Leave every destination open. Extend the collection to other German-speaking regions after the first cities work.

**Weekly boss round.** Offer five weak words, three grammar questions, two listening tasks, two transformations and a short conversation. Let learners pause, retry and compare first attempts. Substitute accessible exercises as needed. Keep this optional and separate from due reviews.

**Achievements.** Show the count behind each proposed milestone.

| Achievement | Example requirement |
| --- | --- |
| Artikelfuchs | Recall 50 noun articles correctly. |
| Gute Ohren | Complete 10 listening rounds. |
| Wortschatz | Retain 100 distinct words through spaced checks. |
| Satzmeister | Build 100 correct sentences. |
| Fehlerdetektiv | Correct 50 previously missed answers. |
| Reisefertig | Complete all missions in the travel collection. |

Only award milestones supported by saved history. Avoid lives, energy limits, forced timers, public leaderboards, locked lessons and penalties for taking breaks.

## How to judge the first pilots

Try a fresh example a week later using the same vocabulary and a different sentence, speaker or context. Compare first attempts with similar material the learner has not practised in that format. Track replay and hint use separately, check whether typed recall holds up and ask which activities learners chose to repeat. With a small group, watch where people hesitate and treat the numbers as preliminary.

Start with observed sessions. Use the question IDs and first-attempt counts on Progress to check what each learner has practised. Record replay and hint use during observation. The app does not store individual replay counts or free-form responses.
