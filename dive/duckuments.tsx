import { useState, useEffect } from 'react';
import { useDiveState, useSQLQuery } from '@motherduck/react-sql-query';
import * as d3 from 'd3';

// ---------------------------------------------------------------------------------------------
// dbt-duckuments: your dbt projects, as a MotherDuck Dive.
//
// SETUP: change the `path` in REQUIRED_DATABASES below to the database your dbt projects publish
// to (for example 'md:duckuments'). Keep the alias, which the queries use. SCHEMA is the schema the
// duckuments dbt package writes to (var duckuments_schema, default "dbtdocs").
// ---------------------------------------------------------------------------------------------
export const REQUIRED_DATABASES = [{ type: 'database', path: 'md:your_database', alias: 'dbt_docs' }];
const DB_ALIAS = 'dbt_docs'; // must match the alias above
const SCHEMA = 'dbtdocs';

const VERSION = '0.1.0';
const REPO = 'https://github.com/GreyskullAnalytics/dbt-duckuments';
const T = (t: string) => `"${DB_ALIAS}"."${SCHEMA}"."${t}"`;
const N = (v: unknown): number => (v == null ? 0 : Number(v));
const S = (v: unknown): string => (v == null ? '' : String(v));
const esc = (s: string) => s.replace(/'/g, "''");
const rowsOf = (q: { data?: unknown }): any[] => (Array.isArray(q.data) ? q.data : []);
const J = (s: unknown, fallback: any): any => { try { return s ? JSON.parse(String(s)) : fallback; } catch { return fallback; } };

// MotherDuck website look: warm paper, charcoal ink, hard 2px outlines,
// square corners, uppercase mono headings. The accent is dbt's orange-red, with teal as the secondary.
const THEMES: Record<string, Record<string, string>> = {
	light: { '--d-paper': '#F4EFEA', '--d-ink': '#383838', '--d-muted': '#6f6a65', '--d-line': '#d9d2ca', '--d-stripe': '#EBE4DC', '--d-skel': '#e7e0d8', '--d-code': '#ebe4dc' },
	dark: { '--d-paper': '#1d1b19', '--d-ink': '#ece6df', '--d-muted': '#a8a29b', '--d-line': '#3b3733', '--d-stripe': '#282522', '--d-skel': '#34302c', '--d-code': '#26231f' },
};
const PAPER = 'var(--d-paper)';
const INK = 'var(--d-ink)';
const MUTED = 'var(--d-muted)';
const LINE = 'var(--d-line)';
const STRIPE = 'var(--d-stripe)';
const CODE = 'var(--d-code)';
const ACCENT = '#FF694A'; // dbt orange-red: logo, active states, primary actions
const TEAL = '#26B5A9'; // secondary: exposures, lineage highlights, focus rings
const ON_ACCENT = '#1d1b19'; // text on the accent stays dark in both themes
const SKY = '#6FC2FF';
const ORANGE = '#FF9538'; // only the duck's bill
const WARN = '#d98a00'; // gaps and warnings
const OK = '#3f9b6e';
const LILAC = '#a89bf7';
const YELLOW = '#FFD84D';
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
const PAD = 'clamp(12px, 4vw, 24px)';

const TYPE_COLOR: Record<string, string> = { model: SKY, source: YELLOW, seed: LILAC, snapshot: '#9fd0a6', analysis: '#e6a8c8', exposure: TEAL, semantic_model: '#bfe3c0', metric: '#ffc2b3', saved_query: '#f5d98e', unit_test: '#d4c5f9' };
const typeColor = (t: string) => TYPE_COLOR[t] ?? LINE;
const TYPE_ORDER = ['source', 'seed', 'snapshot', 'model', 'analysis', 'exposure', 'semantic_model', 'metric', 'saved_query', 'unit_test'];
const EXTRA_TYPES = ['semantic_model', 'metric', 'saved_query', 'unit_test']; // no columns, tests or code of their own
const tname = (t: string, n = 1) => { const w = t.replace(/_/g, ' '); return n === 1 ? w : t === 'saved_query' ? 'saved queries' : `${w}s`; };
const DEFAULT_HIDE = EXTRA_TYPES.join(','); // kept out of the lineage graph until switched on

const label = { fontFamily: MONO, textTransform: 'uppercase' as const, letterSpacing: '0.04em', fontWeight: 400, color: INK };
const th = { ...label, textAlign: 'left' as const, fontSize: 11, color: MUTED, padding: '6px 12px', whiteSpace: 'nowrap' as const, borderBottom: `2px solid ${INK}` };
const td = { padding: '8px 12px', fontSize: 13, color: INK, verticalAlign: 'top' as const };
const btn = { ...label, fontSize: 12, border: `2px solid ${INK}`, background: PAPER, padding: '7px 10px', borderRadius: 0, cursor: 'pointer' };
const field = { ...label, fontSize: 12, textTransform: 'none' as const, border: `2px solid ${INK}`, background: PAPER, padding: '7px 10px', borderRadius: 0 };

type View = 'overview' | 'models' | 'tree' | 'lineage' | 'coverage' | 'history' | 'detail';
const NAV: { v: View; text: string }[] = [
	{ v: 'overview', text: 'Overview' },
	{ v: 'models', text: 'Explore' },
	{ v: 'tree', text: 'Tree' },
	{ v: 'lineage', text: 'Lineage' },
	{ v: 'coverage', text: 'Coverage' },
	{ v: 'history', text: 'History' },
];

type PE = { project: string; env: string; published: string; dbt: string; adapter: string; target: string; command: string; sql: boolean; overview: string; version: string };
type Row = { id: string; type: string; name: string; pkg: string; db: string; schema: string; rel: string; desc: string; mat: string; file: string; tags: string[]; rows: number | null; cols: number; described: number; tests: number; fresh: boolean };
type Edge = { p: string; c: string };
type UI = {
	view: View; setView: (v: View) => void; node: string; setNode: (s: string) => void;
	depth: number; setDepth: (n: number) => void; sel: string; setSel: (s: string) => void; excl: string; setExcl: (s: string) => void;
	hide: string; setHide: (s: string) => void;
	back: string; setBack: (s: string) => void; go: (id: string) => void; // stack of places the details page can go back to: 'view' or 'detail|id', joined by '>'
};

const W = (pe: PE, a = '') => `${a}project_name = '${esc(pe.project)}' AND ${a}environment = '${esc(pe.env)}'`;
const fmtRows = (n: number | null) => (n == null ? '—' : n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : n.toLocaleString('en-GB'));

function Logo({ size }: { size: number }) {
	return (
		<svg viewBox="0 0 128 128" width={size} height={size} role="img" aria-label="dbt-duckuments logo" style={{ flex: 'none' }}>
			<rect width="128" height="128" rx="26" fill={ACCENT} />
			<circle cx="60" cy="40" r="19" fill={YELLOW} stroke="#383838" strokeWidth="3" />
			<path d="M44 34 L25 40 Q22 42 25 44 L44 48 Z" fill={ORANGE} stroke="#383838" strokeWidth="3" strokeLinejoin="round" />
			<circle cx="64" cy="33" r="3.8" fill="#383838" />
			<circle cx="63" cy="32" r="1.3" fill="#F4EFEA" />
			<path d="M28 50 H80 L100 70 V114 H28 Z" fill="#F4EFEA" stroke="#383838" strokeWidth="3" strokeLinejoin="round" />
			<path d="M80 50 V70 H100" fill="#d9d2ca" stroke="#383838" strokeWidth="3" strokeLinejoin="round" />
			<path d="M40 84 H88 M40 96 H88 M40 107 H66" stroke={TEAL} strokeWidth="5" strokeLinecap="round" fill="none" />
		</svg>
	);
}

function Badge({ type }: { type: string }) {
	return (
		<span style={{ ...label, fontSize: 10, padding: '1px 6px', border: `1px solid ${INK}`, background: typeColor(type), color: ON_ACCENT, whiteSpace: 'nowrap' }}>{type}</span>
	);
}

function Chip({ text, color }: { text: string; color?: string }) {
	return <span style={{ ...label, fontSize: 10, border: `1px solid ${INK}`, padding: '1px 5px', marginRight: 4, marginBottom: 2, display: 'inline-block', whiteSpace: 'nowrap', background: color ?? 'transparent', color: color ? ON_ACCENT : INK }}>{text}</span>;
}

function Bar({ value, max = 1, color = INK, text, w = 80 }: { value: number; max?: number; color?: string; text?: string; w?: number }) {
	const f = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
	return (
		<span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
			<span style={{ width: w, height: 8, background: LINE, display: 'inline-block' }}>
				<span style={{ display: 'block', width: `${f * 100}%`, height: 8, background: color, borderRadius: '0 4px 4px 0' }} />
			</span>
			{text != null && <span style={{ fontSize: 12 }}>{text}</span>}
		</span>
	);
}

const Skel = ({ h = 16, w = '100%' }: { h?: number; w?: number | string }) => (
	<div style={{ height: h, width: w, background: 'var(--d-skel)', animation: 'pulse 1.4s ease-in-out infinite' }} />
);

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
	return (
		<section style={{ marginBottom: 28 }}>
			<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, borderBottom: `2px solid ${INK}`, paddingBottom: 4, marginBottom: 10 }}>
				<h2 style={{ ...label, fontSize: 14 }}>{title}</h2>
				{right}
			</div>
			{children}
		</section>
	);
}

