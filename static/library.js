let libraryFilter = "all";

function getPins() {
  try {
    return JSON.parse(userStore.getItem("pins") || "[]");
  } catch (_) {
    return [];
  }
}

function pinSet(k) {
  const pins = getPins();
  const idx = pins.indexOf(k);
  if (idx >= 0) pins.splice(idx, 1);
  else pins.push(k);
  userStore.setItem("pins", JSON.stringify(pins));
  cards();
}

function stateOf(k, ch) {
  try {
    return JSON.parse(userStore[progressKey(k, ch)] || "null");
  } catch (_) {
    return null;
  }
}

function statusOf(k) {
  const active = currentChapter(k);
  const keys = [""].concat(chapterList(k).map((c) => c.key));
  const activeState = stateOf(k, active);
  if (activeState && !activeState.done && activeState.answers && Object.keys(activeState.answers).length > 0) return "doing";
  for (const ch of keys) {
    const st = stateOf(k, ch);
    if (st && !st.done && st.answers && Object.keys(st.answers).length > 0) return "doing";
  }
  if (activeState && activeState.done) return "done";
  for (const ch of keys) {
    const st = stateOf(k, ch);
    if (st && st.done) return "done";
  }
  return "new";
}

function formatViDate() {
  try {
    const s = new Date().toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    return s.charAt(0).toUpperCase() + s.slice(1);
  } catch (_) {
    return new Date().toLocaleDateString();
  }
}

function weeklySummary() {
  const records = getRecords();
  const now = new Date();
  const days = [];
  let totalSub = 0, totalQ = 0, totalMs = 0;

  for (let d = 6; d >= 0; d--) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d);
    const key = dt.getFullYear() + "-" + dt.getMonth() + "-" + dt.getDate();
    const label = String(dt.getDate()).padStart(2, "0") + "/" + String(dt.getMonth() + 1).padStart(2, "0");
    days.push({ key, label, count: 0 });
  }

  const dayMap = Object.fromEntries(days.map((x) => [x.key, x]));
  records.forEach((r) => {
    const dt = new Date(r.doneAt);
    const key = dt.getFullYear() + "-" + dt.getMonth() + "-" + dt.getDate();
    if (dayMap[key]) {
      dayMap[key].count++;
      totalSub++;
      totalQ += r.answered || 0;
      totalMs += r.elapsed || 0;
    }
  });

  const maxC = Math.max(1, ...days.map((x) => x.count));
  const bars = days
    .map((x) => {
      const h = x.count ? Math.max(8, Math.round((x.count / maxC) * 44)) : 3;
      return `<div title="${x.count} lượt"><small>${x.count}</small><div style="height:${h}px"></div>${x.label}</div>`;
    })
    .join("");

  return { bars, totalSub, totalQ, minutes: Math.round(totalMs / 60000) };
}

function library() {
  document.body.classList.add("library");
  $("#lib").className = "active";
  $("#study").className = "";
  $("#study").hidden = !id;

  const keys = Object.keys(sets || {});
  const subjects = [...new Set(keys.map((k) => subjectOf(sets[k])))];
  const doneCount = keys.filter((k) => statusOf(k) === "done" || attemptCount(k) > 0).length;
  const wk = weeklySummary();

  $("main").innerHTML = `
<div class="scenery"><div>
  <div class="group date">${icon("calendar-days")}${esc(formatViDate())}</div>
  <h1>Góc học tập</h1>
  <p>${keys.length} đề ôn tập · ${subjects.length} môn học · ${doneCount} đề đã hoàn thành · Chế độ Offline</p>
</div></div>
<div class="week">
  <div><b>7 ngày gần đây</b><p>${wk.totalSub} lượt nộp · ${wk.totalQ} câu đã làm · ${wk.minutes} phút</p></div>
  <div class="chart">${wk.bars}</div>
  <button onclick="historyBox()">${icon("history")}Lịch sử làm bài</button>
</div>
<div class="tools">
  <h2>Thư viện đề</h2>
  <div class="group">
    <label class="group search">${icon("search")}<input id="term" type="search" aria-label="Tìm đề" placeholder="Tìm tên đề, môn học…" oninput="cards()"></label>
    <select id="kind" aria-label="Loại bài" onchange="cards()">
      <option value="">Mọi dạng bài</option>
      <option value="mc">Có trắc nghiệm</option>
      <option value="essay">Có tự luận</option>
      <option value="mixed">Đề hỗn hợp</option>
    </select>
    <select id="subject" aria-label="Môn học" onchange="cards()">
      <option value="">Tất cả môn học</option>
      ${subjects.map((sb) => `<option value="${esc(sb)}">${esc(sb)}</option>`).join("")}
    </select>
  </div>
</div>
<div class="filters" id="filterBar"></div>
<div class="cards" id="cardGrid"></div>`;

  lucide.createIcons();
  cards();
}

