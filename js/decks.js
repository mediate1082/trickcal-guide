/* ── 추천 덱 — 덱 하나당 JSON 한 장 (2026-12-03) ─────────────────────────
   예전 CSV 다섯 장(Recommend_Decks · _Deck_Members · _Deck_Swaps · _Deck_Spells · Crash2_Deck_Shards)을
   덱 단위로 나눴다. 파일은 `data/decks/{sec_key}/{deck_key}.json`, 순서는 `data/decks/index.json`.

   ⚠ 이 모듈은 **예전 CSV 행과 똑같은 행 배열**을 되돌려 준다 (값은 전부 글자, 빈 칸은 '').
     그래서 덱을 그리는 코드(recommend.js · ui.js)는 CSV 시절 그대로다. 짜임을 바꾸면 여기만 고친다.
   - high_auto · equip 은 JSON 에서 true/false → 행에서는 'O' / '' (그리는 쪽은 "비었나" 만 본다)
   - artifact 는 배열 → 쉼표로 이은 글자, count · level 은 숫자 → 글자
   - 행 순서는 덱 순서(index.json) 안에서 덱마다 적힌 순서다

   ⚠ 받는 건 한 번에 — index.json 을 받은 뒤 덱 파일 전부를 동시에 (덱 수만큼 요청이 나간다) */

const HEAD = ['deck_key', 'sec_key', 'deck_name', 'deck_sub', 'high_auto', 'equip', 'board_bg', 'personality', 'free_label', 'authority', 'preset'];
const BOOL = new Set(['high_auto', 'equip']);
const COLS = {
    members: ['col', 'row', 'chara_name', 'high_skill', 'aside', 'fixed', 'artifact', 'note', 'move'],
    swaps:   ['from', 'chara_name', 'note', 'group'],
    spells:  ['spell_name', 'count', 'note'],
    shards:  ['shard_name', 'level'],
};
const str = v => Array.isArray(v) ? v.join(',') : (v == null ? '' : String(v));

let _cache = null;
/* → { decks, members, swaps, spells, shards, failed(못 받은 덱 경로) } — 앞 다섯은 각각 예전 CSV 를 Papa(header) 로 읽은 것과 같은 행 배열
   `data` — data 폴더 주소. 사이트 페이지는 그대로(`./data/`), tools/ 아래 시안 페이지는 `../../data/` */
export function loadDeckTables(ver = window.APP_VERSION || '', data = './data/') {
    if (_cache) return _cache;
    const get = p => fetch(`${data}decks/${p}?v=${ver}`).then(r => {
        if (!r.ok) throw new Error(`${p} ${r.status}`);
        return r.json();
    });
    _cache = get('index.json')
        /* 덱 하나를 못 받아도 나머지는 보인다 — 한 번 더 받아 보고, 그래도 안 되면 빼고 `failed` 에 적는다 */
        .then(idx => Promise.all(idx.decks.map(p => get(`${p}.json`).catch(() => get(`${p}.json`))
            .catch(e => { console.warn('덱을 불러오지 못함:', e.message); return { failed: p }; }))))
        .then(list => {
            const out = { decks: [], members: [], swaps: [], spells: [], shards: [], failed: [] };
            for (const d of list) {
                if (d.failed) { out.failed.push(d.failed); continue; }
                const row = {};
                HEAD.forEach(h => { row[h] = BOOL.has(h) ? (d[h] ? 'O' : '') : str(d[h]); });
                out.decks.push(row);
                for (const [key, cols] of Object.entries(COLS)) {
                    (d[key] || []).forEach(it => {
                        const r = { deck_key: str(d.deck_key) };
                        cols.forEach(c => { r[c] = str(it[c]); });
                        out[key].push(r);
                    });
                }
            }
            return out;
        })
        .catch(e => { _cache = null; throw e; });
    return _cache;
}
