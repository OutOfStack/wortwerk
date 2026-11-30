---
name: Wortwerk
description: A calm word workshop for A1–A2 German practice, built from warm paper and deep forest-green ink.
colors:
  forest-ink: "#17261e"
  forest-ink-hover: "#24382c"
  forest-raised: "#2a3c31"
  warm-paper: "#f5f2ea"
  cream-card: "#fffdf7"
  workshop-sun: "#efc75e"
  workshop-sun-hover: "#f4d57f"
  sun-wash: "#fbefc9"
  kiln-rust: "#e87548"
  rust-text: "#a23d17"
  rust-press: "#c9562a"
  wrong-wash: "#fae0d5"
  growth-green: "#2d7147"
  correct-wash: "#ddebdd"
  sage-mint: "#b8d2bb"
  sage-wash: "#e7eee4"
  moss-muted: "#5f6b63"
  pencil-line: "#e3dfd3"
  tile-edge: "#e0dccf"
  soft-wash: "#ece8dc"
  focus-brass: "#8c6711"
  article-der: "#245a9c"
  article-die: "#b02a6b"
  article-das: "#6a42b8"
  dark-paper: "#0f1210"
  dark-card: "#1a1f1b"
  dark-ink: "#f1ede3"
  dark-deep: "#1e3427"
  dark-raised: "#2c4a37"
  dark-line: "#2b322d"
  dark-soft: "#262c27"
  dark-edge: "#343b36"
  dark-muted: "#a2aba4"
  dark-rust-text: "#f0936a"
  dark-growth-green: "#5fbf83"
  dark-correct-wash: "#163323"
  dark-wrong-wash: "#3d2419"
  dark-sun-wash: "#3a3018"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(38px, 6vw, 68px)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "30px"
    fontWeight: 600
    letterSpacing: "-0.015em"
  prompt:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(30px, 6vw, 48px)"
    fontWeight: 600
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  body-small:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 750
    letterSpacing: "0.12em"
  lead:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
  solution:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "18px"
    fontWeight: 500
  headline-phone:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "22px"
    fontWeight: 600
  caption:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  micro:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
rounded:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "18px"
  xl: "24px"
  practice: "28px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "20px"
  xl: "28px"
  section: "36px"
  page-x: "clamp(20px, 5vw, 64px)"
components:
  button-primary:
    backgroundColor: "{colors.forest-ink}"
    textColor: "{colors.cream-card}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "11px 18px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.forest-ink-hover}"
  button-secondary:
    backgroundColor: "{colors.cream-card}"
    textColor: "{colors.forest-ink}"
    rounded: "{rounded.md}"
    padding: "11px 18px"
    height: "48px"
  button-hero:
    backgroundColor: "{colors.workshop-sun}"
    textColor: "{colors.forest-ink}"
    rounded: "{rounded.md}"
    padding: "11px 18px"
    height: "52px"
  button-hero-hover:
    backgroundColor: "{colors.workshop-sun-hover}"
  answer-choice:
    backgroundColor: "{colors.cream-card}"
    textColor: "{colors.forest-ink}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
    height: "58px"
  answer-choice-correct:
    backgroundColor: "{colors.correct-wash}"
  answer-choice-wrong:
    backgroundColor: "{colors.wrong-wash}"
  input-typed:
    backgroundColor: "#ffffff"
    textColor: "{colors.forest-ink}"
    rounded: "{rounded.md}"
    padding: "15px"
    height: "54px"
  filter-segment:
    backgroundColor: "{colors.soft-wash}"
    textColor: "{colors.moss-muted}"
    rounded: "{rounded.sm}"
    padding: "8px 18px"
    height: "40px"
  filter-segment-active:
    backgroundColor: "{colors.cream-card}"
    textColor: "{colors.forest-ink}"
  card:
    backgroundColor: "{colors.cream-card}"
    rounded: "{rounded.lg}"
    padding: "20px"
  hero-card:
    backgroundColor: "{colors.forest-ink}"
    textColor: "{colors.cream-card}"
    rounded: "{rounded.xl}"
    padding: "24px 26px"
  practice-card:
    backgroundColor: "{colors.cream-card}"
    rounded: "{rounded.practice}"
    padding: "clamp(22px, 5vw, 42px)"
  streak-pill:
    backgroundColor: "{colors.cream-card}"
    textColor: "{colors.forest-ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "40px"
  plan-chip:
    backgroundColor: "{colors.forest-raised}"
    textColor: "#e4ebe5"
    rounded: "{rounded.pill}"
    padding: "5px 11px"
