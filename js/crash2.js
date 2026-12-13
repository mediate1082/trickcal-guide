/* ══ 대충돌 2.0 · 차원 대충돌 — 정보 섹션 · 덱 옆 파편 스트립 ══════════════
   사도 추천 페이지(`recommend.js`)가 **그 분류를 처음 그릴 때** 불러온다 (`loadMods`).
   스타일은 `css/crash2.css` — 역시 그때 붙는다. 자세한 건 `CRASH2.md`.

   ⚠ 데이터(보스 상태 · 파편 그림 맵)는 `recommend.js` 가 CSV 를 읽어 채우고 `setup` 으로 넘긴다.
     이 파일은 **그리기만** 한다 — 여기서 CSV 를 따로 읽으면 요청이 한 번에 안 나간다 (CLAUDE.md 「다음 페이지 미리 받기」)
   ⚠ 대충돌 1.0(`crash`)도 같은 상자를 쓴다 (`buildCrash2Panel` 의 `is2`) */

let esc, iconUrl, BOSS_STATES, SHARD_ART, CC_PICKER, STATE_INFO, PATTERN_ED;
/* 지금 그리는 분류의 보스 상태 (이름 → 상태). `BOSS_STATES` 는 보스 키 → 이 맵 두 겹이다 */
let STATES = new Map();
export function setup(ctx) {
    ({ esc, iconUrl, bossStates: BOSS_STATES, shardArt: SHARD_ART, ccPicker: CC_PICKER, stateInfo: STATE_INFO } = ctx);
    /* 패턴 카드 편집 갈고리 — 시안 편집기(`tools/crash1/crash1-preview.html`)만 준다. 사이트는 안 준다 */
    PATTERN_ED = ctx.patternEd || null;
}

/* 덱 편성판 **오른쪽**에 서는 파편 레벨 스트립.
   ⚠ 정보 섹션의 큰 파편 카드를 가져다 쓰지 않는다 — 325:375 라 세로로 길어 편성판
     옆에 세 장을 세우면 보드보다 높아진다. 인게임 아이콘이 **256 정사각**이라
     그걸 그대로 틀에 넣는다.
   ⚠ 틀 색은 보스 기믹 아이콘과 **같은 값**(`--rc-boss-ico-*`)이다. 둘 다 "인게임
     아이콘을 우리 틀에 끼운 것" 이라 같은 꼴이어야 한다.
   ⚠⚠ **스크롤 껍데기(`.rc-board-scroll`) 안에 넣지 말 것.** 최소 폭 460px 을 같이
     물려받아 폰에서 스트립까지 옆으로 밀린다. 형제로 두고 줄(`.rc-board-row`)로 묶는다. */
export function buildDeckShards(rows) {
    const el = document.createElement('div');
    el.className = 'rc-deck-shards';
    el.innerHTML = rows.map(r => {
        const art = SHARD_ART.get((r.shard_name || '').trim());
        const lv = Math.max(0, Math.min(8, parseInt(r.level) || 0));
        return `<div class="rc-deck-shard" data-tooltip="${esc(r.shard_name)}&#10;Lv.${lv}">
            ${art ? `<img src="${iconUrl(art, 'dimension')}" alt=""
                          onerror="this.remove()">` : ''}
            <b>Lv.${lv}</b>
        </div>`;
    }).join('');
    return el;
}

/* 설명문 표기 → 태그.
     [[용어]]  보스 고유 용어 — 상태 표에 있으면 아이콘·말풍선이 따라온다
     ((용어))  **사도가 거는 CC** — 편성에 반영할 것

   ⚠ 둘을 한 표시로 묶지 않는다. 읽는 사람이 찾는 건 "내가 무엇을 넣어야 하나" 이고
     그건 CC 쪽뿐이다. 밑줄 친 것만 세면 "기절 둘" 이 바로 잡힌다.
   ⚠ 본문 글줄에는 **글자만** 둔다. 읽는 글 사이에 그림이 섞이면 글이 끊긴다 —
     그림은 "이게 무엇인가" 를 보여주는 말풍선 쪽 일이다 (`data-tooltip-icon`).
   ⚠ 표에 없는 용어(스킬 이름 상호참조)는 색만 입히고 넘어간다 — 설명을 지어내지 않는다. */