function Table({ head, children }: { head: React.ReactNode[]; children: React.ReactNode }) {
	return (
		<div style={{ overflowX: 'auto' }}>
			<table style={{ width: '100%', borderCollapse: 'collapse' }}>
				<thead><tr>{head.map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
				<tbody>{children}</tbody>
			</table>
		</div>
	);
}

// ------------------------------------------------------------------------------------ markdown
// Small, safe renderer for dbt descriptions: headings, lists, code, tables, bold, italics, links.

function inline(text: string): React.ReactNode[] {
	const out: React.ReactNode[] = [];
	const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))|(\*[^*\s][^*]*\*)/g;
	let last = 0;
	let m: RegExpExecArray | null;
	let k = 0;
	while ((m = re.exec(text))) {
		if (m.index > last) out.push(text.slice(last, m.index));
		const t = m[0];
		if (m[1]) out.push(<code key={k++} style={{ fontFamily: MONO, fontSize: '0.92em', background: CODE, padding: '0 4px' }}>{t.slice(1, -1)}</code>);
		else if (m[2]) out.push(<strong key={k++}>{inline(t.slice(2, -2))}</strong>);
		else if (m[3]) {
			const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
			if (mm && /^(https?:|mailto:)/i.test(mm[2])) out.push(<a key={k++} href={mm[2]} target="_blank" rel="noreferrer noopener" style={{ color: INK, textDecorationColor: ACCENT, textDecorationThickness: 2 }}>{mm[1]}</a>);
			else out.push(mm ? mm[1] : t);
		} else out.push(<em key={k++}>{t.slice(1, -1)}</em>);
		last = m.index + t.length;
	}
	if (last < text.length) out.push(text.slice(last));
	return out;
}

function Md({ text, size = 14 }: { text: string; size?: number }) {
	const lines = text.replace(/\r/g, '').split('\n');
	const blocks: React.ReactNode[] = [];
	let i = 0;
	let k = 0;
	const isBlockStart = (l: string) => /^\s*```/.test(l) || /^#{1,4}\s/.test(l) || /^\s*([-*]|\d+[.)])\s+/.test(l) || /^\s*\|.*\|\s*$/.test(l);
	while (i < lines.length) {
		const ln = lines[i];
		if (/^\s*```/.test(ln)) {
			const buf: string[] = [];
			i++;
			while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
			i++;
			blocks.push(<pre key={k++} style={{ background: CODE, border: `1px solid ${LINE}`, padding: 10, fontFamily: MONO, fontSize: 12, overflowX: 'auto', margin: '0 0 10px' }}>{buf.join('\n')}</pre>);
			continue;
		}
		if (/^\s*$/.test(ln)) { i++; continue; }
		const h = /^(#{1,4})\s+(.*)$/.exec(ln);
		if (h) {
			const sz = [0, 20, 17, 15, 14][h[1].length];
			blocks.push(<p key={k++} style={{ fontWeight: 700, fontSize: sz, margin: '14px 0 6px' }}>{inline(h[2])}</p>);
			i++;
			continue;
		}
		if (/^\s*[-*]\s+/.test(ln)) {
			const items: string[] = [];
			while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
			blocks.push(<ul key={k++} style={{ margin: '0 0 10px', paddingLeft: 22, listStyle: 'disc' }}>{items.map((x, j) => <li key={j} style={{ margin: '2px 0' }}>{inline(x)}</li>)}</ul>);
			continue;
		}
		if (/^\s*\d+[.)]\s+/.test(ln)) {
			const items: string[] = [];
			while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ''));
			blocks.push(<ol key={k++} style={{ margin: '0 0 10px', paddingLeft: 24, listStyle: 'decimal' }}>{items.map((x, j) => <li key={j} style={{ margin: '2px 0' }}>{inline(x)}</li>)}</ol>);
			continue;
		}
		if (/^\s*\|.*\|\s*$/.test(ln) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1]) && lines[i + 1].includes('-')) {
			const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
			const head = cells(ln);
			i += 2;
			const body: string[][] = [];
			while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) body.push(cells(lines[i++]));
			blocks.push(
				<div key={k++} style={{ overflowX: 'auto', marginBottom: 10 }}>
					<table style={{ borderCollapse: 'collapse', fontSize: size - 1 }}>
						<thead><tr>{head.map((c, j) => <th key={j} style={{ ...th, textTransform: 'none' }}>{inline(c)}</th>)}</tr></thead>
						<tbody>{body.map((r, a) => <tr key={a}>{r.map((c, b) => <td key={b} style={{ ...td, padding: '4px 12px', borderBottom: `1px solid ${LINE}` }}>{inline(c)}</td>)}</tr>)}</tbody>
					</table>
				</div>
			);
			continue;
		}
		const buf: string[] = [];
		while (i < lines.length && !/^\s*$/.test(lines[i]) && (buf.length === 0 || !isBlockStart(lines[i]))) buf.push(lines[i++]);
		blocks.push(<p key={k++} style={{ margin: '0 0 10px', lineHeight: 1.5 }}>{inline(buf.join(' '))}</p>);
	}
	return <div style={{ fontSize: size, maxWidth: 780, overflowWrap: 'anywhere' }}>{blocks}</div>;
}

// ------------------------------------------------------------------------------------ selectors
// dbt-style node selection: names, tag:x, resource_type:x, package:x, path:x, schema:x, config.materialized:x,
// source:x, with graph operators +name, name+, 2+name, name+2. Space is union, comma is intersection.

function globRe(g: string) {
	return new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
}

function matchAtom(r: Row, atom: string): boolean {
	const m = /^([a-z_.]+):(.*)$/i.exec(atom);
	if (m) {
		const method = m[1].toLowerCase();
		const val = m[2];
		const re = globRe(val);
		if (method === 'tag') return r.tags.some((t) => re.test(t));
		if (method === 'resource_type') return re.test(r.type);
		if (method === 'package') return re.test(r.pkg);
		if (method === 'path') return r.file.startsWith(val.replace(/\/+$/, '')) || re.test(r.file);
		if (method === 'schema') return re.test(r.schema);
		if (method === 'config.materialized' || method === 'materialized') return re.test(r.mat);
		if (method === 'source') return r.type === 'source' && (re.test(r.name) || re.test(r.name.split('.')[0]));
		if (method === 'fqn') return re.test(r.name);
		return false;
	}
	const re = globRe(atom);
	return re.test(r.name) || (r.type === 'source' && re.test(r.name.split('.').slice(-1)[0]));
}

function selectNodes(rows: Row[], edges: Edge[], sel: string): Set<string> {
	const parents: Record<string, string[]> = {};
	const children: Record<string, string[]> = {};
	edges.forEach((e) => { (parents[e.c] = parents[e.c] || []).push(e.p); (children[e.p] = children[e.p] || []).push(e.c); });
	const reach = (start: Set<string>, nb: Record<string, string[]>, depth: number) => {
		const seen = new Set(start);
		let frontier = Array.from(start);
		for (let d = 0; d < depth && frontier.length; d++) {
			const next: string[] = [];
			frontier.forEach((id) => (nb[id] || []).forEach((x) => { if (!seen.has(x)) { seen.add(x); next.push(x); } }));
			frontier = next;
		}
		return seen;
	};
	const one = (part: string): Set<string> => {
		const m = /^(@)?((\d*)\+)?(.*?)(\+(\d*))?$/.exec(part);
		if (!m || !m[4]) return new Set();
		const up = m[2] ? (m[3] ? Number(m[3]) : 99) : 0;
		const down = m[5] ? (m[6] ? Number(m[6]) : 99) : 0;
		const base = new Set(rows.filter((r) => matchAtom(r, m[4])).map((r) => r.id));
		const out = new Set(base);
		if (up) reach(base, parents, up).forEach((x) => out.add(x));
		if (down) reach(base, children, down).forEach((x) => out.add(x));
		return out;
	};
	const result = new Set<string>();
	sel.trim().split(/\s+/).filter(Boolean).forEach((tok) => {
		const sets = tok.split(',').filter(Boolean).map(one);
		if (!sets.length) return;
		sets[0].forEach((id) => { if (sets.every((s) => s.has(id))) result.add(id); });
	});
	return result;
}

// ------------------------------------------------------------------------------------ explore

function NodeLink({ id, byId, open }: { id: string; byId: Record<string, Row>; open: (id: string) => void }) {
	const r = byId[id];
	if (!r) return <span style={{ color: MUTED }}>{id}</span>;
	return (
		<button onClick={() => open(id)} style={{ ...label, textTransform: 'none', fontSize: 12, border: `1px solid ${INK}`, background: PAPER, padding: '3px 8px', margin: '0 6px 6px 0', borderRadius: 0, cursor: 'pointer', display: 'inline-flex', gap: 6, alignItems: 'center' }}>
			<span style={{ width: 8, height: 8, background: typeColor(r.type), display: 'inline-block' }} />{r.name}
		</button>
	);
}

type SortKey = 'name' | 'type' | 'rows' | 'cols' | 'described' | 'tests';

