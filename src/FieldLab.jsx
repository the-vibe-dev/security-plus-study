import React from 'react';
import './field-lab.css';

function Policy({ ui, answer, onChange, disabled }) {
  const columns = ['Action', 'Source CIDR', 'Destination CIDR', 'Protocol', 'Port'];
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
        applies the first matching rule and denies all other traffic. Return traffic is stateful.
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
                      maxLength={j === 4 ? 5 : 18}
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

export function FieldLab({ item, response, onChange, disabled }) {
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
          <p>{ui.brief}</p>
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
            ui.fields.map(({ label, options }, i) => (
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
            ))
          )}
        </>
      )}
    </section>
  );
}
