# Practice and scoring

[Wortwerk](../README.md) · [Saved progress](progress.md) · [Planned exercises](practice-roadmap.md)

## Today's practice

Today shows the size and estimated duration of the planned round. A saved round takes priority.
Up to one personal challenge appears below the main action. **More practice** contains the other
eligible challenges, units, listening, readings, word games and the current grammar topic.

The usual mix is two new words, five in progress and three learned words, followed by
three grammar questions from a passed topic or the current topic. The mix adjusts to what is ready.

- New words start at A1. A busy round reserves one new word. If 15 or more unfinished words
  are ready, further introductions can pause once a new word has appeared that day.
- Missed words come first among unfinished words, then the least recently seen.
- Learned words return oldest due first, mixed through the round. More than six waiting checks
  raises their share from three to six. Any group can fill spare places.
- **Progress** lists upcoming grammar reviews, due vocabulary and individual word schedules.

The current round is saved on the device under the guest or account it belongs to. After Exit, a
reload or an offline restart, Today offers **Resume** after the last answered question. Answers
already given are never counted twice. When you resume Today’s practice, the app skips unanswered
words and grammar reviews that are no longer due after syncing. A finished round, or one older
than three days, is forgotten.
Starting another round replaces the saved one. Match pairs always starts fresh and leaves it in place.
After a round, the summary shows the score, XP and any newly learned words. Open **Round details**
for mistakes, word steps, topic scores and any conversation prompt. Retry is available only for misses.
Typing and word-order tips appear on first use in this browser. The first time you mark a word known,
the app explains how to restore it. **Help & settings** keeps the instructions available.

In **Help & settings** you can change read-aloud and the default grammar answer mode.
Press **1–9** to choose an answer and **Enter** to continue. Letter building also accepts
typed letters and **Backspace**, with **Undo** and **Clear** on screen.

### Retrying mistakes

After a round, **Practise mistakes again** starts a round containing only missed
items. Further retries narrow to the remaining mistakes. Vocabulary retries follow
the normal per-word progression. Grammar retries are extra practice and do not
advance the saved topic position or change the assessment window. Both earn normal
XP and count as activity. Retry lists last for the current session.

## Vocabulary