function cards() {
  const keys = Object.keys(sets || {});
  const pins = getPins();
  const term = ($("#term") && $("#term").value || "").trim().toLowerCase();
  const kind = ($("#kind") && $("#kind").value) || "";
  const subj = ($("#subject") && $("#subject").value) || "";

  const counts = { all: keys.length, doing: 0, done: 0, new: 0, pin: 0 };
  keys.forEach((k) => {
    const st = statusOf(k);
    if (st === "doing") counts.doing++;
    else if (st === "done" || attemptCount(k) > 0) counts.done++;
    else counts.new++;
    if (pins.includes(k)) counts.pin++;
  });

  if ($("#filterBar")) {
    $("#filterBar").innerHTML = [
      ["all", "Tất cả", counts.all],
      ["doing", "Đang làm", counts.doing],
      ["done", "Đã nộp bài", counts.done],
      ["new", "Chưa làm", counts.new],
      ["pin", "Đã ghim", counts.pin]
    ]
      .map(([v, label, n]) => `<button aria-pressed="${libraryFilter === v}" onclick="libraryFilter='${v}';cards()">${label}<b>${n}</b></button>`)
      .join("");
  }

  const list = keys.filter((k) => {
    const sObj = sets[k];
    const sb = subjectOf(sObj);
    const mc = totalMC(sObj.qs);
    const es = sObj.qs.length - mc;
    const st = statusOf(k);
    const hasDone = st === "done" || attemptCount(k) > 0;

    if (term && !(sObj.name.toLowerCase().includes(term) || sb.toLowerCase().includes(term))) return false;
    if (subj && sb !== subj) return false;
    if (kind === "mc" && !mc) return false;
    if (kind === "essay" && !es) return false;
    if (kind === "mixed" && !(mc && es)) return false;

    if (libraryFilter === "doing" && st !== "doing") return false;
    if (libraryFilter === "done" && !hasDone) return false;
    if (libraryFilter === "new" && (st === "doing" || hasDone)) return false;
    if (libraryFilter === "pin" && !pins.includes(k)) return false;
    return true;
  });

  if (!$("#cardGrid")) return;
  if (!list.length) {
    $("#cardGrid").innerHTML = `<p class="muted">Không tìm thấy đề phù hợp.</p>`;
    return;
  }

  $("#cardGrid").innerHTML = list
    .map((k) => {
      const sObj = sets[k];
      const sb = subjectOf(sObj);
      const meta = subjectMeta(sb);
      const pinned = pins.includes(k);
      const mc = totalMC(sObj.qs);
      const es = sObj.qs.length - mc;
      const st = stateOf(k, currentChapter(k));
      const chs = chapterList(k);
      const activeCh = currentChapter(k);
      const doneAttempts = attemptCount(k);

      let statusText = "Chưa làm";
      let cta = "Bắt đầu ôn tập";
      if (st && st.done) {
        if (mc > 0) {
          const items = ordered(k, st);
          const right = items.filter((q, j) => !essay(q) && q.a === st.answers[j]).length;
          statusText = `${activeCh ? chapterLabel(activeCh, k) + " · " : ""}Đã nộp · ${right}/${totalMC(items)} đúng`;
        } else {
          statusText = "Đã hoàn thành";
        }
        cta = "Xem lại bài";
      } else if (st && st.answers && Object.keys(st.answers).length) {
        const totalInView = (st.order && st.order.length) || (activeCh ? chapterIndices(k, activeCh).length : sObj.qs.length);
        statusText = `${activeCh ? chapterLabel(activeCh, k) + " · " : ""}Đang làm · ${Object.keys(st.answers).length}/${totalInView}`;
        cta = "Tiếp tục làm";
      } else if (activeCh) {
        statusText = `${chapterLabel(activeCh, k)} · Chưa làm`;
      }

      const chapterHtml = chs.length
        ? `<div class="chapterPills" aria-label="Ôn theo chương">
            <button type="button" aria-pressed="${activeCh === ""}" onclick="openChapter('${k}','')">Tất cả · ${sObj.qs.length}</button>
            ${chs
              .map((ch) => {
                const cst = stateOf(k, ch.key);
                const prog = cst && cst.done
                  ? " ✓"
                  : cst && cst.answers && Object.keys(cst.answers).length
                    ? ` (${Object.keys(cst.answers).length}/${ch.count})`
                    : "";
                return `<button type="button" aria-pressed="${activeCh === ch.key}" onclick="openChapter('${k}','${esc(ch.key)}')">${esc(ch.label)} · ${ch.count}${prog}</button>`;
              })
              .join("")}
          </div>`
        : "";

      return `<article>
        <div class="subject" style="--ink:${meta.ink};--paper:${meta.paper}">
          ${icon(meta.icon)}${esc(sb)}
          <button class="pin" title="${pinned ? "Bỏ ghim" : "Ghim đề"}" aria-label="Ghim ${esc(sObj.name)}" aria-pressed="${pinned}" onclick="pinSet('${k}')">${icon("star")}</button>
        </div>
        <h2>${esc(sObj.name)}</h2>
        <div class="badges">
          ${mc ? `<span class="mcBadge">${icon("list-checks")}Trắc nghiệm · ${mc}</span>` : ""}
          ${es ? `<span class="essayBadge">${icon("pen-line")}Tự luận · ${es}</span>` : ""}
        </div>
        <small>${sObj.qs.length} câu · <span data-attempts="${k}" title="Số lần đã nộp bài trên trình duyệt này">${doneAttempts} lượt làm</span></small>
        ${chapterHtml}
        <div class="quick">
          <button onclick="configQuiz('${k}')">Trộn đề · Thi thử</button>
          <button onclick="historyBox('${k}')">Lịch sử</button>
        </div>
        <footer>
          <div>${esc(statusText)}</div>
          <button onclick="location.hash='${k}'">${cta}${icon("arrow-right")}</button>
        </footer>
      </article>`;
    })
    .join("");

  lucide.createIcons();
}