---

# Design System: Wortwerk

## Overview

**Creative North Star: "The Word Workshop"**

Wortwerk is a workbench for German words. The bench is warm paper (`warm-paper`) and the tools are deep forest-green ink (`forest-ink`). Workshop sun (`workshop-sun`) lights whatever you are working on now: your level, the next round, the part of a sentence you just got right. Words are shaped by hand. You choose them, build them letter by letter, then type them. The interface behaves like good tools: sturdy enough to trust, precise enough to disappear while the German takes the stage. The rank ladder (Holz → Diamant) gives the workshop its material vocabulary, so names and surfaces can borrow from wood, stone, metal and gem without becoming decorative.

The mood is calm and precise. Fraunces, a soft-cornered serif, carries headings and the German itself, and Inter handles every instruction, count and control. Density is low on phones: one prompt, a few large answer targets and the next action in thumb reach. Colour stays sparse and functional. Green means growth and correct answers, rust means a wrong answer or a small section label, and sun marks progress and the next step.

Wortwerk must never look like a **clinical SaaS dashboard** (cold grey-blue cards, KPI tiles, percentage gauges) or a **dense textbook** (walls of small text, tables everywhere, no breathing room on a phone). Statistics stay plain counts on warm cards, and theory stays tucked into an expandable section until it's asked for.

**Key Characteristics:**
- Warm paper and cream cards with deep forest-green ink. There's no pure white page and no grey-blue anywhere.
- Fraunces for the German and the headings, Inter for the interface.
- One deep-green hero block per screen, lit by sun yellow.
- Big rounded targets: 48–58px controls with 14px corners.
- Layered paper: cards sit on the bench with soft, warm-tinted shadows.
- Full light and dark themes, both built on the same green-and-sun structure.

## Colors

The palette is a warm workshop: forest ink on paper, with one sun accent and a rust/green pair reserved for feedback.

### Primary
- **Forest Ink** (`forest-ink`): text, primary buttons, the active filter, the play disc on rule cards, and the hero blocks (the guided-practice card, the rank card and the desktop sidebar). It doubles as the "deep" surface, so the hero is literally made of ink.
- **Workshop Sun** (`workshop-sun`): the level ring, the rank meter, today's bar in the activity chart, the brand-mark tile, the guided-practice button and highlighted solution fragments. **Sun Wash** (`sun-wash`) is its paper-tinted version, used only for the sync banner.

### Secondary
- **Growth Green** (`growth-green`, `--good`): correct answers, progress bars, passed topics, the correct segment of the grammar meter and practised days in the chart. Every green in the code resolves to this one token. **Correct Wash** (`correct-wash`) is the background of a correct answer and of the good-feedback sheet.
- **Sage Mint** (`sage-mint`) and **Sage Wash** (`sage-wash`, `--sage-wash`): theory example rules, theory table headers, theory notes, the grammar Rule note, the "New here?" note and every lesson icon tile. Sage is the colour of reference material.

### Tertiary
- **Kiln Rust** (`kiln-rust`): wrong-answer segments in the grammar meter. **Rust Press** (`rust-press`) is the border and ledge of a wrong choice and the streak flame. **Wrong Wash** (`wrong-wash`) is its background.
- **Rust Text** (`rust-text`, `--accent-text`): uppercase eyebrow labels, the "Not quite" heading and sign-in errors. It's the only rust used for text: 5.8:1 on `warm-paper` and 5.4:1 on the wrong wash.

