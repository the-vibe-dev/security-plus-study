import inventory from './src/flashcard-coverage.json' with { type: 'json' };
import { FLASHCARDS, FLASHCARD_REFERENCE, resolveFlashcardId } from './src/flashcardData.js';

// The inventory is a versioned reference checklist, independent of the deck.
// A shared card must retain every mapped meaning; section membership creates no
// extra recall cards. Existing IDs may resolve through documented aliases.
export function validateFlashcardCoverage(cards = FLASHCARDS, reference = inventory) {
  const errors = [];
  const byId = new Map();
  for (const card of cards) {
    if (byId.has(card.id)) errors.push(`Duplicate card ID: ${card.id}`);
    byId.set(card.id, card);
    if (!/^[a-z0-9-]{1,100}$/.test(card.id) || !['ports', 'services', 'acronyms'].includes(card.section) ||
        typeof card.front !== 'string' || !card.front.trim() || typeof card.back !== 'string' || !card.back.trim()) {
      errors.push(`Invalid card: ${card.id}`);
    }
  }
  const meanings = reference.acronymEntries;
  if (reference.exam !== 'SY0-701' || reference.objectivesVersion !== '6.0' || meanings.length !== 334 ||
      new Set(meanings.map(({ term }) => term)).size !== 328 ||
      new Set(meanings.map(({ meaningId }) => meaningId)).size !== 334) {
    errors.push('The SY0-701 v6.0 checklist must retain 334 meanings and 328 distinct acronym labels.');
  }
  if (reference.sourceUrl !== FLASHCARD_REFERENCE.sourceUrl || reference.objectivesVersion !== FLASHCARD_REFERENCE.objectivesVersion ||
      !/^[0-9a-f]{64}$/.test(reference.sourceSha256)) {
    errors.push('Missing or inconsistent official source reference.');
  }
  for (const entry of meanings) {
    const card = byId.get(entry.cardId);
    const term = entry.term === 'IPSec' ? 'IPsec' : entry.term;
    const meaning = card?.meanings.find(({ id }) => id === entry.meaningId);
    if (!card || !card.sections.includes('acronyms') || !meaning || meaning.term !== term || meaning.appendixPage !== entry.page ||
        (entry.context && meaning.context !== entry.context)) {
      errors.push(`Missing appendix meaning: ${entry.term}${entry.context ? ` (${entry.context})` : ''}`);
    }
  }
  const appendixTerms = new Set(meanings.map(({ term }) => term));
  if (reference.protocolServices.length < 163) errors.push('The protocol/service reference checklist is incomplete.');
  for (const entry of reference.protocolServices) {
    const card = byId.get(entry.cardId);
    if (!card || !card.sections.includes('services')) errors.push(`Missing protocol/service: ${entry.topic}`);
    if (!['objectives', 'appendix', 'study-extension'].includes(entry.scope) ||
        entry.objectiveIds.some((id) => !/^[1-5]\.[1-9]$/.test(id)) ||
        entry.appendixTerms.some((term) => !appendixTerms.has(term))) {
      errors.push(`Invalid study reference: ${entry.topic}`);
    }
  }
  if (new Set(reference.protocolServices.map(({ cardId }) => cardId)).size !== reference.protocolServices.length) {
    errors.push('Duplicate protocol/service checklist entry.');
  }
  for (const id of reference.legacyCardIds) {
    if (!byId.has(resolveFlashcardId(id))) errors.push(`Existing review-tag identity removed: ${id}`);
  }
  return {
    status: errors.length ? 'FAIL' : 'PASS',
    uniqueCards: cards.length,
    sectionMemberships: Object.fromEntries(['ports', 'services', 'acronyms'].map((section) => [section, cards.filter((card) => card.sections.includes(section)).length])),
    appendixMeanings: meanings.length,
    appendixLabels: appendixTerms.size,
    mappedServices: reference.protocolServices.length,
    compatibleOriginalIds: reference.legacyCardIds.length,
    errors,
  };
}
