/* 사도 요약 페이지(`apostle/*.html`)에서 **진짜 상세 모달**을 띄운다 (2026-12-05).
   검색으로 들어온 사람이 요약 글(검색엔진·AI 용) 대신 스킬 가이드와 같은 모달을 보게 한다.

   - 요약 글은 `<html class="ap-live">` 동안 숨긴다 (`apostle.css`). 그 클래스는 `<head>` 의 인라인 스크립트가
     첫 화면 전에 단다 — 글이 떴다가 모달로 바뀌는 깜빡임을 없애려는 것이다.
     ⚠ 실패하면 클래스를 떼어 글을 다시 보인다 (`window.apReveal`) — 이 파일이 오류를 내거나, 파일을 못 받았거나,
       20초가 지나도 모달이 안 떴을 때. ⚠ 고정 8초로 두었다가 느린 3G 에서 모달이 8.06초에 떠 글 → 모달 깜빡임이 났다
     JS 를 안 돌리는 쪽(대부분의 AI 수집기 · JS 꺼진 브라우저)은 클래스가 안 붙어 글이 그대로 보인다.
     구글은 JS 를 돌려 모달을 보는데, 모달과 글은 같은 정보라 괜찮다 (다른 내용을 보여주면 속임수로 친다)
   - ←/→ 로 넘기면 주소를 그 사도 페이지로 **바꿔치기**(`replaceState`)한다 — 뒤로가기가 사도마다 쌓이지 않게
   - 닫으면 스킬 가이드(`index.html`)로 간다. 그쪽이 그 사도 카드로 스크롤한다 (`tgFromApostle`, main.js)
     ⚠ 모달 안 링크(추천 콘텐츠 칩)를 눌러 닫힌 것이면 그 링크를 따라가게 둔다
   - 다른 페이지에 갔다 뒤로 오면(bfcache) 모달이 닫힌 채 복원된다 — `pageshow` 에서 다시 연다

   ⚠⚠ 데이터 묶음(ctx)은 `main.js` · `recommend.js` 와 **같은 것**이다. 상세 모달이 새 표를 읽게 되면 셋 다 고칠 것 */