function Explore({ pe, rows, loading, open }: { pe: PE; rows: Row[]; loading: boolean; open: (id: string) => void }) {
	const [q, setQ] = useDiveState<string>('q', '');
	const [type, setType] = useDiveState<string>('type', 'all');
	const [pkg, setPkg] = useDiveState<string>('pkg', 'all');
	const [tag, setTag] = useDiveState<string>('tag', 'all');
	const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'name', dir: 1 });
	const [needle, setNeedle] = useState(q.trim());
	useEffect(() => { const t = setTimeout(() => setNeedle(q.trim()), 250); return () => clearTimeout(t); }, [q]);

	const like = `'%${esc(needle).replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')}%'`;
	const hitsQ = useSQLQuery(needle.length >= 2
		? `SELECT unique_id, kind FROM (
			SELECT unique_id, 'name' AS kind FROM ${T('nodes')} WHERE ${W(pe)} AND (name ILIKE ${like} ESCAPE '\\' OR relation_name ILIKE ${like} ESCAPE '\\')
			UNION ALL SELECT unique_id, 'description' FROM ${T('nodes')} WHERE ${W(pe)} AND (description ILIKE ${like} ESCAPE '\\' OR tags_json ILIKE ${like} ESCAPE '\\')
			UNION ALL SELECT unique_id, 'column' FROM ${T('columns')} WHERE ${W(pe)} AND (column_name ILIKE ${like} ESCAPE '\\' OR description ILIKE ${like} ESCAPE '\\')
			UNION ALL SELECT unique_id, 'code' FROM ${T('nodes')} WHERE ${W(pe)} AND (raw_sql ILIKE ${like} ESCAPE '\\' OR compiled_sql ILIKE ${like} ESCAPE '\\')
		) GROUP BY ALL`
		: `SELECT NULL::VARCHAR AS unique_id, NULL::VARCHAR AS kind WHERE false`);
	const hits: Record<string, string[]> = {};
	if (needle.length >= 2) rowsOf(hitsQ).forEach((h) => { (hits[S(h.unique_id)] = hits[S(h.unique_id)] || []).push(S(h.kind)); });

	const types = ['all', ...TYPE_ORDER.filter((t) => rows.some((r) => r.type === t))];
	const pkgs = ['all', ...Array.from(new Set(rows.map((r) => r.pkg).filter(Boolean))).sort()];
	const tags = ['all', ...Array.from(new Set(rows.flatMap((r) => r.tags))).sort()];
	const shown = rows
		.filter((r) => (type === 'all' ? (needle.length >= 2 || !EXTRA_TYPES.includes(r.type)) : r.type === type) && (pkg === 'all' || r.pkg === pkg) && (tag === 'all' || r.tags.includes(tag)) && (needle.length < 2 || hits[r.id]))
		.sort((a, b) => {
			const av: any = sort.k === 'rows' ? a.rows ?? -1 : (a as any)[sort.k];
			const bv: any = sort.k === 'rows' ? b.rows ?? -1 : (b as any)[sort.k];
			const nameHit = needle.length >= 2 ? Number(!!(hits[b.id] || []).includes('name')) - Number((hits[a.id] || []).includes('name')) : 0;
			if (nameHit) return nameHit;
			return (typeof av === 'string' ? av.localeCompare(bv) : av - bv) * sort.dir || a.name.localeCompare(b.name);
		});
	const head = (text: string, k: SortKey) => (
		<button onClick={() => setSort({ k, dir: sort.k === k ? (sort.dir === 1 ? -1 : 1) : 1 })} style={{ ...th, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', borderBottom: 'none' }}>
			{text}{sort.k === k ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''}
		</button>
	);
	return (
		<>
			<div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 12 }}>
				<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names, descriptions, columns, tags, SQL" aria-label="Search"
					style={{ ...field, flex: '1 1 260px', maxWidth: 460 }} />
				{pkgs.length > 2 && <select value={pkg} onChange={(e) => setPkg(e.target.value)} aria-label="Package" style={field}>{pkgs.map((p) => <option key={p} value={p}>{p === 'all' ? 'All packages' : p}</option>)}</select>}
				{tags.length > 1 && <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Tag" style={field}>{tags.map((t) => <option key={t} value={t}>{t === 'all' ? 'All tags' : `tag: ${t}`}</option>)}</select>}
				<span style={{ fontSize: 12, color: MUTED }}>{shown.length} of {type === 'all' && needle.length < 2 ? rows.filter((r) => !EXTRA_TYPES.includes(r.type)).length : rows.length}</span>
			</div>
			<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
				{types.map((t) => <button key={t} onClick={() => setType(t)} style={{ ...btn, background: type === t ? ACCENT : PAPER, color: type === t ? ON_ACCENT : INK }}>{t === 'all' ? 'all' : tname(t)}</button>)}
			</div>
			{loading ? <Skel h={180} /> : (
				<Table head={[head('Name', 'name'), head('Type', 'type'), 'Schema', 'Built as', head('Rows', 'rows'), head('Columns', 'cols'), head('Described', 'described'), head('Tests', 'tests'), ...(needle.length >= 2 ? ['Matched in'] : [])]}>
					{shown.map((r, i) => (
						<tr key={r.id} onClick={() => open(r.id)} style={{ background: i % 2 ? STRIPE : 'transparent', cursor: 'pointer' }}>
							<td style={{ ...td, fontFamily: MONO, fontWeight: 600 }}>{r.name}</td>
							<td style={td}><Badge type={r.type} /></td>
							<td style={{ ...td, color: MUTED }}>{r.schema || '—'}</td>
							<td style={{ ...td, color: MUTED }}>{r.mat || '—'}</td>
							<td style={{ ...td, color: MUTED }} title="Estimated row count from the database catalog">{fmtRows(r.rows)}</td>
							<td style={td}>{r.cols || '—'}</td>
							<td style={td}>{r.cols ? <Bar value={r.described} max={r.cols} color={r.described === r.cols ? OK : WARN} text={`${Math.round((100 * r.described) / r.cols)}%`} /> : '—'}</td>
							<td style={td}>{['model', 'source', 'seed', 'snapshot'].includes(r.type) ? (r.tests || <span style={{ color: MUTED }}>none</span>) : '—'}</td>
							{needle.length >= 2 && <td style={{ ...td, color: MUTED }}>{(hits[r.id] || []).join(', ')}</td>}
						</tr>
					))}
					{shown.length === 0 && <tr><td colSpan={9} style={{ ...td, color: MUTED }}>{hitsQ.isPending && needle.length >= 2 ? 'Searching…' : 'Nothing matches.'}</td></tr>}
				</Table>
			)}
		</>
	);
}

// ------------------------------------------------------------------------------------ tree

type TNode = { name: string; kids: Record<string, TNode>; leaves: Row[] };

function buildTree(items: { path: string[]; row: Row }[]): TNode {
	const root: TNode = { name: '', kids: {}, leaves: [] };
	items.forEach(({ path, row }) => {
		let cur = root;
		path.filter(Boolean).forEach((seg) => { cur = cur.kids[seg] = cur.kids[seg] || { name: seg, kids: {}, leaves: [] }; });
		cur.leaves.push(row);
	});
	return root;
}

const countLeaves = (t: TNode): number => t.leaves.length + Object.values(t.kids).reduce((a, k) => a + countLeaves(k), 0);

function Folder({ node, depth, open }: { node: TNode; depth: number; open: (id: string) => void }) {
	const [isOpen, setOpen] = useState(depth < 2);
	return (
		<div style={{ marginLeft: depth ? 16 : 0 }}>
			<button onClick={() => setOpen(!isOpen)} aria-expanded={isOpen} style={{ ...label, textTransform: 'none', fontSize: 13, background: 'transparent', border: 'none', padding: '4px 0', cursor: 'pointer', display: 'flex', gap: 8, alignItems: 'baseline' }}>
				<span style={{ width: 12, color: MUTED }}>{isOpen ? '▾' : '▸'}</span>
				<span style={{ fontWeight: 600 }}>{node.name}</span>
				<span style={{ color: MUTED, fontSize: 11 }}>{countLeaves(node)}</span>
			</button>
			{isOpen && (
				<div style={{ marginLeft: 8, borderLeft: `1px solid ${LINE}`, paddingLeft: 4 }}>
					{Object.values(node.kids).sort((a, b) => a.name.localeCompare(b.name)).map((k) => <Folder key={k.name} node={k} depth={depth + 1} open={open} />)}
					{node.leaves.sort((a, b) => a.name.localeCompare(b.name)).map((r) => (
						<button key={r.id} onClick={() => open(r.id)} style={{ ...label, textTransform: 'none', fontSize: 12, background: 'transparent', border: 'none', padding: '3px 0 3px 20px', cursor: 'pointer', display: 'flex', gap: 8, alignItems: 'center' }}>
							<span style={{ width: 8, height: 8, background: typeColor(r.type), display: 'inline-block', flex: 'none' }} />{r.name}
						</button>
					))}
				</div>
			)}
		</div>
	);
}

function Tree({ rows, loading, open }: { rows: Row[]; loading: boolean; open: (id: string) => void }) {
	const [mode, setMode] = useDiveState<string>('tree', 'project');
	const [all, setAll] = useDiveState<string>('treeall', '');
	const vis = all === '1' ? rows : rows.filter((r) => !EXTRA_TYPES.includes(r.type));
	const root = mode === 'database'
		? buildTree(vis.filter((r) => r.db && r.rel && r.type !== 'exposure' && r.type !== 'analysis').map((r) => ({ path: [r.db, r.schema], row: r })))
		: buildTree(vis.map((r) => ({ path: [r.pkg, ...r.file.split('/').slice(0, -1)], row: r })));
	return (
		<>
			<div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
				{[['project', 'Project'], ['database', 'Database']].map(([v, t]) => <button key={v} onClick={() => setMode(v)} style={{ ...btn, background: mode === v ? ACCENT : PAPER, color: mode === v ? ON_ACCENT : INK }}>{t}</button>)}
				<button onClick={() => setAll(all ? '' : '1')} aria-pressed={!!all} style={{ ...btn, background: all ? ACCENT : PAPER, color: all ? ON_ACCENT : INK }}>Semantic layer and unit tests</button>
				<span style={{ fontSize: 12, color: MUTED, alignSelf: 'center' }}>{mode === 'database' ? 'database › schema › relation' : 'package › folder › node'}</span>
			</div>
			{loading ? <Skel h={200} /> : Object.values(root.kids).sort((a, b) => a.name.localeCompare(b.name)).map((k) => <Folder key={k.name} node={k} depth={0} open={open} />)}
		</>
	);
}

// ------------------------------------------------------------------------------------ detail

function KV({ items }: { items: [string, React.ReactNode][] }) {
	const shown = items.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false);
	return (
		<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '10px 24px' }}>
			{shown.map(([k, v]) => (
				<div key={k} style={{ minWidth: 0 }}>
					<p style={{ ...label, fontSize: 10, color: MUTED, marginBottom: 2 }}>{k}</p>
					<div style={{ fontSize: 13, overflowWrap: 'anywhere' }}>{v}</div>
				</div>
			))}
		</div>
	);
}

