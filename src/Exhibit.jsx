import React, { useRef } from 'react';
import './exhibit.css';

const paths = {
  'SEC-Q143': ['09:40 copy', '10:00 outage', '10:45 online'],
  'SEC-Q144': ['13:00 outage', '13:25 servers', '13:45 app', '14:10 sales'],
  'SEC-PBQ-010': ['13:56 copy', '14:00 outage', '14:22 online'],
  'SEC2-PBQ-011': ['Control site', 'One-way link', 'Enterprise'],
  'SEC2-Q144': ['Sunday F', 'Monday D1', 'Tuesday D2', 'Wednesday D3'],
  'SEC2-Q236': ['08:00 alpha', '09:35 event', '10:00 beta', '12:00 end'],
  'SEC-Q022': ['02:00 offline', '02:10 payroll', '02:20 online', '02:30 close'],
};

export function Magnify({ children, title }) {
  const dialog = useRef(null);
  const [expanded, setExpanded] = React.useState(false);
  return <section className="study-figure">
    <header><strong>{title}</strong><button type="button" onClick={() => { setExpanded(true); dialog.current.showModal(); }}>Enlarge ↗</button></header>
    {children}
    <dialog onClose={() => setExpanded(false)} ref={dialog} aria-label={title}><form method="dialog"><button>Close ×</button></form>{expanded && children}</dialog>
  </section>;
}

function Symbol({ label, time }) {
  if (label === '?') return <text textAnchor="middle" y="9" fontSize="29" fill="currentColor" stroke="none">?</text>;
  if (time) return <><circle r="13"/><path d="M0 -9V0L7 4"/></>;
  if (/internet|cloud|saas|provider/i.test(label)) return <path d="M-10 9a8 8 0 0 1-2-16A12 12 0 0 1 10-4a7 7 0 0 1 0 13Z"/>;
  if (/copy|store|database|backup/i.test(label)) return <><ellipse cy="-9" rx="13" ry="5"/><path d="M-13-9V9C-13 16 13 16 13 9V-9M-13 0C-13 7 13 7 13 0"/></>;
  if (/policy|boundary|gateway|vpn|link/i.test(label)) return <path d="M0-15 13-10V-1Q13 10 0 16Q-13 10-13-1V-10Z M0-14V15"/>;
  if (/client|staff|admin|user|employee/i.test(label)) return <><circle cy="-7" r="7"/><path d="M-14 13Q-14 1 0 1T14 13Z"/></>;
  return <><rect x="-15" y="-12" width="30" height="24" rx="3"/><path d="M-15 0H15M-9-6H-6M-9 6H-6"/></>;
}

function EvidenceDiagram({ diagram: { title, rows, scale } }) {
  return <Magnify title={title}>
    <dl className="evidence-diagram">
      {rows.map(([name, ...steps], row) => <div key={row}>
        <dt>{name}</dt>
        <dd><ol className={scale ? 'measures' : 'flow'}>
          {steps.map((step, index) => <li key={index}>
            {step}
            {scale && <span aria-hidden="true"><i style={{ width: (100 * parseFloat(step.replaceAll(',', '')) / scale) + '%' }} /></span>}
          </li>)}
        </ol></dd>
      </div>)}
    </dl>
  </Magnify>;
}

export function Exhibit({ item }) {
  if (item.diagram) return <EvidenceDiagram diagram={item.diagram} />;
  const visual = item.stimulus?.visual;
  const labels = visual?.labels || paths[item.id];
  if (!labels) return null;
  const time = labels.some(label => /\d\d:\d\d|Sunday/.test(label));
  const title = visual?.title || (time ? 'Event timeline' : 'Dependency path');
  return <Magnify title={title}><div className="map-scroll">
    <ol className="compact-path">{labels.map((label, index) => <li key={index}>
      <svg viewBox="-18 -18 36 36" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="2"><Symbol label={label} time={time}/></g></svg>
      {label === '?' ? 'Unknown component' : label}
    </li>)}</ol>
    <svg viewBox={`0 0 ${labels.length * 158} 112`} role="img" aria-label={labels.map(l => l === '?' ? 'Unknown component' : l).join(' → ')}>
      {labels.map((label, index) => <g key={index} transform={`translate(${79 + index * 158} 42)`}>
        {index > 0 && <path d="M-128 0H-32M-39-6L-32 0-39 6" fill="none" stroke="currentColor" strokeWidth="2"/>}
        <rect x="-27" y="-27" width="54" height="54" rx={time ? 27 : 12} fill="currentColor" fillOpacity=".08" stroke="currentColor" strokeDasharray={label === '?' ? '4 3' : undefined}/>
        <g fill="none" stroke="currentColor" strokeWidth="2"><Symbol label={label} time={time}/></g>
        <text y="52" textAnchor="middle" fontSize="14" fontWeight="700" fill="currentColor">{label === '?' ? 'Placement' : label}</text>
      </g>)}
    </svg>
  </div></Magnify>;
}

export function Capture({ rows, selection }) {
  const [frame, setFrame] = React.useState(0);
  const row = rows[frame];
  return <Magnify title="Packet capture · synthetic"><div className="evidence-scroll">
    {selection && <p>{selection.instructions}</p>}
    <table className="evidence-table trace-view"><thead><tr>{selection && <th>Select</th>}{['No.', 'Time (s)', 'Source', 'Destination', 'Protocol', 'Bytes', 'Info'].map(label => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={r.id} className={frame === i ? 'selected-evidence' : ''} onClick={() => setFrame(i)}>
        {selection && <td><input type="checkbox" aria-label={`Select frame ${i+1}`} checked={selection.chosen.includes(r.id)} disabled={selection.disabled} onChange={() => selection.toggle(r.id)}/></td>}
        <th scope="row"><button type="button" aria-label={`Inspect frame ${i+1}`} aria-pressed={frame === i} onClick={() => setFrame(i)}>{i+1}</button></th>
        {['time','source','destination','protocol','bytes','info'].map(k => <td key={k}>{r[k]}</td>)}
      </tr>)}</tbody>
    </table></div>
    <details open><summary>Frame {frame+1} · {row.protocol}</summary><p>{row.source} → {row.destination}</p><code>{row.info}</code></details>
  </Magnify>;
}