function bossMark(text) {
    return esc(text)
        .replace(/\[\[(.+?)\]\]/g, (_, n) => {
            const st = STATES.get(n);
            if (!st) return `<em>${n}</em>`;
            if (!st.desc) {
                return `<em>${n}<span class="rc-crash2-sico"><img
                            src="${iconUrl(st.icon, 'dimension')}" alt=""
                            onerror="this.parentNode.remove()"></span></em>`;
            }
            const ics = [iconUrl(st.icon, 'dimension')]
                .concat(st.with ? [iconUrl(st.with, 'dimension')] : []).join(', ');
            return `<em data-tooltip="${esc(n)}&#10;${esc(st.desc)}"
                        data-tooltip-icon="${ics}" tabindex="0">${n}</em>`;
        })
        /* ((효과)) — 사도가 거는 효과. 말풍선은 **사이트 상태 마스터**(`buff_desc_DB` · `debuff_desc_DB`)의 설명·아이콘 그대로다.
           보스 상태 표(`STATES`)와 섞지 않는다 — 거는 쪽이 다르다. 마스터에 없으면 칩만 남는다 */
        .replace(/\(\((.+?)\)\)/g, (_, n) => {
            const st = STATE_INFO && STATE_INFO(n);
            const desc = st && String(st.description || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim();
            if (!desc) return `<em class="cc">${n}</em>`;
            const ic = (st.icon_file || '').trim();
            return `<em class="cc" tabindex="0" data-tooltip="${esc(n)}&#10;${esc(desc).replace(/\n/g, '&#10;')}"${
                ic ? ` data-tooltip-icon="assets/icons/state/${esc(ic)}"` : ''}>${n}</em>`;
        });
}

/* ══ 대충돌 2.0 · 정보 섹션 (`buildCrash2Panel`) ═══════════════════
   보스 기믹 · 시즌 규칙 · 이면의 파편 · 메타를 **한 상자**로 묶는다. 분류의 맨 위,
   덱보다 먼저 온다 — "누구와 어떤 규칙으로 싸우는가" 가 "무엇을 데려가는가" 보다 앞이다.

       ┌ 흑화 영춘 — 광기 ┐              ← 제목 알약 (상자 위에 걸친 탭)
       ┌────────┬──────────────────┐
       │ 초상화  │ 시즌 소개 / 기믹 수행 / 메타 │   ← 머리
       └────────┴──────────────────┘
       ── 보스 기믹 ───────────   ← 행마다 같은 무게의 머리글
         [카드] [카드] [카드]
       ┌ 시즌 규칙 (흰 카드) ──┐
       └──────────────────┘
       ── 이면의 파편 ─────────   (어두운 상자)
         [파편] [파편] [파편]

   ⚠⚠ **2단으로 나란히 놓지 않는다.** 한 번 기믹 ↔ 규칙·파편을 좌우로 놨다가 되돌렸다 —
     파편 카드는 그림 비율(325:375)이 높이의 바닥을 깔고 기믹 카드는 글 길이만큼만
     자라, 두 단의 자연 높이가 두 배쯤 벌어져 한쪽 아래가 길게 빈다.
     세로로 쌓으면 뒤엣것이 하위 항목처럼 읽히는데, **가르는 건 자리가 아니라 라벨**이다.
   ⚠ 어느 한 덩이가 없어도 그려진다 — 보스만, 파편만 있는 분류가 있을 수 있다. */
export function buildCrash2Panel(sec) {
    const wrap = document.createElement('section');
    wrap.className = 'rc-crash2-wrap';
    const boss = sec.boss;
    STATES = (boss && BOSS_STATES.get((boss.boss_key || '').trim())) || new Map();

    /* ── 제목 탭 ─────────────────────────────────────────────
       ⚠ 상자 **바깥 위**에 두고 아래만 살짝 문다 (아티팩트 묶음의 포스트잇 탭과 같은 꼴).
         안에 넣으면 머리의 초상화·서술과 한 덩어리로 보여 "무엇의 제목인가" 가 흐려진다. */
    if (boss) {
        const t = document.createElement('div');
        t.className = 'rc-crash2-title';
        /* `대충돌 2.0 베타 시즌 9 — 흑화 영춘 (광기)`.
           ⚠ `season` 은 숫자가 아니라 **자유 문구**다 (`베타 시즌 9`). 시즌 표기가
             콘텐츠마다 다르고 베타 꼬리표도 언젠가 떨어지므로 코드에 틀을 박지 않는다. */
        const season = (boss.season || '').trim();
        /* ⚠ 이 상자는 **대충돌 1.0(`crash`)도 쓴다** (2026-11-04). 콘텐츠 이름은 분류 키로 가른다.
           제목 아이콘은 시즌 행의 `icon`(월드 보스 아이콘, `dimension/` 기준 경로) — 없으면 보스 초상화 */
        const is2 = sec.key.startsWith('crash2');
        const tIcon = (boss.icon || '').trim() ? iconUrl(boss.icon.trim(), 'dimension')
                          : (boss.portrait ? iconUrl(boss.portrait, 'dimension') : '');
        t.innerHTML = `${tIcon ? `<img src="${tIcon}" alt="" onerror="this.remove()">` : ''}<b>${
                            is2 ? '대충돌 2.0' : '차원 대충돌'}${season ? ' ' + esc(season) : ''} — ${esc(boss.boss_name)}${
                            boss.personality ? ` (${esc(boss.personality)})` : ''}</b>`;
        wrap.appendChild(t);
    }

    const box = document.createElement('div');
    box.className = 'rc-crash2';
    if (boss && boss.personality) box.dataset.personality = boss.personality;
    /* 대충돌 1.0 은 초상화 뒤에 **인게임 전투 배경**(성격별 다섯 장)을 깐다 (2026-12-13 사용자).
       2.0 은 예전 로비 밤하늘 그대로 — 그쪽은 `.rc-boss-portrait` 기본값이다 */
    if (boss && !sec.key.startsWith('crash2')) box.dataset.c1 = '';
    wrap.appendChild(box);

    /* ── 머리 — 초상화 + 서술 줄들 ───────────────────────────
       ⚠ 서술은 `Crash2_Lines.csv` 의 `kind=note` 행 하나가 **줄 하나**다. `label` 이 있으면
         앞에 굵게 붙고 없으면 글만 나온다 — 시즌 소개처럼 이름 붙일 게 없는 줄이 있다. */
    /* ⚠ 초상화도 서술도 없으면 그리지 않는다 — 빈 흰 띠만 남는다 (대충돌 1.0 을 보스·규칙만으로 먼저 올렸을 때) */
    if ((boss && boss.portrait) || sec.notes.length) {
        const head = document.createElement('div');
        head.className = 'rc-crash2-head';
        head.innerHTML = `
            ${boss && boss.portrait ? `<div class="rc-boss-portrait">
                <img src="${iconUrl(boss.portrait, 'dimension')}" alt=""
                     onerror="this.remove()"></div>` : ''}
            <div class="rc-crash2-notes">${sec.notes.map(n => `
                <p>${(n.label || '').trim()
                    ? `<b>${esc(n.label.trim())}</b>` : ''}${bossMark(n.text || '')}</p>`).join('')}
            </div>`;
        box.appendChild(head);
    }

    /* ── 세 행 — 기믹 · 시즌 규칙 · 이면의 파편 ─────────────
       ⚠⚠ **2단으로 나란히 놓지 않는다.** 파편 카드는 그림 비율(325:375)이 높이의 바닥을
         깔지만 기믹 카드는 글 길이만큼만 자란다 — 두 단의 자연 높이가 두 배쯤 벌어져
         한쪽 아래가 길게 빈다. 조정으로 못 메운다 (인게임 문구라 글 길이가 정해져 있다).
         폭을 반씩 나누는 탓에 기믹 글이 서너 단어마다 끊기는 손해도 있었다.
       ⚠ 대신 **세 행에 같은 무게의 머리**를 단다. 세로로 쌓으면 뒤엣것이 앞엣것의 하위
         항목처럼 읽히는데, 가르는 건 자리가 아니라 라벨이다 (후보 칸 머리글과 같은 꼴). */
    const row = (label, kind) => {
        const r = document.createElement('div');
        r.className = 'rc-crash2-row' + (kind ? ' ' + kind : '');
        if (label) r.innerHTML = `<div class="rc-crash2-rowhead"><b>${label}</b></div>`;
        box.appendChild(r);
        return r;
    };

    /* ⚠ 순서는 **머리 → 시즌 규칙 → 보스 기믹 → 파편** (2026-11-29 사용자). 규칙이 기믹 뒤에 있으면
         기믹 카드 묶음에 딸린 것처럼 읽혔다 — 규칙은 머리(누구와 싸우나)의 연장이다.
       ⚠ 시즌 규칙 행은 **머리 라벨을 안 단다.** 인게임 블롭 그림에 이미 `시즌 규칙` 이
         적혀 있어, 라벨까지 붙이면 같은 말이 두 번이다. 그림이 곧 이 행의 머리다. */
    if (sec.rules.length) row('', 'is-card').appendChild(buildRuleBox(sec.rules));
    if (sec.bossSkills.length) {
        const r = row('보스 기믹');
        r.insertAdjacentHTML('beforeend',
            `<div class="rc-boss-skills">${sec.bossSkills.map(bossSkillCard).join('')}</div>`);
        /* 기믹 수행 사도 — 보스 정의의 `kind=crew` 행이 고른 효과들. 누르면 「이 효과를 가진 사도」 창
           (프론티어 대처와 같은 창, `openEffectPicker`). 글 속 ((효과)) 를 눌러도 그 효과로 열린다.
           ⚠ 본문 아래에 사도를 늘어놓지 않는다 — 효과 하나에 열 명 넘게 걸려 기믹 카드가 묻힌다 (사용자, 2026-11-29) */
        const crew = sec.bossCrew || [];
        if (crew.length && CC_PICKER) {
            r.insertAdjacentHTML('beforeend', `<button type="button" class="rc-boss-crew">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"
                     aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>
                <span>${esc(sec.bossCrewLabel || crew.join(' · ') + ' 사도 보기')}</span></button>`);
            /* 창에는 사도와 함께 **그 효과의 아티팩트**도 묶는다 (`arts`) — 대충돌은 아티팩트를 무작위로 얻어
               "무엇이 나오면 집을까" 가 같은 질문이다. `상태이상` 처럼 태그 묶음 이름을 적으면 아티팩트만 나온다 */
            const btn = r.querySelector('.rc-boss-crew');
            /* ⚠ 글 속 ((효과)) 는 이 창을 열지 않는다 — 말풍선(상태 마스터 설명)을 띄우는 자리다 (2026-11-30 사용자).
                 창으로 가는 길은 이 버튼 하나로 둔다 */
            btn.onclick = () => CC_PICKER(crew, null, btn, { arts: true });
        }
    }
    /* 주요 패턴 — **프론티어 패턴 카드와 같은 부품**(`.fp-grid` · `.fp-card`, frontier.css)을 쓴다 (2026-11-30 사용자).
       그래서 이 모듈은 frontier.css 도 싣는다 (`MODS.crash2`). 보스/이펙트 전환은 없다 (돌진은 이펙트가 따로 없다)
       ⚠ 영상은 **보일 때만** 받고 튼다 (`data-src` → IntersectionObserver). 접힌 분류·지난 시즌 탭에서 내려받지 않게 */
    if ((sec.bossPatterns || []).length) {
        const r = row('주요 패턴');
        const g = document.createElement('div');
        g.className = 'fp-grid';
        g.innerHTML = sec.bossPatterns.map(bossPatternCard).join('');
        r.appendChild(g);
        g.querySelectorAll('video[data-src]').forEach(v => VIDEO_IO.observe(v));
        /* 보기 방식 (그리드 / 1열) — 프론티어 패턴 섹션의 전환(`.fp-viewsw`)과 같은 부품·같은 저장 키(`fpView`).
           한쪽에서 바꾸면 다른 쪽도 그 방식으로 열린다. 머리글 줄 오른쪽 끝에 얹는다 (좁은 화면에선 frontier.css 가 숨긴다) */
        const VIEW_KEY = 'fpView';
        let view = 'list';
        try { if (localStorage.getItem(VIEW_KEY) === 'grid') view = 'grid'; } catch (e) {}
        const vs = document.createElement('div');
        vs.className = 'fp-viewsw';
        vs.setAttribute('role', 'group'); vs.setAttribute('aria-label', '보기 방식');
        vs.innerHTML = `<button type="button" class="fp-view-btn" data-view="grid">그리드</button>
            <button type="button" class="fp-view-btn" data-view="list">1열</button>`;
        const applyView = () => {
            vs.querySelectorAll('.fp-view-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
            g.classList.toggle('is-list', view === 'list');
        };
        vs.addEventListener('click', e => {
            const b = e.target.closest('.fp-view-btn'); if (!b || b.dataset.view === view) return;
            view = b.dataset.view;
            try { localStorage.setItem(VIEW_KEY, view); } catch (e) {}
            applyView();
        });
        r.querySelector('.rc-crash2-rowhead').appendChild(vs);
        applyView();
        /* 접기 — 프론티어 머리 줄의 「접기」(`.fp-allfold`)와 같은 부품 (2026-12-13 사용자).
           대충돌은 패턴이 적어 전부 「주요 패턴」 한 묶음이라, 프론티어의 「일반 패턴」 접기 자리가 없었다.
           펼친 채로 시작한다. 접힌 동안 영상은 화면에 안 들어오므로 IntersectionObserver 가 알아서 멈춘다 */
        const fold = document.createElement('button');
        fold.type = 'button'; fold.className = 'fp-fold fp-allfold';
        fold.setAttribute('aria-expanded', 'true'); fold.textContent = '접기';
        fold.addEventListener('click', () => {
            const open = fold.getAttribute('aria-expanded') !== 'true';
            fold.setAttribute('aria-expanded', String(open)); fold.textContent = open ? '접기' : '펼치기';
            g.hidden = !open; r.classList.toggle('is-folded', !open);
        });
        r.querySelector('.rc-crash2-rowhead').appendChild(fold);
        /* 크게 보기 — 프론티어의 라이트박스(`openLb`)를 그대로 쓴다. frontier.js 는 **누를 때** 받는다
           (대충돌만 보는 사람에게 30KB 를 미리 싣지 않으려고) */
        g.addEventListener('click', e => {
            /* 영상 두 개 전환 (`icon2` 가 있는 카드) — 프론티어의 보스/이펙트 전환(`.fp-swap`)과 같은 부품 */
            const sw = e.target.closest('.fp-swap button');
            if (sw) {
                if (sw.getAttribute('aria-pressed') === 'true') return;
                const st = sw.closest('.fp-stage'), v = st.querySelector('video');
                st.querySelectorAll('.fp-swap button').forEach(x => x.setAttribute('aria-pressed', String(x === sw)));
                v.src = v.dataset.src = sw.dataset.src; v.play().catch(() => {});
                const z = st.querySelector('.fp-zoom'); if (z) z.dataset.cap = sw.textContent;
                return;
            }
            const b = e.target.closest('.fp-zoom'); if (!b) return;
            const v = b.closest('.fp-stage').querySelector('video');
            const cap = esc(b.dataset.name) + (b.dataset.cap ? `<span>${esc(b.dataset.cap)}</span>` : '');
            import('./frontier.js?v=' + (window.APP_VERSION || '')).then(m => m.openLb(v.dataset.src, cap, b));
        });
    }
    if (sec.shards.length) {
        const r = row('이면의 파편', 'is-dim');
        const line = document.createElement('div');
        line.className = 'rc-shards';
        sec.shards.forEach(sh => line.appendChild(buildShard(sh)));
        r.appendChild(line);
    }

    return wrap;
}

/* 패턴 영상은 보일 때 받고 튼다. 안 보이면 멈춘다 */
const VIDEO_IO = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) {
        if (!v.src) {
            v.addEventListener('loadeddata', () => v.parentElement?.querySelector('.fp-load')?.remove(), { once: true });
            v.src = v.dataset.src;
        }
        v.play().catch(() => {});
    }
    else v.pause();
}), { rootMargin: '200px 0px' });