const quiet = ['enabled', 'alias', 'schema', 'database', 'tags', 'meta', 'docs', 'group', 'access', 'contract', 'materialized', 'post-hook', 'pre-hook', 'quoting', 'column_types', 'grants', 'packages', 'persist_docs', 'unrendered_config', 'static_analysis', 'on_schema_change', 'full_refresh', 'event_time', 'batch_size', 'lookback', 'begin', 'concurrent_batches', 'on_configuration_change', 'incremental_strategy', 'on_error', 'latest_version_pointer', 'freshness'];
const meaningful = (v: any) => !(v == null || v === '' || v === false || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length));
const show = (v: any) => (typeof v === 'object' ? JSON.stringify(v) : String(v));

function Detail({ pe, id, byId, edges, open, showLineage, projectHasSql, backLabel, onBack }: { backLabel: string; onBack: () => void; pe: PE; id: string; byId: Record<string, Row>; edges: Edge[]; open: (id: string) => void; showLineage: () => void; projectHasSql: boolean }) {
	const e = esc(id);
	const nodeQ = useSQLQuery(`SELECT * FROM ${T('nodes')} WHERE ${W(pe)} AND unique_id = '${e}'`);
	const colQ = useSQLQuery(`SELECT column_name, ordinal, data_type, description, has_description, is_declared, exists_in_database, tags_json, meta_json FROM ${T('columns')} WHERE ${W(pe)} AND unique_id = '${e}' ORDER BY coalesce(ordinal, 100000), column_name`);
	const testQ = useSQLQuery(`SELECT test_name, test_type, column_name, severity, where_clause, warn_if, error_if, store_failures, kwargs_json FROM ${T('tests')} WHERE ${W(pe)} AND node_id = '${e}' ORDER BY column_name, test_type`);
	const [codeTab, setCodeTab] = useState<'source' | 'compiled'>('source');
	const r = byId[id];
	if (!r) return <p style={{ color: MUTED }}>That node is no longer in this project. Pick one from Explore.</p>;
	const n = rowsOf(nodeQ)[0] || {};
	const cols = rowsOf(colQ);
	const tests = rowsOf(testQ);
	const parents = edges.filter((x) => x.c === id).map((x) => x.p);
	const children = edges.filter((x) => x.p === id).map((x) => x.c);
	const testsByCol: Record<string, string[]> = {};
	tests.forEach((t) => { const k = S(t.column_name); (testsByCol[k] = testsByCol[k] || []).push(S(t.test_type)); });
	const modelTests = tests.filter((t) => !S(t.column_name));
	const meta = J(n.meta_json, {});
	const cfg = J(n.config_json, {});
	const cfgRows = Object.entries(cfg).filter(([k, v]) => !quiet.includes(k) && meaningful(v));
	const fresh = J(n.freshness_json, null);
	const per = (x: any) => (x && x.count ? `${x.count} ${x.period}${x.count > 1 ? 's' : ''}` : '');
	const relation = [S(n.database_name), S(n.schema_name), S(n.relation_name)].filter(Boolean).join('.');
	const det = J(n.details_json, {});
	const extra = EXTRA_TYPES.includes(r.type);
	const hasCode = !!n.raw_sql;
	const compiled = S(n.compiled_sql);
	const tab = codeTab === 'compiled' && compiled ? 'compiled' : 'source';
	return (
		<>
			{backLabel && <button onClick={onBack} style={{ ...btn, marginBottom: 12 }}>← Back to {backLabel}</button>}
			<div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'baseline', marginBottom: 4 }}>
				<h2 style={{ fontSize: 'clamp(18px, 5vw, 22px)', fontFamily: MONO, fontWeight: 600 }}>{r.name}</h2>
				<Badge type={r.type} />
				{r.tags.map((t) => <Chip key={t} text={t} />)}
				<button onClick={showLineage} style={{ ...btn, marginLeft: 'auto', background: ACCENT, color: ON_ACCENT }}>Show lineage</button>
			</div>
			<div style={{ marginBottom: 20 }}>
				{r.desc ? <Md text={r.desc} /> : <span style={{ fontSize: 14, color: MUTED }}>No description yet.</span>}
			</div>

			<Section title="Details">
				<KV items={[
					['Owner', n.owner_name ? `${S(n.owner_name)}${n.owner_email ? ` (${S(n.owner_email)})` : ''}` : ''],
					['Exposure type', S(n.exposure_type)],
					['Maturity', S(n.maturity)],
					['URL', /^https?:\/\//i.test(S(n.url)) ? <a href={S(n.url)} target="_blank" rel="noreferrer noopener" style={{ color: INK }}>{S(n.url)}</a> : S(n.url)],
					['Package', r.pkg],
					['Relation', relation && r.type !== 'exposure' ? <span style={{ fontFamily: MONO, fontSize: 12 }}>{relation}</span> : ''],
					['Built as', r.mat && r.mat !== 'source' ? r.mat : ''],
					['Language', S(n.language)],
					['Estimated rows', r.rows != null ? r.rows.toLocaleString('en-GB') : ''],
					['Access', S(n.access)],
					['Group', S(n.group_name)],
					['Contract', n.contract_enforced ? 'enforced' : ''],
					['Version', S(n.version) ? `${S(n.version)}${S(n.latest_version) ? ` (latest ${S(n.latest_version)})` : ''}` : ''],
					['Deprecation date', S(n.deprecation_date)],
					['Loader', S(n.loader)],
					['Source', S(n.source_name)],
					['File', <span style={{ fontFamily: MONO, fontSize: 12 }}>{r.file}</span>],
				]} />
			</Section>

			{r.type === 'source' && (
				<Section title="Freshness">
					{fresh && (per(fresh.warn_after) || per(fresh.error_after)) ? (
						<KV items={[['Loaded at field', S(n.loaded_at_field)], ['Warn after', per(fresh.warn_after)], ['Error after', per(fresh.error_after)], ['Filter', S(fresh.filter)]]} />
					) : <p style={{ fontSize: 13, color: WARN }}>No freshness check is configured for this source.</p>}
				</Section>
			)}

			{extra && <Definition type={r.type} det={det} byId={byId} open={open} />}

			<Section title="Depends on / referenced by">
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
					<div><p style={{ ...label, fontSize: 11, color: MUTED, marginBottom: 6 }}>Depends on ({parents.length})</p>{parents.length ? parents.map((p) => <NodeLink key={p} id={p} byId={byId} open={open} />) : <span style={{ fontSize: 12, color: MUTED }}>Nothing upstream.</span>}</div>
					<div><p style={{ ...label, fontSize: 11, color: MUTED, marginBottom: 6 }}>Referenced by ({children.length})</p>{children.length ? children.map((p) => <NodeLink key={p} id={p} byId={byId} open={open} />) : <span style={{ fontSize: 12, color: MUTED }}>Nothing downstream.</span>}</div>
				</div>
			</Section>

			{r.type !== 'exposure' && r.type !== 'analysis' && !extra && (
				<Section title={`Columns (${cols.length})`}>
					{colQ.isPending ? <Skel h={120} /> : cols.length === 0 ? <p style={{ fontSize: 13, color: MUTED }}>No columns documented or found in the database.</p> : (
						<Table head={['#', 'Column', 'Type', 'Description', 'Tests']}>
							{cols.map((c, i) => {
								const ts = testsByCol[S(c.column_name)] || [];
								const ctags: string[] = J(c.tags_json, []);
								return (
									<tr key={S(c.column_name)} style={{ background: i % 2 ? STRIPE : 'transparent' }}>
										<td style={{ ...td, color: MUTED }}>{c.ordinal == null ? '—' : N(c.ordinal)}</td>
										<td style={{ ...td, fontFamily: MONO, fontWeight: 600 }}>{S(c.column_name)}{c.exists_in_database === false && <span title="Documented in dbt but not found in the database" style={{ color: WARN }}> ⚠</span>}</td>
										<td style={{ ...td, fontFamily: MONO, color: MUTED, fontSize: 12 }}>{S(c.data_type) || '—'}</td>
										<td style={{ ...td, maxWidth: 420 }}>{c.has_description ? <Md text={S(c.description)} size={13} /> : <span style={{ color: WARN }}>Undocumented</span>}{ctags.map((t) => <Chip key={t} text={t} />)}</td>
										<td style={td}>{ts.map((t, k) => <Chip key={k} text={t} />)}</td>
									</tr>
								);
							})}
						</Table>
					)}
				</Section>
			)}

			{tests.length > 0 && (
				<Section title={`Tests (${tests.length})`}>
					<Table head={['Test', 'Column', 'Severity', 'Configuration']}>
						{tests.map((t, i) => {
							const conf = [t.where_clause ? `where ${S(t.where_clause)}` : '', t.warn_if && S(t.warn_if) !== '!= 0' ? `warn if ${S(t.warn_if)}` : '', t.error_if && S(t.error_if) !== '!= 0' ? `error if ${S(t.error_if)}` : '', t.store_failures ? 'stores failures' : '', ...Object.entries(J(t.kwargs_json, {})).filter(([k, v]) => !['model', 'column_name'].includes(k) && meaningful(v)).map(([k, v]) => `${k}: ${show(v)}`)].filter(Boolean);
							return (
								<tr key={i} style={{ background: i % 2 ? STRIPE : 'transparent' }}>
									<td style={{ ...td, fontFamily: MONO }}>{S(t.test_type)}</td>
									<td style={{ ...td, fontFamily: MONO }}>{S(t.column_name) || <span style={{ color: MUTED }}>model</span>}</td>
									<td style={td}>{S(t.severity) || '—'}</td>
									<td style={{ ...td, color: MUTED, fontSize: 12, overflowWrap: 'anywhere' }}>{conf.join(' · ') || '—'}</td>
								</tr>
							);
						})}
					</Table>
					{modelTests.length === 0 && null}
				</Section>
			)}

			{(Object.keys(meta).length > 0 || cfgRows.length > 0) && (
				<Section title="Meta and config">
					<Table head={['Key', 'Value']}>
						{Object.entries(meta).map(([k, v], i) => <tr key={`m${k}`} style={{ background: i % 2 ? STRIPE : 'transparent' }}><td style={{ ...td, fontFamily: MONO }}>meta.{k}</td><td style={{ ...td, overflowWrap: 'anywhere' }}>{show(v)}</td></tr>)}
						{cfgRows.map(([k, v], i) => <tr key={`c${k}`} style={{ background: (i + Object.keys(meta).length) % 2 ? STRIPE : 'transparent' }}><td style={{ ...td, fontFamily: MONO }}>config.{k}</td><td style={{ ...td, overflowWrap: 'anywhere' }}>{show(v)}</td></tr>)}
					</Table>
				</Section>
			)}

			{r.type !== 'exposure' && r.type !== 'source' && !extra && (
				<Section title="Code" right={hasCode ? (
					<span style={{ display: 'flex', gap: 6 }}>
						{(['source', 'compiled'] as const).map((t) => <button key={t} onClick={() => setCodeTab(t)} style={{ ...btn, padding: '3px 8px', fontSize: 11, background: tab === t ? ACCENT : PAPER, color: tab === t ? ON_ACCENT : INK }}>{t}</button>)}
					</span>
				) : undefined}>
					{hasCode ? (
						<>
							<pre style={{ background: CODE, border: `1px solid ${LINE}`, padding: 12, fontFamily: MONO, fontSize: 12, overflowX: 'auto', maxHeight: 420, margin: 0 }}>{tab === 'compiled' ? compiled : S(n.raw_sql)}</pre>
							{!compiled && <p style={{ fontSize: 12, color: MUTED, marginTop: 6 }}>Compiled SQL is captured when publish runs as part of dbt build or dbt run.</p>}
						</>
					) : <p style={{ fontSize: 13, color: MUTED }}>{projectHasSql ? 'No code for this node.' : 'SQL is hidden: this project was published with include_sql: false.'}</p>}
				</Section>
			)}
		</>
	);
}

