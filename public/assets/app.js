/* 부모님지원금 v2 — 화면 흐름
 *  기: 공감 + 사는 곳 고르기  →  승: 지역 지원금  →  전: 두 가지 더 고르고 돌봄 혜택  →  결: 지원금 안내 받기(동의)·공유
 * 데이터: data.js(지역별 지원금 R, 시군구 D), benefits.js(요양·돌봄 혜택 규칙)
 * 화면에 넣는 모든 값은 E()로 이스케이프한다.
 */
(function () {
  const CFG = window.LC_CONFIG, app = document.getElementById("app");
  const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const Y = () => new Date().getFullYear();
  const $ = id => document.getElementById(id);

  /* ───────── 지역 ───────── */
  const P = [], SIDO = Object.keys(D);
  for (const a of SIDO) { if (!D[a]) P.push({ a, b: "전체" }); else for (const b of D[a].split(" ")) P.push({ a, b }); }
  const OLD = { 제물포구: "중구·동구", 영종구: "중구", 서해구: "서구", 검단구: "서구" };
  const LONG = { 충청북도: "충북", 충청남도: "충남", 전라북도: "전북", 전라남도: "전남", 경상북도: "경북", 경상남도: "경남", 전북특별자치도: "전북", 강원특별자치도: "강원", 제주특별자치도: "제주", 세종특별자치시: "세종", 경기도: "경기", 강원도: "강원", 제주도: "제주", 세종시: "세종", 서귀포시: "제주", 서귀포: "제주", 제주시: "제주" };
  const nm = p => p.b === "전체" ? p.a : p.a + " " + p.b, ne = p => p.b === "전체" ? p.a : p.b;
  const CH = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
  const cho = s => [...s].map(c => { const n = c.charCodeAt(0) - 44032; return n >= 0 && n < 11172 ? CH[Math.floor(n / 588)] : c; }).join("");
  // 찾기: 줄인 이름, 도 전체 이름, 옛 구 이름, 초성까지 받아 준다
  const search = t => {
    let v = t.replace(/[\s,]/g, ""); for (const k in LONG) v = v.replace(k, LONG[k]); v = v.replace(/특별시|광역시/, "");
    if (!v) return [];
    const c = /^[ㄱ-ㅎ]+$/.test(v);
    const sc = p => {
      const b = ne(p), f = p.a + (p.b === "전체" ? "" : p.b), o = (OLD[p.b] || "").split("·").filter(Boolean);
      if (c) { const x = cho(b); return x.startsWith(v) ? 2 : cho(f).startsWith(v) ? 1 : 0; }
      if (b.startsWith(v)) return 3; if (v.startsWith(f) && v.length > f.length) return 3; if (f.includes(v)) return 2;
      return o.some(q => q.startsWith(v) && v.length > 1) ? 1 : 0;
    };
    return P.map((p, i) => [i, sc(p)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  };
  // 태어난 해: 1950, 50, 50년생, 76세 모두 받아 준다
  const readYear = t => {
    const d = t.replace(/\D/g, ""); if (!d) return 0; let y = 0;
    if (/(세|살)\s*$/.test(t)) y = Y() - +d; else if (d.length === 4) y = +d; else if (d.length === 2 || d.length === 6) y = 1900 + +d.slice(0, 2);
    return y >= Y() - 125 && y <= Y() - 40 ? y : 0;
  };

  /* ───────── 지원금 판단 ───────── */
  const nat = r => r.a === "전국", unk = r => /확인 중|미정/.test(r.amt);
  const judge = (r, by) => {
    if (!by) return { t: "all" };
    const s = r.age, cap = s.match(/(\d{4})년생까지/), m = s.match(/^(\d+)(?:~(\d+))?세(부터)?/);
    if (cap && by > +cap[1]) return { t: "no" };
    if (!m) return { t: cap || s === "나이 조건 없음" ? "now" : "ask" };
    const y = by + +m[1]; if (m[2] && Y() - by > +m[2]) return { t: "no" };
    if (y > Y()) return { t: "later", y };
    if (r.k === "장수축하금" && !m[3] && y < Y()) return { t: "past" };
    return { t: "now" };
  };
  const lim = r => { const c = r.cond || "", m = r.memo || ""; return /보훈/.test(c) ? "국가보훈대상자만" : /차상위/.test(c) ? "기초생활수급자·차상위만" : /기초연금 받는 분만|기초연금·기초생활수급/.test(c) ? "기초연금 받는 분" : /수급자\(생계·의료\)만/.test(m) ? "기초생활수급자만" : /중위소득/.test(m) ? "소득 기준에 맞는 가구" : ""; };
  const who = r => [r.age === "확인 필요" ? "나이는 안내 때 확인" : r.age, r.gen ? (r.gen === "세대 수 무관" ? "함께 사는 가정" : r.gen.replace(" 이상", "") + " 이상이 함께 살 때") : "", lim(r)].filter(Boolean).join(" · ");
  const pen = s => s.replace(/(?:[\d,.]+만(?: [\d,]+천?)?|[\d,]+천?)원|무료|\d+%/, m => `<span class="pen">${m}</span>`);

  /* ───────── 진입 정보·세션 (형식이 맞는 값만 받는다) ───────── */
  const pick = (v, re) => { v = String(v || "").slice(0, 80); return re.test(v) ? v : ""; };
  const store = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 환경은 메모리로만 */ } }
  };
  const keep = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 환경 */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* 저장이 막힌 환경 */ } }
  };
  const q0 = new URLSearchParams(location.search);
  let ENTRY = {
    uid: pick(q0.get(CFG.UID_PARAM), /^[\w\-.:]{1,64}$/), ts: pick(q0.get("ts"), /^\d{10,13}$/), sig: pick(q0.get("sig"), /^[a-f0-9]{64}$/i),
    kw: pick(q0.get("kw"), /^[\w\-]{1,24}$/), src: pick(q0.get("utm_source"), /^[\w\-.]{1,40}$/), med: pick(q0.get("utm_medium"), /^[\w\-.]{1,40}$/),
    cam: pick(q0.get("utm_campaign"), /^[\w\-.]{1,40}$/), ref: pick(q0.get("ref"), /^[\w\-]{1,24}$/)
  };
  if (ENTRY.uid || ENTRY.kw || ENTRY.src || ENTRY.ref) store.set("lc_entry", ENTRY); else ENTRY = store.get("lc_entry") || ENTRY;
  if (q0.has(CFG.UID_PARAM) || q0.has("ts") || q0.has("sig")) { // 회원 식별값은 주소창에 남기지 않는다
    [CFG.UID_PARAM, "ts", "sig"].forEach(k => q0.delete(k));
    history.replaceState(null, "", location.pathname + (q0.toString() ? "?" + q0 : "") + location.hash);
  }
  const sid = store.get("lc_sid") || (crypto.randomUUID ? crypto.randomUUID() : "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
  store.set("lc_sid", sid);
  const S = Object.assign({ reg: null, live: "", health: "", by: 0, yt: "", picks: [], seen: [], sent: [] }, store.get("lc_state") || {});
  const save = () => store.set("lc_state", S);

  /* ───────── 기록 전송: 쓰기 전용. 서버가 준 토큰이 있어야 쌓인다 ───────── */
  let token = "", rejected = false, helloP = null, queue = [], timer = 0;
  const post = (body, keep) => fetch(CFG.ENDPOINT, { method: "POST", body: JSON.stringify(body), redirect: "follow", credentials: "omit", referrerPolicy: "no-referrer", keepalive: !!keep }).then(r => r.json());
  const meta = () => ({ sid, cid: CFG.CONTENT_ID, kw: ENTRY.kw, src: ENTRY.src, med: ENTRY.med, cam: ENTRY.cam, ref: ENTRY.ref });
  const hello = () => helloP || (helloP = post(Object.assign({ t: "hello", uid: ENTRY.uid, ts: ENTRY.ts, sig: ENTRY.sig }, meta())).then(d => {
    if (!d || !d.ok) { helloP = null; return; }
    if (d.closed && !d.verified) rejected = true; // 서버가 회원 서명을 확인하지 못하면 비회원으로 본다
    token = d.token;
  }, () => { helloP = null; }));
  const flush = keep => {
    if (!queue.length) return;
    if (!CFG.ENDPOINT) { console.debug("[기록 미연결]", queue.splice(0)); return; }
    if (!token) { hello().then(() => { if (token) flush(keep); }); return; }
    post(Object.assign({ t: "batch", token, items: queue.splice(0, 40) }, meta()), keep).catch(() => {});
    if (queue.length) flush(keep);
  };
  const track = (e, v, s, d) => {
    const it = { e, v: String(v == null ? "" : v).slice(0, 120), s: String(s == null ? cur.s : s).slice(0, 24), at: Date.now() };
    if (d) it.d = d;
    queue.push(it); clearTimeout(timer); timer = setTimeout(flush, 1500);
  };

  /* ───────── 모든 행동 기록: 화면 전환, 머문 시간, 스크롤, 누름, 이탈 ───────── */
  const t0 = Date.now(); let cur = { s: "", t: t0, depth: 0 };
  const sec = t => Math.round((Date.now() - t) / 1000);
  const page = (s, v) => {
    if (cur.s === s) return;
    if (cur.s) track("leave", sec(cur.t) + "s/" + cur.depth + "%", cur.s);
    cur = { s, t: Date.now(), depth: 0 }; track("page", v, s);
  };
  addEventListener("scroll", () => { const d = Math.min(100, Math.round((scrollY + innerHeight) / Math.max(1, document.documentElement.scrollHeight) * 100)); if (d > cur.depth) cur.depth = d; }, { passive: true });
  const exit = () => { track("exit", "전체 " + sec(t0) + "s/화면 " + sec(cur.t) + "s/" + cur.depth + "%"); flush(true); };
  addEventListener("pagehide", exit);
  document.addEventListener("visibilitychange", () => { if (document.hidden) exit(); else track("page", "돌아옴"); });
  document.addEventListener("click", e => {
    const el = e.target.closest("button,a,summary,label"); if (!el) return;
    track("click", (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40));
    if (el.tagName === "A" && "join" in el.dataset) { track("signup", ""); flush(true); }
  }, true);

  /* ───────── 결과 계산 ───────── */
  const HEALTH = { independent: "independent", sometimes: "sometimes", daily: "daily", facility: "daily" };
  const care = () => LC_BENEFITS.evaluate({
    ageNum: S.by ? Y() - S.by : 70, who: "parent", concerns: [], grade: "unknown", pension: "unknown",
    living: S.health === "facility" ? "facility" : S.live === "together" ? "with_child" : "alone", status: HEALTH[S.health]
  });
  const RANK = { now: 0, all: 1, ask: 1, later: 2, past: 4 };
  const local = () => {
    const p = P[S.reg];
    return R.map((r, i) => ({ r, i, j: judge(r, S.by) }))
      .filter(o => (nat(o.r) || o.r.a === p.a && (o.r.b === p.b || o.r.b === "전체")) && o.j.t !== "no")
      .sort((x, y) => (RANK[x.j.t] - RANK[y.j.t]) || ((x.r.k === "효도수당" && S.live === "apart") - (y.r.k === "효도수당" && S.live === "apart")) || (nat(x.r) - nat(y.r)) || (unk(x.r) - unk(y.r)) || ((x.j.y || 0) - (y.j.y || 0)));
  };
  const items = () => local().map(o => ({ k: "r" + o.i, t: o.r.k + (o.r.nm && o.r.nm !== o.r.k ? " · " + o.r.nm : ""), a: unk(o.r) ? "금액 확인 중" : o.r.amt }))
    .concat(care().benefits.map(b => ({ k: "c:" + b.id, t: b.title, a: b.amount })));
  const record = full => { const c = full ? care() : null; return { region: nm(P[S.reg]), by: S.by || 0, live: full ? S.live : "", health: full ? S.health : "", stage: c ? c.stage.key : "", ids: c ? c.benefits.map(b => b.id).join(",") : "", n: c ? c.benefits.length : local().length }; };
  const add = (arr, k) => { if (arr.indexOf(k) < 0) { arr.push(k); save(); return true; } return false; };

  /* ───────── 화면 조각 ───────── */
  const top = (step, share, back) => `<header class="top">${back !== false && CFG.SHOW_BACK ? '<button class="back" type="button" data-back aria-label="뒤로"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' : "<span></span>"}
${step ? `<div class="steps" role="img" aria-label="2단계 중 ${step}단계">${[1, 2].map(i => `<i class="${i <= step ? "on" : ""}"></i>`).join("")}</div>` : "<span></span>"}
${share ? '<button class="sh" type="button" data-share>공유</button>' : "<span></span>"}</header>`;
  const TALK = '<div class="talk" aria-hidden="true"><p class="me">엄마, 요즘 필요한 거 없어?</p><p class="mom">없다. 너나 잘 챙겨라.</p></div>';
  const toast = t => { const o = $("toast"); if (o) o.remove(); const d = document.createElement("div"); d.id = "toast"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3500); };
  const share = () => {
    const url = (CFG.SHARE_URL || location.origin + location.pathname) + "?utm_source=share&utm_medium=referral&utm_campaign=parent_benefit&ref=" + sid.slice(0, 12);
    const text = "부모님 지원금, 신청 안 하면 0원이래요. 사는 지역만 고르면 받을 수 있는 지원이 나와요.";
    const sheet = navigator.share && /^https?:/.test(url); // 내 PC에서 파일로 열었을 때는 공유창을 쓰지 않는다(브라우저가 멈춤)
    track("share", sheet ? "공유창" : "링크복사");
    if (sheet) navigator.share({ title: "부모님지원금", text, url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text + "\n" + url).then(() => toast("링크를 복사했어요. 카카오톡에 붙여넣어 보세요."), () => toast("복사하지 못했어요. 화면을 캡처해서 보내 주세요."));
    else toast("복사하지 못했어요. 화면을 캡처해서 보내 주세요.");
  };
  const keepBtn = k => { const on = S.picks.indexOf(k) > -1; return `<button class="keep" type="button" data-keep="${k}" aria-pressed="${on}">${on ? "담았어요" : "관심 담기"}</button>`; };
  const dl = rows => `<dl>${rows.filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl>`;

  /* ───────── 화면 ─────────
   * 기: 공감 + 사는 곳 고르기(입력이 곧 시작)  승: 지역 지원금  전: 두 가지 더 고르고 돌봄 혜택  결: 지원금 안내 받기·공유
   * 밖으로 나가는 전화·링크 버튼은 두지 않는다. 각 화면의 큰 버튼은 다음 단계 하나뿐이다.
   */
  const HERO = `${TALK}<h1 tabindex="-1">부모님은 늘<br>괜찮다고 하시죠</h1>
<p class="lead">그래서 받을 수 있는 지원금도 그냥 지나가요. 나라와 지자체가 주는 돈은 직접 신청해야 나오거든요.</p>
<strong class="big">신청 안 하면 <span class="pen">0원</span></strong>`;
  const LEAD = {
    independent: "건강하실 때 미리 챙겨 두면 좋은 것들이에요.",
    sometimes: "돌봄이 필요해지기 시작한 지금이 챙길 게 가장 많은 때예요.",
    daily: "가족 혼자 감당하지 않아도 돼요. 나라가 나눠 지는 몫이 있어요.",
    facility: "매달 나가는 비용을 줄일 수 있는 지원부터 보세요."
  };
  const V = {
    // 기: 공감하고, 사는 곳을 고르는 것으로 바로 시작한다
    home() {
      document.body.className = "sun";
      app.innerHTML = top(0, false, false) + `<main class="intro">${HERO}
<div class="ask"><label for="q">부모님은 어디에 사세요?</label><p class="small">고르면 그 지역에서 주는 지원금을 바로 보여드려요.</p>
<input class="box" id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="예: 동작구, 구리시"><div id="hits" aria-live="polite"></div></div>
<ol class="flow"><li><span>사는 곳을 고르면</span>부모님 지역의 지원금을 보여드려요<small>효도수당, 장수축하금, 교통비처럼 지역마다 달라요.</small></li>
<li><span>두 가지를 더 고르면</span>건강 상태에 맞는 돌봄 지원금·혜택을 찾아드려요<small>요양보호사 방문, 치매 검진, 자녀 세금 혜택까지요.</small></li>
<li><span>원하시면</span>신청 방법을 정리해서 보내드려요<small>이름과 연락처는 묻지 않아요.</small></li></ol>
<p class="or">시·도에서 고르기</p><div class="grid">${SIDO.map((a, i) => `<button type="button" data-sido="${i}">${a}</button>`).join("")}</div></main>`;
      const q = $("q"), f = () => {
        const h = search(q.value).slice(0, 6);
        $("hits").innerHTML = h.length ? `<ul class="hits">${h.map(i => `<li><button type="button" data-reg="${i}">${E(nm(P[i]))}${OLD[P[i].b] ? `<small>옛 ${OLD[P[i].b]}</small>` : ""}</button></li>`).join("")}</ul>` : q.value.trim() ? '<p class="small" style="margin-top:10px">찾는 곳이 안 보이면 아래에서 골라 주세요.</p>' : "";
      };
      q.addEventListener("input", f);
      q.addEventListener("focus", () => track("focus", "지역 검색"), { once: true });
      q.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { const b = document.querySelector("#hits button"); if (b) b.click(); } });
      page("home", ENTRY.kw);
    },
    sub(i) {
      const a = SIDO[i], l = P.map((p, n) => [p, n]).filter(x => x[0].a === a).sort((x, y) => x[0].b.localeCompare(y[0].b, "ko"));
      app.innerHTML = top(0) + `<main class="q"><h1 tabindex="-1">${a} 어디에<br>사세요?</h1><div class="grid two" style="margin-top:22px">${l.map(x => `<button type="button" data-reg="${x[1]}">${x[0].b}</button>`).join("")}</div></main>`;
      page("region_sub", a);
    },
    find() {
      app.innerHTML = `<main class="find"><div class="dots" aria-hidden="true"><i></i><i></i><i></i></div><h2 style="margin:0" tabindex="-1">${E(ne(P[S.reg]))}에서 주는<br>지원금을 찾고 있어요</h2></main>`;
      page("finding", nm(P[S.reg]));
      setTimeout(() => { if (route() === "find") location.replace("#res"); }, 1100);
    },
    // 승: 지역 지원금
    res() {
      const p = P[S.reg];
      app.innerHTML = top(0, true) + `<main><div class="sum"><p class="small">${E(nm(p))}에 사시는 부모님께</p>
<h1 tabindex="-1">준비된 지원금이<span class="n" id="n"></span></h1><p class="lead">하나도 신청하지 않았다면, 지금까지는 0원이었던 거예요.</p>
<div class="yr"><label for="y">부모님은 몇 년생이세요?</label><p class="small">태어난 해를 넣으면 지금 받을 수 있는 지원금부터 골라 드려요.</p>
<input class="box" id="y" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="예: 1950"><p class="yh" id="yh" aria-live="polite"></p></div></div>
<div id="lists"></div>
<div class="tell"><p>지원금은 시작이에요.</p><p class="small" style="margin-top:6px">부모님 건강에 따라 받을 수 있는 돌봄 지원은 이보다 훨씬 커요. 요양보호사가 집으로 오는 비용은 나라가 85%를 내요.</p></div>
<div class="foot"><p class="tiny">각 지원금의 근거 자료 기준이에요. 실제로 받을 수 있는지와 금액은 나이, 거주 기간, 소득에 따라 달라져요. <button type="button" data-go="home">지역 바꾸기</button></p></div></main>
<div class="dock"><button class="cta" type="button" data-go="${S.live && S.health ? "care" : "s2"}">추가 돌봄 지원금·혜택 확인하기</button></div>`;
      const y = $("y"); y.value = S.yt || "";
      const paint = () => {
        S.yt = y.value; S.by = readYear(S.yt); save();
        const lo = local(), now = lo.filter(o => o.j.t === "now").length;
        $("yh").innerHTML = S.by ? `${S.by}년생, 올해 만 ${Y() - S.by}세예요.<br>지금 받을 수 있는 지원금이 <b>${now}가지</b>예요.` : S.yt.replace(/\D/g, "").length > 3 ? "1950처럼 태어난 해만 적어 주세요." : "";
        $("n").innerHTML = `<span class="pen">${lo.length}가지</span> 있어요`;
        $("lists").innerHTML = lo.map(o => {
          const r = o.r, k = "r" + o.i, u = unk(r);
          const chip = o.j.t === "now" ? '<span class="chip now">지금 받을 수 있어요</span>' : o.j.t === "later" ? `<span class="chip">${o.j.y}년부터</span>` : o.j.t === "past" ? '<span class="chip">정해진 나이가 지났어요</span>'
            : nat(r) ? '<span class="chip">전국 공통</span>' : `<span class="chip">${E(r.b === "전체" ? r.a : r.b)}</span>`;
          return `<article class="card${o.j.t === "past" ? " dim" : ""}"><div class="row">${chip}${keepBtn(k)}</div>
<p class="kind">${E(r.k)}${r.nm && r.nm !== r.k ? " · " + E(r.nm) : ""}</p><p class="amt${u ? " s" : ""}">${u ? "금액은 안내 때 확인해 드려요" : pen(E(r.amt))}</p><p class="who">${E(who(r))}</p>
${r.st === "x" ? '<p class="why">지금도 주는지 확인이 필요한 지원이에요.</p>' : ""}
<details data-see="${k}"><summary>자세히 보기</summary>${dl([["신청", E(r.ap || "주민센터")], ["주는 때", E(r.when === "1회" ? "한 번" : r.when || "")], ["조건", E((r.cond || "").replace(/^(\d+(년|개월) 이상)$/, "$1 거주"))], ["쓸 곳", E(r.use || "")], ["방식", E(r.how || "")], ["참고", E((r.memo || "").replace(/\.?\s*신청 기간이 짧음/, ""))],
            ["근거", E(r.src) + (r.d ? " · " + E(String(r.d).slice(0, 10).replace(/-/g, ".")) + " 기준" : "")]])}</details></article>`;
        }).join("");
        const rec = record(false), key = [rec.region, rec.by].join("|");
        if (S.sent.indexOf(key) < 0) { S.sent.push(key); save(); track("result", rec.n, "result", rec); }
      };
      let yt = 0;
      y.addEventListener("input", () => { paint(); clearTimeout(yt); yt = setTimeout(() => { if (S.by) track("birth_year", S.by); }, 1200); });
      y.addEventListener("keydown", e => { if (e.key === "Enter") y.blur(); });
      page("result", nm(p)); paint();
    },
    // 전: 두 가지를 고르는 것이 곧 다음 단계다 (시작 버튼 없음)
    s2() {
      V.ask(1, "live", "부모님과<br>함께 사세요?", "두 가지만 고르면 돌봄 지원금·혜택을 바로 보여드려요.", [["together", "함께 살아요"], ["apart", "따로 살아요"]], "q_live",
        ["요양보호사 방문처럼 나라가 비용을 나눠 내는 돌봄", "치매 검진과 치료비 지원", "부모님을 모시는 자녀가 받는 세금 혜택"]);
    },
    s3() {
      V.ask(2, "health", "부모님 건강은<br>요즘 어떠세요?", "건강 상태에 따라 받을 수 있는 돌봄 지원이 달라져요.", [["independent", "건강하세요", "혼자서 다 하세요"], ["sometimes", "가끔 도움이 필요해요", "병원 동행이나 집안일"], ["daily", "매일 도움이 필요해요", "식사, 씻기, 거동"], ["facility", "병원이나 요양시설에 계세요"]], "q_health");
    },
    ask(step, key, t, l, o, name, get) {
      app.innerHTML = top(step) + `<main class="q"><p class="chip brand">라이프캐치 돌봄</p><h1 tabindex="-1" style="margin-top:12px">${t}</h1><p class="lead" style="margin-bottom:0">${l}</p>
<div class="opts">${o.map(x => `<button type="button" data-ans="${key}:${x[0]}" aria-pressed="${S[key] === x[0]}">${x[1]}${x[2] ? `<small>${x[2]}</small>` : ""}</button>`).join("")}</div>
${get ? `<p class="or">고르면 이런 것을 알려드려요</p><ul class="facts" style="margin-top:0">${get.map(g => `<li>${g}</li>`).join("")}</ul>` : ""}</main>`;
      page(name, "");
    },
    care() {
      const c = care();
      app.innerHTML = top(0, true) + `<main><div class="sum"><p class="chip brand">라이프캐치 돌봄</p>
<h1 tabindex="-1" style="margin-top:12px">부모님 돌봄,<br>혼자 감당하지 마세요</h1><p class="lead">${LEAD[S.health]} 챙길 수 있는 돌봄 지원금·혜택이 <span class="pen">${c.benefits.length}가지</span> 있어요.</p></div>
<h2>${E(c.stage.name)}</h2><p class="small">${E(c.stage.desc)}</p>
${c.benefits.map(b => `<article class="card"><div class="row"><span class="chip">${E(b.tag)}</span>${keepBtn("c:" + b.id)}</div>
<p class="amt" style="margin-top:8px">${E(b.title)}</p><p class="who">${pen(E(b.amount))}</p><p class="why">${E(b.why)}</p>
<details data-see="c:${b.id}"><summary>자세히 보기</summary><ul class="pt">${b.detail.map(d => `<li>${E(d)}</li>`).join("")}</ul>${dl([["신청", E(b.how)]])}</details></article>`).join("")}
<h2>자녀인 내가 받는 혜택</h2><ul class="mine">${c.child.map(x => `<li>${E(x.title)}<small>${E(x.body)}</small></li>`).join("")}</ul>
<div class="tell"><p>형제자매도 알고 있을까요?</p><p class="small" style="margin-top:6px">같이 보면 챙기기 쉬워요.</p><button class="ghost" type="button" data-share>공유하기</button></div>
<div class="foot"><p class="tiny">2026년 12월 제도 기준이에요. 실제로 받을 수 있는지와 금액은 나이, 소득·재산, 등급 판정에 따라 달라져요. <button type="button" data-go="s2">고른 내용 바꾸기</button></p></div></main>
<div class="dock"><p class="tiny hint">어디에, 무엇을 들고 가야 하는지 정리해서 보내드려요.</p><button class="cta" type="button" id="go" data-go="goal"></button></div>`;
      dock();
      const rec = record(true), key = [rec.region, rec.by, rec.live, rec.health].join("|");
      if (S.sent.indexOf(key) < 0) { S.sent.push(key); save(); track("result", rec.n, "care", rec); }
      page("care", c.stage.key);
    },
    // 결: 지원금 안내 받기. 버튼을 누르면 아래에서 동의 창이 올라온다
    goal() {
      const all = items(), on = it => S.picks.indexOf(it.k) > -1 || S.seen.indexOf(it.k) > -1, mine = all.filter(on), list = mine.concat(all.filter(it => !on(it)));
      app.innerHTML = top(0, false) + `<main><p class="chip brand">라이프캐치 돌봄</p><h1 tabindex="-1" style="margin-top:12px">신청 방법,<br>정리해서 보내드릴게요</h1>
<p class="lead">${mine.length ? "관심 있게 보신 지원금을 먼저 골라 두었어요. 더 고르셔도 돼요." : "필요한 것만 남겨 주세요."}</p>
<div class="pick" id="its">${list.map(it => `<label><input type="checkbox" data-it="${E(it.t)}"${!mine.length || on(it) ? " checked" : ""}><span>${E(it.t)}<small>${E(it.a)}</small></span></label>`).join("")}</div></main>
<div class="dock"><p class="tiny hint" id="gh" aria-live="polite"></p><button class="cta" type="button" id="gs">지원금 안내 받기</button><button class="txt" type="button" data-share>공유하기</button></div>`;
      const gs = $("gs"), picked = () => [...app.querySelectorAll("[data-it]:checked")].map(c => c.dataset.it);
      const check = () => { const n = picked().length; gs.disabled = !n; $("gh").textContent = n ? "" : "안내받을 지원금을 하나 이상 골라 주세요."; };
      $("its").addEventListener("change", e => { track("select", (e.target.checked ? "선택 " : "해제 ") + e.target.dataset.it); check(); });
      gs.addEventListener("click", () => { if (!gs.disabled) consent(picked()); });
      check();
      page("goal", nm(P[S.reg]));
    },
    done() {
      document.body.className = "sun";
      app.innerHTML = top(0, false, false) + `<main class="done"><p class="chip brand">라이프캐치 돌봄</p><h1 tabindex="-1" style="margin-top:12px">신청됐어요</h1><p class="lead">${E(CFG.GUIDE_SLA)}</p>
${(S.last || []).length ? `<ol class="list">${S.last.map(t => `<li>${E(t)}</li>`).join("")}</ol>` : ""}
<div class="note"><p>오늘 부모님께 전화 한 통 어떠세요.</p><p class="small" style="margin-top:4px">이번에도 괜찮다고 하시겠지만, 이제는 찾아 둔 게 있으니까요.</p></div></main>
<div class="dock"><p class="tiny hint">형제자매에게도 알려 주세요. 같이 챙기면 쉬워져요.</p><button class="cta" type="button" data-share>형제자매에게 공유하기</button><button class="txt" type="button" data-go="care">돌봄 혜택 다시 보기</button></div>`;
      page("done", "");
    }
  };
  /* ───────── 동의 창 (아래에서 올라오는 창) ─────────
   * 회원: 동의하면 바로 신청된다.
   * 비회원: 동의를 먼저 남기고 카카오 가입으로 보낸다. 가입하고 회원 링크로 돌아오면 자동으로 신청된다.
   * 이 동의는 카카오 가입 때 받는 수신 동의와 따로 기록한다.
   */
  const leadBody = list => Object.assign({ t: "lead", mk: true, cv: CFG.CONSENT_VERSION, items: list.join(", ").slice(0, 600), d: record(true) }, meta());
  const sendLead = (body, keepalive) => CFG.ENDPOINT
    ? hello().then(() => { if (!token) throw new Error("token"); body.token = token; return post(body, keepalive); }).then(d => { if (!d || !d.ok) throw new Error("rejected"); })
    : Promise.resolve(console.debug("[기록 미연결] 신청", body));
  const closeSheet = why => { const o = $("sheet"); if (!o) return; o.remove(); document.body.style.overflow = ""; if (why) track("consent", why); };
  const consent = list => {
    const mem = isMember(), d = document.createElement("div");
    d.id = "sheet"; d.className = "sheet";
    d.innerHTML = `<div class="bg" data-close></div><section role="dialog" aria-modal="true" aria-labelledby="sht"><h2 id="sht" tabindex="-1">부모님 요양 혜택·지원 안내 받기</h2>
<p class="small">고르신 지원금 ${list.length}개의 신청 방법과 함께, 라이프캐치가 보내는 부모님 요양 혜택·지원 안내(광고성 정보)를 받는 데 동의해요.</p>
<table><tr><th>목적</th><td>고른 지원금의 신청 정보, 부모님 요양 혜택·지원과 라이프캐치 돌봄 서비스 안내</td></tr><tr><th>항목</th><td>회원 식별정보, 부모님 거주 지역, 함께 거주 여부, 건강 상태, 고른 지원금</td></tr><tr><th>방법</th><td>앱 알림, 문자, 카카오 알림톡</td></tr><tr><th>보유</th><td>동의를 거둘 때까지</td></tr></table>
<p class="tiny">전에 수신을 거부하셨어도 이 동의로 수신 동의로 바뀌어요. 동의하지 않아도 지원금 목록은 계속 볼 수 있어요. 앱 설정에서 언제든 다시 거부할 수 있어요. <button type="button" class="lk" data-privacy>개인정보 처리방침 보기</button></p>
${mem ? "" : '<p class="small join">안내는 라이프캐치 회원에게 보내드려요. 카카오로 10초면 가입돼요.</p>'}
<button class="cta" type="button" data-ok>${mem ? "동의하고 안내 받기" : "동의하고 카카오로 가입하기"}</button><button class="txt" type="button" data-close>다음에 할게요</button></section>`;
    document.body.append(d); document.body.style.overflow = "hidden";
    $("sht").focus({ preventScroll: true });
    track("consent", "동의창 열림");
    d.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet("동의창 닫음"); });
    d.addEventListener("click", e => {
      const t = e.target.closest("[data-close],[data-ok],[data-privacy]"); if (!t) return;
      if ("close" in t.dataset) return closeSheet("동의창 닫음");
      if ("privacy" in t.dataset) return void window.open(CFG.PRIVACY_URL, "_blank", "noopener,noreferrer");
      if (t.disabled) return;
      t.disabled = true; t.textContent = "보내는 중이에요";
      track("consent", mem ? "광고수신 동의" : "광고수신 동의(가입 전)");
      const body = leadBody(list);
      if (mem) {
        sendLead(body).then(() => { track("cta", list.length + "건"); S.last = list; save(); closeSheet(); go("done"); },
          () => { t.disabled = false; t.textContent = "동의하고 안내 받기"; toast("보내지 못했어요. 잠시 뒤 다시 눌러 주세요."); });
        return;
      }
      // 비회원: 동의를 남기고, 고른 내용을 맡겨 둔 뒤 가입으로 보낸다
      keep.set("lc_pending", { at: Date.now(), sid, list, S: { reg: S.reg, live: S.live, health: S.health, by: S.by, yt: S.yt, picks: S.picks, seen: S.seen } });
      track("signup", "안내 신청 " + list.length + "건");
      const leave = () => { flush(true); location.href = CFG.SIGNUP_URL + (CFG.SIGNUP_URL.indexOf("?") < 0 ? "?" : "&") + "from=parent_benefit&sid=" + encodeURIComponent(sid); };
      sendLead(body, true).then(leave, leave);
    });
  };
  // 가입을 마치고 회원 링크로 돌아왔을 때: 맡겨 둔 신청을 이어서 보낸다
  const resume = () => {
    const p = keep.get("lc_pending");
    if (!p || !ENTRY.uid) return;
    keep.del("lc_pending");
    if (Date.now() - p.at > 864e5 || !P[p.S.reg] || !Array.isArray(p.list) || !p.list.length) return;
    Object.assign(S, p.S); S.last = p.list.map(String).slice(0, 30); save();
    const body = leadBody(S.last); body.prev = String(p.sid || "").slice(0, 64);
    track("cta", S.last.length + "건(가입 후)");
    setTimeout(() => sendLead(body, true).catch(() => {}), 9000); // 서버가 너무 빠른 신청은 기계로 보기 때문에 잠깐 뒤에 보낸다
    history.replaceState(null, "", location.pathname + location.search + "#done");
  };

  const dock = () => { const b = $("go"), n = S.picks.length; if (b) b.textContent = n ? `담은 ${n}개 지원금 안내 받기` : "지원금 안내 받기"; };

  /* ───────── 길 찾기 ───────── */
  const route = () => location.hash.slice(1);
  const isMember = () => !!ENTRY.uid && !rejected; // 회원 링크로 들어온 사람. 비회원도 끝까지 볼 수 있고, 안내 신청 때만 가입한다
  let depth = 0;
  const go = h => { depth++; location.hash = h === "home" ? "" : h; };
  const NEED = { find: 0, res: 0, s2: 0, s3: 1, care: 2, goal: 2, done: 2 }; // 그 화면을 보려면 먼저 골라야 하는 것
  const UP = { res: "", s2: "res", s3: "s2", care: "res", goal: "care" };
  function show() {
    const h = route(); let m;
    document.body.className = ""; closeSheet();
    if ((m = h.match(/^s1-(\d+)$/)) && D[SIDO[m[1]]]) V.sub(+m[1]);
    else if (!(h in NEED)) V.home();
    else if (S.reg == null || !P[S.reg]) return location.replace("#");
    else if (NEED[h] >= 1 && !S.live) return location.replace("#s2");
    else if (NEED[h] >= 2 && !S.health) return location.replace("#s3");
    else V[h]();
    scrollTo(0, 0);
    const t = app.querySelector("h1,h2"); if (t && h) t.focus({ preventScroll: true });
  }
  addEventListener("hashchange", show);

  app.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if ("back" in d) { if (depth > 0) { depth--; history.back(); } else location.hash = UP[route().replace(/^s1-\d+$/, "")] || ""; }
    else if (d.go) go(d.go);
    else if ("share" in d) share();
    else if (d.sido) { const a = SIDO[d.sido]; if (D[a]) go("s1-" + d.sido); else choose(P.findIndex(p => p.a === a)); }
    else if (d.reg) choose(+d.reg);
    else if (d.ans) { const [k, v] = d.ans.split(":"); S[k] = v; save(); track("answer", v, "q_" + k); go(k === "live" ? "s3" : "care"); }
    else if (d.keep) {
      const i = S.picks.indexOf(d.keep); if (i < 0) S.picks.push(d.keep); else S.picks.splice(i, 1); save();
      b.setAttribute("aria-pressed", i < 0); b.textContent = i < 0 ? "담았어요" : "관심 담기"; dock();
      track("select", (i < 0 ? "담기 " : "빼기 ") + d.keep);
    }
  });
  app.addEventListener("toggle", e => { const k = e.target.dataset && e.target.dataset.see; if (k && e.target.open) { add(S.seen, k); track("select", "펼침 " + k); } }, true);
  function choose(i) { if (!P[i]) return; if (S.reg !== i) { S.picks = []; S.seen = []; } S.reg = i; save(); track("answer", nm(P[i]), "region"); go("find"); }

  if (CFG.ENDPOINT) hello();
  resume();
  show();
})();