/* 크게 보기 단추 그림 — frontier.js 의 `ZOOM_SVG` 와 같은 것 (그 파일을 미리 싣지 않으려고 옮겨 적었다) */
const ZOOM_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2h4v4M6 14H2v-4M14 2 9.5 6.5M2 14l4.5-4.5M2 6V2h4M14 10v4h-4M2 2l4.5 4.5M14 14l-4.5-4.5"/></svg>';

/* 칩 아이콘 · 말풍선 — frontier.js 의 `ICON` · `TIP` 과 같은 값 (그 파일을 미리 싣지 않으려고 옮겨 적었다) */
const CHIP_ICON = {
    first: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.6V8l2.3 1.5"/></svg>',
    cycle: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13.2 6.2A5.4 5.4 0 0 0 3.4 5"/><path d="M3.2 2.6V5.2h2.6"/><path d="M2.8 9.8A5.4 5.4 0 0 0 12.6 11"/><path d="M12.8 13.4v-2.6h-2.6"/></svg>',
};
CHIP_ICON.cond = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 1.8 3.6 9h4l-.8 5.2L12.4 7h-4z"/></svg>';
CHIP_ICON.target = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="8" r="6.2"/><circle cx="8" cy="8" r="2.6"/><circle cx="8" cy="8" r=".6" fill="currentColor"/></svg>';
const CHIP_TIP = { first: '첫 사용', cycle: '주기', cond: '발동 조건', target: '범위' };
const chipHtml = (k, v) => `<span class="fp-chip" data-k="${k}" data-tooltip="${CHIP_TIP[k]}">${CHIP_ICON[k]}<b>${v}</b></span>`;