// ------------------------------------------------------------------------------------ lineage
const BW = 176, BH = 44, GX = 64, GY = 14, MAXN = 150;

function Lineage({ rows, edges, ui }: { rows: Row[]; edges: Edge[]; ui: UI }) {
	const byId: Record<string, Row> = {};
	rows.forEach((r) => (byId[r.id] = r));
	const focus = byId[ui.node] ? ui.node : '';
	const hidden = new Set(ui.hide.split(',').filter(Boolean));
	const types = TYPE_ORDER.filter((t) => rows.some((r) => r.type === t));

	let chosen: Set<string>;
	if (ui.sel.trim()) {
		chosen = selectNodes(rows, edges, ui.sel);
		if (ui.excl.trim()) selectNodes(rows, edges, ui.excl).forEach((id) => chosen.delete(id));
	} else {
		chosen = new Set();
		edges.forEach((e) => { chosen.add(e.p); chosen.add(e.c); });
		if (ui.excl.trim()) selectNodes(rows, edges, ui.excl).forEach((id) => chosen.delete(id));
	}
	const ids = Array.from(chosen).filter((id) => byId[id] && !hidden.has(byId[id].type));
	const idSet = new Set(ids);
	const drawn = edges.filter((e) => idSet.has(e.p) && idSet.has(e.c));

	const controls = (
		<div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
			<div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
				<input value={ui.sel} onChange={(e) => ui.setSel(e.target.value)} placeholder="Select, e.g. +fct_orders  2+stg_orders+  tag:finance  resource_type:source" aria-label="Select nodes" style={{ ...field, flex: '2 1 280px' }} />
				<input value={ui.excl} onChange={(e) => ui.setExcl(e.target.value)} placeholder="Exclude" aria-label="Exclude nodes" style={{ ...field, flex: '1 1 140px' }} />
				<button onClick={() => { ui.setSel(''); ui.setExcl(''); ui.setHide(DEFAULT_HIDE); ui.setNode(''); }} style={btn}>Reset</button>
			</div>
			<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
				{types.map((t) => (
					<button key={t} aria-pressed={!hidden.has(t)} onClick={() => { const next = new Set(hidden); next.has(t) ? next.delete(t) : next.add(t); ui.setHide(Array.from(next).join(',')); }}
						style={{ ...btn, padding: '3px 8px', fontSize: 11, opacity: hidden.has(t) ? 0.45 : 1, display: 'inline-flex', gap: 6, alignItems: 'center' }}>
						<span style={{ width: 8, height: 8, background: typeColor(t), display: 'inline-block' }} />{tname(t)}
					</button>
				))}
				{focus && <>
					<span style={{ ...label, fontSize: 11, color: MUTED, marginLeft: 8 }}>Focus: {byId[focus].name}</span>
					{[1, 2, 3].map((h) => <button key={h} onClick={() => { ui.setDepth(h); ui.setSel(`${h}+${byId[focus].name}+${h}`); }} style={{ ...btn, padding: '3px 8px', fontSize: 11, background: ui.sel === `${h}+${byId[focus].name}+${h}` ? ACCENT : PAPER, color: ui.sel === `${h}+${byId[focus].name}+${h}` ? ON_ACCENT : INK }}>{h} level{h > 1 ? 's' : ''}</button>)}
					<button onClick={() => ui.go(ui.node)} style={{ ...btn, padding: '3px 8px', fontSize: 11 }}>Open details</button>
				</>}
			</div>
			<p style={{ fontSize: 11, color: MUTED }}>Space unions, comma intersects. <code>+name</code> adds everything upstream, <code>name+</code> everything downstream, <code>1+name+2</code> limits the levels. Also <code>tag:</code>, <code>package:</code>, <code>path:</code>, <code>schema:</code>, <code>source:</code>, <code>config.materialized:</code>.</p>
		</div>
	);

	if (ids.length === 0) return <>{controls}<p style={{ fontSize: 13, color: MUTED }}>{ui.sel.trim() ? 'Nothing matches that selection.' : 'No lineage to show yet.'}</p></>;
	if (ids.length > MAXN) return <>{controls}<p style={{ fontSize: 13, color: MUTED }}>{ids.length} nodes is too many to draw at once. Narrow it with a selector such as <code>+your_model</code> or <code>tag:finance</code>.</p></>;

	const parentsOf: Record<string, string[]> = {};
	const childrenOf: Record<string, string[]> = {};
	drawn.forEach((e) => { (parentsOf[e.c] = parentsOf[e.c] || []).push(e.p); (childrenOf[e.p] = childrenOf[e.p] || []).push(e.c); });
	const memo: Record<string, number> = {};
	const rank = (id: string, stack: Record<string, boolean> = {}): number => {
		if (memo[id] != null) return memo[id];
		if (stack[id]) return 0;
		stack[id] = true;
		const ps = parentsOf[id] || [];
		memo[id] = ps.length ? 1 + Math.max(...ps.map((p) => rank(p, stack))) : 0;
		return memo[id];
	};
	const layer: Record<string, number> = {};
	ids.forEach((id) => (layer[id] = rank(id)));
	const cols: string[][] = [];
	ids.forEach((id) => { (cols[layer[id]] = cols[layer[id]] || []).push(id); });
	cols.forEach((c, i) => { cols[i] = (c || []).sort((a, b) => byId[a].name.localeCompare(byId[b].name)); });
	const pos: Record<string, number> = {};
	const setPos = () => cols.forEach((c) => c.forEach((id, i) => (pos[id] = i)));
	setPos();
	const sweep = (order: number[], nb: Record<string, string[]>) => order.forEach((k) => {
		const key = (id: string) => { const ns = (nb[id] || []).filter((x) => pos[x] != null); return ns.length ? ns.reduce((a, x) => a + pos[x], 0) / ns.length : pos[id]; };
		cols[k] = (cols[k] || []).slice().sort((a, b) => key(a) - key(b)); cols[k].forEach((id, i) => (pos[id] = i));
	});
	const idx = cols.map((_, i) => i);
	sweep(idx.slice(1), parentsOf); sweep(idx.slice(0, -1).reverse(), childrenOf); sweep(idx.slice(1), parentsOf);
	const maxRows = Math.max(...cols.map((c) => (c || []).length));
	const Wd = cols.length * BW + (cols.length - 1) * GX + 2;
	const Ht = maxRows * BH + (maxRows - 1) * GY + 2;
	const xy = (id: string) => ({ x: layer[id] * (BW + GX) + 1, y: (pos[id] + (maxRows - cols[layer[id]].length) / 2) * (BH + GY) + 1 });
	const link = d3.linkHorizontal<any, any>().x((d) => d[0]).y((d) => d[1]);
	return (
		<>
			{controls}
			<div style={{ overflowX: 'auto', border: `1px solid ${LINE}`, padding: 10 }}>
				<svg viewBox={`0 0 ${Wd} ${Ht}`} role="img" aria-label="Lineage graph" style={{ display: 'block', margin: '0 auto', width: '100%', minWidth: Math.min(Wd, 640), maxWidth: Wd, height: 'auto' }}>
					{drawn.map((e, i) => {
						const a = xy(e.p), b = xy(e.c);
						const hot = !!focus && (e.p === focus || e.c === focus);
						return <path key={i} d={link({ source: [a.x + BW, a.y + BH / 2], target: [b.x, b.y + BH / 2] }) || ''} fill="none" stroke={hot ? TEAL : MUTED} strokeWidth={hot ? 2.5 : 1} opacity={hot ? 1 : 0.55} />;
					})}
					{ids.map((id) => {
						const p = xy(id), r = byId[id], on = id === focus;
						const name = r.name.length > 22 ? r.name.slice(0, 21) + '…' : r.name;
						const schema = r.schema.length > 26 ? r.schema.slice(0, 25) + '…' : r.schema;
						return (
							<g key={id} transform={`translate(${p.x},${p.y})`} style={{ cursor: 'pointer' }} onClick={() => ui.setNode(id)} onDoubleClick={() => ui.go(id)}>
								<title>{r.name} ({r.type}{r.schema ? `, schema ${r.schema}` : ''}). Click to focus, double-click to open.</title>
								<rect width={BW} height={BH} fill={on ? ACCENT : PAPER} stroke={INK} strokeWidth={on ? 3 : 1.5} />
								<rect width={6} height={BH} fill={typeColor(r.type)} />
								<text x={14} y={schema ? 19 : BH / 2 + 4} fontFamily={MONO} fontSize={12} fill={on ? ON_ACCENT : INK}>{name}</text>
								{schema && <text x={14} y={34} fontFamily={MONO} fontSize={10} fill={on ? ON_ACCENT : MUTED}>{schema}</text>}
							</g>
						);
					})}
				</svg>
			</div>
			<p style={{ fontSize: 12, color: MUTED, marginTop: 8 }}>{ids.length} nodes, {drawn.length} edges. Click a node to focus it, double-click to open its details.</p>
		</>
	);
}

