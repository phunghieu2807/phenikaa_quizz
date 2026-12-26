let sectionType = "all";

function chapterList(k) {
  const sObj = sets && sets[k];
  if (!sObj || !Array.isArray(sObj.qs)) return [];
  if (Array.isArray(sObj.chapters) && sObj.chapters.length) {
    return sObj.chapters.map((ch) => ({
      key: ch.key,
      label: ch.label,
      count: sObj.qs.filter((q) => q.chapter === ch.key).length
    })).filter((ch) => ch.count > 0);
  }
  const seen = [];
  sObj.qs.forEach((q) => {
    if (q.chapter && !seen.includes(q.chapter)) seen.push(q.chapter);
  });
  return seen.map((key) => ({
    key,
    label: "Chương " + key.replace("-", "–"),
    count: sObj.qs.filter((q) => q.chapter === key).length
  }));
}

function chapterLabel(ch, k) {
  if (!ch) return "Tất cả";
  const found = k ? chapterList(k).find((x) => x.key === ch) : null;
  if (found) return found.label;
  return "Chương " + String(ch).replace("-", "–");
}

function currentChapter(k) {
  const list = chapterList(k);
  if (!list.length) return "";
  const saved = userStore.getItem("chapter:" + k) || "";
  return list.some((x) => x.key === saved) ? saved : "";
}

function setActiveChapter(k, ch) {
  const list = chapterList(k);
  if (ch && list.some((x) => x.key === ch)) userStore.setItem("chapter:" + k, ch);
  else userStore.removeItem("chapter:" + k);
}

function chapterIndices(k, ch) {
  const base = (sets && sets[k] && sets[k].qs) || [];
  if (!ch) return base.map((_, i) => i);
  const idxs = [];
  base.forEach((q, i) => {
    if (q.chapter === ch) idxs.push(i);
  });
  return idxs;
}

function openChapter(k, ch) {
  setActiveChapter(k, ch || "");
  if (location.hash === "#" + k) load(k);
  else location.hash = k;
}

function chapterTabs(k) {
  const list = chapterList(k);
  if (!list.length) return "";
  const active = currentChapter(k);
  const total = sets[k].qs.length;
  return `<div class="chapterTabs" role="tablist" aria-label="Chọn chương ôn tập">
    <button type="button" role="tab" aria-selected="${active === ""}" aria-pressed="${active === ""}" onclick="openChapter('${k}','')">Tất cả<b>${total}</b></button>
    ${list
      .map(
        (ch) =>
          `<button type="button" role="tab" aria-selected="${active === ch.key}" aria-pressed="${active === ch.key}" onclick="openChapter('${k}','${esc(ch.key)}')">${esc(ch.label)}<b>${ch.count}</b></button>`
      )
      .join("")}
  </div>`;
}

function shuffled(arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function ordered(k, state) {
  const base = sets[k].qs;
  let order;
  if (state && Array.isArray(state.order) && state.order.length) order = state.order;
  else if (state && state.chapter) order = chapterIndices(k, state.chapter);
  else order = base.map((_, i) => i);
  return order.map((origIdx, pos) => {
    const q = base[origIdx];
    if (!q || essay(q) || !state || !state.optOrder || !state.optOrder[pos]) return q;
    const perm = state.optOrder[pos];
    const newO = perm.map((oi) => q.o[oi]);
    const origAnsIdx = letters.indexOf(q.a);
    const newAnsIdx = perm.indexOf(origAnsIdx);
    return { ...q, o: newO, a: newAnsIdx >= 0 ? letters[newAnsIdx] : q.a };
  });
}

function inSection(j) {
  if (sectionType === "all") return true;
  return sectionType === "essay" ? essay(qs[j]) : !essay(qs[j]);
}

function sectionTabs(items) {
  const mc = totalMC(items);
  const es = items.length - mc;
  if (!mc || !es) return "";
  return `<div class="sectionTabs">
    <button class="allBadge" aria-pressed="${sectionType === "all"}" onclick="sectionType='all';page=0;render()">Tất cả<b>${items.length}</b></button>
    <button class="mcBadge" aria-pressed="${sectionType === "mc"}" onclick="sectionType='mc';page=0;go(qs.findIndex(q=>!essay(q)))">Trắc nghiệm<b>${mc}</b></button>
    <button class="essayBadge" aria-pressed="${sectionType === "essay"}" onclick="sectionType='essay';page=0;go(qs.findIndex(q=>essay(q)))">Tự luận<b>${es}</b></button>
  </div>`;
}

function adjacent(dir) {
  const list = qs.map((_, j) => j).filter(inSection);
  const pos = list.indexOf(s.i);
  if (pos < 0) return -1;
  const next = pos + dir;
  return next >= 0 && next < list.length ? list[next] : -1;
}

function advance() {
  const nxt = adjacent(1);
  if (nxt >= 0) return go(nxt);
  if (sectionType === "mc") {
    sectionType = "essay";
    const first = qs.findIndex((q) => essay(q));
    if (first >= 0) return go(first);
  } else if (sectionType === "essay") {
    sectionType = "mc";
    const first = qs.findIndex((q) => !essay(q));
    if (first >= 0) return go(first);
  }
  return finish();
}

function beginQuiz(k, mode, count, minutes, shuffleQ, shuffleO) {
  const base = sets[k].qs;
  let idxs = base.map((_, i) => i);
  if (shuffleQ) idxs = shuffled(idxs);
  const take = count && count > 0 && count < idxs.length ? count : idxs.length;
  idxs = idxs.slice(0, take);

  let optOrder = null;
  if (shuffleO) {
    optOrder = {};
    idxs.forEach((origIdx, pos) => {
      const q = base[origIdx];
      if (!essay(q) && Array.isArray(q.o) && q.o.length) {
        optOrder[pos] = shuffled(q.o.map((_, i) => i));
      }
    });
  }

  const limit = minutes && minutes > 0 ? minutes * 60 * 1000 : 0;
  const nextState = {
    i: 0,
    answers: {},
    flags: {},
    elapsed: 0,
    mode: mode || "practice",
    order: idxs,
    optOrder,
    limit,
    deadline: limit ? Date.now() + limit : 0,
    attemptId: crypto.getRandomValues(new Uint32Array(4)).join("-"),
    updated: Date.now()
  };

  userStore[progressKey(k)] = JSON.stringify(nextState);
  if (modal && modal.open) modal.close();
  if (location.hash === "#" + k) load(k);
  else location.hash = k;
}

window.addEventListener("keydown", (e) => {
  if (!sets || !s || !qs || document.body.classList.contains("library")) return;
  if (modal && modal.open) return;
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

  if (e.key === "ArrowLeft") {
    const p = adjacent(-1);
    if (p >= 0) { e.preventDefault(); go(p); }
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    advance();
  } else if (!s.done && !essay(qs[s.i]) && (!s.deadline || Date.now() < s.deadline)) {
    const k = e.key.toUpperCase();
    let idx = letters.indexOf(k);
    if (idx < 0 && ["1", "2", "3", "4"].includes(e.key)) idx = Number(e.key) - 1;
    if (idx >= 0 && qs[s.i].o && idx < qs[s.i].o.length) {
      e.preventDefault();
      s.answers[s.i] = letters[idx];
      render();
    }
  }
});
