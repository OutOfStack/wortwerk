# Wortwerk picture vocabulary

These local SVGs teach 250 German nouns. Each filename starts with the permanent vocabulary ID from the [picture bank](../picture-bank.js). For example, *der Apfel* uses `0-1.svg` for recognition and `0-2.svg` for typed recall.

## Sources

Each adapted illustration identifies its original collection and icon in an SVG comment.

- [Google Noto Emoji](https://github.com/googlefonts/noto-emoji#license), Google LLC, supplied by [@iconify-json/noto 1.2.10](https://www.npmjs.com/package/@iconify-json/noto/v/1.2.10). The SVG artwork is under the [Apache License 2.0](LICENSE-APACHE.txt).
- [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji), Microsoft Corporation, supplied by [@iconify-json/fluent-emoji-flat 1.2.6](https://www.npmjs.com/package/@iconify-json/fluent-emoji-flat/v/1.2.6). See the [MIT license](LICENSE-FLUENT.txt).

Wortwerk scales each adaptation onto a 256 × 192 canvas, adds a background and in some cases adjusts colours or geometry for legibility. The remaining illustrations were drawn in SVG for Wortwerk with AI assistance. All artwork is served locally.

## Review

An independent AI reviewer inspected both views of each noun at 216 and 152 pixels wide. The review covered meaning, distinguishable views, proportions, anatomy, connections, cropping and contrast. Replacements went through the same review. This is a visual check. Learner testing is still pending.

The [review record](../../docs/picture-review.tsv) identifies each approved file, its German noun, the inspection batch and a SHA-256 digest with LF line endings. Pilot, A, Food and Home identify initial batches. R identifies new or revised pictures. For a changed image, inspect the actual rendered file at both sizes before updating its entry. The picture test rejects missing, stale or unused entries.