// ------------------------------------------------------------------------------------ overview and coverage

function Overview({ pe, rows, loading }: { pe: PE; rows: Row[]; loading: boolean }) {
	const counts = TYPE_ORDER.map((t) => [t, rows.filter((r) => r.type === t).length] as [string, number]).filter(([, c]) => c > 0);
	const pkgs = Array.from(new Set(rows.map((r) => r.pkg).filter(Boolean))).sort();
	const schemas = Array.from(new Set(rows.map((r) => r.schema).filter(Boolean))).sort();
	return (
		<>
			<Section title={pe.project}>
				{pe.overview ? <Md text={pe.overview} /> : <p style={{ fontSize: 13, color: MUTED }}>No project overview yet. Set the dbt var <code>duckuments_overview</code> to Markdown, and it shows here.</p>}
			</Section>
			<Section title="What is in it">
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 20 }}>
					{counts.map(([t, c]) => (
						<div key={t}>
							{loading ? <Skel h={40} w={60} /> : <p style={{ fontSize: 'clamp(28px, 8vw, 40px)', fontWeight: 700, lineHeight: 1 }}>{c}</p>}
							<p style={{ ...label, fontSize: 11, color: MUTED, marginTop: 6, display: 'flex', gap: 6, alignItems: 'center' }}><span style={{ width: 8, height: 8, background: typeColor(t), display: 'inline-block' }} />{tname(t, c)}</p>
						</div>
					))}
				</div>
			</Section>
			<Section title="Publish details">
				<KV items={[
					['Project', pe.project], ['Environment', pe.env], ['dbt version', pe.dbt], ['Adapter', pe.adapter], ['Target', pe.target],
					['Published', pe.published ? `${pe.published} UTC` : ''], ['Command', pe.command], ['SQL', pe.sql ? 'included' : 'hidden'],
					['Packages', pkgs.join(', ')], ['Schemas', schemas.join(', ')], ['dbt-duckuments', pe.version],
				]} />
			</Section>
		</>
	);
}

function Coverage({ rows, loading, open }: { rows: Row[]; loading: boolean; open: (id: string) => void }) {
	const built = rows.filter((r) => ['model', 'seed', 'snapshot'].includes(r.type));
	const srcs = rows.filter((r) => r.type === 'source');
	const cols = built.reduce((a, r) => a + r.cols, 0);
	const desc = built.reduce((a, r) => a + r.described, 0);
	const noTests = built.filter((r) => r.tests === 0);
	const noDesc = built.filter((r) => !r.desc.trim());
	const noFresh = srcs.filter((r) => !r.fresh);
	const gaps = built.filter((r) => r.cols > r.described).sort((a, b) => b.cols - b.described - (a.cols - a.described)).slice(0, 10);
	const kpi = (value: string, name: string) => (
		<div>{loading ? <Skel h={48} w={90} /> : <p style={{ fontSize: 'clamp(32px, 9vw, 48px)', fontWeight: 700, lineHeight: 1 }}>{value}</p>}<p style={{ ...label, fontSize: 11, color: MUTED, marginTop: 6 }}>{name}</p></div>
	);
	return (
		<>
			<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 24, marginBottom: 28 }}>
				{kpi(String(built.length), 'Models, seeds, snapshots')}
				{kpi(cols ? `${Math.round((100 * desc) / cols)}%` : '—', 'Columns described')}
				{kpi(String(noTests.length), 'Without any test')}
				{kpi(String(noDesc.length), 'Without a description')}
				{srcs.length > 0 && kpi(String(noFresh.length), 'Sources without freshness')}
			</div>
			<Section title="Biggest documentation gaps">
				{loading ? <Skel h={140} /> : gaps.length === 0 ? <p style={{ fontSize: 13, color: MUTED }}>Every column has a description.</p> : (
					<Table head={['Name', 'Type', 'Undocumented columns', 'Tests']}>
						{gaps.map((r, i) => (
							<tr key={r.id} onClick={() => open(r.id)} style={{ background: i % 2 ? STRIPE : 'transparent', cursor: 'pointer' }}>
								<td style={{ ...td, fontFamily: MONO, fontWeight: 600 }}>{r.name}</td>
								<td style={td}><Badge type={r.type} /></td>
								<td style={td}><Bar value={r.cols - r.described} max={r.cols} color={WARN} text={`${r.cols - r.described} of ${r.cols}`} w={100} /></td>
								<td style={td}>{r.tests || <span style={{ color: MUTED }}>none</span>}</td>
							</tr>
						))}
					</Table>
				)}
			</Section>
			{!loading && noTests.length > 0 && <Section title="Nothing testing these"><p style={{ fontSize: 13 }}>{noTests.map((r) => r.name).join(', ')}</p></Section>}
		</>
	);
}

// ------------------------------------------------------------------------------------ semantic layer and unit tests

function RowsTable({ items, keys }: { items: any; keys?: string[] }) {
	const list: any[] = (Array.isArray(items) ? items : []).filter((x) => x && typeof x === 'object');
	if (!list.length) return <p style={{ fontSize: 12, color: MUTED }}>None.</p>;
	const ks = keys ?? Array.from(new Set(list.flatMap((x) => Object.keys(x))));
	return (
		<Table head={ks}>
			{list.map((x, i) => (
				<tr key={i} style={{ background: i % 2 ? STRIPE : 'transparent' }}>
					{ks.map((k) => <td key={k} style={{ ...td, fontFamily: MONO, fontSize: 12, overflowWrap: 'anywhere' }}>{x[k] == null ? '' : show(x[k])}</td>)}
				</tr>
			))}
		</Table>
	);
}

function Definition({ type, det, byId, open }: { type: string; det: any; byId: Record<string, Row>; open: (id: string) => void }) {
	const model = Object.values(byId).find((r) => r.type === 'model' && r.name === S(det.model));
	const link = model ? <NodeLink id={model.id} byId={byId} open={open} /> : S(det.model);
	const mono = (v: any) => <span style={{ fontFamily: MONO, fontSize: 12 }}>{show(v)}</span>;
	if (type === 'unit_test') {
		const given: any[] = Array.isArray(det.given) ? det.given : [];
		return (
			<>
				<Section title="Tests model">{link}</Section>
				<Section title={`Given (${given.length})`}>
					{given.map((g, i) => (
						<div key={i} style={{ marginBottom: 12 }}>
							<p style={{ fontFamily: MONO, fontSize: 12, marginBottom: 4 }}>{S(g.input)}{g.fixture ? ` (fixture ${S(g.fixture)})` : ''}</p>
							<RowsTable items={g.rows} />
						</div>
					))}
				</Section>
				<Section title="Expect"><RowsTable items={det.expect ? det.expect.rows : []} /></Section>
			</>
		);
	}
	if (type === 'metric') {
		const tp = det.type_params || {};
		const skip = ['expr', 'input_measures', 'is_private', 'join_to_timespine'];
		const items: [string, any][] = [['Label', det.label], ['Type', det.metric_type], ['Expression', det.expression || tp.expr], ['Filter', det.filter], ...Object.entries(tp).filter(([k]) => !skip.includes(k))] as [string, any][];
		return <Section title="Definition"><KV items={items.filter(([, v]) => meaningful(v)).map(([k, v]) => [k, mono(v)])} /></Section>;
	}
	if (type === 'semantic_model') {
		return (
			<>
				<Section title="Definition">
					<KV items={[['Model', link], ['Label', S(det.label)], ['Primary entity', S(det.primary_entity)], ['Defaults', meaningful(det.defaults) ? mono(det.defaults) : '']]} />
				</Section>
				<Section title={`Entities (${(det.entities || []).length})`}><RowsTable items={det.entities} keys={['name', 'type', 'expr', 'description']} /></Section>
				<Section title={`Dimensions (${(det.dimensions || []).length})`}><RowsTable items={det.dimensions} keys={['name', 'type', 'expr', 'description']} /></Section>
				<Section title={`Measures (${(det.measures || []).length})`}><RowsTable items={det.measures} keys={['name', 'agg', 'expr', 'description']} /></Section>
			</>
		);
	}
	const qp = det.query_params || {};
	const exports = (Array.isArray(det.exports) ? det.exports : []).map((x: any) => ({ name: x.name, export_as: x.config ? x.config.export_as : '', schema: x.config ? x.config.schema_name : '' }));
	return (
		<>
			<Section title="Query">
				<KV items={[['Label', S(det.label)], ['Metrics', mono(qp.metrics)], ['Group by', mono(qp.group_by)], ['Where', mono(qp.where)], ['Order by', mono(qp.order_by)], ['Limit', S(qp.limit)]].filter(([, v]) => meaningful(v) || typeof v === 'object') as [string, React.ReactNode][]} />
			</Section>
			{exports.length > 0 && <Section title="Exports"><RowsTable items={exports} /></Section>}
		</>
	);
}

