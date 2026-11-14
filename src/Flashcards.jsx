import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import { FLASHCARDS, FLASHCARD_SECTIONS, FLASHCARD_REFERENCE, selectFlashcards, flashcardsCsv } from './flashcardData.js';
import './flashcards.css';

const allSections = FLASHCARD_SECTIONS.map(({ id }) => id);
const sectionLabels = Object.fromEntries(FLASHCARD_SECTIONS.map(({ id, label }) => [id, label]));
const endpoint = '/api/flashcards/review';

export function Flashcards() {
  const [section, setSection] = useState('all');
  const [taggedOnly, setTaggedOnly] = useState(false);
  const [index, setIndex] = useState(0);
  const [flippedId, setFlippedId] = useState(null);
  const [taggedIds, setTaggedIds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);
  const [exportScope, setExportScope] = useState('all');
  const [exportSections, setExportSections] = useState(allSections);
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    api(endpoint, { signal: request.signal }).then(({ taggedIds: ids }) => {
      setTaggedIds(ids);
      setError('');
    }).catch((err) => {
      if (!request.signal.aborted) setError(err.message || 'Could not load flashcard tags.');
    }).finally(() => {
      if (!request.signal.aborted) setLoading(false);
    });
    return () => request.abort();
  }, [loadKey]);

  const tags = taggedIds || [];
  const cards = selectFlashcards({ sections: section === 'all' ? allSections : [section], taggedOnly, taggedIds: tags, query });
  const currentIndex = Math.min(index, Math.max(0, cards.length - 1));
  const card = cards[currentIndex];
  const flipped = Boolean(card && flippedId === card.id);
  const tagged = Boolean(card && tags.includes(card.id));
  const exportCards = selectFlashcards({
    sections: exportScope === 'all' ? allSections : exportSections,
    taggedOnly: exportScope === 'tagged', taggedIds: tags,
  });

  function changeDeck(nextSection, nextTaggedOnly) {
    setSection(nextSection);
    setTaggedOnly(nextTaggedOnly);
    setIndex(0);
    setFlippedId(null);
  }

  function move(nextIndex) {
    setIndex(nextIndex);
    setFlippedId(null);
  }

  async function toggleTag() {
    if (!card || saving || taggedIds === null) return;
    setSaving(true);
    setError('');
    try {
      const result = await api(endpoint, {
        method: 'PUT', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cardId: card.id, tagged: !tagged }),
      });
      setTaggedIds(result.taggedIds);
      if (taggedOnly && tagged) {
        setIndex(currentIndex);
        setFlippedId(null);
      }
    } catch (err) {
      setError(`${err.message} The tag change was not confirmed. Retry to save it.`);
    } finally {
      setSaving(false);
    }
  }

  function download() {
    const blob = new Blob([flashcardsCsv(exportCards, tags)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `security-plus-flashcards-${exportScope}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(`Downloaded ${exportCards.length} cards. Open the CSV in a spreadsheet, wrap the text, and print the Front and Back columns.`);
  }

  return <>
    <div className="practical-page-header">
      <span className="eyebrow">A little recall, every day</span>
      <h1>Flashcards</h1>
      <p>Ports, services, and acronyms. Think of the answer, flip the card, and tag anything you want to revisit.</p>
    </div>
    {error && <div className="practical-error flashcard-error" role="alert">
      <span>{error}</span>
      {taggedIds === null && <button type="button" disabled={loading} onClick={() => setLoadKey((value) => value + 1)}>Retry loading tags</button>}
    </div>}
    <div className="flashcard-layout">
      <section className="practical-panel flashcard-study" aria-label="Study flashcards">
        <div className="flashcard-decks" aria-label="Flashcard sections">
          {[{ id: 'all', label: 'All cards' }, ...FLASHCARD_SECTIONS].map(({ id, label }) => <button
            type="button" key={id} aria-pressed={section === id} disabled={saving}
            onClick={() => changeDeck(id, taggedOnly)}
          >{label}<span>{id === 'all' ? FLASHCARDS.length : selectFlashcards({ sections: [id] }).length}</span></button>)}
        </div>
        <p className="flashcard-save-note">Cards can belong to several sections. All cards and CSV downloads include each card once.</p>
        <label className="flashcard-search">Find a card
          <input type="search" placeholder="Search acronyms, services, or ports" value={query} disabled={saving}
            onChange={(event) => { setQuery(event.target.value); setIndex(0); setFlippedId(null); }} />
        </label>
        <div className="flashcard-toolbar">
          <label><input type="checkbox" checked={taggedOnly} disabled={taggedIds === null || saving}
            onChange={(event) => changeDeck(section, event.target.checked)} /> Tagged cards only</label>
          <span>{loading ? 'Loading tags…' : taggedIds === null ? 'Tags unavailable' : `${tags.length} tagged for review`}</span>
        </div>
        {card ? <>
          <div className="flashcard-position" role="status">
            <span>{sectionLabels[card.section]}</span><span>Card {currentIndex + 1} of {cards.length}</span>
          </div>
          <button key={card.id} type="button" className={`flashcard ${flipped ? 'is-flipped' : ''}`}
            aria-label={flipped ? `Answer: ${card.back}. Activate to show front.` : `${card.front}. Activate to show answer.`}
            aria-pressed={flipped} onClick={() => setFlippedId(flipped ? null : card.id)}>
            <span className="flashcard-turn">
              <span className="flashcard-face flashcard-front" aria-hidden="true">
                <span className="flashcard-kicker">{card.section === 'ports' ? 'Which service uses this?' : card.section === 'services' ? 'What does this service do?' : 'What does this stand for?'}</span>
                <strong>{card.front}</strong><span className="flashcard-hint">Click or press Enter / Space to flip ↻</span>
              </span>
              <span className="flashcard-face flashcard-back" aria-hidden="true">
                <span className="flashcard-kicker">{card.front} · Answer</span>
                <span className="flashcard-answer">{card.back}</span><span className="flashcard-hint">Click to return to the front ↻</span>
              </span>
            </span>
          </button>
          <div className="flashcard-controls">
            <button type="button" disabled={saving || currentIndex === 0} onClick={() => move(currentIndex - 1)}>← Back</button>
            <button type="button" className={`flashcard-tag ${tagged ? 'is-tagged' : ''}`} aria-pressed={tagged}
              disabled={taggedIds === null || saving} onClick={toggleTag}>
              {saving ? 'Saving…' : tagged ? '★ Tagged for review' : '☆ Tag for review'}
            </button>
            <button type="button" disabled={saving || currentIndex === cards.length - 1} onClick={() => move(currentIndex + 1)}>Next →</button>
          </div>
          {currentIndex === cards.length - 1 && <p className="flashcard-end">You’ve reached the end of this deck. <button type="button" disabled={saving} onClick={() => move(0)}>Start again</button></p>}
        </> : <div className="flashcard-empty">
          <strong>{query.trim() ? 'No cards match this search and the current filters.' : 'No tagged cards in this section yet.'}</strong>
          <p>{query.trim() ? 'Try another term, choose another section, or clear the search.' : 'Tag a difficult card while studying, then return here for focused review.'}</p>
          <button type="button" className="practical-primary" onClick={() => { setQuery(''); changeDeck(section, false); }}>Show all cards in this section</button>
        </div>}
        <p className="flashcard-save-note">Review tags save to this site. Visitors using the same study instance or login share tags. These tags are separate from question flags and bookmarks.</p>
      </section>
      <aside className="flashcard-side" aria-label="Flashcard downloads and study notes">
        <section className="practical-panel flashcard-export">
          <div className="section-title"><div><h2>Take your cards with you</h2><p>Download a CSV to open in a spreadsheet and print.</p></div></div>
          <fieldset>
            <legend>Cards to download</legend>
            {[['all', 'All cards'], ['sections', 'Choose sections'], ['tagged', 'Tagged cards']].map(([value, label]) => <label key={value}>
              <input type="radio" name="flashcard-export" value={value} checked={exportScope === value}
                disabled={value === 'tagged' && taggedIds === null} onChange={() => { setExportScope(value); setNotice(''); }} /> {label}
            </label>)}
          </fieldset>
          {exportScope !== 'all' && <fieldset className="flashcard-export-sections">
            <legend>{exportScope === 'tagged' ? 'Include tagged cards from' : 'Include sections'}</legend>
            {FLASHCARD_SECTIONS.map(({ id, label }) => <label key={id}>
              <input type="checkbox" checked={exportSections.includes(id)} onChange={(event) => {
                setExportSections((previous) => event.target.checked ? [...previous, id] : previous.filter((value) => value !== id));
                setNotice('');
              }} /> {label}
            </label>)}
          </fieldset>}
          <p className="flashcard-export-count">{exportCards.length} cards selected for download</p>
          <button type="button" className="practical-primary" disabled={!exportCards.length || taggedIds === null || saving} onClick={download}>Download CSV ↓</button>
          {!exportCards.length && <p className="flashcard-save-note">{exportSections.length ? 'Tag cards in these sections to include them.' : 'Choose at least one section.'}</p>}
          <p className="flashcard-save-note">Includes Sections, Front, Back, and Tagged for review columns. Download choices are independent of the deck you are studying.</p>
          {notice && <p className="flashcard-download-notice" role="status">{notice}</p>}
        </section>
        <section className="practical-panel flashcard-notes">
          <h2>Use the context</h2>
          <p>Ports show common defaults and transports. Services can be configured differently; a port alone does not identify or secure traffic. Acronyms may have other meanings in other contexts.</p>
          <p>Covers all {FLASHCARD_REFERENCE.appendixEntries} acronym entries from the SY0-701 v{FLASHCARD_REFERENCE.objectivesVersion} appendix. Shared concepts are combined; context distinguishes ambiguous terms. Port cards include the service names and expansions.</p>
          <p>The objectives do not provide an exhaustive port-number checklist. These cards supplement the question bank.</p>
          <a href={FLASHCARD_REFERENCE.sourceUrl} target="_blank" rel="noreferrer">Official SY0-701 objectives ↗</a>
          <a href="https://www.iana.org/assignments/service-names-port-numbers/" target="_blank" rel="noreferrer">IANA port registry ↗</a>
        </section>
      </aside>
    </div>
  </>;
}