/* 왼쪽 위 종류 칩 — 프론티어 `KIND` 와 같은 값. `label` 칸에 키를 적는다 (비면 스킬) */
const PATTERN_KIND = {
    normal: { label: '평타', c: 'var(--text-body)' },
    skill:  { label: '스킬', c: 'var(--debuff)' },
    mark:   { label: '표식', c: 'var(--neutral)' },
    sp:     { label: 'SP',   c: 'var(--term-accent)' },
};
/* 카드의 글 칸 하나. 편집기가 갈고리(`PATTERN_ED`)를 주면 그쪽이 칸을 만든다 — 빈 칸도 자리를 낸다 */
const pfield = (p, col, tag, cls, html) => PATTERN_ED ? PATTERN_ED(p, col, tag, cls, html)
    : (html ? `<${tag}${cls ? ` class="${cls}"` : ''}>${html}</${tag}>` : '');
const val = (p, col) => String(p[col] || '').trim();

/* 패턴 카드 — 영상 · 이름 · 칩 · 설명 · 피해 · 부가 효과 · 대처 (2026-12-13, 대충돌 1.0 크르브르스부터).
   ⚠ 칸이 비면 그 줄은 안 낸다 — 냥만 타워처럼 이름 · 설명만 있는 옛 카드는 예전 모습 그대로다.
   열은 `Crash2_Boss_Skills` 의 `cond` · `target` · `dmg` · `eff`(` | ` 로 가름) · `counter` (CRASH2.md) */
