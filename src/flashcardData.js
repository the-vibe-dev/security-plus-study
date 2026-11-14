import acronyms from './flashcard-acronyms.json' with { type: 'json' };
import networkServices from './flashcard-network.json' with { type: 'json' };
import additionalServices from './flashcard-services.json' with { type: 'json' };

export const FLASHCARD_SECTIONS = [
  { id: 'ports', label: 'Ports', description: 'Recognize common destination ports and transports.' },
  { id: 'services', label: 'Services', description: 'Recall what each network service does.' },
  { id: 'acronyms', label: 'Acronyms', description: 'Recall the full term before you flip.' },
];

// Port defaults are study references, not proof of a configured service. Protocols
// without fixed ports receive purpose/transport cards rather than invented ports.
export const FLASHCARD_REFERENCE = {
  exam: 'SY0-701', objectivesVersion: '6.0',
  sourceUrl: 'https://comptiacdn.azureedge.net/webcontent/docs/default-source/exam-objectives/comptia-security-sy0-701-exam-objectives-(6-0).pdf',
  appendixEntries: acronyms.filter((card) => card.appendixPage).length,
};

export const FLASHCARD_ALIASES = Object.fromEntries([
  ...networkServices.map(({ id }) => [`service-${id}`, `port-${id}`]),
  ...acronyms.filter(({ id, cardId }) => cardId !== id).map(({ id, cardId }) => [id, cardId]),
  ...additionalServices.filter(({ id, cardId }) => cardId !== `service-${id}`).map(({ id, cardId }) => [`service-${id}`, cardId]),
]);

export function resolveFlashcardId(id) {
  if (typeof id !== 'string') return null;
  const seen = new Set();
  while (Object.hasOwn(FLASHCARD_ALIASES, id)) {
    if (seen.has(id)) throw new Error('Circular flashcard alias.');
    seen.add(id);
    id = FLASHCARD_ALIASES[id];
  }
  return id;
}

function buildCards() {
  const cards = new Map();
  function create(id, section, front) {
    const card = { id, section, front, sections: new Set([section]), meanings: [], purposes: [], transports: [], objectiveIds: new Set() };
    cards.set(id, card);
    return card;
  }
  for (const { id, port, service, purpose } of networkServices) {
    const card = create(`port-${id}`, 'ports', port);
    card.service = service;
    card.sections.add('services');
    card.purposes.push(purpose);
  }
  for (const meaning of acronyms) {
    const id = resolveFlashcardId(meaning.id);
    const card = cards.get(id) || create(id, 'acronyms', '');
    card.sections.add('acronyms');
    card.meanings.push(meaning);
  }
  for (const { id, cardId, service, purpose, transport, objectiveIds } of additionalServices) {
    const canonicalId = resolveFlashcardId(cardId);
    const card = cards.get(canonicalId) || create(canonicalId, 'services', service);
    card.sections.add('services');
    card.purposes.push(purpose);
    card.transports.push(transport);
    for (const objective of objectiveIds) card.objectiveIds.add(objective);
  }
  return [...cards.values()].map((card) => {
    if (card.section === 'acronyms') {
      card.front = card.meanings.map(({ term, context }) => context ? `${term} (${context})` : term).join(' / ');
    }
    const purpose = [...new Set(card.purposes)].join('\n');
    const names = [...new Set(card.meanings.map(({ expansion }) => expansion))];
    const normalize = (value) => value.toLowerCase().replaceAll(/[^a-z0-9]/g, '');
    const definitions = names.filter((name) => !normalize(purpose).includes(normalize(name)));
    // Purpose answers absorb explanatory acronym notes instead of asking the same
    // concept again as a reverse card. Multi-term cards state all full terms.
    const notes = card.purposes.length || card.meanings.length > 1 ? [] : card.meanings.map(({ note }) => note).filter(Boolean);
    return {
      id: card.id, section: card.section,
      sections: FLASHCARD_SECTIONS.map(({ id }) => id).filter((id) => card.sections.has(id)),
      front: card.front,
      back: [card.service, ...definitions, purpose, ...card.transports, ...notes].filter(Boolean).join('\n'),
      meanings: card.meanings.map(({ id, term, context, appendixPage }) => ({ id, term, context, appendixPage })),
      objectiveIds: [...card.objectiveIds],
    };
  });
}

export const FLASHCARDS = buildCards();

export function selectFlashcards({ sections = FLASHCARD_SECTIONS.map(({ id }) => id), taggedOnly = false, taggedIds = [], query = '' } = {}) {
  const tags = new Set(taggedIds.map(resolveFlashcardId));
  const search = query.trim().toLowerCase();
  return FLASHCARDS.filter((card) => card.sections.some((section) => sections.includes(section)) && (!taggedOnly || tags.has(card.id)) &&
    (!search || `${card.front} ${card.back}`.toLowerCase().includes(search)));
}

// Quote every field and neutralize spreadsheet formulas even if future authored
// content starts with a formula prefix. BOM + CRLF supports common spreadsheet apps.
function csvField(value) {
  const text = String(value);
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function flashcardsCsv(cards, taggedIds = []) {
  const tagged = new Set(taggedIds.map(resolveFlashcardId));
  const labels = Object.fromEntries(FLASHCARD_SECTIONS.map(({ id, label }) => [id, label]));
  const uniqueCards = [...new Map(cards.map((card) => [card.id, card])).values()];
  const rows = [['Sections', 'Front', 'Back', 'Tagged for review'], ...uniqueCards.map((card) => [
    (card.sections || [card.section]).map((section) => labels[section]).join(' / '), card.front, card.back, tagged.has(card.id) ? 'Yes' : 'No',
  ])];
  return `\uFEFF${rows.map((row) => row.map(csvField).join(',')).join('\r\n')}\r\n`;
}