The catalog contains 1,624 entries (736 A1, 888 A2). The original 1,583 entries were
aligned with the Goethe A1/A2 word lists. The additional 41 reading cards (IDs 1583–1623)
have provisional practice levels. Existing word IDs and progress stay valid. New words
start unlearned. The
[official Goethe A2 vocabulary guide](https://www.goethe.de/pro/relaunch/prf/vi/Goethe-Zertifikat_A2_Wortliste.pdf)
describes roughly 1,300 lexical items. The [exam](https://www.goethe.de/ins/de/en/prf/prf/gzsd2.html)
also assesses listening, reading, writing and speaking.

Vocabulary rounds contain ten words. Each correct answer advances a word by one step.

1. Choose the English meaning.
2. Choose the German word.
3. Build it from letters.
4. Type it from memory.
5. Type it again.
6. Choose the article for a noun or build the word again for other parts of speech.

For the 250 illustrated nouns, step 2 shows a picture and step 4 shows another view of the same
noun. **Use English instead** switches to text for the rest of the round. Both cues count toward
the same six steps in Today’s practice, mixed practice and topic rounds.

After a correct answer in Today’s practice, the word waits at least until the next local day.
The minimum gaps between the six steps are 1, 1, 2, 3 and 7 days. With daily practice the
earliest steps are on days 1, 2, 3, 5, 8 and 15. Missing a practice day moves the
next gap forward. A mistake can be retried immediately. Words with no recent answer history are
eligible now. Mixed and topic rounds let you practise ahead.

Choices use the same part of speech and prefer the same topic and level. Duplicate meanings are
excluded. If there are fewer than four distinct meanings, the exercise switches to typed recall.

Typed answers accept variations in capitalisation, ae/oe/ue/ss spellings and one slipped letter
in longer words. Articles are optional but must be correct when supplied. A synonym such as
*das Ticket* for *die Fahrkarte* also counts. The original card gets the credit.

“I know this” is available in every vocabulary exercise. It excludes
the word from future practice, saves immediately, and does not change XP, correct
answer counts, accuracy or activity. Skipped words are excluded from round
accuracy. Progress → Words marked known lets you restore a word with its earlier
practice count intact. Guest exclusions remain on the device. Signed-in exclusions
belong to the account and sync through D1.

### Adding vocabulary

Append each entry to [vocabulary.js](../public/vocabulary.js) with the next unused ID. Keep the
German article in `de` and the English meaning in `en`. For new nouns, set `nounForm` once.
The vocabulary and grammar exercises share that choice, including the English cue and retry hint.

| `nounForm` | When to use it |
| --- | --- |
| `singular` | An ordinary singular noun, including compounds |
| `plural` | The entry teaches a plural such as *die Möbel*. The prompt adds “plural”. |
| `male` or `female` | The person needs specifying, as in *der Erwachsene*. The prompt adds the qualifier. |
| `femaleRole` | The suffix *-in* denotes a female role, as in *die Lehrerin*. The same letters in *Medizin* are incidental. |
| `diminutive` | A genuine diminutive in *-chen* or *-lein*, such as *das Brötchen* |

For a confirmed compound, set `head` to the final noun without its article, for example
`"head": "Haus"` for *das Gartenhaus*. The head must exist with the same article. Leave it out
when the split is uncertain. New vocabulary cannot change the split of an existing word.

`pnpm test` runs locally and in [CI](../.github/workflows/ci.yml) on pushes and pull requests.
It checks every noun, even those outside the grammar deck. If a specific spelling pattern suggests
a different article, verify the entry. Mark a confirmed exception such as *der Moment* with
`"genderException": true`. The broad *-e* pattern already handles exceptions automatically.
Check the translation, intended meaning and word formation against a dictionary when authoring.

### Spaced checks

Learned words return as typed spaced checks scheduled by
[FSRS](https://github.com/open-spaced-repetition/ts-fsrs) with its default weights, a desired
retention of 90% and a one-year maximum interval. A check is graded only on its typed answer,
with Good for a correct answer and Again for a miss. Learning the word is its first Good review,
so the first check comes 3 days later. Each right check stretches the interval, and a miss brings the
word back within days at lower stability. A word counts as **retained** once FSRS expects it
to last 30 days. After at least four successful checks, a word whose next interval reaches
365 days leaves scheduled practice. Revisit these words from **Progress → Practise again**.
This optional practice leaves the word’s schedule and six learning steps intact.

## Grammar

Each topic has a **How to choose** guide, a table of forms, shortcuts, translated examples and
common mistakes. Choose or type an answer. Grammar, units and dictation accept ae/oe/ue and ss,
but a plain vowel cannot stand in for an umlaut (*Apfel* and *Äpfel* differ).

A wrong typed grammar answer gets one retry, with a clue when one applies. For example,
the Perfekt hint distinguishes choosing a helper from forming the participle. Only the first try
affects the assessment. Leaving during the retry resumes at the next question.
The second try earns no XP and is logged separately. After grading, feedback shows the completed
German sentence and its English meaning. A missed article shows a noun-specific clue when
available, such as the diminutive ending in *das Brötchen*. The full theory stays available
even when there is no short rule to show. Translations are bundled in
[grammar-translations.js](../public/grammar-translations.js). Single-word items use the vocabulary
meaning. No translation service is required.

Answer cues avoid revealing the answer. Separable-verb gaps use two slots, written
as “komme … an”, with “—” for an empty slot, so the infinitive cue (ankommen)
cannot give away the prefix. Modal verbs and present-tense questions use English
cues because the German infinitive equals the wir / sie form.

### Grammar completion

Scores show round progress (for example “12 correct · 15 answered · 32 in a round”)
and the number of correct answers needed to pass.
Once a round is full, the counts cover the latest answers. Practice shows the
current set alongside the topic counts.

Each visit is a set of up to 10 exercises (fewer at the end of a round, or when
the topic passes). The next visit continues at the saved position in the round.

The first round keeps the curated order. Later rounds draw a deterministic,
shuffled selection of the same size from the curated exercises plus an extra
bank (`public/grammar-extra.js`, 1,150 exercises with more people, nouns, verbs,
questions and sentence patterns). The selection depends only on the topic and
round number, so reloading resumes the same exercise. The passing target is
`ceil(count × 7 / 8)`.

| Exercises | Correct to pass |
| --- | --- |
| 20 | 18 |
| 24 | 21 |
| 32 | 28 |
| 40 | 35 |
| 48 | 42 |
| 80 | 70 |

Complete a full window before passing. After the last exercise, continuing returns
to exercise 1 without clearing the score. Each new answer replaces the oldest.
A topic can pass partway through a later cycle. Passed status stays earned.

Only **passed** topics enter automatic review. Each set has three questions, favouring prompts
absent from the recent answer log. A pass stays earned and the topic score stays separate.

- The first check is seven days after passing. A score of at least 2/3 schedules the next set
  after 21 days, then 60, then 120.
- At the first 120-day check, 3/3 completes automatic reviews. A score of 2/3 schedules one more
  120-day check. At least 2/3 on that check completes reviews.
- At any stage, 0/3 or 1/3 brings the topic back in three days. Passing that check returns to
  the 21-day interval.

**Progress → Grammar reviews** keeps the latest 12 review answers and marks finished topics
**Reviews complete**. All topics remain available for voluntary practice in **Grammar**.

### Exercise bank

Topics include verb conjugation, causal clauses, plural forms, indefinite articles,
personal and possessive pronouns, nominative, demonstratives, prepositions, local
prepositions, W-questions, local adverbs, separable and reflexive verbs,
Partizip II, countable/uncountable nouns and the imperative. Komparativ and Superlativ remain
a combined topic. The Partizip II topic focuses on formation alongside the
existing Perfekt topic. Conjugation and weil/dass retain their original progress IDs.

The first article round uses everyday A1 nouns (der Mann, die Frau, das Kind,
das Mädchen…). Later article rounds draw from every other A1 noun in the
vocabulary as well.

Exercises vary the vocabulary and sentence structure. The
present-tense round uses about 60 different A1 verbs (each at most twice), modal
verbs pair each of 80 activities with one subject, and the accusative, dative,
Perfekt, word-order, dass/weil, possessive, demonstrative, Wo/Wohin, separable and
reflexive rounds use each verb, object or clause only once or twice. Every weil
clause has its own main clause that it actually explains. The later-round bank
adds -t/-d and -s/-z spelling patterns (du arbeitest, du tanzt) to present tense.

References include [Goethe-Institut grammar](https://www.goethe.de/ins/de/de/m/prf/grm.html),
[Goethe-Institut two-way prepositions](https://www.goethe.de/resources/files/pdf134/pdf-spickzettel-wechselprpositionen.pdf),
and [Lingolia possessives](https://deutsch.lingolia.com/en/grammar/pronouns/possessive-pronouns).
Exercises and explanations are written for this app.

## Optional practice

These activities earn XP and count towards activity. They leave word steps, spaced checks and
grammar assessments unchanged.

- **Match pairs** uses five German–English pairs from words already seen.
- **Word order** builds sentences from shuffled words drawn from A1 and started topics.
- **Listen and understand** has 50 recorded questions about cafés, shopping, transport and appointments.
- **Sentence workshop** has 100 exercises. Full-sentence rewrites offer one hinted retry.
  Only the first answer counts towards XP and the lesson score.
- **Short reading** has ten everyday stories and ten cultural readings. Each text stays with its two
  comprehension questions and a typed response.

In **Today → More practice → Short practice**, choose an activity, level and topic. The [selector](../shared/practice-selection.ts)
draws up to six questions or one whole reading. Up to two recent misses from the last 14 days can
return. Missed texts wait for an intervening reading where possible. Fresh items come before older
completed ones, with the oldest reused first. **Next round** keeps the filters.

**Adaptive** starts with A1 when available. After five first attempts in that activity, it uses the
latest 20. At 60% accuracy it aims for one A2 question and at 80% for three or an A2 reading.
It prefers familiar vocabulary and looks for 98% familiar words in a fresh reading, then 95%.
For fresh readings, these targets take priority over the adaptive level. Choosing A1 or A2 explicitly
keeps every reading at that level.
Within a qualifying band and level, prefer the highest supported coverage, then familiarity.
Below 95%, prefer the adaptive level, then familiarity, with support breaking ties.
The [reading audit](#reading-coverage) keeps these two estimates separate.
When no text reaches the target, the closest available text at the preferred level is still playable.

**Progress → Short practice** shows correct and attempted counts by exercise type. Reading a transcript
counts separately. It marks the question as seen without adding or clearing a listening mistake.
**Choose a specific lesson or reading** shows best scores for the original café
and sentence sets and each complete reading.
A perfect result earns **✓ Completed**. You can resume an unfinished round. Retrying only
missed questions leaves the best score unchanged.

### Recognise and recall

Open **Today → More practice → Recognise and recall** for four short rounds. They use the usual XP, retry and
resume controls.

- **Picture vocabulary** rotates through 250 nouns, eight different nouns per round. Choose
  two words and two articles, build two nouns from letters, then type two more from pictures.
  **Use English instead** switches the cue for the rest of the round without clearing letters or
  typed input. **Use picture** switches back. A missing image falls back to English for that card.
- **Sound contrasts** plays one word from each of five pairs such as *Kirche* and *Kirsche*.
  Listen again at either speed. After answering, compare the two recordings and their meanings.
  **Use meaning instead** changes that question to text practice, tracked separately in Progress.
- **Guess the word** draws five of 16 nouns. Read all three German clues together and type
  the noun with or without its article.
- **Compound words** draws three of 16 compounds. Choose the spelling, then choose the article
  for the correct compound. Feedback explains how the parts join and why the final noun determines
  the article. For example, *Sonne* and *Brille* make *Sonnenbrille* with a linking *-n-*.
  The article comes from *die Brille*.

**Personal challenges** appear on Today when the last 14 days contain enough evidence for a round.
Revisit five distinct missed words, choose articles for ten practised singular nouns, or correct
three specific grammar questions. Marked-known words are excluded. **Recall ten articles** draws
randomly from distinct practised nouns, including correct answers. After a mistake, the feedback
and round summary show the grammar article clue when one applies. A hinted grammar correction
still leaves a question available for an unaided try. A later successful first attempt clears the miss.
After a recorded listening answer, you can also try six listening questions by ear. Choosing the
transcript lets you finish the round as practice, but leaves the listening challenge incomplete.

### Units and dictation

Six units cover café orders, shopping, introductions, directions, appointments and talking about yesterday.

[Units](../public/units.js) combine known words and grammar in an everyday situation. Recall three of
the unit's words, fill gaps in context, write two sentences from English, and answer three lines of
a short scripted conversation. Answers are checked against curated German. Each `accept` field lists the other
valid ways to say each sentence, and case, punctuation and an extra or missing “bitte” don't matter.
No AI or speech recognition is involved.

Dictation reads familiar words (those you have started) and short sentences, preferring started grammar
topics with the device's German voice, at normal or slow speed, and you type what you hear. Nothing
is shown before the answer is checked. Without a German voice, dictation is unavailable.

Only finished unit and dictation rounds enter the separate `practice` record. Unit cards show
the best recorded score until a perfect full round earns **✓ Completed**. Use **Show completed**
below the unfinished units to see and replay completed ones. Replaying a unit or retrying mistakes
keeps its badge. Progress counts completed units.

### Conversation prompts

When at least two words from a vocabulary round or unit match an [everyday scene](../public/scenes.js),
**Round details** offers **Copy practice prompt** and, where supported, a share button. Paste the prompt
into a text or voice chat with an AI assistant. The external chat earns no XP and changes no saved progress.

## Pronunciation

**Listen and understand** plays German MP3s generated with OpenAI Sound and served from
`public/audio/`. No speech generation service or API key is needed at runtime. Play slowly runs at
75% speed. If a clip cannot play, the app tries a German device voice. **Read instead** reveals the
German prompt before you answer and records the exercise as reading. After answering by ear,
use **Show transcript** to read along with a replay. This keeps your listening credit.
The English translation follows the answer.
On the six café questions, **Other voice** switches between the original and a second take.
The [recording notes](phase2-audio.md) list scripts, speakers, sound pairs and preparation checks.

All vocabulary and articles use a German device voice through the Web Speech API
(`speechSynthesis`). Speaker buttons appear next to German prompts, answer
feedback, known words, mistake reviews and theory examples.
English prompts never get a button, so listening cannot reveal a typed answer.
After each answer the word (with its article) or the completed sentence is read
automatically. The read-aloud setting toggles this and is saved as the
existing `sound` progress field. Isolated grammar forms are not read out of
context.

The app prefers a de-DE voice whose name suggests higher quality (online,
natural or Google voices), then any de-DE voice, then other German variants.
Quality depends on the device. Only recorded prompts can be played when the browser has
no speech synthesis or has yet to offer a German voice.

## XP and practice ranks

| Action | XP |
| --- | ---: |
| Choose a correct answer or build it from letters | 1 |
| Type a correct answer | 2 |
| Type a vocabulary answer with one accepted slip | 1 |
| Learn a word | +5 |
| Pass a grammar topic for the first time | +20 |
| Give a wrong answer or mark a word known | 0 |

A new word earns up to 13 XP across all six steps, including the bonus. Each spaced check can earn
another 2 XP. Ranks measure practice. A1 and A2 describe the content.

Level 1 starts at 0 XP. Reaching Level 2 takes 30 XP. Each subsequent step costs
40% more than the previous one, rounded to a whole XP. Total thresholds begin at 0, 30, 72, 131, 214 and 330 XP. XP carries over
on promotion. The ladder ends at **Level 27 (474,743 XP)**. Total XP keeps counting after that.

The 27 ranks are nine materials — Holz, Stein, Kupfer, Bronze, Eisen, Silber,
Gold, Platin, Diamant — with three steps each, shown with their English meaning
on the Progress page.

## Reading coverage

Run `node scripts/audit-reading.mjs` for all passages or add `--json` for individual
unmatched and glossed occurrences. The audit simulates learning every card. Real
rounds use the IDs of learned and manually marked-known words in the current account.

- **Familiarity** is the fraction matched to learned cards in the reviewed sense.
- **Gloss support** is the fraction still unfamiliar but covered by the visible help.
- **Supported coverage** is their sum, with each occurrence counted once. Only
  familiarity qualifies a fresh reading for the 98% or 95% preference.

The [scorer](../shared/reading.ts) normalizes Unicode, excludes listed names and
standalone articles and counts reviewed expressions such as *treffen sich*, *es gibt*
and *zum Glück* as one unit each. Counts include repetitions. The [mapping](../public/reading-forms.js) uses
card IDs to resolve ambiguities. A null override means the card teaches a different
sense. Grammar scores never mark vocabulary as learned. Reading help does not
write progress. Normal answers still earn optional practice XP.

Each gloss row contains a German label, an English explanation and one or more
lowercase units from the passage after joining expressions, before lemmatization.
The same row drives rendering and support. A target covers all occurrences of that
unit in that passage. Target an idiom as a whole so help for *zum Glück* does
not also cover *zum* in *zum Geburtstag*. Keep the typed
answer out of the vocabulary hints. Run `node --test tests/reading-audit.test.mjs`
after editing readings, glossary rows, form mappings or the vocabulary.

| All cards learned | At least 95% | At least 98% |
| --- | ---: | ---: |
| Familiarity | 7/20 | 1/20 |
| Supported coverage | 20/20 | 16/20 |

Of the 570 scored units, 524 match a learned card, 42 more have help and four
remain unsupported. Short passages magnify a single missed word. These are
estimates for content selection, not measures of learner comprehension.