function bossPatternCard(p) {
    const vurl = v => new URL('assets/video/crash2/' + v + '.webm', document.baseURI).href;
    const src = vurl((p.icon || '').trim());
    /* 둘째 영상(`icon2`) — 있으면 무대 오른쪽 아래에 전환 단추. 단추 글자는 `label` 의 `|` 뒤 `이름1/이름2` (없으면 `영상 1/영상 2`) */
    const [kindKey, swLabel] = (p.label || '').split('|').map(s => s.trim());
    const names = (swLabel || '영상 1/영상 2').split('/').map(s => s.trim());
    const alt = (p.icon2 || '').trim();
    const swap = alt ? `<div class="fp-swap">
            <button type="button" aria-pressed="true" data-src="${esc(src)}">${esc(names[0])}</button>
            <button type="button" aria-pressed="false" data-src="${esc(vurl(alt))}">${esc(names[1] || '')}</button></div>` : '';
    const k = PATTERN_KIND[kindKey || ''] || PATTERN_KIND.skill;
    /* 칩 — 첫 사용 · 주기(초, 게임 시간) · 발동 조건 · 범위. 프론티어 패턴 카드의 칩(`.fp-chip`)과 같은 꼴 */
    const chips = [];
    const first = val(p, 'first'), cycle = val(p, 'cycle');
    const chip = (key, html) => `<span class="fp-chip" data-k="${key}" data-tooltip="${CHIP_TIP[key]}">${CHIP_ICON[key]}${html}</span>`;
    const edChip = (key, show) => (val(p, key) || PATTERN_ED) ? chip(key, pfield(p, key, 'b', '', show)) : '';
    if (first || PATTERN_ED) chips.push(edChip('first', first === '0' ? '개전 즉시' : first ? `${esc(first)}초에 첫 사용` : ''));
    if (cycle || PATTERN_ED) chips.push(edChip('cycle', cycle ? `${esc(cycle)}초마다` : ''));
    chips.push(edChip('cond', bossMark(val(p, 'cond'))));
    chips.push(edChip('target', bossMark(val(p, 'target'))));
    const effs = val(p, 'eff').split('|').map(e => e.trim()).filter(Boolean)
        .map(e => `<span class="fp-eff">${bossMark(e)}</span>`).join('');
    const dmg = pfield(p, 'dmg', 'dd', '', bossMark(val(p, 'dmg')));
    const eff = pfield(p, 'eff', 'dd', 'fp-effs', effs);
    const counter = pfield(p, 'counter', 'span', '', bossMark(val(p, 'counter')));
    return `<article class="fp-card"${p._i != null ? ` data-prow="${p._i}"` : ''}>
        <div class="fp-stage">
            <span class="fp-kind" style="--c:${k.c}">${k.label}</span><span class="fp-load">불러오는 중</span>
            <video data-src="${esc(src)}" muted loop playsinline preload="none" aria-hidden="true"></video>
            <button type="button" class="fp-zoom" aria-label="크게 보기" data-tooltip="크게 보기" data-name="${esc(p.name)}"${
                alt ? ` data-cap="${esc(names[0])}"` : ''}>${ZOOM_SVG}</button>
            ${swap}
        </div>
        <div class="fp-body">
            ${pfield(p, 'name', 'h4', 'fp-name', esc(val(p, 'name')))}
            ${chips.filter(Boolean).length ? `<div class="fp-chips">${chips.join('')}</div>` : ''}
            ${pfield(p, 'desc', 'p', 'fp-desc', bossMark(val(p, 'desc')))}
            ${dmg || eff ? `<dl class="fp-rows">
                ${dmg ? `<div class="fp-row"><dt>피해</dt>${dmg}</div>` : ''}
                ${eff ? `<div class="fp-row"><dt>부가 효과</dt>${eff}</div>` : ''}
            </dl>` : ''}
            ${counter ? `<div class="fp-counter"><strong>대처</strong>${counter}</div>` : ''}
        </div>
    </article>`;
}