### Neutral
- **Warm Paper** (`warm-paper`): the page background, and the light-theme `theme-color`.
- **Cream Card** (`cream-card`): every card, the practice surface, the streak pill and text on the deep blocks.
- **Moss Muted** (`moss-muted`): secondary text, captions, meta lines and translations.
- **Pencil Line** (`pencil-line`): 1px card borders and dividers. **Tile Edge** (`tile-edge`) is the slightly darker 1.5px border and ledge of answer tiles.
- **Soft Wash** (`soft-wash`): empty progress tracks, the segmented-filter trough and empty chart days.

### Dark theme
The dark theme swaps the bench, not the structure. Paper becomes near-black green (`dark-paper`), cards become `dark-card`, ink becomes warm off-white (`dark-ink`), and the hero blocks become `dark-deep`. Sun stays `workshop-sun`. Green and rust brighten to `dark-growth-green` and `dark-rust-text` so they still read, and the washes become dark tints (`dark-correct-wash`, `dark-wrong-wash`, `dark-sun-wash`). Primary buttons flip to light ink with `dark-paper` text. The dark `theme-color` is `dark-paper`.

### Article colours
`article-der` (blue), `article-die` (plum) and `article-das` (violet) tint a German noun. They sit off the green/rust feedback axis on purpose, so *das* never reads as "correct" and *die* never reads as "wrong". Each has a brighter dark-theme twin in `public/styles.css` (`#8db8ee`, `#f08cc0`, `#b9a2f0`), and all of them reach at least 5:1 on cream, the correct wash and the wrong wash.

### Named Rules
**The Sun Marks Progress Rule.** Sun yellow appears only where progress or the next step lives: the level ring, the rank meter, today, the guided-practice button, a highlighted solution, the brand tile. It is never decoration and never a second button colour.

**The Article Colour Rule.** Gender colours support the visible article but never replace it. The text always says *der*, *die* or *das*, and colour only adds to it.

**The Feedback Pair Rule.** Green means correct or earned progress, and rust means wrong. Neither colour is used for decoration or for article tints. Text in rust always uses `rust-text`, never `kiln-rust`.

## Typography

**Display Font:** Fraunces (with Georgia, serif), variable 500–700 weight on a 9–144 optical-size axis
**Body Font:** Inter (with ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif), variable 400–800
Both load from Google Fonts with `display=swap`, and the system fallbacks cover a failed load.

**Character:** Fraunces has soft corners and a little warmth. It sets the words you are learning and the headings that frame them. Inter is plain and exact, and it carries everything else.

### Hierarchy
- **Display** (`display`): page titles (h1). 34px on phones.
- **Headline** (`headline`): section and card titles (h2), including the hero cards. 22px on phones (24px inside guided practice).
- **Prompt** (`prompt`): the practice prompt at 34px on phones. German prompts are Fraunces 600, and English prompts switch to Inter 600 (`.prompt-en`). Prompts longer than 34 characters drop to clamp(22px, 4vw, 30px) at 1.3 line height (23px on phones). A prompt with a single word of 13+ letters (`.long-word`) drops to clamp(26px, 4.5vw, 40px) (26px on phones). Prompts never widen the page: `overflow-wrap: anywhere` is the safety net. Built sentences and solutions are Fraunces at 22px and 18px.
- **Title** (`title`): card and list-item titles (h3), in Inter 700. 15–16px on phones.
- **Body** (`body`): all running text at 16px and 1.45 line height. Intros use 17px in `moss-muted` (15px on phones) with a maximum width of about 630px. Theory text uses 1.65 line height.
- **Body small** (`body-small`): meta lines, hints, translations and table text at 14px, usually in `moss-muted`.
- **Caption** (13px): phone-only secondary lines such as lesson-card meta, plan chips, the "I know this" explanation and `kbd`.
- **Label** (`label`): uppercase eyebrows at 12px, weight 750, 0.12em tracking, in `rust-text` on paper and `workshop-sun` on the deep blocks.
- **Micro** (11px): tab-bar labels and the grammar meter's Pass tick, never for running text.