function configQuiz(k) {
  const sObj = sets[k];
  const chs = chapterList(k);
  const activeCh = currentChapter(k);
  const maxFor = (ch) => (ch ? chapterIndices(k, ch).length : sObj.qs.length);
  const n0 = maxFor(activeCh);
  const chapterSelect = chs.length
    ? `<label>Phạm vi chương
        <select name="chapter">
          <option value="" ${activeCh === "" ? "selected" : ""}>Tất cả (${sObj.qs.length} câu)</option>
          ${chs
            .map(
              (ch) =>
                `<option value="${esc(ch.key)}" ${activeCh === ch.key ? "selected" : ""}>${esc(ch.label)} (${ch.count} câu)</option>`
            )
            .join("")}
        </select>
      </label>`
    : "";
  pop(
    "Tùy chọn lượt mới · " + esc(sObj.name),
    `<form id="quizcfg">
      ${chapterSelect}
      <label>Chế độ
        <select name="mode">
          <option value="practice">Ôn tập (không giới hạn thời gian)</option>
          <option value="random">Trộn đề</option>
          <option value="exam">Thi thử (có tính giờ)</option>
        </select>
      </label>
      <label><span id="cfgCountLabel">Số câu (tối đa ${n0})</span>
        <input name="count" type="number" min="1" max="${n0}" value="${n0}">
      </label>
      <label>Thời gian làm bài (phút, 0 = không giới hạn)
        <input name="minutes" type="number" min="0" max="300" value="0">
      </label>
      <label class="row toggle">Trộn thứ tự câu hỏi<input name="shuffleQ" type="checkbox" checked></label>
      <label class="row toggle">Trộn thứ tự đáp án A/B/C/D<input name="shuffleO" type="checkbox"></label>
      <button class="wide primary" style="margin-top:12px">Bắt đầu</button>
    </form>`
  );
  const form = $("#quizcfg");
  const getMax = () => maxFor(form.elements.chapter ? form.elements.chapter.value : "");
  if (form.elements.chapter) {
    form.elements.chapter.onchange = () => {
      const m = getMax();
      const lbl = $("#cfgCountLabel");
      if (lbl) lbl.textContent = `Số câu (tối đa ${m})`;
      form.elements.count.max = m;
      form.elements.count.value = m;
      if (form.elements.mode.value === "exam") {
        form.elements.minutes.value = Math.max(10, Math.min(90, Math.round(m * 0.5)));
      }
    };
  }
  form.elements.mode.onchange = () => {
    const m = getMax();
    if (form.elements.mode.value === "exam" && Number(form.elements.minutes.value) === 0) {
      form.elements.minutes.value = Math.max(10, Math.min(90, Math.round(m * 0.5)));
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const ch = form.elements.chapter ? form.elements.chapter.value : "";
    const m = maxFor(ch);
    const mode = form.elements.mode.value;
    const count = Math.min(m, Math.max(1, Number(form.elements.count.value) || m));
    const minutes = Number(form.elements.minutes.value) || 0;
    const shuffleQ = form.elements.shuffleQ.checked;
    const shuffleO = form.elements.shuffleO.checked;
    beginQuiz(k, mode, count, minutes, shuffleQ, shuffleO, ch);
  };
}

function historyBox(k) {
  const list = getRecords().filter((r) => !k || r.id === k);
  const title = k && sets[k] ? "Lịch sử · " + esc(sets[k].name) : "Lịch sử làm bài";
  if (!list.length) {
    return pop(title, `<p class="muted">Chưa có lượt nộp bài nào trên trình duyệt này.</p><button class="wide primary" onclick="modal.close()">Đóng</button>`);
  }
  const rows = list
    .slice(0, 50)
    .map((r) => {
      const dt = new Date(r.doneAt).toLocaleString("vi-VN");
      const score = r.mc ? `${r.right}/${r.mc} đúng · ${((10 * r.right) / r.mc).toFixed(2)}/10` : `${r.written}/${r.total} tự luận`;
      return `<div class="historyRow">
        <b>${esc(r.name)}</b> · <span class="muted">${esc(modeNames[r.mode] || "Ôn tập")}</span>
        <p>${esc(score)} · ${duration(r.elapsed)} · ${esc(dt)}</p>
      </div>`;
    })
    .join("");
  pop(title, `<div style="max-height:55vh;overflow:auto">${rows}</div><button class="wide primary" style="margin-top:12px" onclick="modal.close()">Đóng</button>`);
}