try {
    const v = window.APP_VERSION || '';
    const cfg = { header: true, skipEmptyLines: true, transformHeader: h => h.trim() };

    /* ⚠ CSV 는 한 번에 요청한다 — ui.js 를 받는 동안 같이 받기 시작한다 (CLAUDE.md 「다음 페이지 미리 받기」) */
    const FILES = ['DB', 'Usage_DB', 'debuff_DB', 'debuff_desc_DB', 'high_skill_DB', 'buff_DB', 'buff_desc_DB',
        'normal_Atk_DB', 'low_skill_DB', 'aside_DB', 'sp_DB', 'battle_item_DB', 'Immunity_DB',
        'artifact_DB', 'Artifact_Attach'];
    const reqs = FILES.map(f => fetch(`./data/${f}.csv?v=${v}`).then(r => r.ok ? r.text() : ''));

    const ui = await import('./ui.js?v=' + v);
    const T = Object.fromEntries((await Promise.all(reqs)).map((t, i) => [FILES[i], Papa.parse(t, cfg).data]));

    const db = T.DB;
    /* 운용 정보 — main.js 의 mergeUsage 와 같은 일 */
    const usage = new Map(T.Usage_DB.map(r => [(r.name || '').trim(), r]));
    db.forEach(c => { const u = usage.get((c.name || '').trim()); if (u) Object.assign(c, u); });

    const allStateDB = [...T.buff_desc_DB, ...T.debuff_desc_DB];
    /* '무작위 배틀 아이템 생성' 에 배틀 아이템 태그를 합친다 — main.js · recommend.js 와 같은 일 */
    const st = allStateDB.find(d => d.state_name === '무작위 배틀 아이템 생성');
    if (st && T.battle_item_DB.length) {
        const tags = new Set();
        T.battle_item_DB.forEach(r => (r.tag || '').split(',').forEach(t => { const s = t.trim(); if (s) tags.add(s); }));
        tags.add('배틀 아이템 생성');
        st.tag = [...tags].join(',');
    }
    window._battleItemDB = T.battle_item_DB;
    window._immunityDB = T.Immunity_DB;

    const ctx = {
        debuffDB: T.debuff_DB, buffDB: T.buff_DB,
        lowSkillDB: T.low_skill_DB, highSkillDB: T.high_skill_DB,
        allStateDB, debuffDescDB: T.debuff_desc_DB,
        normalAtkDB: T.normal_Atk_DB, asideDB: T.aside_DB,
        spDB: T.sp_DB, battleItemDB: T.battle_item_DB,
        immunityDB: T.Immunity_DB,
        artifactDB: T.artifact_DB, attachDB: T.Artifact_Attach,
    };

    /* 페이지 주소 — tools/export/build.py 의 slug_of 와 같은 규칙 */
    const slugOf = c => (c.en_name || '').trim().toLowerCase().replace(/[()\s]+/g, '-').replace(/^-+|-+$/g, '')
        || encodeURIComponent(c.name);
    const TITLE = n => `${n} 스킬 · 어사이드 · 강화 추천 — 트릭컬 사도 가이드`;

    window.openDetailModal = (char) => {
        ui.openDetailModal(char, ctx);
        window.__apOpened = true;   /* 요약 글은 계속 숨긴 채 둔다 — 모달 뒤 흐린 배경에 글이 비치면 어수선하다 */
        const want = 'apostle/' + slugOf(char) + '.html';
        if (!location.pathname.endsWith('/' + want)) {
            history.replaceState(null, '', want);   /* <base href="../"> 기준으로 풀린다 */
            document.title = TITLE(char.name);
        }
    };
    window.switchTab = ui.switchTab;
    window.updateLowSkillLv = (lv, name) => ui.updateLowSkillLv(lv, name, ctx.lowSkillDB);
    window.updateHighSkillLv = (lv, name) => ui.updateHighSkillLv(lv, name, ctx.highSkillDB);
    window.toggleQuickFilter = (type) => ui.toggleQuickFilter(type);
    /* ←/→ 순서 — 스킬 가이드 첫 화면(이름순)과 같게 */
    window.currentDisplayedList = [...db].sort((a, b) => a.name.localeCompare(b.name));

    /* 닫으면 스킬 가이드로 — ui.js 가 단 것을 감싼다 (X · Esc · 바깥 클릭이 전부 window.closeDetailModal 을 부른다) */
    const closeOrig = window.closeDetailModal;
    let leaving = false;
    window.closeDetailModal = () => {
        const viaLink = window.event?.target?.closest?.('a[href]');   /* 추천 콘텐츠 칩 — 그 링크를 따라간다 */
        closeOrig();
        if (viaLink || leaving) return;
        leaving = true;
        try { sessionStorage.setItem('tgFromApostle', window.currentApostleName || ''); } catch (e) {}
        setTimeout(() => { location.href = 'index.html'; }, 200);   /* 닫히는 애니메이션(200ms) 뒤 */
    };

    const current = () => {
        const name = window.currentApostleName || document.body.dataset.apostle;
        return db.find(c => c.name === name);
    };
    /* ⚠ 안전장치가 이미 글을 보였으면(느린 망에서 20초 넘게 걸림) 모달을 띄우지 않는다 — 읽던 글이 바뀌면 그게 깜빡임이다 */
    const first = current();
    if (first && document.documentElement.classList.contains('ap-live')) window.openDetailModal(first);
    else window.apReveal?.();

    /* 뒤로가기로 돌아오면(bfcache) 모달이 닫힌 채다 — 다시 연다 */
    window.addEventListener('pageshow', (e) => {
        if (!e.persisted) return;
        leaving = false;
        const overlay = document.getElementById('modal-detail');
        const c = current();
        if (overlay?.classList.contains('hidden') && c && document.documentElement.classList.contains('ap-live')) window.openDetailModal(c);
    });
} catch (e) {
    /* 데이터를 못 받았거나(PapaParse CDN 포함) 오류 — 숨겼던 요약 글을 보인다 */
    console.error('사도 페이지 모달 실패:', e);
    window.apReveal?.();
}