The full text scale is 11 · 12 · 13 · 14 · 16 · 17 · 18 (typed input, solutions) · 19 · 22/24 (phone headlines) · 30, plus the clamped prompt and display sizes. Use a step from this list instead of a new size.

### Named Rules
**The German Gets the Serif Rule.** Fraunces is reserved for headings and for the German itself: German prompts, German answer choices (17px), match tiles, built words and sentences, solutions, feedback words, theory examples and table forms, and the round summary. English prompts, buttons, counts, labels and instructions stay in Inter.

**The Plain Count Rule.** Numbers are set as plain words and digits ("12 correct · 15 answered"), in body or title weight. Large decorative numerals and percentage gauges are not used.

## Layout

The app has two layouts that switch at 760px.

- **Desktop (above 760px):** a fixed 238px forest-ink sidebar holds the brand, navigation and the level ring with the rank summary. Content sits in a centred `.page` column with a maximum width of 1100px, `page-x` side padding, 44px of top padding and a 72px top bar. Cards tile in two-column grids (lessons, help) or a 1.35 : 0.65 split (progress). Practice centres a single card up to 690px wide.
- **Phone (760px and below):** the sidebar becomes a frosted bottom tab bar with five equal icons and labels, 54px targets and safe-area padding. A compact 60px top bar holds the brand, streak pill, sound toggle, theme toggle and account. Page padding drops to 20px. Lesson cards merge into one grouped list with hairline dividers. Stats become a three-column strip. During practice the tab bar is hidden, the practice card goes edge to edge, the prompt becomes its own raised card, and answer feedback is a sticky bottom sheet with a full-width 52px button.
- **Further breakpoints:** 1000px stacks the guided-practice card vertically, 480px stacks feedback and makes action buttons full width, 430px hides the word mark beside the brand tile, and 359px tightens the top bar for 320px phones.

Spacing follows a loose 4/8/14/20/28 rhythm, with 36px between sections on desktop and 24px on phones. Grid gaps are 8–14px.

### Named Rules
**The Thumb Zone Rule.** On phones, the next action sits at the bottom and full width. Answer feedback is a sheet fixed to the bottom of the screen, and the round-end actions stick to the bottom edge. Practice never shows the tab bar. The guided-practice button is the one exception: it closes the hero card near the top of Today.

**The No Sideways Scroll Rule.** Nothing may overflow at 320px. Long words wrap (`overflow-wrap: anywhere`), and wide theory tables scroll inside their own bordered box.

## Elevation & Depth

**Layered paper.** The page is the bench and every card is a sheet of cream paper resting on it. Depth comes from three things together: tone (cream on warm paper, ink blocks above both), 1px pencil-line borders, and soft shadows tinted with forest ink rather than grey.

Today the ambient shadow sits on the practice card, the auth card, the phone prompt card and the hover state of lesson and rule cards. Stat, rule, lesson and help cards rest on borders alone. New and refreshed surfaces should rest cards on the ambient shadow. Bringing the existing border-only cards up to that is open work, not yet done.

### Shadow Vocabulary
- **Ambient sheet** (`box-shadow: 0 10px 30px rgba(23,38,30,.07)`, `--shadow`; `0 10px 30px rgba(0,0,0,.35)` in dark): the resting lift of a sheet, and the hover lift of a card.
- **Key ledge** (`box-shadow: 0 2px 0 #e0dccf`; `#343b36` in dark): a 2px solid ledge under answer choices and letter tiles. It takes the feedback colour on correct and wrong answers.
- **Segment lift** (`box-shadow: 0 1px 3px rgba(23,38,30,.12)`): the active segment of a segmented filter.
- **Bottom sheet** (`box-shadow: 0 -12px 30px rgba(23,38,30,.12)`): the phone feedback sheet, which rises from below.

