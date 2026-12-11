(() => {
  const root = document.getElementById("intro-game-section");
  if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const html = document.documentElement;
  const stage = $(".game-stage"), visual = $(".game-visual"), heroBox = $(".hero"), heroImg = heroBox.querySelector("img"),
        text = $(".game-text"), popup = $(".choice-popup"), list = $(".choice-list"), pq = $(".choice-q"),
        label = $(".day-label"), noise = $(".noise"), objs = $$(".obj"), fill = $(".gauge-bar i"), vig = $(".vignette");
  const GEO = {"fx": {"door": {"img": "images/fx-door.png", "box": [35.738, 43.901, 9.141, 46.41], "poly": [[0.0, 0.0], [0.0, 81.2], [99.2, 99.7], [99.2, 18.5]]}, "bed": {"img": "images/fx-bed.png", "box": [53.049, 45.411, 24.984, 29.383], "poly": [[0.0, 24.7], [0.0, 47.9], [59.7, 99.5], [99.7, 66.5], [99.7, 42.3], [41.5, 0.0], [30.2, 0.0]]}, "tv": {"img": "images/fx-tv.png", "box": [39.452, 13.893, 12.108, 25.907], "poly": [[99.4, 0.0], [83.8, 0.0], [0.0, 34.3], [0.0, 87.1], [9.0, 88.6], [7.8, 99.5], [24.6, 99.5], [94.0, 68.2], [89.2, 57.2], [99.4, 54.2]]}, "chest": {"img": "images/fx-chest.png", "box": [40.465, 31.271, 12.42, 21.867], "poly": [[99.5, 10.7], [69.6, 0.0], [0.0, 35.1], [0.0, 88.8], [30.0, 99.5], [99.5, 64.4]]}, "curtain": {"img": "images/fx-curtain.png", "box": [56.423, 22.942, 11.141, 24.927], "poly": [[0.0, 0.0], [0.0, 65.1], [99.5, 99.6], [99.5, 36.8]]}, "kitchen": {"img": "images/fx-kitchen.png", "box": [21.029, 33.176, 24.141, 37.824], "poly": [[99.7, 11.2], [75.9, 0.0], [28.0, 27.6], [18.4, 22.4], [17.4, 33.5], [0.0, 42.4], [0.0, 87.1], [23.3, 99.7], [99.7, 56.2]]}}, "fg": [{"img": "images/fg-door.png", "box": [36.25, 46.111, 8.117, 41.99], "base": 88.1}, {"img": "images/fg-table.png", "box": [46.312, 57.333, 9.074, 18.978], "base": 76.31}], "sleep": {"img": "images/sleep.png", "box": [54.125, 46.778, 22.832, 26.65]}, "work": {"img": "images/work.png", "box": [40.6, 28.3, 38.8, 51.9]}, "door_inner_base": 88.1};
  const PROMPT = "행동을 선택해 주세요.";

  /* ---------- 게임 중에는 스크롤 잠금 (끝나고 ▼ 를 누르면 해제) ---------- */
  html.classList.add("game-locked"); scrollTo(0, 0);

  /* ---------- 모래폭풍 노이즈 (#2b1d2f 바탕, #332132 질감) ---------- */
  const ctx = noise.getContext("2d"), img = ctx.createImageData(noise.width, noise.height);
  const base = [0x2b, 0x1d, 0x2f], tone = [0x33, 0x21, 0x32];
  let last = 0;
  (function loop(t) {
    if (t - last > 66) {
      last = t;
      for (let i = 0; i < img.data.length; i += 4) {
        const r = Math.random();
        for (let c = 0; c < 3; c++) img.data[i + c] = base[c] + (tone[c] - base[c]) * r * 1.8;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }
    requestAnimationFrame(loop);
  })(0);

  /* ---------- 이명: 정신상태가 나빠지면 울리고, 게임이 끝나는 순간 완전히 멈춘다 ---------- */
  let ac = null, gain = null, finished = false;
  function audio(level) {
    if (finished) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(); gain = ac.createGain();
        o.frequency.value = 5800; gain.gain.value = 0;
        o.connect(gain).connect(ac.destination); o.start();
      }
      gain.gain.cancelScheduledValues(ac.currentTime);
      gain.gain.setTargetAtTime(level, ac.currentTime, 0.15);
    } catch (e) {}
  }
  function stopAudio() {
    finished = true;
    try {
      if (gain && ac) { gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setValueAtTime(0, ac.currentTime); }
      if (ac) ac.close();
    } catch (e) {}
    ac = null; gain = null;
  }

  /* ---------- 그림 요소 ---------- */
  const boxCss = b => "left:" + b[0] + "%;top:" + b[1] + "%;width:" + b[2] + "%;height:" + b[3] + "%;";
  objs.forEach(btn => {                       /* 클릭 범위를 가구의 윤곽에 맞춘다 */
    const g = GEO.fx[btn.dataset.obj]; if (!g) return;
    btn.style.cssText = boxCss(g.box) + "clip-path:polygon(" + g.poly.map(p => p[0] + "% " + p[1] + "%").join(",") + ")";
  });
  Object.keys(GEO.fx).forEach(name => {       /* 가구에 올리면 선택 표시 이미지가 확대되어 나타난다 */
    const g = GEO.fx[name], d = document.createElement("div");
    d.className = "obj-fx"; d.style.cssText = boxCss(g.box) + "background-image:url(" + g.img + ")";
    visual.insertBefore(d, heroBox);
    const btn = objs.find(o => o.dataset.obj === name); btn.classList.add("has-fx");
    ["mouseenter", "focus"].forEach(e => btn.addEventListener(e, () => { if (!btn.classList.contains("done")) d.classList.add("on"); }));
    ["mouseleave", "blur"].forEach(e => btn.addEventListener(e, () => d.classList.remove("on")));
  });
  const curtainEl = document.createElement("div");   /* 커튼은 처음에 닫혀 있다 */
  curtainEl.className = "curtain-closed"; curtainEl.style.cssText = boxCss(GEO.fx.curtain.box) + "background-image:url(" + GEO.fx.curtain.img + ")";
  visual.insertBefore(curtainEl, heroBox);
  let curtainOpen = false;
  const setCurtain = o => { curtainOpen = o; curtainEl.classList.toggle("open", o); };
  const fgs = GEO.fg.map(g => {               /* 문·테이블: 주인공이 뒤로 지나가도록 앞에 겹쳐 그린다 */
    const d = document.createElement("div"); d.className = "obj-fg"; d.style.cssText = boxCss(g.box) + "background-image:url(" + g.img + ")";
    visual.appendChild(d); return { el: d, base: g.base };
  });
  const mkDiv = (cls, g) => { const d = document.createElement("div"); d.className = cls; d.style.cssText = boxCss(g.box) + "background-image:url(" + g.img + ")"; visual.appendChild(d); return d; };
  const heroWork = mkDiv("hero-work", GEO.work), sleepFx = mkDiv("sleep-fx", GEO.sleep);
  const cook = document.createElement("img"); cook.className = "hero-cook"; cook.src = "images/hero-cook.png"; cook.alt = ""; visual.appendChild(cook);

  const SPR = { black: "images/hero-black.png", char: "images/hero-char.png", sorry: "images/hero-sorry.png" };
  let outfit = "black", heroX = 50, heroY = 84;
  const POS = { curtain: [53, 52], tv: [50, 55], chest: [48, 58], kitchen: [32, 72], bed: [58, 76], door: [47, 85] };
  const START = [50, 84], OFFICE = { door: [43, 86], seat: [59.7, 66.9] };
  cook.style.left = POS.kitchen[0] + "%"; cook.style.top = POS.kitchen[1] + "%";

  function setHero(x, y) {
    heroX = x; heroY = y; heroBox.style.left = x + "%"; heroBox.style.top = y + "%";
    fgs.forEach(f => { f.el.style.zIndex = y < f.base ? 3 : 1; });   /* 문·테이블보다 안쪽이면 그 뒤로 숨는다 */
  }
  function moveHero(x, y, cb) {
    const x0 = heroX, y0 = heroY, t0 = performance.now(), ms = 380 + Math.hypot(x - x0, y - y0) * 20;   /* 거리에 비례해 걷는 시간 */
    (function step(t) {
      const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      setHero(x0 + (x - x0) * e, y0 + (y - y0) * e);
      if (k < 1) requestAnimationFrame(step); else if (cb) cb();
    })(t0);
  }

  /* ---------- 대사: 한 글자씩 나오고, 화면을 클릭하면 다음 대사로 넘어간다 ---------- */
  let typer = null, full = "", pending = null, waitCb = null;
  function say(msg, cb) {                     /* cb 가 있으면 대사가 끝난 뒤 클릭을 기다렸다가 cb 실행 */
    clearInterval(typer); typer = null; waitCb = null; pending = cb || null; full = msg;
    text.classList.remove("wait"); text.classList.add("show"); text.textContent = "";
    let i = 0;
    typer = setInterval(() => {
      text.textContent = full.slice(0, ++i);
      if (i >= full.length) { clearInterval(typer); typer = null; if (pending) { waitCb = pending; text.classList.add("wait"); } }
    }, 22);
  }
  function advance() {
    if (typer) {                              /* 글자가 나오는 중이면 한 번에 끝까지 보여 준다 */
      clearInterval(typer); typer = null; text.textContent = full;
      if (pending) { waitCb = pending; text.classList.add("wait"); }
      return;
    }
    if (waitCb) { const cb = waitCb; waitCb = null; pending = null; text.classList.remove("wait"); cb(); }
  }
  function beats(lines, done) { let i = 0; (function next() { if (i >= lines.length) return done && done(); say(lines[i++], next); })(); }
  stage.addEventListener("click", e => { if (!e.target.closest(".choice-popup,.start-button,.scroll-arrow")) advance(); });
  document.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && root.classList.contains("started") && !root.classList.contains("over") && (typer || waitCb)) { e.preventDefault(); advance(); } });

  /* ---------- 시나리오 (순서도 기반) : [선택지, 심정, 스트레스, 연출, 다음 장면, 추가 대사] ---------- */
  /* 심정이 배열이면 [평소, 정신상태 50% 이상일 때] */
  const MULT = { 1: 1, 2: 2.2 };   /* 날이 갈수록 같은 선택도 더 크게 쌓인다 */
  const ACT = {
    curtain: { hq: "커튼을 어떻게 할까?", c: [
      ["활짝 연다", ["햇살이 기분 좋게 들어온다. 오늘도 힘내 보자.", "커튼을 열려다 손이 멈췄다. 「햇빛이 너무 눈부셔……. 열지 말자.」"], 2],
      ["어두운 채로 둔다", "귀찮으니 그냥 두자. 어두운 쪽이 마음이 편하다.", 4]] },
    tv: { hq: "어떤 프로그램을 볼까?", c: [
      ["뉴스를 본다", "오늘도 세상엔 별별 일이 다 벌어지고 있구나.", 3],
      ["예능을 본다", ["ㅋㅋ 이 개그맨 진짜 웃기네. 나도 사람들을 저렇게 웃겨 보고 싶다.", "웃음이 나오지 않는다. 왜지? 하나도 웃기지 않아."], 2]] },
    kitchen: { hq: "무엇을 먹을까?", c: [
      ["요리를 한다", "간단하게 만들어 먹었다. 오, 맛있게 됐네. 다 먹었으니 설거지도 해야지.", 2, "cook"],
      ["음료만 마신다", "배는 별로 안 고프니까 물만 마시자. 아, 시원하다.", 4]] },
    chest: { hq: "나가기 전에 옷을 갈아입어야겠다. 어떤 옷을 입을까?", c: [
      ["예쁘게 차려입는다", ["예쁘게 입으니 기분이 좋다.", "귀찮다. 이런 걸 신경 써 봤자 어차피 아무도 안 봐. 아무거나 입을 수 있으면 괜찮겠지."], 3, "dress"],
      ["편한 옷을 입는다", ["편하다. 그냥 이걸로 나가자.", "그냥 이걸로 나가자."], 2, "casual"]] }
  };
  const EVENTS = [   /* 직장 이벤트 4개 중 하나가 무작위로 (같은 이벤트는 반복되지 않는다) */
    { t: "갑작스러운 인사이동으로 다른 부서로 옮기게 되었다.", hq: "어떻게 받아들일까?", c: [
      ["알겠다고 하고 그냥 이동한다", "새 부서에 녹아들 수 없을 것 같다. 소외감이 밀려온다.", 6],
      ["아무렇지 않은 척 웃으며 따라간다", "새 부서에 들어가긴 했지만, 괜찮은 척하느라 힘을 쏟아서 스트레스가 쌓인다.", 8]] },
    { t: "부하 직원의 실수를 발견했다.", hq: "어떻게 말할까?", c: [
      ["부하에게 직접 말한다", "부하는 내 말을 제대로 듣지 않고 말대꾸까지 한다. 가르치는 일에 자신이 없어지고, 부하와 대화하는 것도 무서워진다.", 6],
      ["상사에게 보고한다", "「왜 직접 고치게 하지 않았나?」 ……죄송합니다. 사과하고 나니 스트레스만 쌓인다.", 7, "sorry"]] },
    { t: "동료들이 내 뒷담화를 하는 걸 듣고 말았다.", hq: "어떻게 할까?", c: [
      ["못 들은 척하고 자리로 돌아가 일을 계속한다", "마음에 계속 걸려서 회사에 있는 게 불편하다.", 5],
      ["들었다고 말한다", "동료들은 뻔뻔하게 사과 한마디만 던지고는, 그냥 장난이었다며 억지웃음을 짓는다.", 7]] },
    { t: "상사가 복사기 수리를 부탁했다.", hq: "복사기를 어떻게 할까?", c: [
      Object.assign(["수리한다"], { rand: [   /* 결과는 50% 확률로 갈린다 */
        ["수리한다", "잘 고쳤지만 고맙다는 말 한마디 없이, 당연하다는 듯 하루가 지나갔다. 성취감도 없고, 나에 대한 기대도 감사도 느껴지지 않아서 의욕이 떨어진다.", 5],
        ["수리한다", "끝내 고치지 못했다. 자신감이 바닥났다. 나는 필요 없는 존재가 아닐까 싶어진다.", 8]] })] }
  ];
  const homeObjs = fin => Object.assign({ curtain: ACT.curtain, tv: ACT.tv, kitchen: ACT.kitchen, chest: ACT.chest }, fin);
  const S = {
    "1-m": { need: 2, final: "door", intro: "아침이 밝았다. 방 안의 물건을 눌러 행동을 선택해 주세요.", o: homeObjs({ door: { go: "1-w", gate: 1 } }) },
    "1-w": { work: 1, next: "1-n" },
    "1-n": { need: 2, final: "bed", intro: "집에 돌아왔다. " + PROMPT, o: homeObjs({ bed: { c: [["잠자리에 든다", "오늘 하루도 끝났다. 이제 자자.", 0, "sleep", "2-m"]] } }) },
    "2-m": { need: 2, final: "door", intro: "새로운 아침이다. " + PROMPT, o: homeObjs({ door: { go: "2-w", gate: 1 } }) },
    "2-w": { work: 1, next: "2-n" },
    "2-n": { need: 2, final: "bed", intro: "집에 돌아왔다. " + PROMPT, o: homeObjs({ bed: { c: [["잠자리에 든다", "잠이 잘 오지 않아…", 0, "sleep", "3-m"]] } }) },
    /* ---- 3일째: 원래 흐름 유지 (거부 / 플래시 / 흔들림 / 문자 / 선택 상실) ---- */
    "3-m": { intro: "방을 둘러본다.", o: {
      curtain: { c: [["커튼을 연다", "눈부셔……빛이 아파. 바깥 풍경을 보고 싶지 않아.", 12, "flash"], ["닫은 채로 둔다", "어두운 쪽이 그나마 숨을 쉴 수 있어.", 9]] },
      kitchen: { refuse: 1, add: 9, t: "몸이 납덩이처럼 무겁다. 주방까지 걸어갈 기력조차 나지 않아.", c: [["뭔가 먹는다"], ["음료를 마신다"]] },
      door:    { c: [["직장에 간다", "윽……숨이 안 쉬어져. 거기 가면 또 다들 비웃을 거야. 소리 지를 거야.", 16, "shake", "3-e", ["……결국 문고리에서 손을 떼고 말았다. 정신을 차려 보니 벌써 저녁이다."]],
                     ["조금 쉬었다가 간다", "……정신을 차려 보니 벌써 저녁이다.", 11, "", "3-e"]] } } },
    "3-e": { story: "스마트폰이 계속 울린다. 『무단결근인가요?』『다들 민폐라고 생각해요』",
      c: [["사과 답장을 쓰려 한다", "뭐라고 보내야 하지? 이상한 문장이라 생각하면 어쩌지. 이제 무리야……", 999, "garble", "4-m"],
          ["스마트폰 전원을 끈다", "보고 싶지 않아. 누구의 목소리도 듣고 싶지 않아.", 999, "", "4-m"]] },
    "4-m": { intro: "방을 둘러본다.", o: {
      curtain: { t: "바깥이 아침인지 밤인지도, 이제 모르겠어." },
      tv:      { t: "사람 목소리가 무섭다. 누군가 내 욕을 하는 것만 같아.", fx: "noise" },
      kitchen: { t: "배고프다는 감각조차 사라졌다." },
      door:    { t: "저 문 너머는 나를 상처 입히는 세상이야. 한 걸음도 나갈 수 없어.", fx: "dark" },
      bed:     { c: [["이불 속으로 파고든다", "……이제, 아무것도 선택할 수 없어. 여기만이 내가 상처받지 않을 수 있는 유일한 곳이야.", 0, "end"]] } } }
  };
  const TIME = { m: "아침: 집", w: "낮: 직장", n: "밤: 집", e: "저녁: 집" };
  const dayOf = k => k === "4-m" ? 3 : +k[0];

  let key, scene, usedDay = new Set(), curDay = 0, stress = 0, busy = false, acts = 0, usedEv = [];

  function pulse(cls, ms) { stage.classList.add(cls); setTimeout(() => stage.classList.remove(cls), ms); }
  function applyStress() {   /* stress 0~100 (%) */
    const t = Math.min(stress / 100, 1), a = [64, 74, 40], b = [74, 37, 71];
    visual.style.setProperty("--sat", 1 - 0.8 * t);
    vig.style.setProperty("--vig", Math.round(t * 45) + "%");
    fill.style.width = ((1 - t) * 100) + "%";   /* 가득 찬 초록에서 줄어들며 진한 보라로, 0이 되면 끝 */
    fill.style.background = "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",") + ")";
    audio(stress >= 50 ? 0.004 + (stress - 50) / 50 * 0.026 : 0);
  }
  function updateLabel() {
    const t = key.split("-")[1];
    label.textContent = dayOf(key) + "일째　" + (key === "4-m" ? "밤: 집" : TIME[t]) + (scene.need ? "　행동 " + Math.min(acts, scene.need) + "/" + scene.need : "");
  }
  function pickEvent() {
    let pool = EVENTS.filter((e, i) => !usedEv.includes(i)); if (!pool.length) pool = EVENTS;
    const ev = pool[Math.floor(Math.random() * pool.length)]; usedEv.push(EVENTS.indexOf(ev)); return ev;
  }

  function load(k) {
    key = k; scene = Object.assign({}, S[k]); acts = 0; popup.classList.remove("show");
    const day = dayOf(k); if (day !== curDay) { usedDay.clear(); curDay = day; }    /* 같은 날에는 같은 가구를 두 번 고를 수 없다 */
    const t = k.split("-")[1];
    if (t === "m") outfit = "black";                     /* 아침은 항상 black.png 로 시작 */
    heroImg.src = SPR[outfit]; heroBox.style.opacity = 1;
    heroWork.classList.remove("on"); sleepFx.classList.remove("on"); cook.classList.remove("on");
    visual.dataset.time = t === "w" ? "m" : t === "e" ? "n" : t;
    visual.classList.toggle("work", !!scene.work);
    objs.forEach(o => {
      o.classList.remove("done", "off", "glow");
      o.classList.toggle("hidden", !(scene.o && scene.o[o.dataset.obj]));
      if (usedDay.has(o.dataset.obj)) o.classList.add("done");
    });
    if (scene.need) objs.find(o => o.dataset.obj === scene.final).classList.add("off");   /* 마지막 행동(문/침대)은 2번 행동한 뒤에만 */
    updateLabel();
    if (scene.work) {                                    /* 직장: 문으로 들어와 자리에 앉는다 → 이벤트 1회 */
      const ev = pickEvent(); scene.say = ev.t; scene.hq = ev.hq; scene.c = ev.c;
      busy = true; setHero(OFFICE.door[0], OFFICE.door[1]); say("출근했다.");
      setTimeout(() => moveHero(OFFICE.seat[0], OFFICE.seat[1]), 250);
      setTimeout(() => { heroBox.style.opacity = 0; heroWork.classList.add("on"); }, 1350);
      setTimeout(() => { say(scene.say); showChoices(scene, null); busy = false; }, 1900);
      return;
    }
    setHero(START[0], START[1]); busy = false;
    if (scene.story) { say(scene.story); showChoices(scene, null); } else say(scene.intro);
  }
  function transit(next) {
    busy = true; popup.classList.remove("show");
    stage.classList.add("fade");
    setTimeout(() => { load(next); stage.classList.remove("fade"); }, 480);
  }

  objs.forEach(btn => btn.addEventListener("click", () => {
    if (busy || !scene.o || btn.classList.contains("off") || btn.classList.contains("done")) return;
    const name = btn.dataset.obj, def = scene.o[name];
    if (!def) return;
    busy = true; popup.classList.remove("show");
    moveHero(POS[name][0], POS[name][1], () => {
      if (def.go) {
        if (def.gate && stress > 70) return refuseOut();
        say("집을 나선다."); return setTimeout(() => transit(def.go), 800);
      }
      if (def.c) { busy = false; return showChoices(def, name); }
      usedDay.add(name); btn.classList.add("done"); fx(def.fx);     /* 4일째: 반응 없음 */
      say(def.t); busy = false; checkLast();
    });
  }));

  function finishAction(name) {        /* 한 번의 행동이 끝난 뒤: 사용한 가구 잠금 → 다음 행동 안내 */
    if (name) { usedDay.add(name); const b = objs.find(o => o.dataset.obj === name); if (b) b.classList.add("done"); }
    if (scene.need && name !== scene.final) acts++;
    updateLabel(); busy = false;
    if (scene.need && acts >= scene.need) {
      objs.forEach(o => { if (o.dataset.obj !== scene.final) o.classList.add("off"); });
      const f = objs.find(o => o.dataset.obj === scene.final); f.classList.remove("off"); f.classList.add("glow");
      say(scene.final === "door" ? "이제 출근할 시간이다. 문을 눌러 집을 나서자." : "하루가 끝났다. 침대를 눌러 잠자리에 들자.");
    } else say(PROMPT);
  }
  function checkLast() {   /* 4일째: 침대 외에는 모두 반응 없음 → 침대만 남는다 */
    if (key !== "4-m") return;
    if (["curtain", "tv", "kitchen", "door"].every(n => usedDay.has(n))) {
      objs.forEach(o => o.classList.toggle("off", o.dataset.obj !== "bed"));
      objs.find(o => o.dataset.obj === "bed").classList.add("glow");
    }
  }

  const CUR_OPEN = { hq: "커튼이 열려 있다. 어떻게 할까?", c: [
    ["열어 둔다", ["햇살이 따뜻하다. 이대로 두자.", "눈부시지만……이대로 두자."], 2],
    ["커튼을 닫는다", "역시 어두운 쪽이 마음이 편하다.", 4, "closeCurtain"]] };
  function showChoices(def, name) {
    if (name === "curtain" && curtainOpen && dayOf(key) < 3 && !def.refuse) def = CUR_OPEN;
    list.innerHTML = ""; pq.textContent = def.hq || "";
    def.c.forEach(ch => {
      const b = document.createElement("button");
      b.className = "choice-btn"; b.type = "button"; b.textContent = ch[0];
      b.onclick = () => choose(ch, def, name);
      list.appendChild(b);
    });
    popup.classList.add("show");
  }
  function choose(ch, def, name) {
    busy = true;
    if (ch.rand) ch = ch.rand[Math.random() < .5 ? 0 : 1];
    if (def.refuse) {                 /* 선택 거부: 버튼이 떨리며 회색으로 → 대사 */
      $$(".choice-btn").forEach(b => b.classList.add("refuse"));
      stress = Math.min(100, stress + (def.add || 0)); applyStress();
      setTimeout(() => { popup.classList.remove("show"); beats([def.t], () => finishAction(name)); }, 1100);
      return;
    }
    popup.classList.remove("show");
    if (ch[3] === "end") stopAudio();                      /* 게임이 끝나는 순간 이명을 멈춘다 */
    const add = Math.round((ch[2] || 0) * (MULT[dayOf(key)] || 1));
    let th = Array.isArray(ch[1]) ? ch[1][stress >= 50 ? 1 : 0] : ch[1];   /* 정신상태 50% 이상이면 부정적인 심정 */
    stress = Math.min(100, stress + add); applyStress();
    if (ch[3] === "garble") th = "죄송▒▒니다…ㅈ░ㅅ…　" + th;
    fx(ch[3]);
    if (name === "curtain" && !def.refuse) {   /* 커튼 열기/닫기 상태를 기억한다 */
      if (ch[0] === "활짝 연다") setCurtain(true);
      if (ch[3] === "closeCurtain") setCurtain(false);
      if (dayOf(key) >= 3) {                 /* 3일째: 열어 보려 해도 눈부셔서 다시 닫힌다 */
        if (ch[3] === "flash") { setCurtain(true); } else setCurtain(false);
      }
    }
    const lines = [th].concat(ch[5] || []), next = ch[4] || (scene.work && scene.next);
    beats(lines, () => {
      if (name === "curtain" && dayOf(key) >= 3) setCurtain(false);   /* 너무 눈부셔서 다시 닫는다 */
      if (ch[3] === "end") return ending();
      if (ch[3] === "cook") { cook.classList.remove("on"); heroBox.style.opacity = 1; }
      if (next) return transit(next);
      finishAction(name);
    });
  }

  function fx(f) {
    if (f === "sorry" || f === "garble") { heroImg.src = SPR.sorry; heroBox.style.opacity = 1; heroWork.classList.remove("on"); }   /* 사과: sorry.png */
    if (f === "dress") { outfit = "char"; heroImg.src = SPR.char; }       /* 갈아입으면 character.png */
    if (f === "casual") { outfit = "black"; heroImg.src = SPR.black; }    /* 갈아입지 않으면 black.png */
    if (f === "cook") { heroBox.style.opacity = 0; cook.classList.add("on"); }   /* 요리: cooking.png 를 부엌에 */
    if (f === "sleep") { heroBox.style.opacity = 0; sleepFx.classList.add("on"); }   /* 잠: sleepy.png 를 침대에 */
    if (f === "flash") pulse("flash", 1400);
    else if (f === "shake" || f === "garble") pulse("shake", 900);
    else if (f === "dark") pulse("dark", 1800);
    else if (f === "noise") { noise.style.transition = "opacity .4s"; noise.style.opacity = .55;
      setTimeout(() => { noise.style.opacity = 0; }, 1800); }
  }

  /* 정신상태가 70%를 넘어 문을 못 여는 경우 */
  function refuseOut() {
    busy = true; popup.classList.remove("show"); stopAudio();
    beats(["무섭다. 나가면 그 눈들이 날 쳐다볼 텐데. 나가고 싶지 않아.",
           "회사에서 문자가 온다. 「너 때문에 오늘 예정이 다 무너지고 망했다. 책임져.」",
           "침대에 들어가서 안 나오게 된다."], () => { stress = 100; applyStress(); ending(); });
  }

  /* 종료: 노이즈가 짙어지며 끝난다 */
  function ending() {
    busy = true; popup.classList.remove("show"); stopAudio();
    noise.style.transition = "opacity 4s ease"; noise.style.opacity = 1;
    setTimeout(() => root.classList.add("over"), 3000);
  }
  $(".scroll-arrow").addEventListener("click", () => {
    html.classList.remove("game-locked");          /* 게임이 끝나면 스크롤 해제 */
    const next = root.nextElementSibling;
    if (next) next.scrollIntoView({ behavior: "smooth" });
  });

  /* 게임 건너뛰기: 이명을 끄고 스크롤을 풀어 다음 화면으로 */
  $(".skip-btn").addEventListener("click", () => {
    stopAudio(); html.classList.remove("game-locked");
    const next = root.nextElementSibling; if (next) next.scrollIntoView({ behavior: "smooth" });
  });

  /* START: 노이즈가 걷히며 게임 화면이 서서히 나타난다 */
  $(".start-button").addEventListener("click", () => {
    stress = 0; applyStress(); setCurtain(false);
    root.classList.add("started");
    setTimeout(() => root.classList.add("ready"), 3000);   /* 이후 장면 전환은 빠르게 */
    load("1-m");
  });
})();