/* 기믹 카드 한 장. 꼬리 줄은 그 본문이 실제로 가리킨 상태 중 **설명이 있는 것**만 낸다. */
function bossSkillCard(s) {
    const seen = [];
    ((s.desc || '').match(/\[\[(.+?)\]\]/g) || []).forEach(m => {
        const n = m.slice(2, -2), st = STATES.get(n);
        if (st && st.desc && !seen.includes(n)) seen.push(n);
    });
    const gl = seen.map(n => `<i><b>${esc(n)}</b> — ${esc(STATES.get(n).desc)}</i>`).join('');
    return `<div class="rc-boss-skill">
        <span class="rc-boss-ico"><img src="${iconUrl(s.icon, 'dimension')}"
              alt="" onerror="this.parentNode.remove()"></span>
        <b>${esc(s.name)}</b>
        <p>${bossMark(s.desc || '')}</p>
        ${gl ? `<div class="rc-boss-gloss">${gl}</div>` : ''}
    </div>`;
}

/* 시즌 규칙 상자. 인게임은 메인 로비의 **블롭 버튼**을 누르면 팝업으로 보여준다 —
   여기서는 누를 데가 없으니 그 버튼 그림을 상자 머리로 쓰고 내용을 바로 편다. */
function buildRuleBox(rules) {
    const box = document.createElement('div');
    box.className = 'rc-rulebox';
    box.innerHTML = `
        <div class="rc-rule-head">
            <img src="${iconUrl('DimensionalClash_MainLobby_SeasonRule_BG', 'dimension')}"
                 alt="" onerror="this.remove()">
            <b>시즌 규칙</b>
        </div>
        <div class="rc-rule-list">${rules.map(r => `
            <div class="rc-rule">
                <img src="${iconUrl((r.kind || '').trim() === 'rule_neg'
                                    ? 'SeasonRuleIcon_Negative' : 'SeasonRuleIcon_Positive',
                                    'dimension')}" alt="" onerror="this.remove()">
                <span>${esc(r.text)}</span>
            </div>`).join('')}</div>`;
    return box;
}