### Named Rules
**The Ink-Tinted Shadow Rule.** Light-theme shadows are always forest ink (`rgba(23,38,30,…)`), never neutral black. In dark, shadows deepen, and lift comes mainly from the lighter card tone.

**The One Hero Rule.** Each screen has at most one solid deep-green block: guided practice on Today, the rank card on Progress. It is the top layer on the page and carries the sun accent.

## Shapes

Corners are generous and get rounder as surfaces get bigger: 6px for keyboard keys and `kbd`, 10px for inner segments and theory tables, 14px for buttons, choices, inputs and icon tiles, 18px for cards, 22–24px for hero cards, the phone prompt card and the feedback sheet's top corners, and 28px for the desktop practice card. Pills (999px) are used for the streak, the sound and theme toggles, chips, progress tracks and the active tab-bar indicator. The level ring and the rule card's 44px play disc are full circles. Borders are 1px on surfaces and 1.5px on answer tiles and typed inputs. Nothing is sharp-cornered.

## Components

The feel is calm and precise: big, clear targets with thin borders and small, quick state changes that keep the focus on the German.

### Buttons
- **Shape:** 14px corners (`rounded.md`), at least 48px tall (52px for full-width phone actions).
- **Primary:** forest ink with cream text, weight 750, 11px × 18px padding. It darkens to `forest-ink-hover` on hover.
- **Secondary:** cream card with a 1px `#d9d5c8` border. The border turns ink on hover.
- **Hero:** sun yellow with ink text, only inside the guided-practice card. It brightens to `workshop-sun-hover` on hover.
- **Press:** every button, choice, card and tile scales to 0.98 on press (100ms transform). Colour transitions take 150ms.
- **Disabled:** 60% opacity with a wait cursor.
- **Link button:** inherits its colour, weight 700, underlined, for inline actions.

### Answer choices (signature)
- **Style:** cream tiles at least 58px tall with a 1.5px `tile-edge` border, a key ledge and 16px Inter 650 text. Choices use two columns on desktop and one on phones.
- **Key hint:** a 28px `soft-wash` square showing 1–9. It is hidden on touch devices (`hover: none`).
- **States:** hover turns the border ink. Correct switches to `correct-wash` with a green border and ledge. Wrong switches to `wrong-wash` with a `rust-press` border and ledge. Answered tiles keep full opacity, so the right answer stays readable, while the remaining options fade.
- **German options** use Fraunces at 17px; English options stay Inter 16px.

### Letter and word tiles
46px square letter tiles (or auto-width word tiles) with 12px corners and a key ledge, centred in a wrapping row. Used letters fade to 30% opacity. The answer forms above them on a 2px ink underline.

### Inputs / Fields
- **Typed answer:** white (cream card in dark), at least 54px tall, 1.5px `#d9d5c8` border, 14px corners, 18px text. The border turns ink on focus.
- **Auth fields:** the same family at 12px padding and 16px text, with 10px corners.
- **Focus ring (all controls):** a 3px `focus-brass` outline offset by 3px, switching to `workshop-sun` on dark surfaces and in the dark theme.

### Chips and segmented filters
- **Segmented filter:** a `soft-wash` trough with 4px padding and 14px corners, holding 40px borderless segments in `moss-muted`. The active segment turns cream with ink text and a segment lift. On phones the segments stretch to equal widths.
- **Input toggle (Choose / Type):** small pill filters, with the active one solid ink.
- **Plan chips:** pills in `forest-raised` with pale text inside the guided-practice hero, listing the round's mix.

