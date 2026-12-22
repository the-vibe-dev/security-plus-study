import React, { useState } from 'react';
import {
  packet,
  signins,
  contextRows,
  copies,
  bids,
  machines,
  logs,
  actions,
  people,
  roles,
  controls,
  inventory,
  ticket,
  defect,
  result,
  ip,
  validPort,
} from '../case-data.mjs';
import './simulation.css';

export function Steps({ names, children, brief, disabled, onReset }) {
  const [step, setStep] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const top = React.useRef();
  function go(index) {
    setStep(index);
    top.current?.scrollIntoView({ block: 'start' });
  }
  return (
    <div className="sim" ref={top}>
      <div className="sim-bar">
        <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Close brief' : 'Situation brief'}
        </button>
        {!disabled && (
          <button
            onClick={() => {
              if (confirm('Clear this question’s responses? Other questions will stay saved.')) {
                onReset();
                go(0);
              }
            }}
          >
            Reset case
          </button>
        )}
      </div>
      {expanded && <div className="sim-note">{brief}</div>}
      <nav aria-label="Case steps">
        {names.map((name, i) => (
          <button key={name + i} aria-current={step === i ? 'step' : undefined} onClick={() => go(i)}>
            {i + 1} · {name}
          </button>
        ))}
      </nav>
      {children(step)}
      <div className="sim-bar">
        <button disabled={!step} onClick={() => go(step - 1)}>
          Back a step
        </button>
        <small>
          Step {step + 1} of {names.length}
        </small>
        {step < names.length - 1 ? (
          <button className="practical-primary" onClick={() => go(step + 1)}>
            Next step →
          </button>
        ) : (
          <strong>End of case</strong>
        )}
      </div>
    </div>
  );
}

