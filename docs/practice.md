# Practice and scoring

[Wortwerk](../README.md) · [Saved progress](progress.md) · [Planned exercises](practice-roadmap.md)

## Today's practice

Today shows the size and estimated duration of the planned round.

1. Review due words, oldest first. Up to seven appear if other words are waiting, otherwise up to ten.
2. Continue words in progress, starting with recent misses and then the words seen longest ago.
3. Add new words, A1 first, while fewer than 15 words are in progress.
4. Finish with three grammar questions from a due review or the current topic.

The current round is saved on the device under the guest or account it belongs to. After Exit, a
reload or an offline restart, Today offers **Resume** after the last answered question. Answers
already given are never counted twice. A finished round, or one older than three days, is forgotten.
Starting another round replaces the saved one. Match pairs always starts fresh and leaves it in place.
Today also offers the current grammar topic and labels everything else as optional.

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

The catalog contains 1,583 independently curated everyday entries (731 A1, 852 A2),
including noun articles, English meanings, topics and parts of speech, aligned with
the Goethe A1/A2 word lists. Levels are guidance for practice. The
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
word back within days at lower stability. The learning ladder itself is unchanged. Days are local
calendar days, so scheduling needs no clock or network. A word counts as **retained** once FSRS
expects it to last 30 days.

## Grammar

Each topic has a **How to choose** guide, a table of forms, shortcuts, translated examples and
common mistakes. Choose or type an answer. Grammar, units and dictation accept ae/oe/ue and ss,
but a plain vowel cannot stand in for an umlaut (*Apfel* and *Äpfel* differ).

A wrong typed grammar answer gets one hinted retry. The clue depends on the task. For example,
the Perfekt hint distinguishes choosing a helper from forming the participle. Only the first try
affects the assessment. Leaving during the retry resumes at the next question.
The second try earns no XP and is logged separately. After grading, feedback shows the completed
German sentence and its English meaning. Translations are bundled in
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

Passed topics return for three-question reviews after 7, 21, 60 and 120 days while at least two
answers are correct. A lower score brings the topic back in three days. Reviews track the last
12 answers separately and leave the topic score and pass intact.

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

In **Today → Short practice**, choose an activity, level and topic. The [selector](../shared/practice-selection.ts)
draws up to six questions or one whole reading. Up to two recent misses from the last 14 days can
return. Missed texts wait for an intervening reading where possible. Fresh items come before older
completed ones, with the oldest reused first. **Next round** keeps the filters.

**Adaptive** starts with A1 when available. After five first attempts in that activity, it uses the
latest 20. At 60% accuracy it aims for one A2 question and at 80% for three or an A2 reading.
It prefers familiar vocabulary and looks for 98% familiar words in a fresh reading, then 95%.
For fresh readings, these targets take priority over the adaptive level. Choosing A1 or A2 explicitly
keeps every reading at that level.
The estimate compares learned and marked-known cards with the text using [common inflections](../public/reading-forms.js).
It excludes listed names and standalone articles. Other unmatched words count as unfamiliar.
When no text reaches the target, the closest available text at the preferred level is still playable.

**Progress → Short practice** shows correct and attempted counts by exercise type. Reading a transcript
counts separately. It marks the question as seen without adding or clearing a listening mistake.
**Choose a specific lesson or reading** shows best scores for the original café
and sentence sets and each complete reading.
A perfect result earns **✓ Completed**. You can resume an unfinished round. Retrying only
missed questions leaves the best score unchanged.

### Recognise and recall

Open **Today → Recognise and recall** for four short rounds. They use the usual XP, retry and
resume controls. Replays, extra clues and switching prompts are free.

- **Picture vocabulary** rotates through 250 nouns, two per round. Choose the word,
  choose its article, build the noun from letters, then type it from a different illustration.
  **Use English instead** switches the cue for the rest of the round without clearing letters or
  typed input. **Use picture** switches back. A missing image falls back to English for that card.
- **Sound contrasts** plays one word from each of five pairs such as *Kirche* and *Kirsche*.
  Listen again at either speed. After answering, compare the two recordings and their meanings.
  **Use meaning instead** changes that question to text practice, tracked separately in Progress.
- **Guess the word** draws five of 16 nouns. Ask for up to three German clues per noun.
  Feedback shows the number used. A correct answer earns the same XP regardless of clue count.
- **Compound words** draws three of 16 compounds. Choose the spelling, then choose the article
  for the correct compound. Feedback explains how the parts join and why the final noun determines
  the article. For example, *Sonne* and *Brille* make *Sonnenbrille* with a linking *-n-*.
  The article comes from *die Brille*.

**Personal challenges** appear on Today when the last 14 days contain enough evidence for a round.
Revisit five distinct missed words, choose articles for ten practised singular nouns, or correct
three specific grammar questions. Marked-known words are excluded. A hinted grammar correction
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

Only finished unit and dictation rounds enter the separate `practice` record.

### Conversation prompts

When at least two words from a vocabulary round or unit match an [everyday scene](../public/scenes.js),
the summary offers **Copy practice prompt** and, where supported, a share button. Paste the prompt
into a text or voice chat with an AI assistant. The external chat earns no XP and changes no saved progress.

## Pronunciation

**Listen and understand** plays German MP3s generated with OpenAI Sound and served from
`public/audio/`. No speech generation service or API key is needed at runtime. Play slowly runs at
75% speed. If a clip cannot play, the app tries a German device voice. **Read instead** reveals the
German prompt and records the exercise as reading. The English translation follows the answer.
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
