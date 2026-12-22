import React, { useEffect, useState } from 'react';
import { api, jsonPost } from './api.js';
import { DOMAINS } from './domains.js';
import { FLASHCARDS } from './flashcardData.js';
import { FlagContent } from './ContentReview.jsx';
import './course.css';

const tabs = ['guide', 'example', 'lab', 'quiz', 'review'];
const root = '/security-plus/course';
const mastery = (p) => Boolean(p?.read && p.lab?.independent >= 80 && p.quiz?.independent >= 80);
function flag(l, part, prompt, stimulus = {}) {
  return (
    <FlagContent
      item={{
        id: 'COURSE-' + l.id + '-' + part,
        prompt,
        objective_id: l.id,
        domain_id: Number(l.id[0]),
        stimulus,
        interaction: { type: 'course' },
      }}
    />
  );
}
function Link({ to = '', children, go, ...rest }) {
  return (
    <a
      {...rest}
      href={root + (to ? '/' + to : '')}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        go('course', to);
      }}
    >
      {children}
    </a>
  );
}
function MapLine({ l }) {
  return (
    <ol className="course-map" aria-label="Concept map">
      {l.flow.split(' → ').map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ol>
  );
}
function Terms({ l }) {
  return (
    <dl>
      {l.topics.map((t, i) => (
        <div id={'term-' + i} key={t.name}>
          <dt>{t.name}</dt>
          <dd>{t.why}</dd>
        </div>
      ))}
    </dl>
  );
}
function Exercise({ l, data, kind, p, save, busy }) {
  const rows = data[kind],
    lab = kind === 'lab',
    track = p[kind] || {},
    [values, set] = useState(rows.map(() => '')),
    [result, show] = useState(null);
  const hints = track.hints || 0;
  const tray = lab && data.task === l.task && !result;
  const assigned = values.filter((v) => v.length).length;
  const change = (i, v) => set(values.map((a, j) => (i === j ? v : a)));
  return (
    <>
      <h2>{lab ? (l.task === data.task ? l.task : l.title + ' · Lab') : 'Knowledge check'}</h2>
      {lab && l.task !== data.task && <div className="study-callout course-log">{data.task}</div>}
      <p>
        {lab ? 'Use the evidence to complete each field.' : 'Choose one answer unless the question asks for two.'}{' '}
        Score at least 80% without hints for mastery.
      </p>
      <small>
        {track.history?.length || 0} attempts · Best {track.best || 0}% · Independent {track.independent || 0}%
      </small>
      {flag(l, kind, lab ? data.task : l.title + ' quiz', { rows })}
      {!result && (
        <div className="study-tools">
          <button disabled={busy || hints === 2} onClick={() => save('hint', null, kind)}>
            Hint {hints}/2
          </button>
          {hints > 0 && <p>{l.tip} This attempt counts as assisted.</p>}
        </div>
      )}
      {!result && hints === 2 && (
        <div className="study-callout">
          <p>{l.example}</p>
          <Terms l={l} />
        </div>
      )}
      {tray && (
        <section className="course-tray">
          <strong>
            Response bank · {assigned} of {rows.length} assigned
          </strong>
          <p>
            Drag a label onto a record or choose it from the dropdown. You can change any assignment before
            grading.
          </p>
          <div className="study-tools">
            {rows[0].options.map((option) => (
              <span key={option} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', option)}>
                {option}
              </span>
            ))}
          </div>
        </section>
      )}
      {rows.map(({ prompt, options }, i) => {
        const detail = result?.details[i],
          multi = prompt.startsWith('Select the TWO'),
          chosen = values[i] || [];
        const toggle = (o) =>
          change(
            i,
            multi
              ? chosen.includes(o)
                ? chosen.filter((v) => v !== o)
                : chosen.length < 2
                  ? [...chosen, o]
                  : chosen
              : o,
          );
        return (
          <fieldset
            key={i}
            disabled={busy || !!result}
            onDragOver={(e) => {
              if (tray && !busy) e.preventDefault();
            }}
            onDrop={(e) => {
              if (!tray || busy) return;
              e.preventDefault();
              const value = e.dataTransfer.getData('text/plain');
              if (options.includes(value)) change(i, value);
            }}
          >
            <legend>
              {i + 1}. {prompt}
            </legend>
            {lab ? (
              options.length ? (
                <select aria-label={prompt} value={values[i]} onChange={(e) => change(i, e.target.value)}>
                  <option value="">Choose a response</option>
                  {options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  aria-label={prompt}
                  autoComplete="off"
                  maxLength={50}
                  value={values[i]}
                  onChange={(e) => change(i, e.target.value)}
                />
              )
            ) : (
              <div className="course-options">
                {options.map((o) => (
                  <button
                    key={o}
                    aria-pressed={multi ? chosen.includes(o) : values[i] === o}
                    onClick={() => toggle(o)}
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
            {detail && (
              <div className="study-callout">
                <strong>
                  {detail.match ? 'Correct' : 'Expected'} · {detail.correct}
                </strong>
                <p>{detail.reason}</p>
                {!!detail.alternatives.length && (
                  <details>
                    <summary>Compare the other choices</summary>
                    {detail.alternatives.map((a) => (
                      <p key={a}>{a}</p>
                    ))}
                  </details>
                )}
              </div>
            )}
          </fieldset>
        );
      })}
      {result ? (
        <>
          <h3 role="status">
            {result.score}% · {result.hints ? 'Assisted' : 'Independent'}
          </h3>
          {flag(l, kind + '-feedback', l.title + ' · ' + kind + ' feedback', { rows: result.details })}
          <button
            onClick={() => {
              set(rows.map(() => ''));
              show(null);
              window.scrollTo(0, 0);
            }}
          >
            Retry {kind}
          </button>
        </>
      ) : (
        <button
          className="practical-primary"
          disabled={busy || values.some((v) => (Array.isArray(v) ? v.length !== 2 : !v.trim()))}
          onClick={async () => {
            const r = await save('submit', null, kind, values);
            if (r) show(r.result);
          }}
        >
          Check {kind}
        </button>
      )}
      {!!track.history?.length && (
        <details>
          <summary>Attempt history</summary>
          {track.history
            .slice()
            .reverse()
            .map((v, i) => (
              <p key={i}>
                {new Date(v.at).toLocaleString()} · {v.score}% · {v.hints} hints
              </p>
            ))}
        </details>
      )}
    </>
  );
}
function Sheet({ lessons, go }) {
  return (
    <>
      <button className="no-print" onClick={() => window.print()}>
        Print / Save PDF
      </button>
      {lessons.map((l) => (
        <article className="study-sheet" key={l.id}>
          <h2>
            <Link go={go} to={l.id}>
              {l.id} · {l.title}
            </Link>
          </h2>
          <MapLine l={l} />
          <p>
            <b>{l.tip}</b>
          </p>
          <Terms l={l} />
          <details>
            <summary>Review the worked example</summary>
            <p>{l.example}</p>
          </details>
        </article>
      ))}
    </>
  );
}
function recommend(overview, lessons) {
  const groups = new Map(lessons.map((l) => [l.id, { l, miss: 0, repeated: 0, due: 0, latest: '', seen: 0 }]));
  for (const q of [...overview.metadata, ...overview.simulations]) {
    const g = groups.get(q.objectiveId),
      s = overview.learning[q.id];
    if (!g || !s?.attemptCount) continue;
    g.seen++;
    if (s.lastEarned < s.lastPossible) {
      g.miss++;
      if (s.incorrectCount > 1) g.repeated++;
      if (s.lastSeen > g.latest) g.latest = s.lastSeen;
    }
    if (Date.parse(s.spacedReviewDue) <= Date.now()) g.due++;
  }
  return [...groups.values()]
    .filter((g) => g.miss || g.due || !g.seen)
    .sort(
      (a, b) =>
        b.repeated - a.repeated ||
        b.miss - a.miss ||
        String(b.latest).localeCompare(String(a.latest)) ||
        b.due - a.due,
    )
    .slice(0, 3);
}
export default function Course({ path = '', go, overview, start }) {
  const [raw, section] = String(path || '').split('/'),
    [course, set] = useState(null),
    [activity, load] = useState(null),
    [error, report] = useState(''),
    [busy, lock] = useState(false);
  useEffect(() => {
    api('/api/course')
      .then(set)
      .catch((e) => report(e.message));
  }, []);
  const l = course?.lessons.find((x) => x.id === raw),
    tab = tabs.includes(section) ? section : 'guide';
  async function save(action, value, kind, answers) {
    lock(true);
    report('');
    try {
      const r = await jsonPost('/api/course/' + l.id, { action, value, kind, answers });
      set((c) => ({ ...c, state: r.state }));
      return r;
    } catch (e) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (!l) return;
    let active = true;
    api('/api/course/' + l.id)
      .then((r) => {
        if (active) load({ ...r, id: l.id });
      })
      .catch((e) => report(e.message));
    save('position', tab);
    return () => {
      active = false;
    };
  }, [l?.id, tab]);
  if (!course) return <p role="status">{error || 'Loading study course…'}</p>;
  const { lessons, state } = course,
    { progress, last } = state,
    p = progress[l?.id] || {};
  const domain = Number(raw[0]),
    name = DOMAINS[domain - 1];
  const group = name ? lessons.filter((x) => x.id.startsWith(domain + '.')) : lessons;
  const done = (list) => list.filter((x) => mastery(progress[x.id])).length;
  const resume = (x) => x + '/' + (progress[x]?.position || 'guide');
  const next = lessons[lessons.indexOf(l) + 1],
    prev = lessons[lessons.indexOf(l) - 1];
  const sheet = raw === 'review' || (!l && section === 'review');
  return (
    <div className="course">
      {error && (
        <div role="alert" className="practical-error">
          {error}
        </div>
      )}
      <div className="study-tools no-print">
        <Link go={go}>Study Course</Link>
        {name && (
          <Link go={go} to={String(domain)}>
            Domain {domain}
          </Link>
        )}
        <Link go={go} to="review">
          Final review
        </Link>
      </div>
      <header className="study-intro">
        <small>
          {l
            ? 'OBJECTIVE ' + l.id
            : name
              ? 'DOMAIN ' + domain + ' · ' + [12, 22, 18, 28, 20][domain - 1] + '%'
              : 'SECURITY+ · SY0-701'}
        </small>
        <h1>{sheet ? (name || 'All domains') + ' review' : l?.title || name || 'Study Course'}</h1>
        {!l && !sheet && (
          <>
            <p>
              {done(group)} of {group.length} objectives mastered ·{' '}
              {Math.round((done(group) * 100) / group.length)}% · All lessons unlocked
            </p>
            <progress max={group.length} value={done(group)} />
          </>
        )}
        {!name && !sheet && (
          <Link className="practical-primary" go={go} to={resume(last || '1.1')}>
            {last ? 'Continue ' + last : 'Start learning'} →
          </Link>
        )}
      </header>
      {sheet ? (
        <Sheet lessons={group} go={go} />
      ) : l ? (
        <>
          <nav className="study-tools">
            {tabs.map((t) => (
              <Link go={go} key={t} aria-current={tab === t ? 'page' : undefined} to={l.id + '/' + t}>
                {t}
              </Link>
            ))}
          </nav>
          <article className="practical-panel">
            <div className="study-tools">
              <button disabled={busy} onClick={() => save('bookmark', !p.bookmark)}>
                {p.bookmark ? '★ Saved' : '☆ Save lesson'}
              </button>
              <small>
                {mastery(p)
                  ? 'Mastered'
                  : (p.read ? 'Read' : 'Reading') +
                    ' · Lab ' +
                    (p.lab?.independent || 0) +
                    '% · Quiz ' +
                    (p.quiz?.independent || 0) +
                    '%'}
              </small>
            </div>
            {tab === 'guide' && (
              <>
                <details>
                  <summary>Lesson contents</summary>
                  <ul>
                    {l.topics.map((t, i) => (
                      <li key={i}>
                        <a href={'#term-' + i}>{t.name}</a>
                      </li>
                    ))}
                  </ul>
                </details>
                <h2>How it works</h2>
                <p>
                  <b>Learning goal</b> · {l.task}.
                </p>
                <p>{l.guide}</p>
                <MapLine l={l} />
                <p>{l.depth}</p>
                <Terms l={l} />
                <div className="study-callout">
                  <strong>Exam tip</strong>
                  <p>{l.tip}</p>
                </div>
                {flag(l, 'guide', l.title, {
                  scenario_md: [l.guide, l.flow, l.depth, l.tip].join('\n'),
                  rows: l.topics,
                })}
                <button className="practical-primary" disabled={busy} onClick={() => save('read', !p.read)}>
                  {p.read ? '✓ Read · Mark unread' : 'Mark as read'}
                </button>
              </>
            )}
            {tab === 'example' && (
              <>
                <h2>Worked example</h2>
                <p>{l.example}</p>
                <MapLine l={l} />
                <h3>Recall the distinctions</h3>
                {l.topics.map((t) => (
                  <details key={t.name}>
                    <summary>{t.name}</summary>
                    <p>
                      {t.name} — {t.why}
                    </p>
                  </details>
                ))}
                {flag(l, 'example', l.title, { scenario_md: l.example })}
              </>
            )}
            {['lab', 'quiz'].includes(tab) &&
              (activity?.id === l.id ? (
                <Exercise key={l.id + tab} {...{ l, kind: tab, p, save, busy, data: activity }} />
              ) : (
                <p>Loading activity…</p>
              ))}
            {tab === 'review' && (
              <>
                <h2>Remember this</h2>
                <p>{l.tip}</p>
                <Terms l={l} />
                <h3>Flashcard recall</h3>
                {FLASHCARDS.filter((c) => l.cards.includes(c.id)).map((c) => (
                  <details key={c.id}>
                    <summary>{c.front}</summary>
                    <p>{c.back}</p>
                  </details>
                ))}
                <div className="study-tools">
                  <Link go={go} to={domain + '/review'}>
                    Domain review sheet
                  </Link>
                  <button
                    onClick={() =>
                      start({
                        mode: 'learning',
                        examStyle: true,
                        mcqOnly: true,
                        objective: l.id,
                        count: 5,
                        title: l.title + ' practice',
                      })
                    }
                  >
                    Practice bank · counts toward overall progress
                  </button>
                </div>
              </>
            )}
          </article>
          <div className="study-tools">
            {prev && (
              <Link go={go} to={prev.id}>
                ← {prev.id}
              </Link>
            )}
            <Link go={go} to={tab === 'review' ? next?.id || 'review' : l.id + '/' + tabs[tabs.indexOf(tab) + 1]}>
              Next · {tab === 'review' ? next?.title || 'Final review' : tabs[tabs.indexOf(tab) + 1]} →
            </Link>
          </div>
        </>
      ) : (
        <>
          {!name && (
            <>
              <section className="practical-panel">
                <h2>Recommended for you</h2>
                {recommend(overview, lessons).map((g) => (
                  <Link className="study-item" key={g.l.id} go={go} to={g.l.id}>
                    <b>
                      {g.l.id} · {g.l.title}
                    </b>
                    <span>
                      {g.miss
                        ? g.miss + ' missed · ' + g.repeated + ' repeated'
                        : g.due
                          ? g.due + ' due for review'
                          : 'No attempts yet'}
                    </span>
                  </Link>
                ))}
                <p>
                  Master an objective by reading its guide and scoring at least 80% without hints on both
                  activities. Course scores stay separate from exam scores.
                </p>
              </section>
              <div className="study-grid">
                {DOMAINS.map((d, i) => {
                  const list = lessons.filter((x) => Number(x.id[0]) === i + 1);
                  return (
                    <Link go={go} className="practical-panel" to={String(i + 1)} key={d}>
                      <small>
                        0{i + 1} · {[12, 22, 18, 28, 20][i]}% of exam
                      </small>
                      <h2>{d}</h2>
                      <progress max={list.length} value={done(list)} />
                      {done(list)} / {list.length} mastered
                    </Link>
                  );
                })}
              </div>
            </>
          )}
          <section className="practical-panel">
            <h2>{name ? 'Lessons' : 'All objectives'}</h2>
            {name && (
              <Link go={go} to={domain + '/review'}>
                Review this domain →
              </Link>
            )}
            {group.map((x) => (
              <Link key={x.id} className="study-item" go={go} to={resume(x.id)}>
                <b>
                  {progress[x.id]?.bookmark ? '★ ' : ''}
                  {x.id} · {x.title}
                </b>
                <span>
                  {mastery(progress[x.id])
                    ? 'Mastered'
                    : progress[x.id]?.position
                      ? 'Resume · ' + progress[x.id].position
                      : 'Start →'}
                </span>
              </Link>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