/* 레벨 → 테두리 색. 인게임에서 뽑은 값이다. */
const SHARD_TIERS = [
    { max: 0, col: '#868C94' }, { max: 2, col: '#FFF5EE' },
    { max: 4, col: '#D1B48C' }, { max: 6, col: '#FF8E61' }, { max: 8, col: '#FF6245' },
];
const shardColor = lv => (SHARD_TIERS.find(t => lv <= t.max) || SHARD_TIERS[4]).col;
/* 레벨이 오를수록 글로우를 세게 — 인게임도 7–8 에서 확 밝아진다 */
const shardGlow = lv => (0.25 + lv * 0.09).toFixed(2);

const shardFill = (tpl, vals) => String(tpl).replace(/\{(\d+)\}/g, (_, i) => vals[+i] ?? '?');

function buildShard(s) {
    const el = document.createElement('div');
    el.className = 'rc-shard';
    const lv = Math.max(0, Math.min(8, parseInt(s.rec_level) || 0));
    /* ⚠ Lv.0 은 아직 안 얻은 상태지만 인게임이 **Lv.1 수치를 미리 보여준다** —
         그래서 0 과 1 이 같은 줄을 쓴다. */
    const vals = String(s['Lv.' + Math.max(lv, 1)] || '').split(',').map(v => v.trim());

    el.style.setProperty('--col', shardColor(lv));
    el.style.setProperty('--glow', shardGlow(lv));
    el.innerHTML = `
        <div class="rc-shard-card">
            <div class="rc-shard-glow"></div>
            <div class="rc-shard-art"></div>
            <div class="rc-shard-border"></div>
            <i class="rc-shard-deco d1"></i><i class="rc-shard-deco d2"></i>
            <i class="rc-shard-deco d3"></i><i class="rc-shard-deco d4"></i>
            <span class="rc-shard-lv">Lv.${lv}</span>
        </div>
        <div class="rc-shard-title">
            <img src="${iconUrl('Dimension_BuffSlot_TitleDeco_01', 'dimension')}"
                 alt="" onerror="this.remove()">
            <b>${esc(s.shard_name)}</b>
            <img class="t2" src="${iconUrl('Dimension_BuffSlot_TitleDeco_02', 'dimension')}"
                 alt="" onerror="this.remove()">
        </div>
        <div class="rc-shard-fx">${esc(shardFill(s.effect || '', vals))}${
            (s.sub || '').trim()
                ? `<span class="rc-shard-sub">${shardFill(s.sub, vals).split(' · ')
                      .map(t => `<i>${esc(t)}</i>`).join('')}</span>`
                : ''}</div>`;

    const art = el.querySelector('.rc-shard-art');
    // ⚠ 사용자 속성 속 url() 은 **그 var() 를 쓰는 스타일시트(css/) 기준**으로 풀린다 — 절대 주소로 넘긴다
    art.style.setProperty('--art', `url('${new URL(iconUrl(s.art, 'dimension'), document.baseURI).href}')`);
    if ((s.art_pos || '').trim()) art.style.setProperty('--art-pos', s.art_pos.trim());
    return el;
}