// ------------------------------------------------------------------------------------ history

const asDate = (v: any): Date => (v instanceof Date ? v : new Date(S(v).replace(' ', 'T') + (/Z$|[+-]\d\d:?\d\d$/.test(S(v)) ? '' : 'Z')));
const day = (d: Date) => (isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16).replace('T', ' '));

function Trend({ series }: { series: { name: string; color: string; points: { t: Date; v: number }[] }[] }) {
	const W = 760, H = 190, m = { l: 40, r: 14, t: 10, b: 24 };
	const all = series.flatMap((s) => s.points);
	const t0 = Math.min(...all.map((p) => p.t.getTime())), t1 = Math.max(...all.map((p) => p.t.getTime()));
	const times = Array.from(new Set(all.map((p) => p.t.getTime()))).sort((a, b) => a - b); // one slot per publish, so uneven gaps do not bunch the points up
	const x = (t: Date) => m.l + (times.length < 2 ? (W - m.l - m.r) / 2 : (times.indexOf(t.getTime()) / (times.length - 1)) * (W - m.l - m.r));
	const y = (v: number) => m.t + (1 - v / 100) * (H - m.t - m.b);
	return (
		<>
			<svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Documentation coverage over time">
				{[0, 25, 50, 75, 100].map((g) => (
					<g key={g}>
						<line x1={m.l} x2={W - m.r} y1={y(g)} y2={y(g)} stroke={LINE} strokeWidth={1} />
						<text x={m.l - 6} y={y(g) + 4} textAnchor="end" fontSize={10} fill={MUTED} fontFamily={MONO}>{g}%</text>
					</g>
				))}
				{series.map((s) => (
					<g key={s.name}>
						{s.points.length > 1 && <polyline fill="none" stroke={s.color} strokeWidth={2.5} points={s.points.map((p) => `${x(p.t)},${y(p.v)}`).join(' ')} />}
						{s.points.map((p, i) => <circle key={i} cx={x(p.t)} cy={y(p.v)} r={3.5} fill={s.color} stroke={INK} strokeWidth={1.5} />)}
					</g>
				))}
				<text x={m.l} y={H - 6} fontSize={10} fill={MUTED} fontFamily={MONO}>{day(new Date(t0))}</text>
				<text x={W - m.r} y={H - 6} textAnchor="end" fontSize={10} fill={MUTED} fontFamily={MONO}>{day(new Date(t1))}</text>
			</svg>
			<div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 6 }}>
				{series.map((s) => <span key={s.name} style={{ ...label, fontSize: 11, color: MUTED, display: 'inline-flex', gap: 6, alignItems: 'center' }}><span style={{ width: 10, height: 10, background: s.color, border: `1.5px solid ${INK}`, display: 'inline-block' }} />{s.name}</span>)}
			</div>
		</>
	);
}

function History({ pe }: { pe: PE }) {
	const hq = useSQLQuery(`SELECT published_at, models, nodes_total, tests, columns_total, columns_described, models_without_tests, models_without_description FROM ${T('history')} WHERE ${W(pe)} ORDER BY published_at`);
	const rq = useSQLQuery(`SELECT invocation_id, min(run_at) AS run_at, count(*) AS n,
		count(*) FILTER (WHERE status IN ('success', 'pass')) AS ok, count(*) FILTER (WHERE status IN ('error', 'fail')) AS bad,
		count(*) FILTER (WHERE status = 'warn') AS warned, count(*) FILTER (WHERE status IN ('skipped', 'skip')) AS skipped, sum(execution_seconds) AS secs
		FROM ${T('run_results')} WHERE ${W(pe)} GROUP BY 1 ORDER BY 2 DESC LIMIT 15`);
	const hist = rowsOf(hq);
	const runs = rowsOf(rq);
	const latest = runs[0];
	const slowQ = useSQLQuery(latest
		? `SELECT coalesce(n.name, r.unique_id) AS name, r.status, r.execution_seconds FROM ${T('run_results')} r
		   LEFT JOIN ${T('nodes')} n ON n.unique_id = r.unique_id AND n.project_name = r.project_name AND n.environment = r.environment
		   WHERE ${W(pe, 'r.')} AND r.invocation_id = '${esc(S(latest.invocation_id))}' ORDER BY r.execution_seconds DESC LIMIT 8`
		: `SELECT NULL::VARCHAR AS name, NULL::VARCHAR AS status, NULL::DOUBLE AS execution_seconds WHERE false`);
	const slow = rowsOf(slowQ);
	const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
	const series = [
		{ name: 'Columns described', color: ACCENT, points: hist.map((h) => ({ t: asDate(h.published_at), v: pct(N(h.columns_described), N(h.columns_total)) })) },
		{ name: 'Models with a test', color: TEAL, points: hist.map((h) => ({ t: asDate(h.published_at), v: pct(N(h.models) - N(h.models_without_tests), N(h.models)) })) },
		{ name: 'Models described', color: SKY, points: hist.map((h) => ({ t: asDate(h.published_at), v: pct(N(h.models) - N(h.models_without_description), N(h.models)) })) },
	];
	const slowest = Math.max(1, ...slow.map((r) => N(r.execution_seconds)));
	return (
		<>
			<Section title="Documentation coverage over time">
				{hq.isPending ? <Skel h={190} /> : hq.isError ? <p style={{ fontSize: 13, color: WARN }}>Could not read the history table. Publish once with this version of the package.</p> : hist.length === 0 ? (
					<p style={{ fontSize: 13, color: MUTED }}>No history yet. Every publish adds a point, so publish again to start the line.</p>
				) : (
					<>
						<Trend series={series} />
						{hist.length === 1 && <p style={{ fontSize: 12, color: MUTED, marginTop: 6 }}>One publish so far. Publish again to draw a line.</p>}
						<div style={{ marginTop: 14 }}>
							<Table head={['Published (UTC)', 'Models', 'Tests', 'Columns described', 'Models without tests']}>
								{hist.slice().reverse().slice(0, 10).map((h, i) => (
									<tr key={i} style={{ background: i % 2 ? STRIPE : 'transparent' }}>
										<td style={td}>{day(asDate(h.published_at))}</td>
										<td style={td}>{N(h.models)}</td>
										<td style={td}>{N(h.tests)}</td>
										<td style={td}><Bar value={N(h.columns_described)} max={Math.max(1, N(h.columns_total))} color={OK} text={`${pct(N(h.columns_described), N(h.columns_total))}%`} w={100} /></td>
										<td style={td}>{N(h.models_without_tests)}</td>
									</tr>
								))}
							</Table>
						</div>
					</>
				)}
			</Section>
			<Section title="Run history">
				{rq.isPending ? <Skel h={120} /> : rq.isError || runs.length === 0 ? (
					<p style={{ fontSize: 13, color: MUTED }}>No run history is stored. Add <code>{'{{ duckuments.store_run_results(results) }}'}</code> to your own <code>on-run-end</code> and each dbt run adds a row here.</p>
				) : (
					<>
						<Table head={['Run (UTC)', 'Nodes', 'Passed', 'Failed', 'Warned', 'Skipped', 'Seconds']}>
							{runs.map((r, i) => (
								<tr key={S(r.invocation_id)} style={{ background: i % 2 ? STRIPE : 'transparent' }}>
									<td style={td}>{day(asDate(r.run_at))}</td>
									<td style={td}>{N(r.n)}</td>
									<td style={{ ...td, color: OK }}>{N(r.ok)}</td>
									<td style={{ ...td, color: N(r.bad) ? ACCENT : MUTED, fontWeight: N(r.bad) ? 700 : 400 }}>{N(r.bad)}</td>
									<td style={{ ...td, color: N(r.warned) ? WARN : MUTED }}>{N(r.warned)}</td>
									<td style={{ ...td, color: MUTED }}>{N(r.skipped)}</td>
									<td style={td}>{N(r.secs).toFixed(1)}</td>
								</tr>
							))}
						</Table>
						{slow.length > 0 && (
							<div style={{ marginTop: 18 }}>
								<p style={{ ...label, fontSize: 11, color: MUTED, marginBottom: 6 }}>Slowest nodes in the latest run</p>
								<Table head={['Node', 'Status', 'Seconds']}>
									{slow.map((r, i) => (
										<tr key={i} style={{ background: i % 2 ? STRIPE : 'transparent' }}>
											<td style={{ ...td, fontFamily: MONO, fontWeight: 600 }}>{S(r.name)}</td>
											<td style={td}>{S(r.status)}</td>
											<td style={td}><Bar value={N(r.execution_seconds)} max={slowest} color={SKY} text={N(r.execution_seconds).toFixed(2)} w={120} /></td>
										</tr>
									))}
								</Table>
							</div>
						)}
					</>
				)}
			</Section>
		</>
	);
}

// ------------------------------------------------------------------------------------ workspace