/* ===== 게임 이후의 화면들 (종이 / 나무 / 하트 / 책·병원 / 대화 / 마지막) ===== */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);

  /* 노이즈 캔버스: 화면에 보일 때만 움직인다 */
  $$(".bg-noise").forEach(cv => {
    cv.width = 160; cv.height = 90;
    const c = cv.getContext("2d"), im = c.createImageData(160, 90), dark = cv.parentElement.classList.contains("dark");
    const a = dark ? [40, 24, 38] : [54, 33, 52], b = dark ? [62, 40, 60] : [96, 64, 96];
    let on = false, last = 0;
    new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(cv);
    (function loop(t) {
      if (on && t - last > 80) {
        last = t;
        for (let i = 0; i < im.data.length; i += 4) {
          const r = Math.random();
          for (let k = 0; k < 3; k++) im.data[i + k] = a[k] + (b[k] - a[k]) * r;
          im.data[i + 3] = 255;
        }
        c.putImageData(im, 0, 0);
      }
      requestAnimationFrame(loop);
    })(0);
  });

  /* 스크롤하면 나타나는 요소 */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add("in"); }), { threshold: .25 });
  $$(".reveal").forEach(el => io.observe(el));

  /* 구겨진 종이가 스크롤에 맞춰 펼쳐져 message.png 가 된다 */
  const uf = $("#unfold"), ball = $(".uf-ball"), note = $(".uf-note");
  const onUnfold = () => {
    const r = uf.getBoundingClientRect(), p = clamp(-r.top / (uf.offsetHeight - innerHeight));
    const a = ease(clamp(p / .55)), n = ease(clamp((p - .3) / .4));
    ball.style.transform = "scale(" + (1 + a * 1.1) + ") rotate(" + (a * 160) + "deg)";
    ball.style.opacity = 1 - ease(clamp((p - .22) / .3));
    note.style.opacity = n;
    note.style.transform = "scale(" + (.3 + .7 * n) + "," + (.22 + .78 * n) + ") rotate(" + ((1 - n) * -14) + "deg)";
    note.style.filter = "blur(" + ((1 - n) * 6) + "px) drop-shadow(0 18px 36px rgba(0,0,0,.5))";
  };

  /* 나무: 그림에 마우스를 올리면 그림이 옅어지고 글이 나타난다 (터치는 탭) */
  $$(".ts").forEach(s => {
    const fig = $(".ts-fig", s);
    fig.addEventListener("mouseenter", () => s.classList.add("reading"));
    fig.addEventListener("mouseleave", () => s.classList.remove("reading"));
    fig.addEventListener("focus", () => s.classList.add("reading"));
    fig.addEventListener("blur", () => s.classList.remove("reading"));
    fig.addEventListener("click", () => { if (matchMedia("(hover:none)").matches) s.classList.toggle("reading"); });
  });

  /* 하트: 8단계 (0: 하트 / 1: 조각이 나뉨 / 2~7: 이유 6가지) */
  const hn = $(".heart-noise"), hf = $("#heart-flow"), heart = $(".heart", hf), htexts = $$(".h-text", hf);
  const n1 = $("#sec-1 .bg-noise");
  const onNoise1 = () => {   /* 첫 노이즈: 스크롤하면 걷힌다 */
    const r = $("#sec-1").getBoundingClientRect();
    n1.style.opacity = 1 - ease(clamp((innerHeight - r.top) / innerHeight));
  };
  const onHeart = () => {
    const r = hf.getBoundingClientRect(), total = hf.offsetHeight - innerHeight;
    hn.style.opacity = 1 - ease(clamp((-r.top) / (innerHeight * .9)));
    const s = Math.floor(clamp(-r.top / total, 0, .999) * 8);
    if (hf.dataset.step == s) return;
    hf.dataset.step = s; hf.classList.toggle("lit", s >= 2);
    if (s >= 2) heart.dataset.pull = s - 1; else heart.removeAttribute("data-pull");
    htexts.forEach(t => t.classList.toggle("on", +t.dataset.for === s));
  };

  /* ===== 책 / 병원 ===== */
  const SEC = (ko, text) => ({ h: ko, p: text });
  const DIS = [
    { ko: "우울증", title: "우울증", en: "Depression", book: "book1",
      s: [["1. 우울증이란?", ["단순한 기분 탓이나 의지 부족이 아니라, 뇌의 에너지가 고갈되어 마음과 몸이 모두 지쳐버린 질환입니다. 방치하면 일상생활 자체가 불가능해질 수 있습니다."]],
          ["2. 왜 방 안에 머물게 될까요?", ["성실하고 완벽주의적인 성향에 큰 환경 변화나 스트레스가 겹치면 뇌의 신경전달물질 균형이 무너집니다. 아침에 눈을 뜨는 것조차 절망적으로 느껴지고, 씻기·식사·대화 같은 기본적인 행동마저 버거워져 자연스럽게 외부와의 접촉을 피하게 됩니다."]],
          ["3. 주요 신호와 특징", ["마음: 끝없는 무기력감, 이유 없는 자책감, 집중력 저하", "신체·행동: 불면 또는 과면, 식욕 변화, 표정이 어두워지고 연락과 외출이 급격히 줄어듦"]]],
      c: ["최근 계속 의욕이 나지 않아 기분이 침체돼 있다", "푹 잤는데도 피로가 풀리지 않아", "아침이 우울해져서 일을 자주 쉬게 되고/지각도 잦아졌다", "집중이 안 되고 생각이 정리되지 않아", "식욕 부진과 과식으로 체중 변동이 크게 있었다", "최근에 사람과의 소통을 피하고 싶어졌다", "표정을 짓는 것이 귀찮아져서 웃음이 줄어들었다", "불면증 때문에 밤에 잠이 잘 안 와"],
      t: [["충분한 휴식과 환경 분리", "지친 뇌와 몸을 쉬게 하기 위해 무리한 일상을 멈추고 스트레스 요인에서 거리를 둡니다."],
          ["약물 치료", "항우울제(SSRI, SNRI 등)와 필요시 항불안제·수면제를 통해 뇌의 신경전달물질 균형을 바로잡고 기분과 수면을 안정시킵니다."],
          ["정신 치료", "스스로를 탓하고 극단적으로 부정하는 사고 습관을 객관적으로 돌아보며 마음을 회복합니다."],
          ["생활 리듬 회복", "무리하지 않는 선에서 수면과 식사 리듬을 조금씩 되찾으며 재발을 예방합니다."]] },
    { ko: "조현병", title: "조현병", en: "Schizophrenia", book: "book2",
      s: [["1. 조현병은 어떤 병인가요?", ["100명 중 1명꼴로 발병하며, 현실과 비현실을 구분하는 뇌의 정보 처리 기능에 이상이 생기는 질환입니다. 단순한 성격 이상이나 빙의가 아니며, 조기에 약물과 치료를 받으면 충분히 일상을 회복할 수 있는 뇌 질환입니다."]],
          ["2. 대표적인 주요 증상 2가지", ["양성 증상: 실제로는 없는 소리가 들리거나(환청), 누군가 나를 감시한다는 확신(피해망상) 등 없던 증상이 나타남.", "음성 증상: 감정 표현이 줄어들고, 의욕이 사라지며, 대화를 피하고 방 안에만 머무르는 등 정상 기능이 저하됨."]],
          ["3. 왜 걸릴까요?", ["뇌의 신경전달물질(도파민 등) 불균형과 유전적 취약성에 극심한 스트레스나 환경 변화가 겹치면서 발병합니다."]]],
      c: ["아무도 없는데 누군가 비난하는 목소리나 소문이 들린다", "내 생각을 남들이 읽고 있는 것 같아 불안하다", "남에게 생각이 조종당하고 있다", "늘 감시당하고 있는 느낌이 든다", "세상이 무너질 것 같은 강한 불안이 있다", "내 몸이 녹아내리거나 망가질 것 같은 느낌이 든다", "우울감이 있다", "웃음이 줄어들었다는 말을 들었다"],
      t: [["적절한 휴양", "발병의 계기가 된 스트레스 환경에서 벗어나 충분한 휴식을 취하며 긴장을 낮춥니다."],
          ["약물 치료", "항정신병약물(리스페리돈, 올란자핀 등)을 꾸준히 복용해 환청·망상 등 양성 증상을 가라앉히고 재발을 방지합니다."],
          ["정신 치료", "심리 교육과 상담을 통해 자신의 상태를 이해하고, 부정적인 생각의 고리에서 벗어나도록 돕습니다."],
          ["생활 리듬 회복", "증상이 안정된 뒤에는 무리하지 않는 범위에서 생활 습관과 대인 소통을 단계적으로 연습합니다."]] },
    { ko: "양극성 장애", title: "양극성 장애", en: "Bipolar disorder", book: "book3",
      s: [["1. 양극성 장애란?", ["기분이 과도하게 들뜨는 '조증'과 깊게 가라앉는 '우울증'이 반복되는 뇌의 질환입니다. 단순한 기분 변화가 아니라 에너지와 감정의 파도가 커져 일상과 인간관계에 큰 영향을 줍니다."]],
          ["2. 왜 방 안에 머물게 될까요?", ["들뜬 시기에는 잠을 줄이거나 충동적인 행동·무리를 했다가, 반대로 우울기가 찾아오면 의욕이 급격히 떨어지고 자기비난과 절망감에 빠집니다. 감정의 낙폭과 피로가 쌓이면서 외부 활동을 멈추고 방 안에 틀어박히기 쉽습니다."]],
          ["3. 주요 신호와 특징", ["마음·사고: 지나친 들뜸·과신·짜증 또는 깊은 우울감·무기력·절망감, 집중력 저하", "신체·행동: 수면 부족이나 과다, 충동적 선택, 활동량 급변 및 대인 단절"]]],
      c: ["자신이 대단한 사람이 된 것처럼 느껴질 때가 있다", "강한 해방감이나 고양감을 하루 종일, 4일 이상 이어서 느낀다", "잠이 부족한데도 기운이 넘친다", "사람들과 어울리고 싶어 견딜 수 없는 기분이 든다", "충동구매나 도박 등으로 자주 후회한다", "기분이 커지면서 짜증이 나는 날이 있다", "최근 집중력이 자꾸 끊긴다"],
      t: [["스트레스 차단과 휴식", "감정의 파도를 키우는 과로와 스트레스 원에서 떨어져 몸과 마음을 안정시킵니다."],
          ["약물 치료", "기분 안정제(탄산리튬, 라모트리긴 등)나 비정형 항정신병약물(아리피프라졸 등)을 통해 조증과 우울증의 극단적인 기분 기복을 조절합니다."],
          ["정신 치료", "감정 변화에 따라 흔들리는 부정적 사고 패턴을 교정하고 재발 신호를 스스로 파악합니다."],
          ["규칙적인 생활 관리", "수면 부족이 조증을 유발할 수 있으므로 일정한 취침·기상 리듬을 지키는 것이 핵심입니다."]] },
    { ko: "적응장애", title: "적응장애", en: "Adjustive disorder", book: "book4",
      s: [["1. 적응장애란?", ["진학·취업·이직·대인관계 변화 등 일상 속 스트레스에 마음이 감당하지 못해 정서적·신체적 어려움이 생기는 질환입니다. 결코 '의지 부족'이나 '나약함'이 아닙니다."]],
          ["2. 왜 방 안에 머물게 될까요?", ["성실하고 스스로에게 엄격한 성향에 업무·학업·인간관계의 부담이 겹치면 불안과 긴장이 한계를 넘게 됩니다. 스트레스 상황을 마주하는 것만으로도 마음이 무너져 버텨 내지 못하고 회피하게 됩니다."]],
          ["3. 주요 신호와 특징", ["마음·사고: 지속적인 불안과 긴장, 우울감, 초조함, 감정 조절의 어려움", "신체·행동: 불면·과면, 식욕 변화, 두통·복통·몸살 같은 신체 증상, 지각·결근 및 외출 회피"]]],
      c: ["기분이 계속 가라앉거나 희망이 없는 것처럼 느껴진다", "여러 가지 일에 신경이 예민해지고 강한 불안과 걱정을 느낀다", "지나친 긴장감이나 초조함이 생긴다", "갑자기 눈물이 멈추지 않는 등 감정 조절이 어렵다", "잠을 잘 못 자거나 반대로 너무 많이 잔다", "식욕이 떨어지거나 두통·복통·몸살 같은 신체 증상이 나타난다", "몸이 무거워지고 평소 하던 일상이나 출근·등교가 힘들어진다"],
      t: [["스트레스 요인에서 거리 두기", "가능한 범위에서 스트레스의 원인과 거리를 두고, 마음이 회복될 시간을 충분히 확보합니다."],
          ["약물 치료", "불안과 불면이 심할 때에 한해 항불안제나 수면제 등을 단기간 보조적으로 사용해 증상을 가라앉힙니다."],
          ["상담·인지행동치료", "스트레스를 받아들이는 방식을 점검하고, 상황에 대처하는 힘을 기르는 상담을 이어 갑니다."],
          ["생활 리듬 회복", "수면·식사·가벼운 활동의 규칙을 조금씩 되찾으며 사회생활로 천천히 돌아갈 준비를 합니다."]] },
    { ko: "공황장애", title: "공황장애", en: "Panic disorder", book: "book5",
      s: [["1. 공황장애란?", ["특별한 위험이 없는데도 갑자기 강한 불안과 공포가 치밀어 오르는 발작이 반복되는 질환입니다. 발작이 또 일어날까 봐 두려워하는 마음이 일상 전체를 짓누를 수 있습니다."]],
          ["2. 왜 방 안에 머물게 될까요?", ["신경전달물질 변화나 스트레스·기질적 요인이 겹치면 예고 없이 숨이 막히거나 심장이 크게 뛰는 발작이 찾아옵니다. \"다시 그런 일이 생기면 어쩌지\"라는 불안과 쉽게 빠져나오기 힘든 곳에 대한 두려움 때문에 외출을 피하게 됩니다."]],
          ["3. 주요 신호와 특징", ["마음·사고: 갑작스러운 공포, \"이러다 큰일이 날 것 같다\"는 불안, 발작 재발에 대한 걱정", "신체·행동: 호흡곤란·두근거림·어지럼증·식은땀·떨림, 대중교통이나 인파·외출 회피"]]],
      c: ["어지럼증이나 휘청거림이 자주 있다", "몸에서 의식이 멀어지는 듯한 느낌이 든다", "식은땀이나 몸의 떨림이 심하다", "숨이 막히거나 가슴이 두근거린다", "배나 가슴에 이물감이나 통증이 있다", "이성을 잃어버릴 것 같은 공포를 느낀다", "몸이 저리거나 열감이 느껴지고, 쉽게 추위를 탄다", "목에 뭔가 걸린 듯한 답답함이나 불쾌감이 있다"],
      t: [["안정과 충분한 휴양", "만성 피로와 스트레스를 줄이기 위해 무리한 외출이나 일정을 멈추고 몸과 마음을 쉬게 합니다."],
          ["약물 치료", "선택적 세로토닌 재흡수 억제제(SSRI: 세르트랄린, 파록세틴 등)를 통해 뇌의 과도한 공포 경보 반응을 안정시킵니다."],
          ["인지행동치료", "발작이 와도 위험하지 않다는 사실을 이해하고, 두려운 상황에 단계적으로 익숙해지는 연습을 합니다."],
          ["호흡·긴장 이완 연습", "불안이 올라올 때 호흡을 천천히 가다듬으며 신체적 긴장을 스스로 낮추는 방법을 익힙니다."]] },
    { ko: "강박장애", title: "강박장애", en: "Obsessive-Compulsive Disorder", book: "book6",
      s: [["1. 강박장애란?", ["원치 않는 생각이나 이미지가 머릿속에서 떠나지 않고, 그 불안을 없애기 위해 같은 행동을 반복하게 되는 질환입니다. 스스로도 과도하다는 것을 알지만 멈추기 어렵습니다."]],
          ["2. 왜 방 안에 머물게 될까요?", ["뇌의 신경회로와 스트레스·성격적 요인이 얽히면 오염이나 실수, 불행에 대한 생각이 꼬리를 물고 이어집니다. 씻거나 확인하는 행동에 많은 시간과 에너지를 쓰게 되면서 외출과 일상생활이 점점 어려워집니다."]],
          ["3. 주요 신호와 특징", ["마음·사고: 떨쳐내기 힘든 불안한 생각, 최악의 상황에 대한 걱정, 멈추기 어려운 긴장", "신체·행동: 반복적인 손 씻기·확인·정리 행동, 외출 준비 지연, 불안을 피하기 위한 고립"]]],
      c: ["목욕이나 손 씻기, 화장실 등 일상적인 행동에 의식적인 규칙을 만든다", "내 탓에 주변을 다치게 할까 봐 불안하다", "최악의 상황을 상상하게 되고 머릿속에서 떠나지 않는다", "무의식중에 소중한 사람이나 물건을 잃어버리거나 버리게 될까 봐 두렵다", "더러움이나 세균, 끈적끈적한 것을 지나치게 싫어한다", "최근에 사람과의 소통을 피하고 싶어졌다", "행동 반경을 정해 두고 외출을 자제하고 있다", "나뿐만 아니라 가족에게도 소지품의 청결함 등을 강요한다"],
      t: [["스트레스 환경 분리와 휴식", "긴장을 높이는 요인에서 한발 물러나 지친 뇌가 쉴 수 있는 여유를 확보합니다."],
          ["약물 치료", "SSRI(파록세틴, 플루복사민 등)나 보조적 항정신병약물로 뇌 내 세로토닌 기능을 높여 멈추지 않는 불안과 강박 사고를 완화합니다."],
          ["인지행동치료", "불안을 없애기 위해 반복하던 확인·세척 행동을 조금씩 줄이며 불안을 견디는 힘을 기릅니다."],
          ["완벽주의 내려놓기", "사소한 실수나 불확실함을 '위험'으로 받아들이는 사고 습관을 완화하며 일상을 회복합니다."]] },
    { ko: "사회불안장애", title: "사회불안장애·대인공포증", en: "Social Anxiety Disorder", book: "book7",
      s: [["1. 사회불안장애란?", ["다른 사람의 시선에 주목받거나 평가받는 상황에서 지나친 불안과 공포를 느끼는 질환입니다. 단순한 내성적 성격이 아니라 일상에 지장을 줄 만큼 강한 긴장이 따릅니다."]],
          ["2. 왜 방 안에 머물게 될까요?", ["과거의 부담스러운 경험이나 스트레스·기질적 요인이 쌓이면 타인의 시선과 말 한마디가 크게 위축으로 이어집니다. 실수하거나 떨리는 모습을 보일까 봐 두려워지면서 사람들과 어울리고 밖으로 나가는 일을 피하게 됩니다."]],
          ["3. 주요 신호와 특징", ["마음·사고: 남들의 시선·평가에 대한 강한 불안, 위축감, 대인 상황 전의 극심한 긴장", "신체·행동: 얼굴 달아오름·떨림·땀·두근거림, 대화나 모임 회피, 외출 감소"]]],
      c: ["배에서 나는 소리를 남들이 들을까 봐 지나치게 불안해진다", "내 모습을 남들이 어떻게 볼지 늘 신경 쓰인다", "사람들 앞에 서면 굳어버리거나 얼굴이 빨개진다", "내가 냄새가 날까 봐 늘 걱정된다", "사람들과 어울리는 방법을 잘 모르겠다", "남들 앞에서 글씨를 쓰거나 식사하는 것이 부끄럽다", "남들 앞에서 전화하는 것도 눈에 띨까 봐 부끄럽다"],
      t: [["안전한 휴식 공간 확보", "타인의 시선과 평가에서 벗어나 마음이 완전히 편안해질 수 있는 시간을 먼저 가집니다."],
          ["약물 치료", "SSRI(에스시탈로프람 등)로 전반적인 대인 불안을 낮추고, 필요시 손 떨림이나 두근거림을 줄이는 베타차단제(프로프라놀롤 등)를 병행합니다."],
          ["인지행동치료", "\"남들이 나를 이상하게 볼 것\"이라는 왜곡된 생각을 교정하고 작은 소통 경험부터 차근차근 쌓아갑니다."],
          ["자기 수용과 긴장 완화", "떨림이나 긴장을 숨기려 애쓰기보다 자연스러운 반응으로 받아들이며 부담을 덜어냅니다."]] }
  ];
  const PILLS = [["pill-green", false], ["pill-purple", false], ["pill-blue", false], ["pill-yellow", true]];   /* 0 초록 / 1 보라 / 2 파랑 / 3 노랑 */

  const clinic = $("#book-section"), slider = $(".bk-slider", clinic), track = $(".bk-track", clinic), count = $(".bk-count", clinic);
  const view = v => { clinic.dataset.view = v; clinic.scrollIntoView({ behavior: "smooth" }); };
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let cur = 0, checks = [];

  const slides = DIS.map((d, n) => {
    const s = document.createElement("article");
    s.className = "bk-slide " + (n % 2 ? "s-left" : "s-right");
    s.innerHTML = '<button class="bk" type="button" aria-label="' + d.ko + '"><img src="images/' + d.book + '.png" alt=""></button>' +
      '<h3 class="bk-title"><span class="en">' + d.en + '</span><span class="ko">' + d.ko + "</span></h3>";
    s.querySelector(".bk").addEventListener("click", e => {
      if (moved) return;
      const b = e.currentTarget; b.classList.add("opening");
      setTimeout(() => { b.classList.remove("opening"); openBook(n); }, 520);
    });
    track.appendChild(s); return s;
  });
  let i = 0, startX = null, dx = 0, moved = false, lock = false;
  const go = n => {
    i = Math.max(0, Math.min(slides.length - 1, n));
    track.style.transition = ""; track.style.transform = "translateX(" + (-i * 100) + "%)";
    slides.forEach((s, k) => s.classList.toggle("active", k === i));
    count.textContent = (i + 1) + " / " + slides.length;
  };
  $(".bk-prev", clinic).onclick = () => go(i - 1);
  $(".bk-next", clinic).onclick = () => go(i + 1);
  slider.addEventListener("keydown", e => { if (e.key === "ArrowLeft") go(i - 1); if (e.key === "ArrowRight") go(i + 1); });
  slider.addEventListener("pointerdown", e => { startX = e.clientX; dx = 0; moved = false; });
  slider.addEventListener("pointermove", e => {
    if (startX === null) return;
    dx = e.clientX - startX; if (Math.abs(dx) > 8) moved = true;
    track.style.transition = "none"; track.style.transform = "translateX(calc(" + (-i * 100) + "% + " + dx + "px))";
  });
  const end = () => { if (startX === null) return; startX = null; go(dx < -80 ? i + 1 : dx > 80 ? i - 1 : i); setTimeout(() => { moved = false; }, 0); };
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => slider.addEventListener(ev, end));
  slider.addEventListener("wheel", e => {   /* 트랙패드 가로 스와이프 */
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 30) {
      e.preventDefault(); if (lock) return; lock = true; go(i + (e.deltaX > 0 ? 1 : -1)); setTimeout(() => { lock = false; }, 700);
    }
  }, { passive: false });

  /* 책 펼치기: 왼쪽 = 설명, 오른쪽 = 셀프체크 (체크박스) */
  const bookHTML = d => '<h2>' + d.title + "</h2>" + d.s.map(([h, ps]) => "<h4>" + h + "</h4>" + ps.map(p => "<p>" + esc(p) + "</p>").join("")).join("");
  const CBOX = {"1": [[58.301, 23.177, 4.427], [58.301, 28.776, 4.297], [58.301, 34.245, 4.427], [58.301, 39.844, 4.297], [58.301, 45.312, 4.427], [58.301, 50.911, 4.297], [58.301, 56.38, 4.427], [58.301, 61.979, 4.297]], "2": [[58.398, 22.656, 4.427], [58.398, 28.255, 4.297], [58.398, 33.724, 4.297], [58.398, 39.193, 4.427], [58.398, 44.792, 4.297], [58.398, 50.26, 4.297], [58.398, 55.729, 4.427], [58.398, 61.198, 4.427]], "3": [[58.496, 23.307, 4.427], [58.496, 28.906, 4.297], [58.496, 36.719, 4.297], [58.496, 42.188, 4.427], [58.496, 47.656, 4.427], [58.496, 53.255, 4.297], [58.496, 58.724, 4.297]], "4": [[58.105, 22.656, 4.427], [58.105, 28.255, 4.297], [58.105, 37.109, 4.427], [58.105, 42.578, 4.427], [58.105, 48.177, 4.297], [58.105, 53.646, 4.297], [58.105, 62.76, 4.297]], "5": [[62.012, 20.703, 4.297], [62.012, 26.172, 4.297], [62.012, 31.641, 4.427], [62.012, 37.109, 4.427], [62.012, 42.708, 4.297], [62.012, 48.177, 4.297], [62.012, 53.646, 4.427], [62.012, 59.245, 4.297]], "6": [[57.129, 21.224, 4.427], [57.129, 29.036, 4.297], [57.129, 34.505, 4.297], [57.129, 39.974, 4.427], [57.129, 50.0, 4.427], [57.129, 55.469, 4.427], [57.129, 61.068, 4.297], [57.129, 66.536, 4.297]], "7": [[58.984, 23.698, 4.427], [58.984, 29.297, 4.297], [58.984, 34.766, 4.297], [58.984, 40.234, 4.427], [58.984, 45.833, 4.297], [58.984, 51.302, 4.297], [58.984, 56.771, 4.427]]};   /* 체크박스 위치 [x%, y%, 높이%] (책 이미지 기준) */
  const GOBTN = {"1": [83.984, 74.089, 10.449, 4.557], "2": [83.887, 74.219, 10.352, 4.557], "3": [83.887, 75.26, 10.352, 4.557], "4": [83.887, 74.609, 10.352, 4.557], "5": [83.887, 72.656, 10.352, 4.427], "6": [83.887, 73.177, 10.352, 4.557], "7": [83.008, 77.083, 10.352, 3.125]};  /* 「결과 보기」 위치 [x, y, w, h] % */
  function openBook(n) {
    cur = n; const d = DIS[n]; checks = d.c.map(() => false);
    const o = $("#ob-check"), bx = CBOX[n + 1], gb = GOBTN[n + 1];
    o.style.backgroundImage = "url(images/" + d.book + "_2.png)";
    o.innerHTML = bx.slice(0, d.c.length).map((b, k) => '<button type="button" class="cb" role="checkbox" aria-checked="false" aria-label="' + esc(d.c[k]) + '" data-k="' + k + '" style="left:' + (b[0] - .6) + '%;top:' + (b[1] - .5) + '%;width:' + (97 - b[0]) + '%;height:' + (b[2] + 1) + '%"><i></i></button>').join("")
      + '<button type="button" class="ob-go" aria-label="결과 보기" style="left:' + (gb[0] - 1) + '%;top:' + (gb[1] - 1.5) + '%;width:' + (gb[2] + 2) + '%;height:' + (gb[3] + 3) + '%"></button>';
    o.querySelectorAll(".cb").forEach(btn => btn.addEventListener("click", () => {
      const k = +btn.dataset.k; checks[k] = !checks[k];
      btn.classList.toggle("on", checks[k]); btn.setAttribute("aria-checked", checks[k]);
    }));
    o.querySelector(".ob-go").addEventListener("click", showResult);
    view("open");
  }

  /* 결과: 체크한 항목 수로 비율을 계산해 왼쪽 페이지에 표시, 오른쪽에 「치료한다」 (result.png) */
  function showResult() {
    const d = DIS[cur], n = checks.filter(Boolean).length, pct = Math.round(n / d.c.length * 100);
    const msg = pct >= 70 ? "해당하는 증상이 많이 겹칩니다. 혼자 견디지 말고 전문가와 상담해 보세요."
      : pct >= 40 ? "일부 증상이 겹칩니다. 지금의 컨디션을 살펴보고, 필요하다면 상담을 받아 보세요."
      : "지금은 해당하는 항목이 많지 않습니다. 그래도 마음이 힘들다면 언제든 도움을 구해도 괜찮습니다.";
    const o = $("#ob-result");
    o.innerHTML = '<div class="res-box"><p class="res-name">' + d.ko + ' 가능성</p><p class="res-pct">' + pct + '%</p><div class="res-bar"><i></i></div><p class="res-msg">' + msg + '</p><p class="res-note">※ 간단한 자가 체크이며 진단이 아닙니다. 정확한 진단은 전문의 상담을 통해 받으세요.</p></div><button class="ob-go ob-treat" type="button" aria-label="치료한다"></button>';
    o.querySelector(".ob-treat").addEventListener("click", showBag);
    view("result");
    setTimeout(() => { const b = o.querySelector(".res-bar i"); if (b) b.style.width = pct + "%"; }, 80);
  }

  /* 약봉지: 위에서 손이 내려와 약봉지를 건네 준다 */
  const bag = $(".v-bag", clinic), bagTimers = [];
  function showBag() {
    bagTimers.forEach(clearTimeout); bagTimers.length = 0;
    bag.classList.remove("go", "drop", "ready");
    $(".bag-label", bag).textContent = DIS[cur].ko === "사회불안장애" ? "사회불안장애" : DIS[cur].ko;
    view("bag");
    bagTimers.push(setTimeout(() => bag.classList.add("go"), 120));
    bagTimers.push(setTimeout(() => bag.classList.add("drop"), 1900));
    bagTimers.push(setTimeout(() => bag.classList.add("ready"), 3200));
  }
  $$(".pl", bag).forEach(p => {
    p.addEventListener("click", () => { if (bag.classList.contains("ready")) showPill(+p.dataset.pill); });
  });
  function showPill(k) {
    const [img, round] = PILLS[k], t = DIS[cur].t[k], box = $(".pill-box", clinic);
    $(".pill-img", box).src = "images/" + img + ".png";
    $("h3", box).textContent = t[0]; $("p", box).textContent = t[1];
    box.classList.toggle("round", round);
    box.style.animation = "none"; void box.offsetWidth; box.style.animation = "";
    view("pill");
  }
  $$(".to-books", clinic).forEach(b => b.addEventListener("click", () => { go(cur); view("book"); }));
  $(".to-check", clinic).addEventListener("click", () => view("open"));
  $(".to-bag", clinic).addEventListener("click", () => view("bag"));
  go(0);

  /* ===== 말풍선 대화: 클릭할 때마다 한 줄씩 ===== */
  const GROUPS = [
    [["b", "스티그마란??"]],
    [["g", "나 저번에 학교에서 'stigma(스티그마)'라는 단어를 봤는데 정확히 무슨 뜻인지 잘 모르겠어. 그냥 차별 같은 건가?"],
     ["p", "아, 스티그마? 간단히 말하면 '낙인'이나 '편견·차별' 같은 거야. 원래는 옛날에 죄인 몸에 도장을 찍던 데서 유래했다더라고. 지금은 주로 정신질환이나 사회적 소수자를 향한 부정적인 시선이나 편견을 뜻할 때 많이 써."],
     ["g", "아~ 낙인 같은 거구나. 근데 그게 그렇게 심각한 문제인가? 난 솔직히 남들이 우울증이나 그런 거 걸렸다고 해도 내 알 바 아니라고 생각했는데…"]],
    [["p", "나도 처음엔 별생각 없었는데 자세히 읽어보니까 이게 은근히 무섭더라고. 이게 두 가지로 나뉘는데, 하나는 사회 구조적인 거(예를 들면 정신과 치료에 지원이 적거나 한 것)고, 다른 하나는 우리 같은 개인들이 갖는 편견이래."],
     ["g", "개인들이 갖는 편견? 어떤 거?"],
     ["p", "예를 들면 이런 거지. “정신질환은 마음이 약해서 생기는 거다”라거나 (지식의 문제) “왠지 무서우니까 같이 일하기 싫다”라거나 아예 상대를 안 하거나 배척하는 거. 우리가 무심코 \"쟤 좀 멘헤라 같지 않냐?\" 하고 가볍게 부르는 것도 은근히 이런 편견에 포함될 수 있대."]],
    [["g", "아… 나도 무심코 그런 말을 한 적이 있는 것 같아. 별 뜻 없이 한 말이었는데."],
     ["p", "맞아. 우리도 무심코 \"쟤 좀 이상하다\"라거나 가볍게 툭 던지는 말들이, 아픈 사람들에겐 큰 상처가 되고 도움을 요청하는 걸 막는 벽이 되는 거지."],
     ["g", "그러면 이런 문제를 해결하려면 우리가 평소에 어떤 대책을 가져야 할까? 그냥 남 일로 넘기면 안 될 것 같아."]],
    [["p", "자료를 보니까 몇 가지 중요한 대책이 있더라고! 먼저 정신질환은 특별한 사람만 걸리는 게 아니라, 누구나 걸릴 수 있고 충분히 회복될 수 있는 병이라는 올바른 인식을 갖는 것. 그리고 주변에 힘들어하는 친구가 있다면 섣불리 훈수 두지 말고, 있는 그대로의 이야기를 귀 기울여 들어주는 것. 무엇보다 \"나와는 상관없는 일\"이 아니라 '내 일'처럼 생각하고, 무심코 쓰는 편견 섞인 말이나 행동부터 조심하는 것이 가장 중요하대!"],
     ["g", "정말 그렇네… 마음의 병도 감기처럼 누구나 걸릴 수 있는 거니까, 우리부터라도 색안경을 끼지 않고 주변을 따뜻하게 바라보는 태도를 가져야겠다!"]]
  ];
  const chat = $("#chat-section"), screen = $(".chat-screen", chat);
  let gi = 0, mi = 0, busy = false, chatDone = false, chatLocked = false;
  const unlockChat = () => { document.documentElement.classList.remove("chat-locked"); chatLocked = false; };
  function newGroup() {
    screen.innerHTML = ""; mi = 0;
    GROUPS[gi].forEach(([who, t]) => {
      const row = document.createElement("div");
      row.className = "cm " + who + (t.length > 120 ? " big" : "");
      row.innerHTML = '<div class="bub">' + esc(t) + "</div>" + (who === "g" ? '<img class="av" src="images/avatar.png" alt="">' : "");
      screen.appendChild(row);
    });
  }
  function chatNext() {
    if (busy || chatDone) return;
    const rows = $$(".cm", screen);
    if (mi < rows.length) { rows[mi++].classList.add("in"); if (gi === GROUPS.length - 1 && mi === rows.length) finishChat(); return; }
    if (gi < GROUPS.length - 1) {            /* 다음 장면으로 바뀐다 */
      busy = true; screen.classList.add("out");
      setTimeout(() => { gi++; newGroup(); screen.classList.remove("out"); setTimeout(() => { busy = false; chatNext(); }, 350); }, 380);
    }
  }
  function finishChat() { chatDone = true; chat.classList.add("done"); unlockChat(); }
  chat.addEventListener("click", chatNext);
  document.addEventListener("keydown", e => { if (chatLocked && (e.key === " " || e.key === "Enter")) { e.preventDefault(); chatNext(); } });
  newGroup();
  const onChat = () => {                      /* 대화가 끝날 때까지는 이 화면에서 스크롤을 잠근다 */
    if (chatDone || chatLocked) return;
    const r = chat.getBoundingClientRect();
    if (r.top <= 40 && r.top > -innerHeight * .6) {
      scrollTo({ top: scrollY + r.top, behavior: "instant" });
      document.documentElement.classList.add("chat-locked"); chatLocked = true;
      setTimeout(() => { if (!mi && !busy) chatNext(); }, 450);
    }
  };

  addEventListener("scroll", () => { onNoise1(); onUnfold(); onHeart(); onChat(); }, { passive: true });
  addEventListener("resize", () => { onUnfold(); onHeart(); });
  onNoise1(); onUnfold(); onHeart();

  /* 마지막: 스위치를 누르면 밝아지고, 다시 누르면 어둠으로 돌아간다 */
  const last = $("#last-section"), sw = $(".light-switch", last);
  sw.addEventListener("click", () => {
    const bright = last.dataset.state === "bright";
    last.dataset.state = bright ? "dark" : "bright"; sw.setAttribute("aria-pressed", String(!bright));
  });
})();
