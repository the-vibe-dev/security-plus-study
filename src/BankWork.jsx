import React from 'react';
import { Steps } from './Simulation.jsx';

const stages = {
  single_select: ['Check records', 'Make decision'],
  multi_select: ['Pin evidence', 'Correlate records'],
  matching: ['Make assignments', 'Apply policy'],
  ordering: ['Build runbook', 'Check criteria'],
  timeline: ['Normalize clocks', 'Sequence events'],
  topology: ['Place devices', 'Validate paths'],
  simulated_cli: ['Inspect fixture', 'Verify findings'],
  firewall_rules: ['Identify services', 'Configure rules', 'Test traffic'],
};

export function Worksheet({ item, entries, save, disabled, review = false }) {
  const { kind, labels, instruction } = item.work;
  const audit = kind === 'audit';
  const paths = item.interaction.type === 'topology';
  const action = (value) => (paths ? { Include: 'Permit', Exclude: 'Deny' }[value] : value);
  const decisions = ['Include', 'Exclude'];
  const sortable = audit && !review && !disabled;
  const [drag, setDrag] = React.useState(null);
  const done = entries.filter((v) => v.trim()).length;
  function change(i, value) {
    save(entries.map((prior, index) => (index === i ? value : prior)));
  }
  return (
    <section className="bank-work">
      <small>
        {audit ? 'Independent record set' : kind === 'clock' ? 'Time worksheet' : 'Change ticket'} · {done}/
        {labels.length} recorded · {item.interaction.type === 'single_select' ? 50 : 25}% of score
      </small>
      <h3>{instruction}</h3>
      {audit && !review && (
        <p>
          {paths
            ? 'Permit only the paths allowed by the policy.'
            : 'Include each record that meets the instruction. Exclude every other record.'}{' '}
          Tap an action or drag records to a tray.
        </p>
      )}
      {sortable && (
        <div className="bank-trays">
          {decisions.map((value) => (
            <div
              key={value}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (drag !== null) change(drag, value);
                setDrag(null);
              }}
            >
              <strong>{action(value)}</strong>
              <div>
                {entries.map(
                  (entry, i) =>
                    entry === value && (
                      <button key={i} aria-label={'Clear record ' + (i + 1)} onClick={() => change(i, '')}>
                        #{i + 1} ×
                      </button>
                    ),
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {labels.map((label, i) => (
        <div
          className="bank-field"
          key={i}
          draggable={sortable}
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', String(i));
            setDrag(i);
          }}
          onDragEnd={() => setDrag(null)}
        >
          <div>
            <small>
              {audit ? 'Record' : kind === 'clock' ? 'Event' : 'Service'} {i + 1}
            </small>
            <strong>{label}</strong>
          </div>
          {review ? (
            <b>{action(entries[i]) || 'Unanswered'}</b>
          ) : audit ? (
            <div role="group" aria-label={label}>
              {decisions.map((value) => (
                <button
                  key={value}
                  type="button"
                  disabled={disabled}
                  aria-pressed={entries[i] === value}
                  onClick={() => change(i, entries[i] === value ? '' : value)}
                >
                  {action(value)}
                </button>
              ))}
            </div>
          ) : (
            <input
              aria-label={label}
              autoComplete="off"
              placeholder={kind === 'clock' ? 'HH:MM UTC' : 'Service'}
              maxLength={kind === 'clock' ? 5 : 64}
              disabled={disabled}
              value={entries[i]}
              onChange={(e) => change(i, e.target.value)}
            />
          )}
        </div>
      ))}
    </section>
  );
}

export function BankWork({ item, primary, entries, save, disabled, reset, evidence, controls, summary, probe }) {
  const type = item.interaction.type;
  const props = { item, entries, save, disabled };
  const sheet = (
    <>
      {type === 'topology' && (
        <details className="sim-note">
          <summary>Inspect your network layout</summary>
          {controls}
        </details>
      )}
      {['ordering', 'matching', 'multi_select', 'simulated_cli'].includes(type) && (
        <details className="sim-note">
          <summary>Consult your first step</summary>
          {summary}
        </details>
      )}
      <Worksheet {...props} />
    </>
  );
  const review = (
    <>
      <Worksheet {...props} review />
      <h3>Recorded response</h3>
      {summary}
    </>
  );
  const notes = ['timeline', 'firewall_rules'].includes(type);
  const main = (
    <>
      {notes && <Worksheet {...props} review />}
      {evidence}
      {controls}
    </>
  );
  const first = notes || type === 'single_select';
  const pages = first ? [sheet, main] : [main, sheet];
  if (probe)
    pages.push(
      <>
        <h3>Verify the policy</h3>
        <p>
          Test a required connection and a connection outside the approved scope. These local probes do not change
          your score.
        </p>
        {primary?.length ? summary : <p>Using the starting policy.</p>}
        {probe}
      </>,
    );
  return (
    <Steps
      names={[...stages[type], 'Review']}
      brief={
        <>
          <p>{item.prompt}</p>
          {evidence}
          <Worksheet {...props} review />
        </>
      }
      disabled={disabled}
      onReset={reset}
    >
      {(step) => pages[step] ?? review}
    </Steps>
  );
}

export function WorkFeedback({ work, possible }) {
  return (
    <section className="bank-work">
      <p>
        Primary task earned {work.primaryEarned}/{possible} before weighting. Worksheet accounts for{' '}
        {work.share * 100}% of this case.
      </p>
      {work.results.map((r, i) => (
        <div className="bank-field" key={i}>
          <div>
            <strong>{r.label}</strong>
            {r.reason && <p>{r.reason}</p>}
          </div>
          <b>
            {r.correct ? 'Correct' : 'Expected'} · {r.expected}
          </b>
        </div>
      ))}
      {work.reason && <p>{work.reason}</p>}
    </section>
  );
}
