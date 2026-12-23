// 새 소식 — 오른쪽 아래 메가폰 버튼 + 빨간 점 + 소식 패널 (2026-12-05)
// sitenav.js 가 스킬 가이드 · 사도 추천 · 아티팩트에서만 싣는다 (티어 메이커는 뺀다 — 끌기 조작을 가린다).
// 시안: tools/news/news-preview.html · 스타일: base.css 맨 끝 「새 소식」 · 데이터: data/News.csv
//
// - 소식은 **손으로 고른 것만** 적는다 (시즌 공략 · 신규 사도 · 티어 반영 · 운용 정보 · 보이는 새 기능).
//   커밋마다 적는 게 아니다 — 방문자가 "뭐가 새로 생겼나" 를 알 만한 것만
// - 빨간 점 — `tgNewsSeen`(마지막으로 패널을 연 때의 가장 최근 날짜 + 그날 본 제목들)에 없는 소식이 있으면 켠다.
//   날짜만 보면 같은 날 두 번째로 올린 소식에 점이 안 켜진다. 예전 값(날짜만)은 그날 것을 다 본 것으로 친다
// - TOP 버튼(`#top-btn`)을 묶음 안으로 옮겨 메가폰과 같이 따라다니게 한다. 켜고 끄는 건 각 페이지 스크립트 그대로다
(function () {
    const KIND = { apostle: '신규 사도', tier: '티어 반영', season: '시즌 공략', usage: '운용 정보', feature: '새 기능' };
    /* 종류마다 가장 최근 하나만 보인다 — 같은 종류가 줄줄이 쌓이지 않게 (패널은 많아야 종류 수만큼).
       표에는 지난 행을 그대로 둔다. 같은 날짜가 둘이면 표에서 위에 있는 줄 */
    const SEEN_KEY = 'tgNewsSeen';
    const ICO = 'assets/icons/common_icons/';
    const ver = typeof APP_VERSION !== 'undefined' ? APP_VERSION : '';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    /* ⚠ 링크·그림 주소는 사이트 안 상대 경로만 받는다 (`javascript:` · 바깥 주소 차단) */
    const safe = u => (u = String(u || '').trim()) && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(u) ? u : '';
    const seen = () => {
        let s = '';
        try { s = localStorage.getItem(SEEN_KEY) || ''; } catch (e) {}
        const [date, ...titles] = s.split('\n');
        return { date, titles };
    };
    const isNew = (n, s) => n.date > s.date || (n.date === s.date && s.titles.length > 0 && !s.titles.includes(n.title));

    let SHOW = [], stack, btn, panel, dim, list, fadeEdge = () => {};

    function ago(d) {
        const days = Math.round((Date.now() - new Date(d + 'T00:00:00')) / 864e5);
        return days <= 0 ? '오늘' : days === 1 ? '어제' : days < 7 ? days + '일 전' : d.slice(5).replace('-', '.');
    }

    function mount() {
        stack = document.createElement('div');
        stack.className = 'tg-fab-stack';
        /* TOP 자리 — TOP 이 숨어 있어도 칸은 남겨 메가폰이 움찔거리지 않게 */
        const slot = document.createElement('div');
        slot.className = 'tg-fab-slot';
        const top = document.getElementById('top-btn');
        if (top) slot.appendChild(top);
        stack.appendChild(slot);
        btn = document.createElement('button');
        btn.className = 'tg-news-btn';
        btn.type = 'button';
        btn.hidden = true;              // 소식을 받은 뒤에 보인다
        btn.setAttribute('aria-label', '새 소식');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'tg-news-panel');
        btn.dataset.tooltip = '새 소식';
        btn.innerHTML = '<img class="ico" src="' + ICO + 'Speaker.webp?v=' + ver + '" alt="">' +
            '<img class="tg-news-dot" src="' + ICO + 'RedDot1.webp?v=' + ver + '" alt="">';
        stack.appendChild(btn);
        /* 특설 페이지 진입 알약 — 스킬 레벨 최대치 확장(2026-12-21). 메가폰 위에 선다.
           ⚠ 철이 지나면 이 몇 줄과 base.css 의 .tg-fab-pill 만 걷어 내면 된다 */
        const pill = document.createElement('a');
        pill.className = 'tg-fab-pill';
        pill.href = 'skill-growth.html';
        pill.innerHTML = '<img src="' + ICO + 'Graduate_Skill_Icon.webp?v=' + ver + '" alt=""><span>스킬 강화 우선도</span>';
        stack.appendChild(pill);
        document.body.appendChild(stack);

        dim = document.createElement('div');
        dim.className = 'tg-news-dim';
        dim.hidden = true;
        panel = document.createElement('section');
        panel.className = 'tg-news-panel';
        panel.id = 'tg-news-panel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-labelledby', 'tg-news-h');
        panel.hidden = true;
        panel.innerHTML = '<div class="tg-news-head"><div class="tg-news-grab" aria-hidden="true"></div>' +
            '<img src="' + ICO + 'Speaker.webp?v=' + ver + '" alt="">' +
            '<h2 id="tg-news-h">새 소식</h2><button class="x" type="button" aria-label="닫기">✕</button></div>' +
            '<div class="tg-news-scroll"><ul class="tg-news-list"></ul></div>';
        list = panel.querySelector('.tg-news-list');
        /* 끝에 닿았거나 넘칠 게 없으면 그쪽 흐림을 끈다 (위 · 아래) */
        const wrap = list.parentNode;
        fadeEdge = () => {
            wrap.classList.toggle('is-at-top', list.scrollTop <= 2);
            wrap.classList.toggle('is-at-bottom', list.scrollTop + list.clientHeight >= list.scrollHeight - 2);
        };
        list.addEventListener('scroll', fadeEdge, { passive: true });
        addEventListener('resize', () => { if (!panel.hidden) fadeEdge(); }, { passive: true });
        document.body.append(dim, panel);

        btn.addEventListener('click', () => panel.hidden || closeTimer ? open() : close(true));
        panel.querySelector('.x').addEventListener('click', () => close(true));
        dim.addEventListener('click', () => close(false));
        /* 바로가기를 누르면 닫는다 — 같은 페이지 안 해시 이동(사도 추천 분류 등)이면 패널이 남아 가린다 */
        list.addEventListener('click', e => { if (e.target.closest('a')) close(false); });
        document.addEventListener('keydown', e => {
            if (panel.hidden) return;
            if (e.key === 'Escape') { e.stopImmediatePropagation(); close(true); }
            else if (e.key === 'Tab') {   // 패널 안에 포커스를 가둔다
                const f = panel.querySelectorAll('a, button');
                if (!f.length) return;
                const first = f[0], last = f[f.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            }
        }, true);
        document.addEventListener('click', e => {
            if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close(false);
        });
    }

    function render() {
        const s = seen();
        list.innerHTML = SHOW.map(n => {
            const href = safe(n.href), thumb = safe(n.thumb);
            const body =
                (thumb ? '<img class="tg-news-thumb' + (/^assets\/icons\//.test(thumb) ? ' is-icon' : '') + '" src="' + esc(thumb) + '?v=' + ver + '" alt="">' : '<span class="tg-news-thumb"></span>') +
                '<div><div class="tg-news-meta">' +
                    '<span class="tg-news-kind">' + esc(KIND[n.kind] || n.kind) + '</span>' +
                    '<span class="tg-news-date">' + esc(ago(n.date)) + '</span>' +
                    (isNew(n, s) ? '<span class="tg-news-new" aria-label="새 소식"></span>' : '') +
                '</div><p class="tg-news-title">' + esc(n.title) + '</p>' +
                (n.sub ? '<p class="tg-news-sub">' + esc(n.sub) + '</p>' : '') + '</div>' +
                (href ? '<span class="tg-news-go" aria-hidden="true">›</span>' : '<span></span>');
            /* 링크가 없는 소식(여럿을 한 번에 적은 티어 반영 등)은 누를 데가 없는 카드로 둔다 */
            return '<li class="tg-news-item" data-k="' + esc(n.kind) + '">' +
                (href ? '<a href="' + esc(href) + '">' + body + '</a>' : '<div class="tg-news-static">' + body + '</div>') + '</li>';
        }).join('');
        btn.classList.toggle('has-new', SHOW.some(n => isNew(n, s)));
    }

    function open() {
        finishClose();                    // 닫히는 중에 다시 누르면 그 자리에서 끊고 연다
        render();                         // NEW 표시는 연 그 순간 기준으로 그린다
        panel.hidden = false; dim.hidden = false; btn.setAttribute('aria-expanded', 'true');
        try { localStorage.setItem(SEEN_KEY, [SHOW[0].date, ...SHOW.filter(n => n.date === SHOW[0].date).map(n => n.title)].join('\n')); } catch (e) {}
        btn.classList.remove('has-new');  // 점은 열자마자 끈다 (목록 안 NEW 는 이번엔 남긴다)
        list.scrollTop = 0; fadeEdge();
        (panel.querySelector('.tg-news-list a') || panel.querySelector('.x')).focus({ preventScroll: true });
    }
    /* 닫힘 움직임 — `.is-closing` 을 달아 CSS 애니메이션이 끝나면 `hidden`. 움직임 줄이기(애니메이션 없음)면 바로 */
    let closeTimer = 0;
    function finishClose() {
        if (!closeTimer) return;
        clearTimeout(closeTimer); closeTimer = 0;
        panel.classList.remove('is-closing'); dim.classList.remove('is-closing');
        panel.hidden = true; dim.hidden = true;
    }
    function close(refocus) {
        if (panel.hidden || closeTimer) return;
        btn.setAttribute('aria-expanded', 'false');
        if (refocus) btn.focus({ preventScroll: true });
        panel.classList.add('is-closing'); dim.classList.add('is-closing');
        const cs = getComputedStyle(panel);
        const ms = cs.animationName === 'none' ? 0 : parseFloat(cs.animationDuration) * 1000;
        closeTimer = setTimeout(finishClose, ms);   // animationend 대신 시간으로 — 탭이 숨어 있으면 이벤트가 안 올 수 있다
        if (!ms) finishClose();
    }

    function load() {
        /* ⚠ 페이지 CSV 보다 늦게 — 첫 화면 그리기와 겨루지 않게 한가할 때 받는다.
           sitenav.js 의 fetch 감시는 이 파일을 "페이지가 첫 CSV 를 요청했다" 로 치지 않는다 */
        fetch('data/News.csv?v=' + ver).then(r => r.ok ? r.text() : '').then(text => {
            if (!text || !window.Papa) return;
            const rows = Papa.parse(text, { header: true, skipEmptyLines: true, transformHeader: h => h.trim() }).data
                .map(r => ({ date: (r.date || '').trim(), kind: (r.kind || '').trim(), title: (r.title || '').trim(),
                    sub: (r.sub || '').trim(), thumb: r.thumb, href: r.href }))
                .filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.title)
                .sort((a, b) => b.date.localeCompare(a.date));   // 안정 정렬 — 같은 날짜는 표 순서 그대로
            const had = new Set();
            SHOW = rows.filter(n => !had.has(n.kind) && had.add(n.kind));
            if (!SHOW.length) return;
            render();
            btn.hidden = false;
        }).catch(() => {});
    }

    const start = () => {
        mount();
        const idle = window.requestIdleCallback || (f => setTimeout(f, 800));
        const go = () => idle(load, { timeout: 2500 });
        if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
})();
