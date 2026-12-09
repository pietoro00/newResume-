/* =========================================================
   網頁 B：資訊系統工程師｜互動與圖表
   - 不依賴任何外部函式庫，圖表都用原生 JS 產生 inline SVG
   - 所有數字皆出自 content/facts.md（1.3、1.4、2、5.2、5.3 節）
   - 使用者設定「減少動態」時：不做亮燈與進場動畫，直接顯示完整內容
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

  // 元素進入畫面時執行一次 callback；減少動態或舊瀏覽器則立即執行
  function onVisible(target, callback) {
    if (!target) return;
    if (reduceMotion || !('IntersectionObserver' in window)) { callback(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { io.disconnect(); callback(); }
      });
    // threshold 0＋底部內縮 10%：手機上很高的區塊也一定會觸發
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    io.observe(target);
  }

  /* ---------- 共用提示框 ---------- */
  var tip = document.getElementById('tooltip');
  function showTip(html, evt) {
    tip.innerHTML = html;
    tip.hidden = false;
    // 放在滑鼠右下方，超出視窗時改到另一側
    var x = evt.clientX + 14, y = evt.clientY + 14;
    if (x + tip.offsetWidth > window.innerWidth - 8) x = evt.clientX - tip.offsetWidth - 14;
    if (y + tip.offsetHeight > window.innerHeight - 8) y = evt.clientY - tip.offsetHeight - 14;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  function hideTip() { tip.hidden = true; }

  /* =========================================================
     資料（出自 content/facts.md）
     ========================================================= */

  // 任職經歷（facts 1.3）；months 依起訖年月相減（facts 5.2）
  var JOBS = [
    { co: '碩良科技', full: '碩良科技股份有限公司', title: '測試工程師', from: [2005, 3], to: [2008, 8], months: 41 },
    { co: '伯茂事業', full: '伯茂事業股份有限公司', title: '程式設計師', from: [2009, 5], to: [2012, 12], months: 43 },
    { co: '將軍條碼', full: '將軍條碼', title: '程式設計師', from: [2014, 11], to: [2016, 7], months: 20 }
  ];

  // 專案里程碑（facts 2、5.1、5.4、5.5）；2026 年的三筆在圖上合併成一個標記，表格分開列
  // low：標籤放在第二行，避免與相鄰標籤重疊
  var MILESTONES = [
    { at: [2019, 3], label: '2019：上稿系統（卡爾世達）', anchor: 'middle',
      rows: [['2019/3', '上稿系統 DocumentUpload', '卡爾世達任職時開發；第一筆 commit 為 2019-03-07']] },
    // 2018：接案的加工作業標籤系統（project\接案時期，依程式檔案日期）；放第二行避免與 2019 標籤重疊
    { at: [2018, 1], label: '2018：接案標籤系統', anchor: 'middle', low: true,
      rows: [
        ['約 2018 – 2026', '加工作業標籤與工時系統', '接案；依程式檔案日期推估'],
        ['約 2020 – 2026', '物流標籤列印與揀貨系統', '接案；依程式檔案日期推估']
      ] },
    { at: [2023, 2], label: '2023：接案 ASMS', anchor: 'middle', low: true,
      rows: [['約 2023 – 2025', 'ASMS 出貨與序號追溯系統', '接案；依專案檔案與文件日期推估']] },
    // LabelForge 完全由 AI 產生，不列入經歷時間軸
    { at: [2026, 11], label: '2026：兩個 .NET 專案', anchor: 'end',
      rows: [
        ['2026/11 – 12', 'ExAddressPrint', '2026-11-09 起，13 commits；WinForms＋ASP.NET Core 8 Web 版'],
        ['2026/12', 'DocumentUpload', '.NET 8 現代化與 Web 化，79 commits']
      ] }
  ];

  // 維護範圍分類（facts 5.3、5.6）：移除 AI 產生的 LabelForge，加入 project 資料夾的 3 個專案；
  // 母數 16 個專案，分類可重疊
  var TOTAL_PROJECTS = 16;
  var SCOPES = [
    { name: '硬體／週邊', rule: '有條碼機、盤點機、掃描器、標籤／印表機、Mifare 卡片',
      list: ['蘭陽', '光寶', '友達', '外送飲料', '圖書', '中原', '上下貨盤點', 'ExAddressPrint', 'ASMS', '物流標籤', '加工標籤'] },
    { name: '網路／通訊', rule: '有 Wi-Fi 即時回傳、WinSock／TCP、Web Service、FTP／SFTP、IIS／雲端部署',
      list: ['蘭陽', '友達', 'ICOI', 'ExAddressPrint', 'DocumentUpload', 'ASMS'] },
    { name: '資料庫', rule: '有列出 SQL Server／SQLite／Access／Oracle／MariaDB',
      list: ['亞克迪生', '蘭陽', '光寶', '友達', '圖書', '中原', 'RMA', '考勤', 'ExAddressPrint', 'DocumentUpload', 'ASMS', '物流標籤', '加工標籤'] },
    { name: '帳號與權限', rule: '有登入、帳號權限、角色權限或權限控管',
      list: ['亞克迪生', '中原', '考勤', 'ExAddressPrint', 'DocumentUpload', 'ASMS', '物流標籤', '加工標籤'] }
  ];

  /* =========================================================
     1. 首屏監控面板：燈號依序亮起
     ========================================================= */
  function initMonitor() {
    var items = Array.prototype.slice.call(document.querySelectorAll('#monitor li'));
    var sum = document.getElementById('monitor-sum');
    if (!items.length || reduceMotion) return; // 減少動態：維持 HTML 的全亮狀態

    items.forEach(function (li) { li.classList.add('is-off'); });
    sum.textContent = '檢查中…';
    var lit = 0;
    function next() {
      items[lit].classList.remove('is-off');
      lit++;
      sum.textContent = lit + ' / ' + items.length + ' 項正常';
      if (lit < items.length) setTimeout(next, 380);
    }
    setTimeout(next, 600);
  }

  /* =========================================================
     2. 經歷時間軸（2005–2026）
     ========================================================= */
  function initCareer() {
    var svg = document.getElementById('career-chart');
    if (!svg) return;
    var X0 = 30, X1 = 870, START = 2005, SPAN = 22 * 12; // 2005/1 到 2027/1，共 264 個月
    var BAR_Y = 80, BAR_H = 26, AXIS_Y = 160, MS_Y = 205;
    // 年月 → x 座標；endOfMonth＝true 時取該月月底
    function x(ym, endOfMonth) {
      var m = (ym[0] - START) * 12 + (ym[1] - 1) + (endOfMonth ? 1 : 0);
      return X0 + (m / SPAN) * (X1 - X0);
    }

    // 年份格線與刻度：每年一個小刻度，每 3 年一條淡格線＋年份
    svgEl('line', { 'class': 'grid-line', x1: X0, y1: AXIS_Y, x2: X1, y2: AXIS_Y }, svg);
    for (var y = START; y <= 2026; y++) {
      var gx = x([y, 1]);
      var major = (y - START) % 3 === 0;
      svgEl('line', { 'class': 'grid-line', x1: gx, y1: major ? 44 : AXIS_Y, x2: gx, y2: AXIS_Y + 5,
        'stroke-dasharray': major ? '2 4' : '' }, svg);
      if (major) svgEl('text', { 'class': 'axis-label', x: gx, y: AXIS_Y + 20, 'text-anchor': 'middle' }, svg).textContent = y;
    }

    var tbody = document.querySelector('#career-table tbody');

    // 任職長條：公司名（上）、長條、職稱與月數（下）、滿 3 年虛線
    JOBS.forEach(function (j, i) {
      var x1 = x(j.from), x2 = x(j.to, true);
      var years = Math.floor(j.months / 12), rest = j.months % 12;
      var dur = '約 ' + years + ' 年 ' + rest + ' 個月';
      var g = svgEl('g', {}, svg);

      svgEl('text', { 'class': 'label-strong tl-fade', x: x1, y: BAR_Y - 10 }, g).textContent = j.co;
      var bar = svgEl('rect', { 'class': 'tl-bar', x: x1, y: BAR_Y, width: x2 - x1, height: BAR_H, rx: 3, fill: 'var(--s1)' }, g);
      bar.style.setProperty('--d', (i * 0.25) + 's');
      svgEl('text', { 'class': 'label-sub tl-fade', x: x1, y: BAR_Y + BAR_H + 18 }, g).textContent = j.title;
      svgEl('text', { 'class': 'label-sub tl-fade', x: x1, y: BAR_Y + BAR_H + 35 }, g).textContent = dur;

      // 任職滿 36 個月才畫「滿 3 年」虛線
      if (j.months >= 36) {
        var tx = x([j.from[0] + 3, j.from[1]]);
        var t = svgEl('g', { 'class': 'tl-fade' }, g);
        t.style.setProperty('--d', (0.9 + i * 0.25) + 's');
        svgEl('line', { 'class': 'tick-3y', x1: tx, y1: BAR_Y - 6, x2: tx, y2: BAR_Y + BAR_H + 6 }, t);
        svgEl('text', { 'class': 'tick-3y-label', x: tx, y: BAR_Y - 10, 'text-anchor': 'middle' }, t).textContent = '滿 3 年';
      }

      // 感應區（比長條大），顯示提示框
      var hit = svgEl('rect', { x: x1 - 4, y: BAR_Y - 28, width: Math.max(x2 - x1 + 8, 90), height: BAR_H + 72, fill: 'transparent' }, g);
      hit.addEventListener('mousemove', function (e) {
        bar.classList.add('is-hover');
        showTip('<b>' + j.full + '</b><br>' + j.title + '<br>' + j.from.join('/') + ' – ' + j.to.join('/') +
          '（' + dur + '）' + (j.months >= 36 ? '<br>✓ 任職逾 3 年' : ''), e);
      });
      hit.addEventListener('mouseleave', function () { bar.classList.remove('is-hover'); hideTip(); });

      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + j.from.join('/') + ' – ' + j.to.join('/') + '</td><td>' + j.full + '（' + j.title + '）</td><td>' +
        dur + (j.months >= 36 ? '，逾 3 年' : '') + '</td>';
      tbody.appendChild(tr);
    });

    // 個人專案里程碑：菱形（≥ 8px）＋文字標籤，與座標軸以淡虛線相連
    MILESTONES.forEach(function (m, i) {
      var mx = x(m.at);
      var g = svgEl('g', { 'class': 'tl-fade' }, svg);
      g.style.setProperty('--d', (1.2 + i * 0.3) + 's');
      svgEl('line', { 'class': 'grid-line', x1: mx, y1: AXIS_Y, x2: mx, y2: MS_Y - 8, 'stroke-dasharray': '3 3' }, g);
      svgEl('rect', { x: mx - 6, y: MS_Y - 6, width: 12, height: 12, fill: 'var(--s2)',
        transform: 'rotate(45 ' + mx + ' ' + MS_Y + ')' }, g);
      svgEl('text', { 'class': 'label-strong', x: m.anchor === 'end' ? mx + 6 : mx, y: MS_Y + (m.low ? 54 : 30), 'text-anchor': m.anchor }, g)
        .textContent = m.label;
      var hit = svgEl('rect', { x: mx - 60, y: MS_Y - 20, width: 120, height: 60, fill: 'transparent' }, g);
      hit.addEventListener('mousemove', function (e) {
        showTip(m.rows.map(function (r) { return '<b>' + r[1] + '</b>（' + r[0] + '）<br>' + r[2]; }).join('<br>'), e);
      });
      hit.addEventListener('mouseleave', hideTip);

      m.rows.forEach(function (r) {
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td>';
        tbody.appendChild(tr);
      });
    });

    onVisible(svg, function () { svg.classList.add('is-in'); });
  }

  /* =========================================================
     3. 維護範圍：每個面向一個「n / 13」圓環
     ========================================================= */
  function initRings() {
    var box = document.getElementById('rings');
    if (!box) return;
    var status = document.getElementById('ring-status');
    var defaultStatus = status.textContent;
    var R = 56, C = 2 * Math.PI * R; // 圓周長，用 stroke-dasharray 畫出比例
    var arcs = [];
    var tbody = document.querySelector('#ring-table tbody');

    SCOPES.forEach(function (s) {
      var n = s.list.length;
      var wrap = document.createElement('div');
      wrap.className = 'ring';
      wrap.tabIndex = 0;
      wrap.setAttribute('aria-label', s.name + '：13 個專案中有 ' + n + ' 個');

      var svg = svgEl('svg', { viewBox: '0 0 140 140', 'aria-hidden': 'true' }, wrap);
      svgEl('circle', { 'class': 'track', cx: 70, cy: 70, r: R }, svg);
      // 從 12 點鐘方向順時針畫
      var arc = svgEl('circle', { 'class': 'arc', cx: 70, cy: 70, r: R, transform: 'rotate(-90 70 70)',
        'stroke-dasharray': C, 'stroke-dashoffset': C * (1 - n / TOTAL_PROJECTS) }, svg);
      svgEl('text', { 'class': 'num', x: 70, y: 76, 'text-anchor': 'middle' }, svg).textContent = n;
      svgEl('text', { 'class': 'den', x: 70, y: 96, 'text-anchor': 'middle' }, svg).textContent = '/ ' + TOTAL_PROJECTS + ' 個專案';
      arcs.push({ el: arc, target: C * (1 - n / TOTAL_PROJECTS) });

      var h = document.createElement('h3');
      h.textContent = s.name;
      wrap.appendChild(h);
      box.appendChild(wrap);

      // 滑入或取得焦點：下方狀態列列出專案清單
      function show() { status.textContent = s.name + '（' + n + ' 個）：' + s.list.join('、'); }
      function reset() { status.textContent = defaultStatus; }
      wrap.addEventListener('mouseenter', show);
      wrap.addEventListener('focus', show);
      wrap.addEventListener('mouseleave', reset);
      wrap.addEventListener('blur', reset);

      var tr = document.createElement('tr');
      tr.innerHTML = '<th scope="row">' + s.name + '</th><td>' + n + '</td><td>' + s.rule + '</td><td>' + s.list.join('、') + '</td>';
      tbody.appendChild(tr);
    });

    // 進場動畫：先把圓弧收成 0，進入畫面後長到目標比例
    if (reduceMotion) return;
    arcs.forEach(function (a) { a.el.style.strokeDashoffset = C; });
    onVisible(box, function () {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { arcs.forEach(function (a) { a.el.style.strokeDashoffset = ''; }); });
      });
    });
    // 列印時直接顯示目標比例
    window.addEventListener('beforeprint', function () { arcs.forEach(function (a) { a.el.style.strokeDashoffset = ''; }); });
  }

  /* =========================================================
     4. 可靠性流程：步驟依序亮起
     ========================================================= */
  function initFlows() {
    var flows = document.getElementById('flows');
    if (!flows) return;
    // 每條流程內依序延遲；三條流程同時開始
    flows.querySelectorAll('.flow').forEach(function (flow) {
      flow.querySelectorAll('.flow__steps li, .flow__fail').forEach(function (el, i) {
        el.style.setProperty('--d', (0.2 + i * 0.35) + 's');
      });
    });
    onVisible(flows, function () { flows.classList.add('is-in'); });
  }

  /* =========================================================
     5. 區塊進場＋導覽列標示目前章節
     ========================================================= */
  function initReveal() {
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      onVisible(el, function () { el.classList.add('is-in'); });
    });
  }

  function initNav() {
    if (!('IntersectionObserver' in window)) return;
    var links = document.querySelectorAll('.nav a');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('main > section[id]').forEach(function (s) { io.observe(s); });
  }

  /* =========================================================
     6. 列印前：展開表格檢視、顯示全部內容
     ========================================================= */
  function initPrint() {
    window.addEventListener('beforeprint', function () {
      document.querySelectorAll('details').forEach(function (d) { d.open = true; });
      document.querySelectorAll('[data-reveal], .timeline-svg, .flows').forEach(function (el) { el.classList.add('is-in'); });
      document.querySelectorAll('#monitor li').forEach(function (li) { li.classList.remove('is-off'); });
    });
  }

  /* ---------- 啟動 ---------- */
  initMonitor();
  initCareer();
  initRings();
  initFlows();
  initReveal();
  initNav();
  initPrint();
})();