### Cards / Containers
- **Corner style:** 18px (`rounded.lg`).
- **Background:** cream card on warm paper.
- **Shadow strategy:** layered paper (see Elevation). The ambient sheet shadow is the target resting state, and hover deepens the border to `#aeb7ae`.
- **Border:** 1px `pencil-line`.
- **Internal padding:** 20–24px on desktop and 12–16px on phones.
- **Lesson cards:** a 48px sage icon tile, title, meta line and a thin progress bar. Topic bars count every correct answer toward the six-step ladder, so partial progress shows. On phones the cards merge into one grouped list with 68px rows.
- **Rule cards:** one card-wide native button starts practice and draws a 44px ink play disc in the top-right corner, while the theory section below stays independently interactive. Passed rules turn a pale green with a sage disc.

### Hero cards
Guided practice (Today) and the rank card (Progress) are solid forest-ink blocks with 24px corners and cream text. Inside them, eyebrows, meters and focus rings switch to sun, and secondary text becomes `#b9c6bc`.

### Navigation
- **Desktop:** the forest-ink sidebar has 12px × 14px nav items in `#c7d1c9` at weight 650 with 20px Lucide-style stroke icons (Grammar uses a Fraunces "§"). Hover and active fill `forest-raised` with white text. The level ring is a sun conic-gradient progress ring around the level number.
- **Phone:** a bottom tab bar of frosted cream (`rgba(255,253,247,.96)` with a 12px backdrop blur), with an icon over an 11px label. The active tab gets a 52 × 28px pill behind its icon (`#ede6cf`) and weight 750.
- **Top bar:** the streak pill (flame icon in `rust-press` plus the count), a 44px round sound toggle, a 44px round theme toggle that cycles device → light → dark, and the account.

### Grammar meter (signature)
A 9px pill track split into correct (green), incorrect (rust) and unanswered (`soft-wash`) segments, with a 2px ink tick and an 11px label marking the pass target. Segment widths animate over 200ms, and not at all under `prefers-reduced-motion`.

### Feedback sheet
Below 760px, answer feedback is a sheet fixed to the bottom of the screen (at most 70vh, scrolling inside). It has 24px top corners and the bottom-sheet shadow, is tinted `correct-wash` or `#fae6dc` by outcome, and holds a full-width 52px continue button. While it is open the practice card gains 280px of bottom padding, and "I know this" hides. On desktop it is an inline row separated from the answers by a hairline. The grammar Rule note appears only after answering, in sage, below the feedback.

### Round summary
A round ends on plain counts ("8 of 10 answers right · +12 XP") and a "What moved" list: each word with its step change ("2/6 → 3/6 correct"), "Learned", or its spaced-check result. Guests also see "Saved on this device". Mistake review follows, and the actions stick to the bottom on phones. No percentages, no stat tiles.

## Do's and Don'ts

### Do:
- **Do** set German prompts, solutions and built sentences in Fraunces, and everything else in Inter.
- **Do** keep controls at least 48px tall (44px for icon toggles) with 14px corners.
- **Do** give every card a 1px `pencil-line` border and an ink-tinted ambient shadow (`0 10px 30px rgba(23,38,30,.07)`).
- **Do** keep one deep-green hero block per screen, lit by sun yellow.
- **Do** define every new colour for both themes, using the `:root[data-theme=dark]` tokens and `:where([data-theme=dark])` overrides in `public/styles.css`.
- **Do** keep the next action at the bottom of the screen, full width, on phones.
- **Do** keep motion to small, quick state changes (100–200ms, scale 0.98 on press), and switch off animation that conveys data under `prefers-reduced-motion`.

### Don't:
- **Don't** let the design drift toward a clinical SaaS dashboard: no cold grey-blue palettes, KPI tiles or percentage gauges. Today leads with what's due, and lifetime totals live only on Progress, as plain counts.
- **Don't** let it become a dense textbook: no walls of small text, no tables outside theory, no cramped phone layouts. Theory stays collapsed until asked for.
- **Don't** use sun yellow as decoration or as a second button colour.
- **Don't** use green or rust at full strength for anything except correct and wrong feedback.
- **Don't** let colour replace the written article or any other text.
- **Don't** use neutral black or grey shadows in the light theme, or sharp corners anywhere.
- **Don't** allow sideways page scroll at 320px.
