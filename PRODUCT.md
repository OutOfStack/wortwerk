# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is the developer, practising German at A1–A2 level. Other learners may sign up and are welcome, but the developer's own practice decides what gets built and changed. Instructions are in English and the practice content is German, so users are English-reading beginners.

## Product Purpose

Wortwerk drills A1–A2 German vocabulary and grammar until the learner can produce it, not just recognise it. Vocabulary moves each word from choosing to building to typing, with FSRS scheduling typed checks afterwards. Each grammar topic has its own theory page, a translation after every answer and a rolling pass target of at least 87.5%. It succeeds when the learner keeps practising and the words and grammar forms stay with them.

## Positioning

- **Honest and evidence-based.** Progress shows plain counts such as "12 correct · 15 answered · 32 in a round", never inflated percentages or fake urgency. Ranks measure practice, and A1/A2 labels describe content, not proficiency. The answer log, spaced word checks and grammar reviews follow the same approach. See the [backlog](docs/BACKLOG.md) for planned work.
- **Free, with no ads and no upsell.** There are no paywalls, premium tiers or ads, and none are planned.

## Operating Context

- People mostly practise on a phone, in short sessions of a few minutes, often on the go. The app can be installed from the browser (web app manifest with maskable icons). Desktop use with a keyboard is supported but secondary.
- Each visit is one guided or topic round of about 10 items, ending with a review and a retry of the mistakes.
- Guests keep progress in browser storage. Accounts sync one progress snapshot through Cloudflare D1.

## Capabilities and Constraints

- Vocabulary has 1,624 curated entries (736 A1, 888 A2) in 28 topics. The original 1,583 entries were aligned with the Goethe A1/A2 word lists. The additional 41 reading cards have provisional practice levels. Exercise types are German→English and English→German choice, letter building, typed recall and der/die/das.
- Grammar has 25 topics drawn from a bank of 2,698 exercises. Answers are chosen or typed, and an English translation is shown after each answer.
- Match pairs and word order are extra practice: they earn XP but don't change topic scores.
- XP and levels: 27 ranks named after materials (Holz → Diamant), a daily streak that forgives one missed day a week, and a chart of the last 7 days.
- Vocabulary and article pronunciation uses a German device voice when available. English prompts never get a speaker button, so listening can't give away a typed answer.
- Answer feedback, cues and translations must never reveal the answer before it is given.
- Keyboard shortcuts: 1–9 to answer, Enter to continue, letters to type.
- Light, dark and match-device themes.
- The practice UI is imperative DOM code in `public/app.js`, and React is only the shell. Vocabulary and grammar rule IDs are permanent progress keys.
- Comprehension uses 50 recorded German prompts. The six café prompts have alternate speakers. Five sound pairs have individual recordings. Playback can fall back to a German device voice.
- Email verification, password reset, data export and deletion and push reminders are not implemented yet.

## Brand Commitments

- The name is **Wortwerk**.
- Ranks use German material names with their English meanings (Holz, Stein, Kupfer, Bronze, Eisen, Silber, Gold, Platin, Diamant).
- The voice is plain and factual. Explanations live on the Help page so practice screens stay free of them.
- Topic icons are single-colour Lucide icons (ISC licence, `public/topic-icons.js`).

## Evidence on Hand

- The content is real and curated: `public/vocabulary.js`, and the grammar files `public/grammar*.js`. The Goethe word-list check is cited in `docs/BACKLOG.md`, but its report isn't in the repository.
- The production deployment is at https://wortwerk.outofstack.dev.
- There are no testimonials, user counts, learning-outcome data or exam pass claims. Don't invent any.

## Product Principles

1. **Never flatter the learner.** Show real counts and real due checks, and never make practice look like proficiency.
2. **Build toward production.** Each word goes from recognition to typed recall, and nothing may hint at the answer before it is given.
3. **Made for a short phone session.** One round should take a few minutes, with feedback and the next action always on screen.
4. **No dark patterns.** No ads, upsell, guilt notifications or streak anxiety.
5. **Protect saved progress.** Never lose or silently overwrite a learner's history.
