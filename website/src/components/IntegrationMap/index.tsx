import {useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {D, type MapCore, type MapItem, type MapLink} from './data';
import styles from './styles.module.css';

type Row = 'top' | 'bot';
type Selection = {top: string | null; bot: string | null; core: boolean};
const NONE: Selection = {top: null, bot: null, core: false};

// Split a label into two balanced lines when it will not fit on one.
function wrap2(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];
  const mid = text.length / 2;
  let cut = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ' && (cut < 0 || Math.abs(i - mid) <= Math.abs(cut - mid))) cut = i;
  }
  return cut < 0 ? [text] : [text.slice(0, cut), text.slice(cut + 1)];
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
  const full = (W - 24) / 3 >= 230;
  const labels = (W - 24) / 3 >= 180;
  const gap = full ? 12 : 8;
  const bw = (W - 2 * gap) / 3;
  const th = full ? 78 : 58;
  const vg = labels ? 92 : 64;
  const oh = full ? 64 : 52;
  const yT = full ? 22 : 0;
  const yC = yT + th + vg;
  const yB = yC + oh + vg;
  const H = yB + th + (full ? 24 : 4);
  const x0 = (i: number) => i * (bw + gap);
  const cx = (i: number) => x0(i) + bw / 2;

  const both = !!(sel.top && sel.bot);
  const any = !!(sel.top || sel.bot);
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

  const link = (it: MapItem, i: number, y1: number, y2: number) => {
    const on = it.id === sel.top || it.id === sel.bot;
    const my = (y1 + y2) / 2 + (it.sublink ? -3 : 4);
    return (
      <g key={it.id} className={clsx(styles.link, on && styles.on, any && !on && styles.dim)}>
        <line x1={cx(i)} y1={y1} x2={cx(i)} y2={y2} />
        {labels && (
          <text x={cx(i) + 8} y={my}>
            {it.link}
          </text>
        )}
        {labels && it.sublink && (
          <text x={cx(i) + 8} y={my + 15} className={styles.sublink}>
            {it.sublink}
          </text>
        )}
      </g>
    );
  };

  const node = (it: MapItem, i: number, y: number, row: Row) => {
    const picked = sel[row] === it.id;
    const lines = wrap2(it.short, Math.floor((bw - 12) / 7.5));
    return (
      <g
        key={it.id}
        className={clsx(styles.node, picked && styles.sel, both && !picked && styles.dim)}
        {...buttonProps(it.id, `${it.name}. ${it.tip}`, picked, () => choose(row, it.id))}>
        <rect x={x0(i)} y={y} width={bw} height={th} rx={10} />
        {full ? (
          <>
            <text x={x0(i) + 14} y={y + 32} className={styles.t}>
              {it.title}
            </text>
            <text x={x0(i) + 14} y={y + 54} className={styles.s}>
              {it.sub}
            </text>
          </>
        ) : (
          lines.map((line, n) => (
            <text
              key={n}
              x={cx(i)}
              y={y + th / 2 + 5 + (n - (lines.length - 1) / 2) * 17}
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
            {D.top.map((it, i) => link(it, i, yT + th, yC))}
            {D.bot.map((it, i) => link(it, i, yC + oh, yB))}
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
