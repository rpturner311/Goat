(function () {
  "use strict";

  const GOATS = window.GOATS || [];
  const P = window.GoatProfiles;
  const STORE_KEY = "kidder-v1";
  const SWIPE_X = 110, SWIPE_UP = 130;
  const $ = (id) => document.getElementById(id);
  const deckEl = $("deck"), flyingEl = $("flying");

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const img = (g, size) => g.i.replace("{s}", size);
  const obsUrl = (g) => `https://www.inaturalist.org/observations/${g.o}`;
  const profileCache = new Map();
  const profile = (idx) => {
    const key = idx + (state.spicy ? "s" : "");
    if (!profileCache.has(key)) profileCache.set(key, P.make(GOATS[idx], state.spicy));
    return profileCache.get(key);
  };
  const spicy = (dirty, clean) => (state.spicy ? dirty : clean);

  // ---------- state ----------
  function freshState() {
    return { seed: (Math.random() * 2 ** 31) | 0, pos: 0, liked: 0, noped: 0, supers: 0, matches: [], spicy: true };
  }
  let state;
  try { state = JSON.parse(localStorage.getItem(STORE_KEY)) || freshState(); } catch { state = freshState(); }
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ } };

  function shuffledOrder(seed) {
    let a = seed;
    const rand = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const o = GOATS.map((_, i) => i);
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    return o;
  }
  if (state.spicy === undefined) state.spicy = true;
  let order = shuffledOrder(state.seed);
  const history = []; // this session only: { pos, action, matched }

  // ---------- cards ----------
  function cardHTML(idx) {
    const g = GOATS[idx], p = profile(idx);
    return `
      <div class="loading">🐐</div>
      <img class="photo" alt="${esc(p.name)}, a ${esc(p.species.toLowerCase())}" src="${esc(img(g, "large"))}" draggable="false">
      <div class="photo-tint"></div>
      <div class="shade"></div>
      <a class="credit" href="${esc(obsUrl(g))}" target="_blank" rel="noopener">📷 ${esc(g.a)}</a>
      <span class="species-tag">${esc(p.species)}</span>
      <div class="stamp like">${spicy("Hell yes", "Baa-yes")}</div>
      <div class="stamp nope">${spicy("Hell nay", "Nay")}</div>
      <div class="stamp super">${spicy("Hell yeah 🤘", "Super Bleat")}</div>
      <div class="info">
        <h2>${esc(p.name)}<span class="age">${p.age}</span>${p.verified ? '<span class="verified" title="Verified goat">✓</span>' : ""}</h2>
        <div class="meta">
          <div>💼 ${esc(p.job)}</div>
          <div>📍 ${esc(p.distance)}</div>
        </div>
        <div class="bio-peek">${esc(p.bio)}</div>
        <div class="chips">${p.interests.slice(0, 3).map((i) => `<span class="chip">${esc(i)}</span>`).join("")}</div>
      </div>`;
  }

  function makeCard(pos) {
    const idx = order[pos];
    const el = document.createElement("div");
    el.className = "card";
    el.dataset.pos = pos;
    el.innerHTML = cardHTML(idx);
    const photo = el.querySelector(".photo");
    photo.addEventListener("load", () => el.querySelector(".loading")?.remove());
    photo.addEventListener("error", () => {
      el.dataset.broken = "1";
      if (topCard() === el) setTimeout(() => skipBroken(el), 50);
    });
    attachDrag(el);
    return el;
  }

  const topCard = () => deckEl.lastElementChild;

  function fillDeck() {
    // Keep 3 cards in the DOM: top card is the last child.
    const have = deckEl.children.length;
    const firstPos = have ? +deckEl.firstElementChild.dataset.pos + 1 : state.pos;
    for (let p = firstPos; deckEl.children.length < 3 && p < order.length; p++) {
      deckEl.insertBefore(makeCard(p), deckEl.firstElementChild);
    }
    // Preload a few beyond the deck.
    for (let p = state.pos + 3; p < Math.min(order.length, state.pos + 6); p++) new Image().src = img(GOATS[order[p]], "large");
    $("empty").hidden = deckEl.children.length > 0;
    $("undoBtn").disabled = history.length === 0;
    const top = topCard();
    if (top && top.dataset.broken) setTimeout(() => skipBroken(top), 50);
  }

  function skipBroken(el) {
    if (topCard() !== el) return;
    el.remove();
    state.pos++;
    save();
    fillDeck();
  }

  // ---------- swiping ----------
  function setStamps(el, dx, dy) {
    const like = Math.max(0, Math.min(1, dx / SWIPE_X));
    const nope = Math.max(0, Math.min(1, -dx / SWIPE_X));
    const sup = Math.max(0, Math.min(1, -dy / SWIPE_UP)) * (Math.abs(dx) < SWIPE_X ? 1 : 0);
    el.querySelector(".stamp.like").style.opacity = sup > like ? 0 : like;
    el.querySelector(".stamp.nope").style.opacity = sup > nope ? 0 : nope;
    el.querySelector(".stamp.super").style.opacity = sup > Math.max(like, nope) ? sup : 0;
  }

  function attachDrag(el) {
    let startX = 0, startY = 0, dx = 0, dy = 0, dragging = false, moved = false, id = null;
    el.addEventListener("pointerdown", (e) => {
      if (el !== topCard() || e.target.closest("a, button")) return;
      dragging = true; moved = false; id = e.pointerId;
      startX = e.clientX; startY = e.clientY; dx = dy = 0;
      el.setPointerCapture(id);
      el.classList.add("dragging");
    });
    el.addEventListener("pointermove", (e) => {
      if (!dragging || e.pointerId !== id) return;
      dx = e.clientX - startX; dy = e.clientY - startY;
      if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
      el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 14}deg)`;
      setStamps(el, dx, dy);
    });
    const end = (e) => {
      if (!dragging || e.pointerId !== id) return;
      dragging = false;
      el.classList.remove("dragging");
      if (dx > SWIPE_X) decide("like", dx, dy);
      else if (dx < -SWIPE_X) decide("nope", dx, dy);
      else if (dy < -SWIPE_UP) decide("super", dx, dy);
      else {
        el.style.transform = "";
        setStamps(el, 0, 0);
        if (!moved && e.type === "pointerup") openProfile();
      }
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  function flyOut(el, action, dx = 0, dy = 0) {
    const w = window.innerWidth;
    let tx, ty, rot;
    if (action === "super") { tx = dx; ty = -window.innerHeight * 1.2; rot = dx / 14; }
    else { const dir = action === "like" ? 1 : -1; tx = dir * w * 1.3; ty = dy * 1.5 + (dy ? 0 : 40); rot = dir * 30; }
    setStamps(el, action === "like" ? SWIPE_X : action === "nope" ? -SWIPE_X : 0, action === "super" ? -SWIPE_UP : 0);
    const cur = el.style.transform;
    flyingEl.appendChild(el); // out of the deck so the next card scales up immediately
    el.style.transform = cur;
    void el.offsetWidth;
    el.classList.add("leaving");
    el.style.transform = `translate(${tx}px, ${ty}px) rotate(${rot}deg)`;
    el.style.opacity = "0.6";
    setTimeout(() => el.remove(), 480);
  }

  function decide(action, dx, dy) {
    const el = topCard();
    if (!el || el.classList.contains("leaving")) return;
    const pos = +el.dataset.pos, idx = order[pos];
    flyOut(el, action, dx, dy);
    let matched = false;
    if (action === "nope") state.noped++;
    else {
      if (action === "super") state.supers++; else state.liked++;
      matched = action === "super" || Math.random() < profile(idx).pickiness;
      if (matched && !state.matches.some((m) => m.idx === idx)) {
        state.matches.unshift({ idx, msgs: [{ from: "goat", text: profile(idx).opener }], unread: true });
      } else matched = false;
    }
    history.push({ pos, action, matched });
    if (history.length > 50) history.shift();
    state.pos = pos + 1;
    save();
    fillDeck();
    updateBadge();
    milestone();
    if (matched) setTimeout(() => showMatch(idx, action === "super"), 350);
  }

  function undo() {
    const h = history.pop();
    if (!h) return;
    if (h.action === "nope") state.noped--;
    else if (h.action === "super") state.supers--;
    else state.liked--;
    if (h.matched) state.matches = state.matches.filter((m) => m.idx !== order[h.pos]);
    state.pos = h.pos;
    while (deckEl.children.length >= 3) deckEl.firstElementChild.remove();
    const el = makeCard(h.pos);
    el.style.transform = h.action === "like" ? "translate(120%, 0) rotate(20deg)" : h.action === "nope" ? "translate(-120%, 0) rotate(-20deg)" : "translate(0, -120%)";
    deckEl.appendChild(el);
    void el.offsetWidth;
    el.style.transform = "";
    save();
    updateBadge();
    fillDeck();
    toast(pick(spicy(
      ["Crawling back already? Classic. 🐐", "Un-swiped. The goat says 'yeah, that's what I thought, dumbass.'", "Regret-swipe detected. The goat peed on its face in celebration."],
      ["Second chances are for goats too. 🐐", "Un-swiped! The goat pretends it didn't notice.", "Rewound. The goat is judging you a little."])));
  }

  // ---------- profile sheet ----------
  function openProfile(idx = topCard() && order[+topCard().dataset.pos], fromMatch = false) {
    if (idx == null) return;
    const g = GOATS[idx], p = profile(idx);
    const sheet = $("profileSheet");
    sheet.innerHTML = `
      <div class="hero">
        <img src="${esc(img(g, "large"))}" alt="${esc(p.name)}">
        <button class="close" data-close aria-label="Close">✕</button>
      </div>
      <div class="body">
        <h2>${esc(p.name)}<span class="age">${p.age}</span></h2>
        <p class="sub">💼 ${esc(p.job)}<br>🎓 ${esc(p.edu)}<br>📍 ${esc(p.distance)}${g.pl ? `<br>🗺️ Last spotted: ${esc(g.pl)}` : ""}</p>
        <section><h3>About me</h3><p>${esc(p.bio)}</p></section>
        <section class="prompt"><h3>${esc(p.prompts[0].q)}</h3><p>${esc(p.prompts[0].a)}</p></section>
        <section><h3>Interests</h3><div class="chips">${p.interests.map((i) => `<span class="chip">${esc(i)}</span>`).join("")}</div></section>
        <section class="prompt"><h3>${esc(p.prompts[1].q)}</h3><p>${esc(p.prompts[1].a)}</p></section>
        <section><h3>The basics</h3>
          <dl class="facts">
            <dt>Species</dt><dd>${esc(p.species)}</dd>
            <dt>Age</dt><dd>${p.age} (${p.humanAge} in human years)</dd>
            <dt>Height</dt><dd>${esc(p.height)}</dd>
            <dt>Zodiac</dt><dd>${esc(p.zodiac)}</dd>
            <dt>Looking for</dt><dd>${esc(p.looking)}</dd>
            <dt>Diet</dt><dd>${p.wild ? "Lichen, rocks, the occasional hiker's sandwich" : spicy("Literally everything. Your shorts included.", "Yes")}</dd>
          </dl>
        </section>
        <section><h3>Flags</h3>
          <p class="flag-green">🟢 ${esc(p.green)}</p>
          <p class="flag-red" style="margin-top:6px">🚩 ${esc(p.red)}</p>
        </section>
        ${fromMatch ? "" : `<div class="sheet-actions">
          <button class="act nope" data-act="nope" aria-label="Nope">✕</button>
          <button class="act super" data-act="super" aria-label="Super Bleat">★</button>
          <button class="act like" data-act="like" aria-label="Like">♥</button>
        </div>`}
        <p class="credit-full">Photo: ${esc(g.a)} — <a href="${esc(obsUrl(g))}" target="_blank" rel="noopener">view on iNaturalist</a>.
        This goat did not write this profile and has not consented to dating. The profile is pure fiction.</p>
      </div>`;
    $("profileWrap").hidden = false;
    sheet.scrollTop = 0;
  }
  const closeProfile = () => { $("profileWrap").hidden = true; };
  $("profileWrap").addEventListener("click", (e) => {
    if (e.target === $("profileWrap") || e.target.closest("[data-close]")) return closeProfile();
    const act = e.target.closest("[data-act]");
    if (act) { closeProfile(); setTimeout(() => decide(act.dataset.act), 150); }
  });

  // ---------- match ----------
  let matchIdx = null;
  function showMatch(idx, superBleat) {
    matchIdx = idx;
    const g = GOATS[idx], p = profile(idx);
    $("matchPic").src = img(g, "medium");
    const first = p.name.split(" ")[0];
    $("matchSub").textContent = superBleat
      ? spicy(`Your Super Bleat worked. ${first} celebrated by peeing on their own face. Classic.`, `Your Super Bleat worked. ${first} is flattered and slightly alarmed.`)
      : spicy(`${p.name} swiped back. Mostly because you look like you carry snacks.`, `You and ${p.name} liked each other. Nature is healing.`);
    document.querySelector(".match-title").innerHTML = spicy(pick(["You've Goat<br>Lucky!", "Get Your<br>Goat On!", "Holy Crap,<br>a Match!"]), "You've Goat<br>a Match!");
    $("matchOpener").textContent = `“${p.opener}”`;
    document.querySelector(".match-heart").textContent = state.spicy ? "🍻" : "💚";
    $("match").hidden = false;
    confetti();
  }
  function confetti() {
    const box = $("confetti");
    box.innerHTML = "";
    const bits = state.spicy ? ["🐐", "🏮", "❤️", "🍺", "🎲", "✨", "🌶️", "💩"] : ["🐐", "🌿", "💚", "🧀", "🥫", "🌼", "✨", "🍎"];
    for (let i = 0; i < 40; i++) {
      const s = document.createElement("span");
      s.textContent = pick(bits);
      s.style.left = Math.random() * 100 + "%";
      s.style.animationDuration = 2 + Math.random() * 2.5 + "s";
      s.style.animationDelay = Math.random() * 1.2 + "s";
      s.style.fontSize = 18 + Math.random() * 22 + "px";
      box.appendChild(s);
    }
  }
  $("matchClose").onclick = () => { $("match").hidden = true; };
  $("matchChat").onclick = () => { $("match").hidden = true; openChat(matchIdx); };

  // ---------- matches + chat drawer ----------
  let chatIdx = null;
  function updateBadge() {
    const n = state.matches.filter((m) => m.unread).length;
    $("matchBadge").textContent = n;
    $("matchBadge").hidden = n === 0;
  }
  function openDrawer(title) {
    $("drawer").hidden = false;
    $("drawerTitle").textContent = title;
  }
  function closeDrawer() { $("drawer").hidden = true; chatIdx = null; }

  function openMatches() {
    chatIdx = null;
    openDrawer(`Matches (${state.matches.length})`);
    $("drawerBack").style.visibility = "hidden";
    $("chatForm").hidden = true;
    const body = $("drawerBody");
    if (!state.matches.length) {
      body.innerHTML = `<div class="no-matches"><div class="big">🐐❓</div>No matches yet.<br>Swipe right on some goats.<br>${spicy("Damn, even the goats are leaving you on read.", "Lower your standards. They're goats.")}</div>`;
      return;
    }
    body.innerHTML = state.matches.map((m) => {
      const p = profile(m.idx), last = m.msgs[m.msgs.length - 1];
      return `<button class="match-row" data-idx="${m.idx}">
        <img src="${esc(img(GOATS[m.idx], "small"))}" alt="" loading="lazy">
        <div class="txt"><div class="who">${esc(p.name)}${m.unread ? " 🟢" : ""}</div>
        <div class="last">${last.from === "me" ? "You: " : ""}${esc(last.text)}</div></div></button>`;
    }).join("");
  }
  $("drawerBody").addEventListener("click", (e) => {
    const row = e.target.closest(".match-row");
    if (row) openChat(+row.dataset.idx);
    const head = e.target.closest(".chat-head img");
    if (head && chatIdx != null) openProfile(chatIdx, true);
  });

  function openChat(idx) {
    const m = state.matches.find((x) => x.idx === idx);
    if (!m) return;
    chatIdx = idx;
    m.unread = false; save(); updateBadge();
    const p = profile(idx);
    openDrawer(p.name);
    $("drawerBack").style.visibility = "visible";
    $("chatForm").hidden = false;
    renderChat();
    setTimeout(() => $("chatInput").focus(), 50);
  }
  function renderChat(typing = false) {
    const m = state.matches.find((x) => x.idx === chatIdx);
    if (!m) return;
    const g = GOATS[chatIdx], p = profile(chatIdx);
    $("drawerBody").innerHTML = `
      <div class="chat-head"><img src="${esc(img(g, "medium"))}" alt="${esc(p.name)}" title="View profile" style="cursor:pointer">
      You matched with ${esc(p.name)}. ${spicy("Warning: this goat has eaten 3 phones this week. Hold yours tight.", "Be cool. Don't mention cheese.")}</div>
      ${m.msgs.map((x) => `<div class="bubble ${x.from}">${esc(x.text)}</div>`).join("")}
      ${typing ? `<div class="bubble goat typing">${esc(p.name.split(" ")[0])} is chewing on a reply…</div>` : ""}`;
    $("drawerBody").scrollTop = $("drawerBody").scrollHeight;
  }
  $("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("chatInput").value.trim();
    if (!text || chatIdx == null) return;
    const idx = chatIdx, m = state.matches.find((x) => x.idx === idx);
    m.msgs.push({ from: "me", text });
    if (m.msgs.length > 60) m.msgs.splice(1, m.msgs.length - 60);
    $("chatInput").value = "";
    save();
    renderChat();
    setTimeout(() => { if (chatIdx === idx) renderChat(true); }, 400);
    setTimeout(() => {
      m.msgs.push({ from: "goat", text: P.reply(state.spicy) });
      if (chatIdx === idx) renderChat(); else { m.unread = true; updateBadge(); }
      save();
    }, 1200 + Math.random() * 1600);
  });
  $("drawerBack").onclick = openMatches;
  $("drawerClose").onclick = closeDrawer;
  $("matchesBtn").onclick = openMatches;

  // ---------- stats ----------
  $("statsBtn").onclick = () => {
    openDrawer("Your Kidder stats");
    $("drawerBack").style.visibility = "hidden";
    $("chatForm").hidden = true;
    const total = state.liked + state.noped + state.supers;
    const rate = total ? Math.round(((state.liked + state.supers) / total) * 100) : 0;
    const verdict = state.spicy ? (
      total < 5 ? "Swipe more, you prude." :
      rate > 85 ? "You like every damn goat. The herd is calling you 'the snack guy'." :
      rate > 60 ? "Generous. Like a goat that eats everything, including the garbage." :
      rate > 35 ? "Selective. You've got standards, and they smell faintly of musk." :
      rate > 10 ? "Picky as hell. The herd thinks you're a stuck-up little nanny." :
      "You've rejected almost every goat. They've started a group chat called 'Frigid'.") :
      total < 5 ? "Too early to tell. Swipe more goats, coward." :
      rate > 85 ? "You like basically every goat. Honestly? Valid. Every goat is the GOAT." :
      rate > 60 ? "Generous heart. The goats speak highly of you (they scream your name)." :
      rate > 35 ? "Balanced. Discerning. Like a goat choosing between two identical bushes." :
      rate > 10 ? "Picky! You're the goat that only eats the expensive hay." :
      "You've rejected almost every goat. The herd has started a group chat about you.";
    $("drawerBody").innerHTML = `
      <div class="stats-grid">
        <div class="stat"><b>${total}</b><span>goats judged</span></div>
        <div class="stat"><b>${state.matches.length}</b><span>matches</span></div>
        <div class="stat"><b>${state.liked}</b><span>baa-yes ♥</span></div>
        <div class="stat"><b>${state.noped}</b><span>nay ✕</span></div>
        <div class="stat"><b>${state.supers}</b><span>super bleats ★</span></div>
        <div class="stat"><b>${rate}%</b><span>right-swipe rate</span></div>
      </div>
      <div class="verdict">🧑‍⚖️ ${verdict}</div>
      <div class="verdict">🐐 ${GOATS.length.toLocaleString()} goats in the pasture. ${Math.max(0, order.length - state.pos).toLocaleString()} left to judge.</div>
      <p class="about">All goat photos come from <a href="https://www.inaturalist.org" target="_blank" rel="noopener">iNaturalist</a>
      under Creative Commons licenses; tap the credit on any card to see the original. Profiles are randomly generated nonsense.
      <br><br><button class="pill" id="resetBtn">Reset everything</button></p>`;
    $("resetBtn").onclick = () => {
      if (!confirm("Forget all your goats, matches and chats?")) return;
      state = freshState(); order = shuffledOrder(state.seed); history.length = 0;
      deckEl.innerHTML = ""; save(); fillDeck(); updateBadge(); closeDrawer();
      toast("Fresh pasture. New goats. Who dis?");
    };
  };

  // ---------- toasts ----------
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }
  const MILESTONES = {
    10: "10 goats judged. The herd is talking. 🗣️🐐",
    25: "You're out of free swipes! …Just kidding. Goats don't understand capitalism.",
    50: "50 goats. Have you considered going outside and touching grass? The goats would.",
    100: "100 goats! You've unlocked: nothing. But the goats respect you.",
    250: "250 goats. A farmer somewhere just felt a disturbance.",
    500: "500 goats. You are now legally a goat enthusiast.",
    1000: "1,000 goats. Seek help. Or a goat. Ideally a goat.",
  };
  const SPICY_MILESTONES = {
    10: "10 goats judged. Somewhere, a billy just peed on his face in your honor.",
    25: "You're out of free swipes! Upgrade to Kidder Gold for $69.99. …Kidding. The goats ate the paywall.",
    50: "50 goats. Damn. Go touch grass. Or let a goat touch it for you.",
    100: "100 goats! Your browser history is now a farm.",
    250: "250 goats. You've seen more goat ass than a veterinarian.",
    500: "500 goats. Bro. Go outside. There's grass out there. The goats ate most of it.",
    1000: "1,000 goats. Get a grip. Then get a goat.",
  };
  function milestone() {
    const total = state.liked + state.noped + state.supers;
    const m = (state.spicy ? SPICY_MILESTONES : MILESTONES)[total];
    if (m) toast(m);
  }

  function applySpicy() {
    $("spicyBtn").setAttribute("aria-pressed", String(state.spicy));
    document.body.classList.toggle("spicy", state.spicy);
    document.querySelector('meta[name="theme-color"]').content = state.spicy ? "#14060a" : "#fbf6ec";
    $("spicyBtn").title = state.spicy ? "Barnyard mode ON (crude humor). Tap for clean mode." : "Clean mode. Tap for Barnyard mode (crude humor).";
  }
  $("spicyBtn").onclick = () => {
    state.spicy = !state.spicy;
    save(); applySpicy();
    deckEl.innerHTML = ""; fillDeck(); // re-render cards with the other profile flavor
    toast(state.spicy ? "🏮 Barnyard mode ON. The lights are red and the goats are rowdy." : "😇 Clean mode. The goats put their horns away.");
  };

  // ---------- controls ----------
  $("likeBtn").onclick = () => decide("like");
  $("nopeBtn").onclick = () => decide("nope");
  $("superBtn").onclick = () => decide("super");
  $("undoBtn").onclick = undo;
  $("infoBtn").onclick = () => openProfile();
  $("reshuffle").onclick = () => {
    state.seed = (Math.random() * 2 ** 31) | 0; state.pos = 0; order = shuffledOrder(state.seed);
    history.length = 0; deckEl.innerHTML = ""; save(); fillDeck();
  };

  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea")) return;
    if (e.key === "Escape") {
      if (!$("match").hidden) $("match").hidden = true;
      else if (!$("profileWrap").hidden) closeProfile();
      else if (!$("drawer").hidden) closeDrawer();
      return;
    }
    if (!$("match").hidden || !$("drawer").hidden) return;
    const sheetOpen = !$("profileWrap").hidden;
    const map = { ArrowRight: "like", ArrowLeft: "nope", ArrowUp: "super" };
    if (map[e.key]) {
      e.preventDefault();
      if (sheetOpen) closeProfile();
      decide(map[e.key]);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      sheetOpen ? closeProfile() : openProfile();
    } else if ((e.key === "Backspace" || e.key === "z") && !sheetOpen) {
      e.preventDefault();
      undo();
    }
  });

  if (!GOATS.length) {
    $("empty").hidden = false;
    $("empty").querySelector("p").textContent = "The goats escaped (data/goats.js didn't load).";
    return;
  }
  if (state.pos >= order.length) state.pos = 0;
  applySpicy();
  fillDeck();
  updateBadge();
})();
