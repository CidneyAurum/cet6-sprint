/* ==========================================================================
   CET-6 考前 43 小时突击与写译表达小站交互脚本（纯原生 JS，支持 GitHub Pages & file://）
   ========================================================================== */

(function () {
  "use strict";

  const THEME_KEY = "cet6-sprint-theme-v1";
  const BANK_KEY = "cet6-sprint-bank-state-v1";
  const DRILL_DRAFT_KEY = "cet6-sprint-drill-drafts-v1";
  const DRILL_DONE_KEY = "cet6-sprint-drill-done-v1";
  const PATTERN_DONE_KEY = "cet6-sprint-pattern-done-v1";
  const CHECKLIST_KEY = "cet6-sprint-checklist-v1";

  /* 1. 亮/暗主题初始化与切换 */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const btn = document.getElementById("theme-btn");
    if (btn) {
      btn.setAttribute("aria-label", theme === "dark" ? "切换亮色模式" : "切换深色模式");
      btn.setAttribute("title", theme === "dark" ? "切换亮色模式" : "切换深色模式");
      btn.innerHTML = theme === "dark"
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
  }

  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(savedTheme);

  const themeBtn = document.getElementById("theme-btn");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }

  /* 2. 打印 / 导出 PDF */
  const printBtn = document.getElementById("print-btn");
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      document.querySelectorAll("details").forEach(d => d.setAttribute("open", ""));
      window.print();
    });
  }

  /* 3. 移动端侧边栏抽屉 */
  const sidebar = document.getElementById("sidebar");
  const scrim = document.getElementById("scrim");
  const menuBtn = document.getElementById("menu-btn");

  function setDrawer(open) {
    if (!sidebar || !scrim) return;
    sidebar.classList.toggle("is-open", open);
    scrim.classList.toggle("is-open", open);
  }
  if (menuBtn) menuBtn.addEventListener("click", () => setDrawer(!sidebar.classList.contains("is-open")));
  if (scrim) scrim.addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });

  /* 4. 顶部 & 侧栏双阅读进度条 + 回到顶部 */
  const barFill = document.getElementById("reading-fill");
  const miniBar = document.getElementById("minibar");
  const miniPct = document.getElementById("minipct");
  const backTop = document.getElementById("back-top");

  function updateScrollProgress() {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100)));
    if (barFill) barFill.style.width = pct + "%";
    if (miniBar) miniBar.style.width = pct + "%";
    if (miniPct) miniPct.textContent = pct + "%";
    if (backTop) backTop.classList.toggle("is-visible", window.scrollY > 520);
  }
  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("resize", updateScrollProgress, { passive: true });
  updateScrollProgress();
  if (backTop) backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* 5. 本章目录滚动高亮 */
  const tocLinks = Array.from(document.querySelectorAll(".toc-link"));
  if (tocLinks.length > 0 && "IntersectionObserver" in window) {
    const targets = tocLinks.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = "#" + entry.target.id;
          tocLinks.forEach(l => l.classList.toggle("is-active", l.getAttribute("href") === id));
        }
      });
    }, { rootMargin: "-70px 0px -65% 0px", threshold: 0 });
    targets.forEach(t => io.observe(t));
  }

  /* 6. 考前实时倒计时（目标：2026-12-12 15:00:00 +08:00） */
  const cdEl = document.getElementById("exam-countdown");
  if (cdEl) {
    const targetTs = new Date("2026-12-12T15:00:00+08:00").getTime();
    const tick = () => {
      const diff = targetTs - Date.now();
      if (diff <= 0) {
        cdEl.textContent = "已开考 · 沉着发挥，稳过 425+！";
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      const hrs = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      cdEl.textContent = `距 12.12 15:00 开考仅剩 ${hrs} 小时 ${String(mins).padStart(2, "0")} 分 ${String(secs).padStart(2, "0")} 秒`;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* 7. 首页 43 小时任务打卡 & 考前物资勾选持久化 */
  const checkInputs = Array.from(document.querySelectorAll("[data-check-id]"));
  if (checkInputs.length > 0) {
    let checks = {};
    try { checks = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || "{}"); } catch (_) {}
    const syncCheckCount = () => {
      const cntEl = document.getElementById("checklist-progress");
      const barEl = document.getElementById("checklist-bar");
      const done = checkInputs.filter(i => i.checked).length;
      const pct = Math.round((done / Math.max(1, checkInputs.length)) * 100);
      if (cntEl) cntEl.textContent = `已打卡 ${done} / ${checkInputs.length} 项（${pct}%）`;
      if (barEl) barEl.style.width = pct + "%";
    };
    checkInputs.forEach(inp => {
      const id = inp.getAttribute("data-check-id");
      inp.checked = !!checks[id];
      const lbl = inp.closest(".check-item");
      if (lbl) lbl.classList.toggle("is-checked", inp.checked);
      inp.addEventListener("change", () => {
        checks[id] = inp.checked;
        localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checks));
        if (lbl) lbl.classList.toggle("is-checked", inp.checked);
        syncCheckCount();
      });
    });
    syncCheckCount();
  }

  /* 8. 一键复制句式 / 模板按钮 */
  document.querySelectorAll("[data-copy]").forEach(btn => {
    btn.addEventListener("click", () => {
      const txt = btn.getAttribute("data-copy") || "";
      const done = () => {
        const prev = btn.textContent;
        btn.textContent = "✓ 已复制";
        btn.classList.add("is-copied");
        setTimeout(() => {
          btn.textContent = prev;
          btn.classList.remove("is-copied");
        }, 1200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done).catch(() => {
          const ta = document.createElement("textarea");
          ta.value = txt;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
          done();
        });
      } else {
        const ta = document.createElement("textarea");
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        done();
      }
    });
  });

  /* 9. 翻译词汇页「遮英文自测」开关 (ch05.html) */
  const maskBtn = document.getElementById("mask-en-btn");
  if (maskBtn) {
    maskBtn.addEventListener("click", () => {
      const on = document.body.classList.toggle("mask-en-mode");
      maskBtn.classList.toggle("is-active", on);
      maskBtn.textContent = on ? "👁 退出自测（显示全部英文）" : "🙈 开启遮英文自测（点击单项偷看）";
    });
    document.querySelectorAll(".en-mask").forEach(el => {
      el.addEventListener("click", () => el.classList.toggle("is-revealed"));
    });
  }

  /* 10. 作文 26 句式筛选 + 背熟标记 (ch02.html) */
  if (document.body.getAttribute("data-page") === "ch02") {
    const pCards = Array.from(document.querySelectorAll(".pattern-card"));
    const catChips = document.querySelectorAll("[data-pcat]");
    const lvlChips = document.querySelectorAll("[data-plvl]");
    const metaEl = document.getElementById("pattern-meta");
    let curCat = "all";
    let curLvl = "all";
    let doneMap = {};
    try { doneMap = JSON.parse(localStorage.getItem(PATTERN_DONE_KEY) || "{}"); } catch (_) {}

    const syncPatterns = () => {
      let shown = 0, done = 0;
      pCards.forEach(c => {
        const id = c.getAttribute("data-pid");
        const cat = c.getAttribute("data-cat");
        const lvl = c.getAttribute("data-lvl");
        const ok = !!doneMap[id];
        const show =
          (curCat === "all" || cat === curCat) &&
          (curLvl === "all" || (curLvl === "todo" ? !ok : lvl === curLvl));
        c.style.display = show ? "" : "none";
        if (show) { shown++; if (ok) done++; }
      });
      if (metaEl) metaEl.innerHTML = `当前显示 <strong>${shown}</strong> 个句式 · 已背熟 <strong>${done}</strong> / ${shown}`;
    };

    pCards.forEach(c => {
      const id = c.getAttribute("data-pid");
      const btn = c.querySelector(".master-btn");
      if (!btn) return;
      const syncOne = () => {
        const ok = !!doneMap[id];
        btn.classList.toggle("is-done", ok);
        btn.textContent = ok ? "✓ 已背熟" : "标记已背熟";
        c.classList.toggle("is-right", ok);
      };
      syncOne();
      btn.addEventListener("click", () => {
        doneMap[id] = !doneMap[id];
        localStorage.setItem(PATTERN_DONE_KEY, JSON.stringify(doneMap));
        syncOne();
        syncPatterns();
      });
    });

    catChips.forEach(b => b.addEventListener("click", () => {
      curCat = b.getAttribute("data-pcat");
      catChips.forEach(x => x.classList.toggle("is-active", x === b));
      syncPatterns();
    }));
    lvlChips.forEach(b => b.addEventListener("click", () => {
      curLvl = b.getAttribute("data-plvl");
      lvlChips.forEach(x => x.classList.toggle("is-active", x === b));
      syncPatterns();
    }));
    syncPatterns();
  }

  /* 11. 写译默写与实战演练工坊 (drill.html) — 带实时英文词数统计 */
  if (document.body.getAttribute("data-page") === "drill") {
    const chChips = document.querySelectorAll("[data-drill-cat]");
    const cards = Array.from(document.querySelectorAll(".bigq-card"));
    const metaText = document.getElementById("drill-meta-text");
    const resetBtn = document.getElementById("drill-reset");

    let drafts = {};
    let doneMap = {};
    try { drafts = JSON.parse(localStorage.getItem(DRILL_DRAFT_KEY) || "{}"); } catch (_) {}
    try { doneMap = JSON.parse(localStorage.getItem(DRILL_DONE_KEY) || "{}"); } catch (_) {}

    let curFilter = "all";

    function countEnglishWords(text) {
      const m = String(text || "").trim().match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
      return m ? m.length : 0;
    }

    function updateWordBadge(card, text) {
      const wcEl = card.querySelector(".word-count");
      if (!wcEl) return;
      const wc = countEnglishWords(text);
      const mode = wcEl.getAttribute("data-wc-mode") || "essay";
      if (mode === "essay") {
        let hint = "";
        wcEl.classList.remove("wc-ok", "wc-warn");
        if (wc >= 150 && wc <= 200) { hint = " · ✓ 达标 (150–200)"; wcEl.classList.add("wc-ok"); }
        else if (wc > 200) { hint = " · 略超 200 词"; wcEl.classList.add("wc-warn"); }
        else if (wc > 0) { hint = ` · 距 150 词还差 ${150 - wc} 词`; }
        wcEl.textContent = `当前英文词数：${wc}${hint}`;
      } else {
        wcEl.textContent = `当前英文词数：${wc}`;
      }
    }

    function updateView() {
      let visible = 0, mastered = 0;
      cards.forEach(c => {
        const cat = c.getAttribute("data-cat");
        const id = c.getAttribute("data-id");
        const show =
          curFilter === "all" ||
          (curFilter === "todo" && !doneMap[id]) ||
          cat === curFilter;
        c.style.display = show ? "" : "none";
        if (show) { visible++; if (doneMap[id]) mastered++; }
      });
      if (metaText) metaText.innerHTML = `当前显示 <strong>${visible}</strong> 项演练 · 已完成 <strong>${mastered}</strong> / ${visible}`;
    }

    cards.forEach(c => {
      const id = c.getAttribute("data-id");
      const ta = c.querySelector(".bigq-editor");
      const mbtn = c.querySelector(".master-btn");
      if (ta) {
        if (drafts[id]) ta.value = drafts[id];
        updateWordBadge(c, ta.value);
        ta.addEventListener("input", () => {
          drafts[id] = ta.value;
          localStorage.setItem(DRILL_DRAFT_KEY, JSON.stringify(drafts));
          updateWordBadge(c, ta.value);
        });
      }
      if (mbtn) {
        const syncBtn = () => {
          const ok = !!doneMap[id];
          mbtn.classList.toggle("is-done", ok);
          mbtn.textContent = ok ? "✓ 已练熟" : "标记已练熟";
          c.classList.toggle("is-right", ok);
        };
        syncBtn();
        mbtn.addEventListener("click", () => {
          doneMap[id] = !doneMap[id];
          localStorage.setItem(DRILL_DONE_KEY, JSON.stringify(doneMap));
          syncBtn();
          updateView();
        });
      }
    });

    chChips.forEach(btn => btn.addEventListener("click", () => {
      curFilter = btn.getAttribute("data-drill-cat");
      chChips.forEach(b => b.classList.toggle("is-active", b === btn));
      updateView();
    }));

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (confirm("确定要清空全部默写草稿与完成进度吗？")) {
          drafts = {}; doneMap = {};
          localStorage.removeItem(DRILL_DRAFT_KEY);
          localStorage.removeItem(DRILL_DONE_KEY);
          cards.forEach(c => {
            const ta = c.querySelector(".bigq-editor");
            if (ta) { ta.value = ""; updateWordBadge(c, ""); }
            const mbtn = c.querySelector(".master-btn");
            if (mbtn) { mbtn.classList.remove("is-done"); mbtn.textContent = "标记已练熟"; }
            c.classList.remove("is-right");
          });
          updateView();
        }
      });
    }
    updateView();
  }

  /* 12. 互动真题与避坑自测题库引擎 (bank.html) */
  if (document.body.getAttribute("data-page") === "bank" && Array.isArray(window.CET6_BANK)) {
    const ALL_Q = window.CET6_BANK;
    const chRow = document.getElementById("bank-ch-chips");
    const srcRow = document.getElementById("bank-src-chips");
    const metaEl = document.getElementById("bank-meta-text");
    const listEl = document.getElementById("bank-list");
    const resetBtn = document.getElementById("bank-reset");

    let curCat = "all";
    let curMode = "all";
    let state = {};
    try { state = JSON.parse(localStorage.getItem(BANK_KEY) || "{}"); } catch (_) {}
    const saveState = () => localStorage.setItem(BANK_KEY, JSON.stringify(state));

    const CAT_LABELS = [
      ["all", "全部自测"],
      ["err", "写译避坑排雷"],
      ["p1", "仔阅1·正念经济(46-50)"],
      ["p2", "仔阅2·验证码图灵(51-55)"],
      ["sb", "长篇匹配·红绿灯(36-45)"]
    ];

    const MODE_LABELS = [
      ["all", "全部状态"],
      ["todo", "只看未做"],
      ["wrong", "只看错题"]
    ];

    function escapeHtml(str) {
      return String(str).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    }

    function getFiltered() {
      return ALL_Q.filter(q => {
        if (curCat !== "all" && q.cat !== curCat) return false;
        if (curMode === "todo" && state[q.id]) return false;
        if (curMode === "wrong" && (!state[q.id] || state[q.id].correct)) return false;
        return true;
      });
    }

    function renderChips() {
      chRow.innerHTML = CAT_LABELS.map(([k, lbl]) => {
        const cnt = k === "all" ? ALL_Q.length : ALL_Q.filter(q => q.cat === k).length;
        return `<button class="chip ${curCat === k ? "is-active" : ""}" data-cat="${k}">${lbl} <span class="cnt">${cnt}</span></button>`;
      }).join("");

      const wrongCnt = ALL_Q.filter(q => state[q.id] && !state[q.id].correct).length;
      srcRow.innerHTML = MODE_LABELS.map(([k, lbl]) => {
        const extra = k === "wrong" ? ` <span class="cnt">${wrongCnt}</span>` : "";
        return `<button class="chip ${curMode === k ? "is-active" : ""}" data-mode="${k}">${lbl}${extra}</button>`;
      }).join("");

      chRow.querySelectorAll("[data-cat]").forEach(b => b.addEventListener("click", () => {
        curCat = b.getAttribute("data-cat");
        renderAll();
      }));
      srcRow.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
        curMode = b.getAttribute("data-mode");
        renderAll();
      }));
    }

    function renderList() {
      const qs = getFiltered();
      const done = qs.filter(q => state[q.id]).length;
      const right = qs.filter(q => state[q.id] && state[q.id].correct).length;
      const acc = done ? Math.round((right / done) * 100) : 0;
      metaEl.innerHTML = `当前 <strong>${qs.length}</strong> 题 · 已做 <strong>${done}</strong> · 答对 <strong>${right}</strong>（正确率 ${acc}%）`;

      if (qs.length === 0) {
        listEl.innerHTML = '<div class="callout callout-note">当前筛选条件下暂无题目（点「只看错题」为空说明暂未做错，继续保持！）。</div>';
        return;
      }

      const LETTERS = ["A", "B", "C", "D"];
      listEl.innerHTML = qs.map((q, idx) => {
        const st = state[q.id];
        const cardCls = st ? (st.correct ? "qcard is-right" : "qcard is-wrong") : "qcard";
        const statusHtml = st
          ? (st.correct ? '<span class="qstatus ok">✓ 答对</span>' : '<span class="qstatus bad">✗ 答错</span>')
          : "";

        let bodyHtml = "";
        if (q.type === "match") {
          const letters = q.letters || ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R"];
          bodyHtml = `<div class="match-grid">${letters.map(L => {
            let cls = "match-btn";
            if (st) {
              if (L === q.ans) cls += " is-correct";
              else if (st.val === L) cls += " is-wrong-pick";
            }
            return `<button class="${cls}" data-qid="${q.id}" data-opt="${L}" ${st ? "disabled" : ""}>${L}</button>`;
          }).join("")}</div>`;
        } else {
          bodyHtml = `<div class="qopts">${q.opts.map((opt, oi) => {
            const L = LETTERS[oi];
            let cls = "qopt";
            let tag = "";
            if (st) {
              if (L === q.ans) {
                cls += " is-correct";
                tag = st.val === L ? "你的选择 ✓" : "正确答案";
              } else if (st.val === L) {
                cls += " is-wrong-pick";
                tag = "你的选择 ✗";
              }
            }
            return `<button class="${cls}" data-qid="${q.id}" data-opt="${L}" ${st ? "disabled" : ""}>
              <span class="qopt-letter">${L}</span>
              <span>${escapeHtml(opt)}</span>
              ${tag ? `<span class="qopt-tag">${tag}</span>` : ""}
            </button>`;
          }).join("")}</div>`;
        }

        const explainHtml = st
          ? `<div class="qexplain"><strong>标准答案：${escapeHtml(q.ans)}</strong><br>${escapeHtml(q.exp)}</div>`
          : "";

        return `<article class="${cardCls}" id="card-${q.id}">
          <div class="qhead">
            <div class="qmeta-left">
              <span class="qnum">${String(idx + 1).padStart(2, "0")}</span>
              <span class="qtype">${escapeHtml(q.tag)}</span>
              <span class="qsrc">${escapeHtml(q.src)}</span>
            </div>
            ${statusHtml}
          </div>
          <div class="qstem">${escapeHtml(q.q)}</div>
          ${bodyHtml}
          ${explainHtml}
        </article>`;
      }).join("");

      listEl.querySelectorAll("[data-opt]").forEach(btn => {
        btn.addEventListener("click", () => {
          const qid = btn.getAttribute("data-qid");
          const opt = btn.getAttribute("data-opt");
          const q = ALL_Q.find(x => x.id === qid);
          if (!q || state[qid]) return;
          state[qid] = { val: opt, correct: opt === q.ans };
          saveState();
          renderAll();
        });
      });
    }

    function renderAll() { renderChips(); renderList(); }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (confirm("确定要清空所有自测作答记录吗？")) {
          state = {};
          saveState();
          renderAll();
        }
      });
    }
    renderAll();
  }
})();
