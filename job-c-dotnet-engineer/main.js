/* =========================================================
   網頁 C：.NET 工程師｜互動與圖表
   - 不依賴任何外部函式庫，圖表都用原生 JS 產生 inline SVG
   - 所有數字皆出自 content/facts.md（2.3 節、5.1 節）
   - 使用者設定「減少動態」時：不打字、不做進場動畫，直接顯示完整內容
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------- 小工具 ---------- */

  // 建立 SVG 元素並設定屬性，可直接附加到父元素
  function svgEl(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(node);
    return node;
  }

  // 數字加千分位（1167 → 1,167）
  function fmt(n) { return n.toLocaleString('en-US'); }

  // 元素進入畫面時執行一次 callback；減少動態或舊瀏覽器則立即執行
  function onVisible(target, callback) {
    if (!target) return;
    if (reduceMotion || !('IntersectionObserver' in window)) { callback(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { io.disconnect(); callback(); }
      });
    // 用 threshold 0＋底部內縮 10%：只要元素頂端進入畫面下緣上方一點就觸發。
    // 不用比例門檻（例如 0.2），因為手機上很高的區塊可能永遠達不到 20% 可見，內容會一直隱藏。
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    io.observe(target);
  }

  /* ---------- 共用提示框 ---------- */
  var tip = document.getElementById('tooltip');

  function showTip(html, evt) {
    tip.innerHTML = html;
    tip.hidden = false;
    // 提示框放在滑鼠右下方，超出視窗時改到左側
    var x = evt.clientX + 14, y = evt.clientY + 14;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > window.innerWidth - 8) x = evt.clientX - w - 14;
    if (y + h > window.innerHeight - 8) y = evt.clientY - h - 14;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  function hideTip() { tip.hidden = true; }

  /* =========================================================
     資料（出自 content/facts.md）
     ========================================================= */

  // LabelForge 各測試專案的 [TestMethod] 數；gate＝是否有 ≥ 85% 覆蓋率門檻（facts 2.3）
  var TESTS = [
    { name: 'App', n: 303, gate: false },
    { name: 'Core', n: 272, gate: true },
    { name: 'Printing', n: 130, gate: false },
    { name: 'Rendering', n: 113, gate: true },
    { name: 'Data', n: 67, gate: true },
    { name: 'Data.Sql', n: 62, gate: false },
    { name: 'Licensing', n: 56, gate: true },
    { name: 'PrinterLanguages', n: 56, gate: true },
    { name: 'Rendering.Wpf', n: 53, gate: false },
    { name: 'Barcodes', n: 27, gate: true },
    { name: 'Pdf', n: 27, gate: false },
    { name: 'UiTests', n: 1, gate: false }
  ];

  // LabelForge 每日 commit 數與涉及階段（facts 5.1）；short 是圖上顯示的精簡版
  var COMMITS = [
    { day: '11-28', n: 26, short: '0–5・6A・6B', stages: '階段 0、1、2、3、4、5、6A、6B' },
    { day: '11-29', n: 8, short: '6B・7A', stages: '階段 6B、7A' },
    { day: '11-30', n: 13, short: '7A・7B・8–10', stages: '階段 7A、7B、8、9、10' },
    { day: '12-01', n: 6, short: '10・6C', stages: '階段 10、6C' },
    { day: '12-02', n: 5, short: '7C・文件', stages: '階段 7C（另 3 筆文件 commit）' },
    { day: '12-03', n: 3, short: '11・12', stages: '階段 11、12' }
  ];

  // LabelForge 架構：x＝節點中心、row＝層（0 在最上）、deps＝csproj 的全部 ProjectReference（facts 5.1）
  var NODES = [
    { id: 'App', x: 470, row: 0, deps: ['Printing', 'Pdf', 'Data', 'Data.Sql', 'Licensing', 'Rendering.Wpf'] },
    { id: 'Printing', x: 200, row: 1, deps: ['Rendering.Wpf', 'PrinterLanguages'] },
    { id: 'Rendering.Wpf', x: 90, row: 2, deps: ['Rendering'] },
    { id: 'PrinterLanguages', x: 255, row: 2, deps: ['Rendering'] },
    { id: 'Pdf', x: 420, row: 2, deps: ['Rendering'] },
    { id: 'Rendering', x: 255, row: 3, deps: ['Core', 'Barcodes'] },
    { id: 'Data.Sql', x: 740, row: 3, deps: ['Data'] },
    { id: 'Barcodes', x: 255, row: 4, deps: ['Core'] },
    { id: 'Licensing', x: 570, row: 4, deps: ['Core'] },
    { id: 'Data', x: 740, row: 4, deps: ['Core'] },
    { id: 'Core', x: 470, row: 5, deps: [] }
  ];
  // 可由其他箭頭推得的直接參考，圖上不畫（避免線條穿過方塊），但說明文字仍會列出
  var HIDDEN_EDGES = ['App>Data', 'App>Rendering.Wpf', 'Rendering>Core'];

  // 由測試資料查出各專案的測試數與是否有門檻
  function testInfo(id) {
    for (var i = 0; i < TESTS.length; i++) if (TESTS[i].name === id) return TESTS[i];
    return null;
  }

  /* =========================================================
     1. 終端機打字效果
     ========================================================= */
  function initTerminal() {
    var pre = document.getElementById('terminal');
    if (!pre || reduceMotion) return; // 減少動態：保留 HTML 原本的完整內容

    // 移除各行之間的換行文字節點，改由每行 display:block 換行
    Array.prototype.slice.call(pre.childNodes).forEach(function (node) {
      if (node.nodeType === 3 && !node.textContent.trim()) pre.removeChild(node);
    });
    var lines = Array.prototype.slice.call(pre.querySelectorAll('.ln'));

    // 記下每一行「提示字元之後要打的文字」，先全部藏起來
    var jobs = lines.map(function (line) {
      line.style.display = 'block';
      var job = { el: line, isCmd: line.classList.contains('cmd'), text: '' };
      if (job.isCmd) {
        // 指令列：保留 PS 提示字元與游標，其餘文字改為逐字打出
        Array.prototype.slice.call(line.childNodes).forEach(function (child) {
          if (child.nodeType === 3) { job.text += child.textContent; line.removeChild(child); }
        });
        job.textNode = document.createTextNode('');
        var ps = line.querySelector('.ps');
        line.insertBefore(job.textNode, ps.nextSibling);
      }
      line.hidden = true;
      return job;
    });

    pre.setAttribute('aria-busy', 'true');
    var i = 0, stopped = false;
    // 列印前：停止打字，直接顯示所有行的完整內容（避免印出打到一半的指令）
    window.addEventListener('beforeprint', function () {
      stopped = true;
      jobs.forEach(function (j) { j.el.hidden = false; if (j.textNode) j.textNode.textContent = j.text; });
      pre.removeAttribute('aria-busy');
    });
    function next() {
      if (stopped) return;
      if (i >= jobs.length) { pre.removeAttribute('aria-busy'); return; }
      var job = jobs[i++];
      job.el.hidden = false;
      if (!job.isCmd || !job.text) { setTimeout(next, 260); return; }
      // 逐字打出指令
      var k = 0;
      (function type() {
        if (stopped) return;
        job.textNode.textContent = job.text.slice(0, ++k);
        if (k < job.text.length) setTimeout(type, 22 + Math.random() * 30);
        else setTimeout(next, 420);
      })();
    }
    setTimeout(next, 500);
  }

  /* =========================================================
     2. 分層架構圖
     ========================================================= */
  function initArch() {
    var svg = document.getElementById('arch-chart');
    if (!svg) return;
    var status = document.getElementById('arch-status');
    var defaultStatus = status.textContent;
    var W = 150, H = 44, ROW_TOP = [20, 100, 180, 260, 340, 420];

    // 依 id 建立查表，並算出「被誰參考」
    var byId = {};
    NODES.forEach(function (n) { byId[n.id] = n; n.usedBy = []; });
    NODES.forEach(function (n) { n.deps.forEach(function (d) { byId[d].usedBy.push(n.id); }); });

    // 先畫連線（在下層），每條線＝直線＋箭頭三角形
    var edgeLayer = svgEl('g', {}, svg);
    var edges = [];
    NODES.forEach(function (n) {
      n.deps.forEach(function (d) {
        if (HIDDEN_EDGES.indexOf(n.id + '>' + d) >= 0) return;
        var t = byId[d];
        var x1 = n.x, y1 = ROW_TOP[n.row] + H, x2 = t.x, y2 = ROW_TOP[t.row] - 2;
        var g = svgEl('g', { 'class': 'edge' }, edgeLayer);
        // 線條在箭頭底部結束，避免線頭穿出三角形
        var ang = Math.atan2(y2 - y1, x2 - x1), len = 9;
        var bx = x2 - Math.cos(ang) * len, by = y2 - Math.sin(ang) * len;
        svgEl('line', { x1: x1, y1: y1, x2: bx, y2: by }, g);
        var wing = 4.5, px = Math.sin(ang) * wing, py = -Math.cos(ang) * wing;
        svgEl('polygon', { points: [x2, y2, bx + px, by + py, bx - px, by - py].join(' ') }, g);
        g.style.setProperty('--d', (0.75 + t.row * 0.08) + 's');
        edges.push({ from: n.id, to: d, el: g });
      });
    });

    // 再畫節點：專案名稱＋測試數；有覆蓋率門檻者用虛線框
    var nodeEls = {};
    NODES.forEach(function (n) {
      var info = testInfo(n.id);
      var g = svgEl('g', {
        'class': 'node' + (info && info.gate ? ' gate' : ''),
        tabindex: '0',
        'aria-label': n.id
      }, svg);
      g.style.setProperty('--d', (n.row * 0.12) + 's');
      var y = ROW_TOP[n.row];
      svgEl('rect', { x: n.x - W / 2, y: y, width: W, height: H, rx: 5 }, g);
      svgEl('text', { 'class': 'name', x: n.x, y: y + 19, 'text-anchor': 'middle' }, g).textContent = n.id;
      svgEl('text', { 'class': 'sub', x: n.x, y: y + 35, 'text-anchor': 'middle' }, g)
        .textContent = info ? fmt(info.n) + ' 個測試' + (info.gate ? '・≥85%' : '') : '';
      nodeEls[n.id] = g;

      // 滑入／取得焦點：高亮自己、依賴的（藍）、被誰依賴（橘）
      function focusNode() {
        svg.classList.add('is-focus');
        g.classList.add('hl', 'self');
        edges.forEach(function (e) {
          if (e.from === n.id) { e.el.classList.add('hl', 'hl-out'); nodeEls[e.to].classList.add('hl'); }
          if (e.to === n.id) { e.el.classList.add('hl', 'hl-in'); nodeEls[e.from].classList.add('hl'); }
        });
        status.textContent = n.id + '：參考 ' + (n.deps.length ? n.deps.join('、') : '（無，最底層）') +
          '；被 ' + (n.usedBy.length ? n.usedBy.join('、') : '（無，最上層）') + ' 參考' +
          (info ? '・' + fmt(info.n) + ' 個測試' + (info.gate ? '・有 ≥ 85% 覆蓋率門檻' : '') : '') + '。';
      }
      function blurNode() {
        svg.classList.remove('is-focus');
        svg.querySelectorAll('.hl, .self, .hl-out, .hl-in').forEach(function (x) {
          x.classList.remove('hl', 'self', 'hl-out', 'hl-in');
        });
        status.textContent = defaultStatus;
      }
      g.addEventListener('mouseenter', focusNode);
      g.addEventListener('focus', focusNode);
      g.addEventListener('mouseleave', blurNode);
      g.addEventListener('blur', blurNode);
    });

    // 進場：節點依層級由上而下出現，再畫出連線
    onVisible(svg, function () { svg.classList.add('is-in'); });
  }

  /* =========================================================
     3. 長條圖共用：圓角只在資料端（4px），底端貼齊基準線
     ========================================================= */
  // 水平長條：左端方角（基準線）、右端圓角
  function hBarPath(x, y, w, h, r) {
    r = Math.min(r, w, h / 2);
    return 'M' + x + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) +
      'V' + (y + h - r) + 'Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) + 'H' + x + 'Z';
  }
  // 垂直長條：底端方角（基準線）、頂端圓角
  function vBarPath(x, base, w, h, r) {
    r = Math.min(r, h, w / 2);
    var top = base - h;
    return 'M' + x + ' ' + base + 'V' + (top + r) + 'Q' + x + ' ' + top + ' ' + (x + r) + ' ' + top +
      'H' + (x + w - r) + 'Q' + (x + w) + ' ' + top + ' ' + (x + w) + ' ' + (top + r) + 'V' + base + 'Z';
  }

  // 長條進場：先縮成 0，進入畫面後依序長出
  function growBars(svg, bars, axis) {
    if (reduceMotion) return;
    bars.forEach(function (b, i) {
      b.style.transformBox = 'fill-box';
      b.style.transformOrigin = axis === 'x' ? 'left center' : 'center bottom';
      b.style.transform = axis === 'x' ? 'scaleX(0)' : 'scaleY(0)';
      b.style.transitionDelay = (i * 0.06) + 's';
    });
    onVisible(svg, function () {
      // 下一個影格再移除，確保瀏覽器先畫出縮小狀態
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { bars.forEach(function (b) { b.style.transform = ''; }); });
      });
    });
  }

  /* ---------- 3a. 測試數量（水平長條） ---------- */
  function initTestChart() {
    var svg = document.getElementById('test-chart');
    if (!svg) return;
    var LABEL_W = 150, X0 = 160, X_MAX = 580, ROW = 30, BAR_H = 18, TOP = 8;
    var max = 300; // 座標軸上限取整（最大值 303 會略超出最後一條格線）
    var scale = function (v) { return (v / max) * (X_MAX - X0); };
    var bottom = TOP + TESTS.length * ROW;

    // 縱向格線與刻度（0、100、200、300），淡色不搶眼
    [0, 100, 200, 300].forEach(function (v) {
      var x = X0 + scale(v);
      svgEl('line', { 'class': 'grid-line', x1: x, y1: TOP - 4, x2: x, y2: bottom }, svg);
      svgEl('text', { 'class': 'axis-label', x: x, y: bottom + 18, 'text-anchor': 'middle' }, svg).textContent = v;
    });

    var bars = [];
    var tbody = document.querySelector('#test-table tbody');
    TESTS.forEach(function (t, i) {
      var y = TOP + i * ROW + (ROW - BAR_H) / 2;
      // 專案名稱（右對齊於長條左側）
      svgEl('text', { 'class': 'axis-label', x: LABEL_W, y: y + BAR_H / 2 + 4, 'text-anchor': 'end' }, svg).textContent = t.name;
      var w = Math.max(scale(t.n), 1.5);
      var bar = svgEl('path', {
        'class': 'bar', d: hBarPath(X0, y, w, BAR_H, 4),
        fill: t.gate ? 'var(--s2)' : 'var(--s1)'
      }, svg);
      // 數值標在長條末端
      svgEl('text', { 'class': 'value-label', x: X0 + w + 6, y: y + BAR_H / 2 + 4 }, svg).textContent = fmt(t.n);
      // 透明的大範圍感應區，比長條本身好指
      var hit = svgEl('rect', { x: 0, y: TOP + i * ROW, width: 640, height: ROW, fill: 'transparent' }, svg);
      hit.addEventListener('mousemove', function (e) {
        bar.classList.add('is-hover');
        showTip('<b>' + t.name + '</b><br>' + fmt(t.n) + ' 個測試方法<br>' +
          (t.gate ? '有覆蓋率門檻（≥ 85%）' : '只量測、不設門檻'), e);
      });
      hit.addEventListener('mouseleave', function () { bar.classList.remove('is-hover'); hideTip(); });
      bars.push(bar);

      // 同步產生表格檢視
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + t.name + '</td><td>' + fmt(t.n) + '</td><td>' + (t.gate ? '≥ 85%' : '—') + '</td>';
      tbody.appendChild(tr);
    });
    var total = TESTS.reduce(function (s, t) { return s + t.n; }, 0); // 應為 1,167
    var tr = document.createElement('tr');
    tr.innerHTML = '<th scope="row">合計</th><td>' + fmt(total) + '</td><td></td>';
    tbody.appendChild(tr);

    growBars(svg, bars, 'x');
  }

  /* ---------- 3b. 每日 commit（垂直長條） ---------- */
  function initCommitChart() {
    var svg = document.getElementById('commit-chart');
    if (!svg) return;
    var X0 = 56, X1 = 620, BASE = 210, TOP = 30, BAR_W = 46;
    var max = 30; // 座標軸上限
    var slot = (X1 - X0) / COMMITS.length;
    var scale = function (v) { return (v / max) * (BASE - TOP); };

    // 橫向格線與刻度
    [0, 10, 20, 30].forEach(function (v) {
      var y = BASE - scale(v);
      svgEl('line', { 'class': 'grid-line', x1: X0, y1: y, x2: X1, y2: y }, svg);
      svgEl('text', { 'class': 'axis-label', x: X0 - 10, y: y + 4, 'text-anchor': 'end' }, svg).textContent = v;
    });

    var bars = [];
    var tbody = document.querySelector('#commit-table tbody');
    COMMITS.forEach(function (c, i) {
      var cx = X0 + slot * i + slot / 2;
      var h = scale(c.n);
      var bar = svgEl('path', { 'class': 'bar', d: vBarPath(cx - BAR_W / 2, BASE, BAR_W, h, 4), fill: 'var(--s1)' }, svg);
      svgEl('text', { 'class': 'value-label', x: cx, y: BASE - h - 8, 'text-anchor': 'middle' }, svg).textContent = c.n;
      svgEl('text', { 'class': 'axis-label', x: cx, y: BASE + 22, 'text-anchor': 'middle' }, svg).textContent = c.day;
      svgEl('text', { 'class': 'axis-label', x: cx, y: BASE + 42, 'text-anchor': 'middle', 'font-size': '11' }, svg).textContent = c.short;
      // 感應區：整個欄位
      var hit = svgEl('rect', { x: cx - slot / 2, y: TOP - 10, width: slot, height: BASE - TOP + 60, fill: 'transparent' }, svg);
      hit.addEventListener('mousemove', function (e) {
        bar.classList.add('is-hover');
        showTip('<b>2026-' + c.day + '</b><br>' + c.n + ' commits<br>' + c.stages, e);
      });
      hit.addEventListener('mouseleave', function () { bar.classList.remove('is-hover'); hideTip(); });
      bars.push(bar);

      var tr = document.createElement('tr');
      tr.innerHTML = '<td>2026-' + c.day + '</td><td>' + c.n + '</td><td>' + c.stages + '</td>';
      tbody.appendChild(tr);
    });
    svgEl('text', { 'class': 'axis-label', x: 4, y: 16 }, svg).textContent = 'commits';

    growBars(svg, bars, 'y');
  }

  /* =========================================================
     4. 要求 × 證據矩陣：依 data-v 填入符號，進場時逐格彈出
     ========================================================= */
  function initMatrix() {
    var table = document.getElementById('matrix-table');
    if (!table) return;
    var MAP = {
      full: ['●', 'mark--full', '主要證據'],
      part: ['○', 'mark--part', '部分相關'],
      none: ['—', 'mark--none', '無']
    };
    // 每格記下所屬欄位名稱（手機版改成卡片時，用 CSS 顯示在符號旁邊）
    var heads = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) { return th.textContent; });
    table.querySelectorAll('tbody tr').forEach(function (tr) {
      Array.prototype.forEach.call(tr.children, function (cell, col) { cell.setAttribute('data-label', heads[col]); });
    });
    table.querySelectorAll('td[data-v]').forEach(function (td, i) {
      var m = MAP[td.getAttribute('data-v')];
      // 符號給眼睛看，文字給螢幕閱讀器（不只靠符號或顏色區分）
      td.innerHTML = '<span class="mark ' + m[1] + '" aria-hidden="true">' + m[0] + '</span>' +
        '<span class="sr-only">' + m[2] + '</span>';
      td.querySelector('.mark').style.setProperty('--d', (i * 0.04) + 's');
    });
    onVisible(table, function () { table.classList.add('is-in'); });
  }

  /* =========================================================
     5. 區塊進場淡入＋分頁籤標示目前章節
     ========================================================= */
  function initReveal() {
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      onVisible(el, function () { el.classList.add('is-in'); });
    });
  }

  function initTabs() {
    if (!('IntersectionObserver' in window)) return;
    var links = document.querySelectorAll('.tabs a');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + entry.target.id;
          a.classList.toggle('is-active', on);
          if (on) scrollTabIntoView(a);
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('main > section[id]').forEach(function (s) { io.observe(s); });
  }

  // 手機上頁籤列會超出畫面寬度（可橫向捲動）：把目前章節的頁籤水平捲到頁籤列中間
  // 只捲頁籤列本身，不用 scrollIntoView，避免連整頁一起垂直捲動、干擾使用者往下滑
  function scrollTabIntoView(a) {
    var bar = a.parentElement;
    if (bar.scrollWidth <= bar.clientWidth) return; // 頁籤列沒有超出寬度（桌機）就不用捲
    var offset = a.getBoundingClientRect().left - bar.getBoundingClientRect().left;
    var left = bar.scrollLeft + offset - (bar.clientWidth - a.offsetWidth) / 2;
    bar.scrollTo({ left: left, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  /* =========================================================
     6. 列印前：展開所有「以表格檢視」，並顯示完整內容
     ========================================================= */
  function initPrint() {
    window.addEventListener('beforeprint', function () {
      document.querySelectorAll('details').forEach(function (d) { d.open = true; });
      document.querySelectorAll('[data-reveal], .arch, .matrix').forEach(function (el) { el.classList.add('is-in'); });
    });
  }

  /* ---------- 啟動 ---------- */
  initTerminal();
  initArch();
  initTestChart();
  initCommitChart();
  initMatrix();
  initReveal();
  initTabs();
  initPrint();
})();
