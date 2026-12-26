import { GRAMMAR_VERSION, upgradeGrammar } from '../shared/grammar-progress.ts';

// Checked by tsc. A literal legacy version must not reduce the result to never.
const current = upgradeGrammar({ grammarVersion: 5 as const, ruleMastery: { sein: 95 }, xp: 157 });
current.grammarVersion satisfies typeof GRAMMAR_VERSION;
current.xp satisfies number;
// @ts-expect-error Legacy percentages are discarded during the upgrade.
void current.ruleMastery;
