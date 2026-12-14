/* ══ 상세 모달 데이터 묶음 — 받은 표를 모달용으로 가공하는 **한 곳** (2026-12-14) ══════════
   상세 모달(`ui.js` 의 `openDetailModal`)은 스스로 CSV 를 읽지 않고, 여는 쪽이 넘긴 묶음(ctx)을 쓴다.
   예전엔 그 묶음을 네 곳(`main.js` · `recommend.js` · `apostle.js` · `tools/editor.js`)이 **각자** 만들었고,
   벌써 어긋나 있었다 (편집기는 애착 아티팩트 표와 배틀 아이템 태그가 빠져 있었다).

   - 받는 건 **각 페이지가** 한다 — 페이지 CSV 는 한 번에 요청해야 해서다 (CLAUDE.md 「다음 페이지 미리 받기」).
     페이지는 `DETAIL_FILES` 를 자기 요청 목록에 섞어 받고, 받은 표를 `buildDetailCtx` 에 넘긴다
   - ⚠⚠ 모달이 새 표를 읽게 되면 **여기만** 고친다. `DETAIL_FILES` 에 이름 · `buildDetailCtx` 에 칸
   - 의존 없는 작은 파일이다 — 사도 페이지(`apostle.js`)가 `ui.js` 를 기다리지 않고 요청 목록을 알아야 해서 `ui.js` 와 나눴다 */

/* 모달이 읽는 CSV (확장자 · 경로 없이). 받는 순서는 상관없다 */
export const DETAIL_FILES = [
    'DB', 'Usage_DB',
    'debuff_DB', 'buff_DB', 'debuff_desc_DB', 'buff_desc_DB',
    'low_skill_DB', 'high_skill_DB', 'normal_Atk_DB', 'aside_DB', 'sp_DB',
    'battle_item_DB', 'Immunity_DB',
    'artifact_DB', 'Artifact_Attach',   // 부가 효과 수치의 애착 아티팩트 출처 (effect-values.js)
];

/* 없어도 페이지를 세우는 표 — 받기에 실패하면 빈 표로 둔다 (그 띠만 안 그린다) */
export const DETAIL_OPTIONAL = new Set(['artifact_DB', 'Artifact_Attach']);

/* 운용 정보(`Usage_DB`)를 사도 행에 붙인다. 강화 추천 · 변경점 · 판단 · 종합 평가가 이 표에 있다 —
   붙여 두면 `char.low_grade` 를 읽던 코드는 그대로 돈다. ⚠ 사도 행을 **그 자리에서** 바꾼다 */
export function mergeUsage(db, usage) {
    const U = new Map((usage || []).map(r => [(r.name || '').trim(), r]));
    (db || []).forEach(c => { const u = U.get((c.name || '').trim()); if (u) Object.assign(c, u); });
}

/* 배틀 아이템 태그 → '무작위 배틀 아이템 생성' 상태 태그. `battle_item_DB` 를 단일 출처로 삼아
   아이템이 바뀌어도 부가 효과 필터 · 모달이 따라오게 한다. ⚠ 상태 행을 그 자리에서 바꾼다 */
export function syncBattleItemTags(allStateDB, battleItemDB) {
    const st = (allStateDB || []).find(d => d.state_name === '무작위 배틀 아이템 생성');
    if (!st || !(battleItemDB || []).length) return;
    const tags = new Set();
    battleItemDB.forEach(r => (r.tag || '').split(',').forEach(t => { const v = t.trim(); if (v) tags.add(v); }));
    tags.add('배틀 아이템 생성');          // 생성 효과 자체로도 검색되도록
    st.tag = [...tags].join(',');
}

/**
 * 받은 표 → 모달 묶음.
 * @param T `{ 'DB': 행 배열, 'Usage_DB': …, … }` — `DETAIL_FILES` 의 이름이 키. 빠진 표는 빈 배열로 본다
 * @returns `{ db, ctx }` — `db` 는 운용 정보를 붙인 사도 행, `ctx` 는 `openDetailModal` 에 넘길 묶음
 *
 * 전역도 둘 심는다 — `ui.js` 가 묶음이 아니라 전역으로 읽는 표다
 * (`window._battleItemDB` 배틀 아이템 목록 · `window._immunityDB` 설명의 `{이뮨}`)
 */
export function buildDetailCtx(T) {
    const t = k => T[k] || [];
    const db = t('DB');
    mergeUsage(db, t('Usage_DB'));
    const buffDescDB = t('buff_desc_DB'), debuffDescDB = t('debuff_desc_DB');
    const allStateDB = [...buffDescDB, ...debuffDescDB];
    const battleItemDB = t('battle_item_DB');
    syncBattleItemTags(allStateDB, battleItemDB);
    window._battleItemDB = battleItemDB;
    window._immunityDB = t('Immunity_DB');
    return {
        db,
        ctx: {
            debuffDB: t('debuff_DB'), buffDB: t('buff_DB'),
            lowSkillDB: t('low_skill_DB'), highSkillDB: t('high_skill_DB'),
            allStateDB, buffDescDB, debuffDescDB,
            normalAtkDB: t('normal_Atk_DB'), asideDB: t('aside_DB'),
            spDB: t('sp_DB'), battleItemDB,
            immunityDB: t('Immunity_DB'),
            artifactDB: t('artifact_DB'), attachDB: t('Artifact_Attach'),
        },
    };
}
