import { Steps, FlowEditor } from './Simulation.jsx';
import React from 'react';
import './field-lab.css';

function Policy({ ui, answer, onChange, disabled }) {
  const columns = ['Action', 'Source CIDR', 'Destination CIDR', 'Protocol', 'Port'];
  if (ui.serviceRequired) columns.push('Service');
  const options = [['Allow', 'Deny'], null, null, ['TCP', 'UDP'], null];
  const rules = answer ?? ui.requests.map(() => columns.map(() => ''));
  function update(i, j, value) {
    const next = rules.map((row, n) => (n === i ? row.map((v, k) => (j === k ? value : v)) : row));
    onChange(next.flat().some(Boolean) ? next : null);
  }
  return (
    <>
      <p>
        Complete the inbound rules in the order shown. Use standard ports and /32 for a single host. The firewall
        applies the first matching rule and denies all other traffic. Return traffic is stateful.{' '}
        {ui.serviceRequired && 'Enter the service acronym separately from the numeric port.'}
      </p>
      <div className="field-inventory">
        {ui.inventory.split(' · ').map((line) => (
          <code key={line}>{line}</code>
        ))}
      </div>
      {ui.requests.map((request, i) => (
        <fieldset key={i}>
          <legend>
            {i + 1}. {request}
          </legend>
          <div className="acl-row">
            {columns.map((label, j) => {
              const props = {
                value: rules[i][j],
                disabled,
                'aria-label': 'Rule ' + (i + 1) + ' ' + label,
                onChange: (event) => update(i, j, event.target.value),
              };
              return (
                <label key={label}>
                  {label}
                  {options[j] ? (
                    <select {...props}>
                      <option value="">—</option>
                      {options[j].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      {...props}
                      autoComplete="off"
                      maxLength={j === 4 ? 5 : j === 5 ? 32 : 18}
                      inputMode={j === 4 ? 'numeric' : 'text'}
                    />
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <p className="practical-hint">Default rule · Deny all</p>
    </>
  );
}

function FieldLab({ item, response, onChange, disabled, phase }) {
  const ui = item.interaction;
  const values = response ?? ui.fields?.map(() => '');
  const columns = ui.fields?.[0].options;
  const matrix =
    columns?.length &&
    ui.fields.every((f) => f.options.length === columns.length && columns.every((c) => f.options.includes(c)));
  function choose(i, value) {
    const next = values.map((v, j) => (i !== j ? v : v === value ? '' : value));
    onChange(next.some(Boolean) ? next : null);
  }
  return (
    <section className="field-lab">
      {ui.type === 'acl' ? (
        <Policy {...{ ui, onChange, disabled }} answer={response} />
      ) : (
        <>
          {!phase && <p>{ui.brief}</p>}
          {matrix ? (
            <div className="field-matrix">
              {ui.fields.map(({ label }, i) => (
                <div key={i} role="group" aria-label={label}>
                  <strong>{label}</strong>
                  {columns.map((c) => (
                    <button
                      key={c}
                      type="button"
                      disabled={disabled}
                      aria-pressed={values[i] === c}
                      onClick={() => choose(i, c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            ui.fields.map(
              ({ label, options }, i) =>
                (!phase || (phase === 'evidence') === !options.length) && (
                  <fieldset key={i}>
                    <legend>{label}</legend>
                    <div className={options.length ? 'field-choices' : 'field-events'}>
                      {(options.length ? options : ui.rows).map((text, j) => {
                        const value = options.length ? text : String(j);
                        return (
                          <button
                            type="button"
                            key={value}
                            disabled={disabled}
                            aria-pressed={values[i] === value}
                            onClick={() => choose(i, value)}
                          >
                            {options.length ? text : <code>{text}</code>}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ),
            )
          )}
        </>
      )}
    </section>
  );
}

function Decision({ field, value, choose, disabled, record }) {
  return (
    <fieldset>
      <legend>{field.prompt}</legend>
      {field.options.map((v) => (
        <button
          className="sim-row"
          key={v}
          disabled={disabled}
          aria-pressed={value === v}
          onClick={() => choose(value === v ? '' : v)}
        >
          {record ? <code>{v}</code> : v}
        </button>
      ))}
    </fieldset>
  );
}

export function FieldSimulation({ item, response, onChange, disabled, Topology }) {
  const { interaction: ui, scenario } = item;
  const acl = ui.type === 'acl',
    map = ui.type === 'topology';
  const logs = !!ui.rows?.length;
  const names = acl
    ? ['Inspect ticket', 'Edit ACL', 'Test traffic']
    : map
      ? ['Inspect paths', 'Place devices', 'Verify design']
      : logs
        ? ['Pin evidence', 'Investigate', 'Respond']
        : ['Inspect records', 'Apply controls', 'Verify outcome'];
  const { primary = null, intake = '', check = '' } = response ?? {};
  function update(field, value) {
    const next = { primary, intake, check, [field]: value };
    if (next.primary && !Object.keys(next.primary).length) next.primary = null;
    onChange(next.primary || next.intake || next.check ? next : null);
  }
  const work = { item, response: primary, onChange: (v) => update('primary', v), disabled };
  const brief = acl ? (
    <>
      <div className="field-inventory">
        {ui.inventory.split(' · ').map((v) => (
          <code key={v}>{v}</code>
        ))}
      </div>
      <ol>
        {ui.requests.map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ol>
      <p>Default deny · Stateful return traffic · First match wins</p>
    </>
  ) : (
    <p>{map ? item.stimulus.instructions : ui.brief}</p>
  );
  const notes = map
    ? ui.slots.map((s) => [s.label, ui.elements.find((e) => e.id === primary?.[s.id])?.label])
    : acl
      ? ui.requests.map((r, i) => ['Rule ' + (i + 1), primary?.[i]?.map((x) => x || '—').join(' · ')])
      : ui.fields.map((f, i) => [f.label, f.options.length ? primary?.[i] : ui.rows[primary?.[i]]]);
  const flowRules = acl
    ? ui.requests.map((_, i) => {
        const [action, src, dst, proto, port, service = ''] = primary?.[i] || ['', '', '', '', ''];
        return [action.toLowerCase(), src, dst, service.trim().replace(/[ _/-]/g, ''), proto.toLowerCase(), port];
      })
    : [];
  return (
    <Steps names={names} brief={brief} disabled={disabled} onReset={() => onChange(null)}>
      {(step) => (
        <>
          {step === 0 && (
            <>
              {brief}
              {logs ? (
                <FieldLab {...work} phase="evidence" />
              ) : (
                <Decision
                  field={scenario.intake}
                  value={intake}
                  choose={(v) => update('intake', v)}
                  disabled={disabled}
                  record
                />
              )}
            </>
          )}
          {step === 1 && (
            <>
              <div className="sim-note">
                <b>Pinned record</b>
                <p>{(logs ? notes[0][1] : intake) || 'No record pinned'}</p>
              </div>
              {map ? (
                <>
                  {brief}
                  <Topology {...work} />
                </>
              ) : (
                <>
                  {logs && (
                    <details>
                      <summary>View all records</summary>
                      {ui.rows.map((r, i) => (
                        <div className="sim-record" key={i}>
                          {r}
                        </div>
                      ))}
                    </details>
                  )}
                  {!acl && brief}
                  <FieldLab {...work} phase="configure" />
                </>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <h3>{acl ? 'Policy verification' : 'Case handoff'}</h3>
              {acl ? (
                flowRules.every((r) => r.every(Boolean)) ? (
                  <FlowEditor test rules={flowRules} disabled={disabled} />
                ) : (
                  <p>Complete both rules in Edit ACL to run a traffic test.</p>
                )
              ) : (
                <div className="sim-note">
                  {intake && (
                    <p>
                      <b>Pinned record</b> · {intake}
                    </p>
                  )}
                  {notes.map(([key, v]) => (
                    <p key={key}>
                      <b>{key}</b> · {v || 'Unanswered'}
                    </p>
                  ))}
                </div>
              )}
              <Decision
                field={scenario.check}
                value={check}
                choose={(v) => update('check', v)}
                disabled={disabled}
              />
            </>
          )}
        </>
      )}
    </Steps>
  );
}
export { FieldLab };