export function FlowEditor({ rules, update, disabled, test }) {
  const [flow, setFlow] = useState(['', '', 'tcp', '']);
  const [notice, setNotice] = useState('');
  const fields = ['Action', 'Source CIDR', 'Destination CIDR', 'Service', 'Protocol', 'Port'];
  const errors = rules.flatMap((r, i) => (defect(r) ? ['Row ' + (i + 1) + ' · ' + defect(r)] : []));
  function simulate() {
    if (errors.length) return setNotice(errors.join(' '));
    if (ip(flow[0]) === null || ip(flow[1]) === null || !validPort(flow[3]))
      return setNotice('Use individual IPv4 addresses and a port from 1 to 65535.');
    const [ok, i] = result(rules, flow);
    setNotice((ok ? 'ALLOW' : 'DENY') + ' · ' + (i < 0 ? 'Implicit deny' : 'Rule ' + (i + 1)));
  }
  const input = (name, v, set, options) => (
    <label key={name}>
      {name}
      {options ? (
        <select disabled={disabled && !test} value={v} onChange={(e) => set(e.target.value)}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input
          autoComplete="off"
          maxLength={32}
          disabled={disabled && !test}
          value={v}
          onChange={(e) => set(e.target.value)}
        />
      )}
    </label>
  );
  return (
    <>
      {test ? (
        <>
          <p>Test a flow against your policy using individual addresses without prefixes.</p>
          <div className="sim-fields">
            {['Source IP', 'Destination IP', 'Protocol', 'Destination port'].map((k, j) =>
              input(
                k,
                flow[j],
                (v) => {
                  setFlow(flow.with(j, v));
                  setNotice('');
                },
                j === 2 ? ['tcp', 'udp'] : null,
              ),
            )}
          </div>
          <button onClick={simulate}>Run test</button>
        </>
      ) : (
        <p>
          Configure three permits and an explicit final deny. Enter canonical IPv4 networks, /32 for individual
          hosts, and each service name and standard port. The first match wins. Service labels are checked
          separately.
        </p>
      )}
      <p role="status">{notice}</p>
      {rules.map((r, i) =>
        test ? (
          <div className="sim-record" key={i}>
            {i + 1} · {r.join(' | ')}
          </div>
        ) : (
          <fieldset key={i}>
            <legend>Rule {i + 1}</legend>
            <div className="sim-fields">
              {fields.map((k, j) =>
                input(
                  k,
                  r[j],
                  (v) => {
                    setNotice('');
                    update(rules.with(i, r.with(j, v)));
                  },
                  j === 0 ? ['allow', 'deny'] : j === 4 ? ['tcp', 'udp', 'any'] : null,
                ),
              )}
            </div>
            {[-1, 1].map((d) => (
              <button
                key={d}
                disabled={disabled || !rules[i + d]}
                onClick={() => {
                  setNotice('');
                  update(rules.with(i, rules[i + d]).with(i + d, r));
                }}
              >
                {d < 0 ? 'Move up' : 'Move down'}
              </button>
            ))}
          </fieldset>
        ),
      )}
      {!test && (
        <button onClick={() => setNotice(errors.join(' ') || 'Valid syntax. Test your policy on the next step.')}>
          Validate syntax
        </button>
      )}
    </>
  );
}
const initialRules = [
  ['allow', '', '', '', 'tcp', ''],
  ['deny', '0.0.0.0/0', '0.0.0.0/0', 'any', 'any', 'any'],
  ['allow', '', '', '', 'tcp', ''],
  ['allow', '', '', '', 'tcp', ''],
];
function Roles({ assigned, update, disabled }) {
  const [person, pick] = useState(null);
  function place(i, j) {
    if (!disabled && Number.isInteger(i) && people[i]) {
      update(assigned.with(i, j));
      pick(null);
    }
  }
  return (
    <>
      <p>
        Drag a person onto a role, or select a person and then a role. Select a person again to change the
        assignment.
      </p>
      <div className="sim-fields">
        {roles.map((r, j) => (
          <button
            key={r}
            disabled={disabled}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const raw = e.dataTransfer.getData('application/x-lab-index');
              if (raw) place(+raw, j);
            }}
            onClick={() => place(person, j)}
          >
            {r}
          </button>
        ))}
      </div>
      {people.map(([name, duty, prior], i) => (
        <button
          key={name}
          className="sim-row"
          draggable={!disabled}
          disabled={disabled}
          onDragStart={(e) => e.dataTransfer.setData('application/x-lab-index', String(i))}
          aria-pressed={person === i}
          onClick={() => pick(i)}
        >
          {name} · {prior} → {roles[assigned[i]] || 'Unassigned'}
          <small>{duty}</small>
        </button>
      ))}
    </>
  );
}
const ledger = (
  <div className="sim-note">
    <p>Fulfillment · $400,000 asset · 25% lost per incident · one incident every two years</p>Billing · $150,000
    asset · 40% lost per incident · three incidents every five years
  </div>
);
export function Simulation({ item, response, onChange, disabled, Ordered }) {
  const ui = item.interaction,
    id = ui.scenario;
  const [source, setSource] = useState(0);
  const [person, setPerson] = useState(0);
  const s = response || {},
    {
      answers = {},
      pins = [],
      assigned = [-1, -1, -1, -1, -1, -1],
      settings = [false, false, true, true, true],
    } = s;
  function put(k, v) {
    onChange({ ...s, [k]: v });
  }
  function answer(k, v) {
    put('answers', { ...answers, [k]: v });
  }
  function choose(k, title, opts) {
    return (
      <fieldset>
        <legend>{title}</legend>
        {opts.map((o, i) => (
          <button
            disabled={disabled}
            key={i}
            aria-pressed={answers[k] === i}
            className="sim-row"
            onClick={() => answer(k, i)}
          >
            {o}
          </button>
        ))}
      </fieldset>
    );
  }
  function fields(rows) {
    return (
      <div className="sim-fields">
        {rows.map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              maxLength={32}
              disabled={disabled}
              value={answers[k] ?? ''}
              onChange={(e) => answer(k, e.target.value)}
            />
          </label>
        ))}
      </div>
    );
  }
  function tray(rows, limit = rows.length) {
    function toggle(k) {
      const keep = id === 'incident' ? pins.filter((x) => x[0] !== k[0]) : pins;
      put('pins', pins.includes(k) ? pins.filter((x) => x !== k) : [...keep, k]);
    }
    return (
      <>
        {rows.map(([k, text]) => (
          <button
            className="sim-row"
            key={k}
            disabled={disabled || (!pins.includes(k) && pins.length >= limit && id !== 'incident')}
            aria-pressed={pins.includes(k)}
            onClick={() => toggle(k)}
          >
            {pins.includes(k) ? '✓ ' : ''}
            {k} · {text}
          </button>
        ))}
      </>
    );
  }
  const pinned = <p className="sim-note">Pinned · {pins.join(' → ') || 'None'}</p>;
  const context = (
    <>
      {contextRows.map(([k, t]) => (
        <p className="sim-record" key={k}>
          {k} · {t}
        </p>
      ))}
    </>
  );
  const brief = (
    <>
      <p>{ui.brief}</p>
      <ul>
        {ui.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </>
  );
  function order(list, values, key) {
    return (
      <Ordered
        item={{
          id: item.id,
          interaction: { type: 'ordering', cards: list.map(([id, text]) => ({ id, text: id + ' · ' + text })) },
        }}
        response={values}
        disabled={disabled}
        onChange={(v) => put(key, key === 'order' ? v.map(Number) : v)}
      />
    );
  }
  function page(n) {
    switch (id) {
      case 'firewall':
        return (
          <>
            {inventory.map(([v, c, d]) => (
              <div className="sim-record" key={v}>
                {v} · {c} · {d}
              </div>
            ))}
            <ul>
              {ticket.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            {n === 0 ? (
              choose('block', 'How should FW-01 handle 10.42.8.130 → 10.42.12.20 on TCP/443?', [
                'Include in employee permit',
                'Deny as outside the employee network',
                'Create a host exception',
              ])
            ) : (
              <FlowEditor
                key={n}
                rules={s.rules || initialRules}
                update={(r) => put('rules', r)}
                disabled={disabled}
                test={n === 2}
              />
            )}
          </>
        );
      case 'change':
        return [
          <>
            {pinned}
            <p>Choose three supporting records.</p>
            {tray(packet, 3)}
          </>,
          <>
            <p>
              Window 22:00–22:45. Allow 12 min for the pilot, 6 for observation, then either 9 for rollout or 14
              for rollback. Both paths need a final 5 min health check. No overlap.
            </p>
            {fields([
              ['start', 'Latest safe start · HH:MM'],
              ['length', 'Longer path · minutes'],
            ])}
            {choose('slot', 'Latest proposed slot that fits both paths', ['22:03', '22:10', '22:08', '22:15'])}
          </>,
          <>
            <p>The pilot started at 22:04. Each line is a separate sample of failed sign-ins.</p>
            <div className="sim-record">
              22:18 · 3 / 200
              <br />
              22:20 · 6 / 200
              <br />
              22:22 · 5 / 200
            </div>
            <p>{ui.rules[2]} Allow 14 minutes for rollback and 5 for validation.</p>
            {choose('go', 'Decision at 22:22', [
              'Complete rollout',
              'Start the tested backout',
              'Gather data for 10 more minutes',
            ])}
            {fields([['end', 'Verified finish if reverted now · HH:MM']])}
            {choose('close', 'Close the ticket with', [
              'Only the release request',
              'Target version marked deployed',
              'Actual version, test results, impact and restoration outcome',
            ])}
          </>,
        ][n];
      case 'identity':
        return [
          <>
            {context}
            {pinned}
            <h3>Interactive sign-ins · UTC</h3>
            {tray(signins, 2)}
          </>,
          <>
            {context}
            {pinned}
            {choose('proxy', 'Which record accounts for the Tokyo sign-in?', ['P1', 'P2', 'P3', 'P4'])}
            {choose('foreign', 'Which record establishes whether Toronto was a managed exit?', [
              'P1',
              'P2',
              'P3',
              'P4',
            ])}
          </>,
          <>
            {pinned}
            {choose('ali', 'k.ali · London and Tokyo', [
              'Confirmed compromise',
              'Consistent with managed proxy routing',
              'Account lockout',
            ])}
            {choose('chen', 't.chen · London and Toronto', [
              'Resource exhaustion',
              'Account lockout',
              'Impossible travel indicator requiring investigation',
            ])}
            {choose('claim', 'What can you conclude?', [
              'The logs prove who operated the device.',
              'Verify the Toronto session with the user independently.',
              'One denial proves a password attack.',
            ])}
          </>,
        ][n];
      case 'recovery':
        return [
          <>
            {pinned}
            <p>Pin every required copy.</p>
            {tray(copies)}
          </>,
          <>
            {pins.length ? (
              order(
                copies.filter(([k]) => pins.includes(k)),
                pins,
                'pins',
              )
            ) : (
              <p>Return to Select copies and pin the restore media.</p>
            )}
            <p>Add 8 minutes of validation after the last copy. Outage began at 14:00.</p>
            {fields([
              ['lost', 'Data loss · minutes'],
              ['time', 'Recovery · minutes'],
              ['live', 'Service available · HH:MM'],
            ])}
          </>,
          <>
            {pinned}
            <p>RPO 20 min · RTO 45 min</p>
            {choose('target', 'Which target does the differential path miss?', [
              'Time only',
              'Point only',
              'Both',
              'Neither',
            ])}
            {choose('verify', 'The newest incremental fails verification. What next?', [
              'Use the latest verified chain and investigate the failure',
              'Restore the newest copy first',
              'Apply it to the differential',
            ])}
            {choose('accept', 'Verify recovery by checking', [
              'VM power',
              'Backup job status',
              'A dispatch transaction and reconciliation to the selected point',
            ])}
          </>,
        ][n];
      case 'risk':
        return (
          <>
            {ledger}
            {n === 0 ? (
              fields([
                ['fs', 'Fulfillment SLE ($)'],
                ['fa', 'Fulfillment ALE ($)'],
                ['bs', 'Billing SLE ($)'],
                ['ba', 'Billing ALE ($)'],
              ])
            ) : n === 1 ? (
              <>
                {choose(
                  'bid',
                  'Choose one bid · $18,000 annual budget',
                  bids.map((b) => b.join(' · ')),
                )}
                {fields([
                  ['a', 'Bid A annual net benefit ($)'],
                  ['b', 'Bid B annual net benefit ($)'],
                ])}
              </>
            ) : (
              <>
                {bids.map(([k, t]) => (
                  <p key={k}>
                    {k} · {t}
                  </p>
                ))}
                <p>
                  Assume the eligible bid with the highest net benefit is implemented. Escalate individual annual
                  losses over $25,000.
                </p>
                {fields([['left', 'Combined residual ALE excluding fees ($)']])}
                {choose('escalate', 'Escalate which risks?', [
                  'Billing only',
                  'Fulfillment only',
                  'Both',
                  'Neither',
                ])}
                {choose('treatment', 'How does the preventive control treat risk?', [
                  'Transfer',
                  'Mitigation',
                  'Avoidance',
                  'Acceptance',
                ])}
              </>
            )}
          </>
        );
      case 'incident':
        return n === 0 ? (
          <>
            <p>
              Pin one record per source. Session IDs are unique only within a server. Match the source port and
              connection start time.
            </p>
            {pinned}
            <div className="sim-bar">
              {['File audit', 'Network', 'Endpoint'].map((v, i) => (
                <button key={i} aria-pressed={source === i} onClick={() => setSource(i)}>
                  {v}
                </button>
              ))}
            </div>
            <div className="sim-log">{tray(logs.slice(source * 5, source * 5 + 5))}</div>
          </>
        ) : n === 1 ? (
          <>
            {logs
              .filter((l) => pins.includes(l[0]))
              .map((l) => (
                <p className="sim-record" key={l[0]}>
                  {l.join(' · ')}
                </p>
              ))}
            {choose(
              'host',
              'Which workstation should be isolated?',
              machines.map((m) => m.join(' · ')),
            )}
            {choose('priority', 'Contain the damage while preserving volatile evidence', [
              'Shut down the file server',
              'Isolate the workstation while retaining its management link',
              'Delete affected files immediately',
            ])}
          </>
        ) : (
          <>
            <p>
              Sequence the response after analysis. Stop active damage first and preserve volatile evidence before
              modifying the host.
            </p>
            {order(
              [3, 0, 2, 4, 1].map((i) => [String(i), actions[i]]),
              s.order?.map(String),
              'order',
            )}
            {choose('proof', 'What does the file audit alone establish?', [
              'A specific employee intended harm',
              'A session changed files',
              'All files were sent outside the network',
            ])}
          </>
        );
      case 'access': {
        const role = assigned[person],
          prior = roles.indexOf(people[person][2]),
          rights = [
            [1, 0, 0],
            [1, 1, 0],
            [1, 0, 1],
            [0, 0, 0],
          ];
        if (n === 0) return <Roles assigned={assigned} update={(v) => put('assigned', v)} disabled={disabled} />;
        if (n === 1)
          return (
            <>
              <p>{ui.rules.slice(1).join(' ')}</p>
              {controls.map((c, i) => (
                <button
                  disabled={disabled}
                  className="sim-row"
                  role="switch"
                  aria-checked={settings[i]}
                  key={c}
                  onClick={() => put('settings', settings.with(i, !settings[i]))}
                >
                  {settings[i] ? 'On' : 'Off'} · {c}
                </button>
              ))}
              {choose('mfa', 'Choose distinct authentication factors', [
                'Password and PIN',
                'Password and hardware security key',
                'Fingerprint and facial recognition',
              ])}
            </>
          );
        return (
          <>
            <p>Inspect permissions before the separate BatchTeam finding.</p>
            <div className="sim-bar">
              {people.map(([name], i) => (
                <button key={name} aria-pressed={person === i} onClick={() => setPerson(i)}>
                  {name}
                </button>
              ))}
            </div>
            <p>{people[person][1]}</p>
            {['View', 'Edit', 'Authorize'].map((r, i) => (
              <div className="sim-record" key={r}>
                {r} ·{' '}
                {role < 0
                  ? 'Unset'
                  : role === 3
                    ? 'Disabled'
                    : rights[role][i] || (settings[3] && rights[prior][i])
                      ? 'Allowed'
                      : 'Denied'}
              </div>
            ))}
            {choose(
              'model',
              'Jo still inherits Editor through BatchTeam. Grants combine. Preserve everyone else’s access.',
              [
                'Remove Editor from BatchTeam',
                'Remove Jo from BatchTeam and refresh the session',
                'Add Reader to Jo',
              ],
            )}
            {choose('risk', 'Emergency elevation is approved from 13:00 to 13:30. Choose the narrowest grant.', [
              'Named, automatically expiring elevation for the approved window',
              'Standing admin with monthly review',
              'Shared admin until shift end',
            ])}
          </>
        );
      }
    }
  }
  return (
    <Steps names={ui.steps} brief={brief} disabled={disabled} onReset={() => onChange(null)}>
      {(n) => (
        <>
          <p>{ui.goal}</p>
          {n === 0 && brief}
          {page(n)}
        </>
      )}
    </Steps>
  );
}