function Workspace({ pe, ui }: { pe: PE; ui: UI }) {
	const list = useSQLQuery(`
		WITH cc AS (SELECT unique_id, count(*) AS cols, count(*) FILTER (WHERE has_description) AS described FROM ${T('columns')} WHERE ${W(pe)} GROUP BY 1),
		     tc AS (SELECT node_id, count(*) AS tests FROM ${T('tests')} WHERE ${W(pe)} GROUP BY 1)
		SELECT n.unique_id, n.resource_type, n.name, n.package_name, n.database_name, n.schema_name, n.relation_name, n.description, n.materialization,
		       n.file_path, n.tags_json, n.estimated_rows, n.freshness_json IS NOT NULL AS has_fresh,
		       coalesce(cc.cols, 0) AS cols, coalesce(cc.described, 0) AS described, coalesce(tc.tests, 0) AS tests
		FROM ${T('nodes')} n LEFT JOIN cc ON cc.unique_id = n.unique_id LEFT JOIN tc ON tc.node_id = n.unique_id
		WHERE ${W(pe, 'n.')} ORDER BY n.name`);
	const edgeQ = useSQLQuery(`SELECT parent_id, child_id FROM ${T('edges')} WHERE ${W(pe)}`);

	const rows: Row[] = rowsOf(list).map((r) => ({
		id: S(r.unique_id), type: S(r.resource_type), name: S(r.name), pkg: S(r.package_name), db: S(r.database_name), schema: S(r.schema_name), rel: S(r.relation_name),
		desc: S(r.description), mat: S(r.materialization), file: S(r.file_path), tags: J(r.tags_json, []), rows: r.estimated_rows == null ? null : N(r.estimated_rows),
		cols: N(r.cols), described: N(r.described), tests: N(r.tests), fresh: !!r.has_fresh,
	}));
	const edges: Edge[] = rowsOf(edgeQ).map((r) => ({ p: S(r.parent_id), c: S(r.child_id) }));
	const byId: Record<string, Row> = {};
	rows.forEach((r) => (byId[r.id] = r));
	const loading = list.isPending;
	const stack = ui.back.split('>').filter(Boolean);
	const open = ui.go;
	const top = stack[stack.length - 1] || '';
	const backLabel = top.startsWith('detail|') ? (byId[top.slice(7)]?.name ?? '') : NAV.find((n) => n.v === top)?.text ?? '';
	const onBack = () => {
		ui.setBack(stack.slice(0, -1).join('>'));
		if (top.startsWith('detail|')) ui.setNode(top.slice(7)); else ui.setView((top || 'models') as View);
	};
	const showLineage = () => {
		const r = byId[ui.node];
		if (r) { ui.setSel(`${ui.depth}+${r.name}+${ui.depth}`); if (ui.hide.split(',').includes(r.type)) ui.setHide(ui.hide.split(',').filter((x) => x !== r.type).join(',')); }
		ui.setView('lineage');
	};

	if (list.isError) return <p role="alert" style={{ color: WARN, fontSize: 13 }}>Could not read the dbt-duckuments tables. Check the database path in REQUIRED_DATABASES at the top of this Dive, and run <code>dbt run-operation duckuments.publish</code> in your dbt project. {String(list.error)}</p>;
	if (ui.view === 'detail' && ui.node) return <Detail pe={pe} id={ui.node} byId={byId} edges={edges} open={open} showLineage={showLineage} projectHasSql={pe.sql} backLabel={backLabel} onBack={onBack} />;
	if (ui.view === 'lineage') return loading || edgeQ.isPending ? <Skel h={240} /> : <Lineage rows={rows} edges={edges} ui={ui} />;
	if (ui.view === 'coverage') return <Coverage rows={rows} loading={loading} open={open} />;
	if (ui.view === 'history') return <History pe={pe} />;
	if (ui.view === 'tree') return <Tree rows={rows} loading={loading} open={open} />;
	if (ui.view === 'models') return <Explore pe={pe} rows={rows} loading={loading} open={open} />;
	return <Overview pe={pe} rows={rows} loading={loading} />;
}

// ------------------------------------------------------------------------------------ page

export default function Duckuments() {
	const [view, setView] = useDiveState<View>('view', 'overview');
	const [node, setNode] = useDiveState<string>('node', '');
	const [depth, setDepth] = useDiveState<number>('depth', 2);
	const [sel, setSel] = useDiveState<string>('sel', '');
	const [excl, setExcl] = useDiveState<string>('excl', '');
	const [hide, setHide] = useDiveState<string>('hide', DEFAULT_HIDE);
	const [back, setBack] = useDiveState<string>('back', '');
	const [project, setProject] = useDiveState<string>('project', '');
	const [env, setEnv] = useDiveState<string>('env', '');
	const [theme, setTheme] = useDiveState<string>('theme', typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
	// paint the page behind the Dive in the same colour, so there is no white strip under short pages
	useEffect(() => {
		const r = document.querySelector('[data-duckuments-root]') as HTMLElement | null;
		if (!r) return;
		const c = getComputedStyle(r).backgroundColor;
		const h = document.documentElement, b = document.body;
		h.style.background = c; b.style.background = c;
		h.style.minHeight = '100%'; b.style.minHeight = '100%'; b.style.margin = '0';
		for (let e = r.parentElement; e && e !== b; e = e.parentElement) { e.style.background = c; e.style.minHeight = '100vh'; }
	}, [theme]);

	const pq = useSQLQuery(`SELECT project_name, environment, strftime(published_at, '%Y-%m-%d %H:%M') AS published, dbt_version, adapter, target_name, command, includes_sql, duckuments_version, overview FROM ${T('project')} ORDER BY published_at DESC`);
	const pes: PE[] = rowsOf(pq).map((r) => ({ project: S(r.project_name), env: S(r.environment), published: S(r.published), dbt: S(r.dbt_version), adapter: S(r.adapter), target: S(r.target_name), command: S(r.command), sql: r.includes_sql !== false, overview: S(r.overview), version: S(r.duckuments_version) }));
	const pe = pes.find((x) => x.project === project && x.env === env) ?? pes.find((x) => x.project === project) ?? pes[0];
	const projects = Array.from(new Set(pes.map((x) => x.project))).sort();
	const envs = pe ? pes.filter((x) => x.project === pe.project).map((x) => x.env) : [];

	const reset = () => { setNode(''); setSel(''); setExcl(''); setHide(''); };
	const pickProject = (p: string) => { setProject(p); setEnv((pes.find((x) => x.project === p) || { env: '' }).env); reset(); if (view === 'detail') setView('overview'); };
	const pickEnv = (e: string) => { setEnv(e); reset(); if (view === 'detail') setView('overview'); };
	const go = (id: string) => { setBack([...back.split('>').filter(Boolean), view === 'detail' ? `detail|${node}` : view].slice(-20).join('>')); setNode(id); setView('detail'); };
	const ui: UI = { view, setView, node, setNode, depth, setDepth, sel, setSel, excl, setExcl, hide, setHide, back, setBack, go };
	const activeTab = view === 'detail' ? 'models' : view;

	return (
		<div style={{ ...(THEMES[theme] ?? THEMES.light), background: PAPER, color: INK, minHeight: '100vh', boxSizing: 'border-box' } as React.CSSProperties} data-duckuments-root>
			<style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.45}} button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid ${TEAL};outline-offset:1px} select option{color:#383838;background:#F4EFEA}`}</style>
			<header style={{ position: 'sticky', top: 0, zIndex: 20, background: PAPER, borderBottom: `2px solid ${INK}`, padding: `10px ${PAD} 0` }}>
				<div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
					<div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
						<Logo size={44} />
						<div style={{ minWidth: 0 }}>
							<div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
								<h1 style={{ ...label, fontSize: 'clamp(20px, 5.5vw, 26px)', lineHeight: 1.1 }}>dbt-duckuments</h1>
								<span style={{ ...label, fontSize: 11, color: MUTED, border: `1px solid ${INK}`, padding: '1px 6px' }}>v{VERSION}</span>
							</div>
							<p style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>dbt docs, with a quack.</p>
						</div>
					</div>
					<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
						{projects.length > 0 && <select value={pe ? pe.project : ''} onChange={(e) => pickProject(e.target.value)} aria-label="Project" style={{ ...field, maxWidth: 190 }}>{projects.map((p) => <option key={p} value={p}>{p}</option>)}</select>}
						{envs.length > 1 && <select value={pe ? pe.env : ''} onChange={(e) => pickEnv(e.target.value)} aria-label="Environment" style={{ ...field, maxWidth: 130 }}>{envs.map((x) => <option key={x} value={x}>{x}</option>)}</select>}
						<button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Switch between light and dark" title="Switch between light and dark" style={btn}>
							{theme === 'dark' ? '☀ Light' : '☾ Dark'}
						</button>
					</div>
				</div>
				<p style={{ fontSize: 12, color: MUTED, marginTop: 8 }}>
					{pe ? `${pe.project} · ${pe.env} · dbt ${pe.dbt} · published ${pe.published} UTC${pe.sql ? '' : ' · SQL hidden'}` : pq.isError ? 'Could not read the project table.' : '…'}
				</p>
				<nav style={{ display: 'flex', marginTop: 6, overflowX: 'auto' }}>
					{NAV.map((n) => (
						<button key={n.v} onClick={() => { setBack(''); setView(n.v); }}
							style={{ ...label, fontSize: 12, whiteSpace: 'nowrap', background: 'transparent', boxShadow: activeTab === n.v ? `inset 0 -3px 0 ${ACCENT}` : 'none', border: 'none', padding: '8px 14px', borderRadius: 0, cursor: 'pointer' }}>
							{n.text}
						</button>
					))}
				</nav>
			</header>
			<div style={{ padding: PAD }}>
				{pq.isError ? (
					<p role="alert" style={{ color: WARN, fontSize: 13 }}>Could not read the dbt-duckuments tables. Check the database path in REQUIRED_DATABASES at the top of this Dive, and run <code>dbt run-operation duckuments.publish</code> in your dbt project. {String(pq.error)}</p>
				) : pe ? <Workspace key={`${pe.project}|${pe.env}`} pe={pe} ui={ui} /> : pq.isPending ? <Skel h={200} /> : <p style={{ fontSize: 13, color: MUTED }}>Nothing published yet. Run <code>dbt run-operation duckuments.publish</code> in a dbt project that has the duckuments package installed.</p>}
			</div>
			<footer style={{ borderTop: `2px solid ${INK}`, padding: `10px ${PAD}`, fontSize: 12, color: MUTED }}>
				dbt-duckuments by Greyskull Analytics · <a href={REPO} target="_blank" rel="noreferrer" style={{ color: INK }}>{REPO.replace('https://', '')}</a>
			</footer>
		</div>
	);
}
