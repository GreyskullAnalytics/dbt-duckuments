// Smoke test for the Dive: renders dive/duckuments.tsx in jsdom against a database the integration project published,
// runs its real SQL, walks the tabs, and checks the Back button. Used by CI; contributors can run it too.
//
// usage: node scripts/dive_smoke.mjs <published.duckdb> <folder with node_modules>
// setup: npm install --prefix <folder> react react-dom jsdom d3 esbuild @duckdb/node-api
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [dbFile, prefix] = process.argv.slice(2);
if (!dbFile || !prefix) { console.error('usage: node scripts/dive_smoke.mjs <published.duckdb> <folder with node_modules>'); process.exit(2); }
const req = createRequire(path.resolve(prefix) + path.sep);
const here = path.dirname(fileURLToPath(import.meta.url));
const { JSDOM } = req('jsdom');
const esbuild = req('esbuild');
const { DuckDBInstance } = req('@duckdb/node-api');

const dom = new JSDOM('<!doctype html><div id="root"></div>', { pretendToBeVisual: true, url: 'http://localhost/' });
for (const k of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) {
	try { globalThis[k] = dom.window[k]; } catch { Object.defineProperty(globalThis, k, { value: dom.window[k], configurable: true }); }
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.matchMedia = dom.window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));

// the real SQL runs against the published file; results are cached by statement and the component re-renders when they arrive
const db = await (await DuckDBInstance.create(':memory:')).connect();
await db.run(`ATTACH '${path.resolve(dbFile).replace(/\\/g, '/')}' AS dbt_docs (READ_ONLY)`);
const sqlErrors = [];
const cache = new Map();
const stub = `
const React = require('react');
const cache = globalThis.__cache, run = globalThis.__run;
exports.useDiveState = (key, initial) => React.useState(initial);
exports.useSQLQuery = (sql) => {
	const [, bump] = React.useReducer((n) => n + 1, 0);
	React.useEffect(() => {
		if (cache.has(sql)) return;
		cache.set(sql, { pending: true });
		run(sql).then((data) => cache.set(sql, { data }), (error) => cache.set(sql, { error })).then(() => bump());
	}, [sql]);
	const r = cache.get(sql);
	return { data: r && r.data, error: r && r.error, isPending: !r || !!r.pending, isError: !!(r && r.error) };
};`;
globalThis.__cache = cache;
globalThis.__run = async (sql) => {
	try {
		const reader = await db.runAndReadAll(sql);
		return reader.getRowObjectsJson();
	} catch (e) { sqlErrors.push(`${e.message}\n${sql.slice(0, 200)}`); throw e; }
};

const out = path.resolve(prefix, 'smoke');
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, 'stub.cjs'), stub);
await esbuild.build({
	entryPoints: [path.resolve(here, '../dive/duckuments.tsx')], outfile: path.join(out, 'dive.cjs'), bundle: true, platform: 'node', format: 'cjs',
	loader: { '.tsx': 'tsx' }, jsx: 'automatic', external: ['react', 'react-dom', 'react/jsx-runtime'], nodePaths: [path.resolve(prefix, 'node_modules')],
	alias: { '@motherduck/react-sql-query': path.join(out, 'stub.cjs') }, logLevel: 'warning',
});
const React = req('react');
const { createRoot } = req('react-dom/client');
const { act } = req('react');
const Dive = req(path.join(out, 'dive.cjs')).default;

const root = createRoot(document.getElementById('root'));
const text = () => document.body.textContent.replace(/\s+/g, ' ');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 30; i++) { await act(async () => { await wait(40); }); } };
const failures = [];
const expect = (cond, msg) => { if (!cond) failures.push(msg); };
const button = (label) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().toLowerCase() === label.toLowerCase());
const click = async (el) => { await act(async () => { el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })); }); await settle(); };

await act(async () => { root.render(React.createElement(Dive)); });
await settle();
expect(text().includes('What is in it'), 'Overview did not render "What is in it"');

await click(button('Explore'));
expect(text().includes('fct_orders'), 'Explore does not list fct_orders');
expect(!!button('semantic model') || !text().includes('semantic'), 'Explore is missing the semantic model filter');

await click(button('Tree'));
expect(text().includes('fct_orders'), 'Tree does not list fct_orders');

await click(button('Lineage'));
expect(text().includes('nodes,') && text().includes('edges'), 'Lineage shows no graph summary');

await click(button('Coverage'));
expect(text().includes('Biggest documentation gaps'), 'Coverage did not render');

await click(button('History'));
expect(text().includes('Documentation coverage over time'), 'History did not render');

// node page and Back
await click(button('Explore'));
const row = [...document.querySelectorAll('tr')].find((r) => r.textContent.includes('fct_orders'));
expect(!!row, 'no fct_orders row to open');
if (row) {
	await click(row);
	expect(text().includes('Depends on'), 'node page did not render');
	const back = [...document.querySelectorAll('button')].find((b) => /^← back to/i.test(b.textContent.trim()));
	expect(!!back && /explore/i.test(back.textContent), 'node page has no "Back to Explore" button');
	if (back) { await click(back); expect(!text().includes('Depends on') && text().includes('fct_orders'), 'Back did not return to Explore'); }
}

expect(!text().includes('Could not read'), 'the Dive shows a read error');
expect(sqlErrors.length === 0, `SQL errors:\n${sqlErrors.join('\n---\n')}`);

if (failures.length) { console.error('Dive smoke test FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
console.log('Dive smoke test passed: overview, explore, tree, lineage, coverage, history, node page and back button');
process.exit(0);
