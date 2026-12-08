import {useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {D, type MapCore, type MapItem, type MapLink} from './data';
import styles from './styles.module.css';

type Row = 'top' | 'bot';
type Selection = {top: string | null; bot: string | null; core: boolean};
const NONE: Selection = {top: null, bot: null, core: false};

// Greedy word wrap by estimated width. A single word longer than the limit
// stays on its own line.
function wrap(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + 1 + word.length <= maxChars) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

const via = (it: MapItem) => it.link + (it.sublink ? ` · ${it.sublink}` : '');

function Links({links}: {links?: MapLink[]}): ReactNode {
  if (!links?.length) return null;
  return (
    <span className={styles.links}>
      {links.map((l) => (
        <Link key={l.href} to={l.href}>
          {l.label}
        </Link>
      ))}
    </span>
  );
}

function Panel({sel}: {sel: Selection}): ReactNode {
  const t = D.top.find((x) => x.id === sel.top);
  const b = D.bot.find((x) => x.id === sel.bot);
  const chips = (
    <div className={styles.pick}>
      <span className={clsx(b && styles.ok)}>Robot: {b ? b.short : 'pick one below'}</span>
      <span className={clsx(t && styles.ok)}>Consumer: {t ? t.short : 'pick one above'}</span>
    </div>
  );
  if (sel.core) {
    return (
      <>
        <h3 className={styles.title}>{D.core.name}</h3>
        <p>{D.core.tip}</p>
        <p>{D.core.how}</p>
        <p>
          <Links links={D.core.links} />
        </p>
      </>
    );
  }
  if (t && b) {
    const p = D.pairs[`${b.id}|${t.id}`];
    const step = (label: string, x: MapItem | MapCore) => (
      <li>
        <span className={styles.via}>{label}</span>
        <br />
        {x.how} <Links links={x.links} />
      </li>
    );
    return (
      <>
        <h3 className={styles.title}>
          {b.name} → {t.name}
        </h3>
        <div className={styles.cols}>
          <div>
            <h4 className={styles.label}>How it connects</h4>
            <ol>
              {step(via(b), b)}
              {step(D.core.name, D.core)}
              {step(via(t), t)}
            </ol>
          </div>
          <div>
            <h4 className={styles.label}>Typical use cases</h4>
            <ul>
              {p.uses.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
            {p.note && <p className={styles.note}>{p.note}</p>}
          </div>
        </div>
        {chips}
      </>
    );
  }
  const x = t ?? b;
  if (x) {
    return (
      <>
        <h3 className={styles.title}>{x.name}</h3>
        <p>{x.tip}</p>
        <h4 className={styles.label}>Connects through</h4>
        <p>
          <span className={styles.via}>{via(x)}</span>
          <br />
          {x.how} <Links links={x.links} />
        </p>
        <p className={styles.note}>
          Now pick {t ? 'a robot on the bottom row' : 'a consumer on the top row'} to see the full path.
        </p>
        {chips}
      </>
    );
  }
  return (
    <>
      <h3 className={styles.title}>Pick a path</h3>
      <p>
        Click one robot on the bottom row and one consumer on the top row. This panel then shows how they connect
        through OpenRobOps and what that setup is good for.
      </p>
      <p>Click OpenRobOps in the middle for a short description of the platform itself.</p>
      {chips}
    </>
  );
}

export default function IntegrationMap(): ReactNode {
  const figRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  // 720 is only the server-rendered guess; the observer replaces it on mount.
  const [W, setW] = useState(720);
  const [sel, setSel] = useState<Selection>(NONE);
  const [tipId, setTipId] = useState<string | null>(null);

  useEffect(() => {
    const svg = svgRef.current!;
    const ro = new ResizeObserver(() => svg.clientWidth && setW(svg.clientWidth));
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  // Place the tooltip away from the middle of the diagram: below a robot box,
  // above anything else, so it never covers the OpenRobOps box or the links.
  useLayoutEffect(() => {
    const tip = tipRef.current!;
    const g = tipId && svgRef.current!.querySelector(`[data-id="${tipId}"]`);
    if (!g) return;
    const fr = figRef.current!.getBoundingClientRect();
    const r = g.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.left - fr.left + r.width / 2 - tip.offsetWidth / 2, fr.width - tip.offsetWidth - 8));
    const below = D.bot.some((x) => x.id === tipId);
    tip.style.left = `${left}px`;
    tip.style.top = `${below ? r.bottom - fr.top + 8 : r.top - fr.top - tip.offsetHeight - 8}px`;
  }, [tipId, W]);

  // Three sizes: full (titles, subtitles, link labels), compact with link
  // labels, and compact without them.
  const full = W >= 740;
  const labels = W >= 560;
  const gap = full ? 12 : 8;
  // Each row divides the width evenly among its own boxes.
  const bwT = (W - (D.top.length - 1) * gap) / D.top.length;
  const bwB = (W - (D.bot.length - 1) * gap) / D.bot.length;
  // Compact boxes show the short title, wrapped to fit; the tallest label
  // sets the box height for both rows.
  const compactFont = (bw: number) => (bw < 80 ? 11 : 13);
  const compactLines = (it: MapItem, bw: number) => wrap(it.short, Math.floor((bw - 8) / (compactFont(bw) * 0.65)));
  const maxLines = Math.max(...D.top.map((it) => compactLines(it, bwT).length), ...D.bot.map((it) => compactLines(it, bwB).length));
  const th = full ? 78 : Math.max(58, 24 + 17 * maxLines);
  const vg = labels ? 92 : 64;
  const oh = full ? 64 : 52;
  const yT = full ? 22 : 0;
  const yC = yT + th + vg;
  const yB = yC + oh + vg;
  const H = yB + th + (full ? 24 : 4);
  const cxT = (i: number) => i * (bwT + gap) + bwT / 2;
  const cxB = (i: number) => i * (bwB + gap) + bwB / 2;
  // Robots that share a protocol join into one labelled line to OpenRobOps.
  const yJ = yB - (labels ? 24 : 18);
  const trunkOf = (it: MapItem) => {
    const xs = D.bot.flatMap((x, i) => (via(x) === via(it) ? [cxB(i)] : []));
    return (xs[0] + xs[xs.length - 1]) / 2;
  };

  const both = !!(sel.top && sel.bot);
  const any = !!(sel.top || sel.bot);
  const selBot = D.bot.find((x) => x.id === sel.bot);
  const choose = (row: Row, id: string) => {
    setSel((s) => ({...s, core: false, [row]: s[row] === id ? null : id}));
    setTipId(null);
  };
  const chooseCore = () => {
    setSel({...NONE, core: true});
    setTipId(null);
  };
  const buttonProps = (id: string, label: string, pressed: boolean, act: () => void) => ({
    'data-id': id,
    tabIndex: 0,
    role: 'button',
    'aria-label': label,
    'aria-pressed': pressed,
    onClick: act,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        act();
      }
    },
    onMouseEnter: () => setTipId(id),
    onMouseLeave: () => setTipId(null),
    onFocus: () => setTipId(id),
    onBlur: () => setTipId(null),
  });

  const linkLabel = (it: MapItem, x: number, y1: number, y2: number) => {
    const my = (y1 + y2) / 2 + (it.sublink ? -3 : 4);
    return (
      labels && (
        <>
          <text x={x + 8} y={my}>
            {it.link}
          </text>
          {it.sublink && (
            <text x={x + 8} y={my + 15} className={styles.sublink}>
              {it.sublink}
            </text>
          )}
        </>
      )
    );
  };
  const linkClass = (on: boolean) => clsx(styles.link, on && styles.on, any && !on && styles.dim);
  const topLink = (it: MapItem, i: number) => (
    <g key={it.id} className={linkClass(it.id === sel.top)}>
      <path d={`M${cxT(i)} ${yT + th}V${yC}`} />
      {linkLabel(it, cxT(i), yT + th, yC)}
    </g>
  );
  // Drawn per robot so the selected one can light up its own route; the
  // selected route is painted last so it sits on top of the shared trunk.
  const botLinks = [...D.bot.keys()]
    .sort((a, b) => Number(D.bot[a].id === sel.bot) - Number(D.bot[b].id === sel.bot))
    .map((i) => {
      const it = D.bot[i];
      return (
        <g key={it.id} className={linkClass(it.id === sel.bot)}>
          <path d={`M${cxB(i)} ${yB}V${yJ}H${trunkOf(it)}V${yC + oh}`} />
        </g>
      );
    });
  // One label per protocol, lit when any robot using it is selected.
  const botLabels = D.bot
    .filter((it, i) => D.bot.findIndex((x) => via(x) === via(it)) === i)
    .map((it) => (
      <g key={it.id} className={linkClass(!!selBot && via(selBot) === via(it))}>
        {linkLabel(it, trunkOf(it), yC + oh, yJ)}
      </g>
    ));

  const node = (it: MapItem, i: number, y: number, row: Row) => {
    const bw = row === 'top' ? bwT : bwB;
    const x0 = i * (bw + gap);
    const fs = compactFont(bw);
    const picked = sel[row] === it.id;
    const lines = compactLines(it, bw);
    return (
      <g
        key={it.id}
        className={clsx(styles.node, picked && styles.sel, both && !picked && styles.dim)}
        {...buttonProps(it.id, `${it.name}. ${it.tip}`, picked, () => choose(row, it.id))}>
        <rect x={x0} y={y} width={bw} height={th} rx={10} />
        {full ? (
          <>
            <text x={x0 + 14} y={y + 32} className={styles.t}>
              {it.title}
            </text>
            <text x={x0 + 14} y={y + 54} className={styles.s}>
              {it.sub}
            </text>
          </>
        ) : (
          lines.map((line, n) => (
            <text
              key={n}
              x={x0 + bw / 2}
              y={y + th / 2 + 5 + (n - (lines.length - 1) / 2) * 17}
              style={{fontSize: fs}}
              textAnchor="middle"
              className={clsx(styles.t, styles.compact)}>
              {line}
            </text>
          ))
        )}
      </g>
    );
  };

  const tipItem = [...D.top, ...D.bot, D.core].find((x) => x.id === tipId);

  return (
    <div className={styles.wrap}>
      <div className={styles.grid}>
        <div className={styles.fig} ref={figRef}>
          <svg ref={svgRef} role="group" aria-label="OpenRobOps integration diagram" viewBox={`0 0 ${W} ${H}`} height={H}>
            {full && (
              <text x={0} y={13} className={styles.row}>
                Consumers
              </text>
            )}
            {D.top.map(topLink)}
            {botLinks}
            {botLabels}
            {D.top.map((it, i) => node(it, i, yT, 'top'))}
            <g
              className={clsx(styles.node, styles.core, both && styles.on)}
              {...buttonProps(D.core.id, `${D.core.name}. ${D.core.tip}`, sel.core, chooseCore)}>
              <rect x={0} y={yC} width={W} height={oh} rx={10} />
              <text x={W / 2} y={yC + oh / 2 + 6} textAnchor="middle" className={styles.t}>
                OpenRobOps
              </text>
            </g>
            {D.bot.map((it, i) => node(it, i, yB, 'bot'))}
            {full && (
              <text x={0} y={yB + th + 18} className={styles.row}>
                Robots
              </text>
            )}
          </svg>
          <div ref={tipRef} role="tooltip" className={clsx(styles.tip, tipItem && styles.show)}>
            {tipItem && (
              <>
                <b>{tipItem.name}</b>
                {tipItem.tip}
              </>
            )}
          </div>
        </div>
        <aside className={styles.panel} aria-live="polite">
          <Panel sel={sel} />
        </aside>
      </div>
      <div className={styles.bar}>
        <button type="button" className={styles.reset} onClick={() => setSel(NONE)}>
          Clear selection
        </button>
      </div>
    </div>
  );
}
