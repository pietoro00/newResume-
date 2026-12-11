/* =========================================================
   網頁 A：資訊工程師｜互動與圖表
   - 不依賴任何外部函式庫，圖表都用原生 JS 產生 inline SVG
   - 所有經驗描述皆出自 content/facts.md（1.2、2、5.4、5.5 節）
   - 使用者設定「減少動態」時：不翻牌、不跑封包、不做進場動畫，直接顯示完整內容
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

  /* =========================================================
     資料（出自 content/facts.md）
     ========================================================= */

  // 拓樸圖節點：x、y 為方塊中心；exp 為實際經驗（facts 1.2、5.4、5.5、5.6）
  // 註：LabelForge 完全由 AI 產生，不作為經驗來源
  var NODES = [
    { id: 'scanner', x: 100, y: 70, icon: '📷', name: '掃描器', sub: '序列埠',
      conn: '序列埠接工作站', exp: '以 SerialPort 讀取掃描器：解析 GS1 條碼（ASMS）、加工作業刷條碼（接案）' },
    { id: 'pc', x: 100, y: 200, icon: '🖥️', name: '工作站', sub: 'Windows',
      conn: '有線網路', exp: 'Windows 管理與維護；MSI 安裝程式、ini 設定檔；AD 網域帳號登入' },
    { id: 'handheld', x: 100, y: 330, icon: '📟', name: '盤點機', sub: 'Wi-Fi 回傳',
      conn: 'Wi-Fi', exp: 'CipherLab 盤點機（C 語言）、WinCE 盤點機；Wi-Fi 寫入 SQL Server，斷線先存 SQLite 再補傳' },
    { id: 'switch', x: 365, y: 200, icon: '🔀', name: '交換器／AP', sub: 'TCP/IP',
      conn: 'TCP/IP', exp: '客戶端路由器、AP 設定；WinSock／TCP 接收程式：盤點資料傳回伺服器，交易完成後轉檔' },
    { id: 'server', x: 595, y: 80, icon: '🗄️', name: '伺服器', sub: 'IIS・SQL Server',
      conn: '有線網路', exp: 'IIS 安裝設定（Windows 2000／2003 Server）、IIS 部署與 500.30 排除；SQL Server' },
    { id: 'printer', x: 595, y: 320, icon: '🖨️', name: '標籤印表機', sub: 'TSC・Zebra',
      conn: '印表機佇列', exp: 'TSC、Zebra 條碼機；BarTender 預覽、列印與補印；TSC 自動列印常駐程式' },
    { id: 'cloud', x: 820, y: 200, icon: '☁️', name: '外部系統', sub: 'SFTP・Azure',
      conn: 'SFTP／網際網路', exp: '背景服務以 SFTP 與客戶系統定時交換資料；AI 協作的網頁系統部署到 Azure Linux' }
  ];
  var BOX_W = 180, BOX_H = 66;

  // 連線：[起點, 終點, 類型（wire 有線／wifi 無線或外部）, 標籤]
  var LINKS = [
    ['scanner', 'pc', 'wire', '序列埠'],
    ['pc', 'switch', 'wire', '有線'],
    ['handheld', 'switch', 'wifi', 'Wi-Fi'],
    ['switch', 'server', 'wire', 'SQL／HTTP'],
    ['switch', 'printer', 'wire', '列印'],
    ['server', 'cloud', 'wifi', 'SFTP']
  ];

  // 資料封包路線：依節點順序移動（封包畫在節點下層，看起來像從設備送出、進入設備）
  var FLOWS = [
    { path: ['handheld', 'switch', 'server'], dur: 3.2, begin: 0 },
    { path: ['pc', 'switch', 'printer'], dur: 3.2, begin: 1.1 },
    { path: ['scanner', 'pc'], dur: 1.6, begin: 0.5 },
    { path: ['server', 'cloud'], dur: 2.2, begin: 2 }
  ];

  // 排除流程情境：每一層要檢查的項目（一般排查方法）＋相關實際經驗（facts 5.4、5.5）
  var SCENARIOS = {
    label: {
      steps: ['電源、碳帶與標籤紙、感測器校正', '驅動與印表機語言（ZPL／TSPL）是否相符',
        'ping 印表機 IP、9100 埠能否連線', 'BarTender 範本欄位、程式記錄檔'],
      exp: 'TSC、Zebra 條碼機；BarTender 列印與補印；TSC 自動列印常駐程式。'
    },
    scanner: {
      steps: ['電量、底座與傳輸線', '傳輸程式、通訊埠設定',
        'Wi-Fi 訊號、IP 位址設定', '伺服器接收程式、資料庫寫入'],
      exp: 'CipherLab、WinCE 盤點機程式；TCP 接收程式、Wi-Fi 回傳與斷線補傳。'
    },
    web: {
      steps: ['伺服器磁碟空間、記憶體', '.NET 執行環境是否安裝正確',
        '連接埠、防火牆、DNS', 'IIS 應用程式集區、事件記錄'],
      exp: 'IIS 安裝設定與部署，處理 500.30 啟動錯誤、應用程式集區設定。'
    }
  };

  /* =========================================================
     1. 首屏工單看板：待處理 → 處理中 → 已解決 依序翻牌
     ========================================================= */
  var STATE_TEXT = { todo: '待處理', doing: '處理中', done: '已解決' };
  var boardTimers = []; // 翻牌用的計時器；列印前全部取消，避免印出「處理中」

  // 翻到一半（看不到文字時）才換狀態，翻牌感比較自然
  function flipTo(stateEl, state) {
    stateEl.classList.remove('is-flip');
    void stateEl.offsetWidth; // 強制重排，讓同一個動畫可以重播
    stateEl.classList.add('is-flip');
    boardTimers.push(setTimeout(function () {
      stateEl.setAttribute('data-state', state);
      stateEl.firstElementChild.textContent = STATE_TEXT[state];
    }, 220));
  }

  function initBoard() {
    var tickets = Array.prototype.slice.call(document.querySelectorAll('#board .ticket'));
    var sum = document.getElementById('board-sum');
    if (!tickets.length || reduceMotion) return; // 減少動態：維持 HTML 的「已解決」狀態

    // 先全部改回「待處理」
    tickets.forEach(function (t) {
      var s = t.querySelector('.state');
      s.setAttribute('data-state', 'todo');
      s.firstElementChild.textContent = STATE_TEXT.todo;
      t.classList.add('is-pending');
    });
    sum.textContent = '0 / ' + tickets.length + ' 已解決';

    // 每張工單：處理中 → 0.9 秒後已解決；下一張接著開始
    var solved = 0;
    tickets.forEach(function (t, i) {
      var s = t.querySelector('.state');
      boardTimers.push(setTimeout(function () { flipTo(s, 'doing'); }, 700 + i * 1300));
      boardTimers.push(setTimeout(function () {
        flipTo(s, 'done');
        t.classList.remove('is-pending');
        solved++;
        sum.textContent = solved + ' / ' + tickets.length + ' 已解決';
      }, 1600 + i * 1300));
    });
  }

  /* =========================================================
     2. 網路拓樸圖：節點、連線、流動的資料封包
     ========================================================= */
  function initTopo() {
    var svg = document.getElementById('topo');
    if (!svg) return;
    var status = document.getElementById('topo-status');
    var defaultStatus = status.textContent;
    var byId = {};
    NODES.forEach(function (n) { byId[n.id] = n; });

    // 圖層順序：連線 → 封包 → 節點（節點蓋住連線兩端）
    var linkLayer = svgEl('g', {}, svg);
    var pktLayer = svgEl('g', {}, svg);
    var nodeLayer = svgEl('g', {}, svg);

    // 連線＋中點標籤（標籤底下墊白色方塊，避免被線穿過）
    LINKS.forEach(function (l, i) {
      var a = byId[l[0]], b = byId[l[1]];
      var g = svgEl('g', { 'class': 'link-g' }, linkLayer);
      g.style.setProperty('--d', (0.4 + i * 0.1) + 's');
      svgEl('line', { 'class': 'link' + (l[2] === 'wifi' ? ' link--wifi' : ''), x1: a.x, y1: a.y, x2: b.x, y2: b.y }, g);
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      // 依字數估算標籤寬度：中文字約 13px、英數約 8px
      var w = l[3].replace(/[\x00-\x7f]/g, '').length * 13 + l[3].replace(/[^\x00-\x7f]/g, '').length * 8 + 12;
      svgEl('rect', { 'class': 'link-label-bg', x: mx - w / 2, y: my - 11, width: w, height: 20, rx: 4 }, g);
      svgEl('text', { 'class': 'link-label', x: mx, y: my + 4, 'text-anchor': 'middle' }, g).textContent = l[3];
    });

    // 節點：可用滑鼠、點擊或鍵盤 Tab 選取，下方狀態列顯示實際經驗
    var tbody = document.querySelector('#topo-table tbody');
    var nodeEls = [];
    NODES.forEach(function (n, i) {
      var g = svgEl('g', { 'class': 'node', tabindex: 0, role: 'button',
        'aria-label': n.name + '：' + n.exp }, nodeLayer);
      g.style.setProperty('--d', (i * 0.08) + 's');
      var left = n.x - BOX_W / 2;
      svgEl('rect', { x: left, y: n.y - BOX_H / 2, width: BOX_W, height: BOX_H, rx: 12 }, g);
      svgEl('text', { 'class': 'icon', x: left + 26, y: n.y + 8, 'text-anchor': 'middle' }, g).textContent = n.icon;
      svgEl('text', { 'class': 'name', x: left + 50, y: n.y - 3 }, g).textContent = n.name;
      svgEl('text', { 'class': 'sub', x: left + 50, y: n.y + 18 }, g).textContent = n.sub;
      nodeEls.push(g);

      function show() {
        nodeEls.forEach(function (el) { el.classList.toggle('is-active', el === g); });
        status.innerHTML = '<b>' + n.name + '</b>（' + n.conn + '）：' + n.exp;
      }
      function reset() {
        g.classList.remove('is-active');
        status.textContent = defaultStatus;
      }
      g.addEventListener('mouseenter', show);
      g.addEventListener('focus', show);
      g.addEventListener('click', show); // 手機沒有滑入，改用點擊
      g.addEventListener('mouseleave', reset);
      g.addEventListener('blur', reset);

      var tr = document.createElement('tr');
      tr.innerHTML = '<th scope="row">' + n.name + '</th><td>' + n.conn + '</td><td>' + n.exp + '</td>';
      tbody.appendChild(tr);
    });

    // 進入畫面：節點淡入；未設定減少動態時才開始跑封包
    onVisible(svg, function () {
      svg.classList.add('is-in');
      if (reduceMotion) return;
      FLOWS.forEach(function (f) {
        var d = f.path.map(function (id, k) { return (k ? 'L' : 'M') + byId[id].x + ' ' + byId[id].y; }).join(' ');
        var dot = svgEl('circle', { 'class': 'pkt', r: 6, cx: 0, cy: 0 }, pktLayer);
        // SVG 原生 animateMotion：沿路線重複移動，不需要 JS 逐格計算
        svgEl('animateMotion', { path: d, dur: f.dur + 's', begin: f.begin + 's', repeatCount: 'indefinite',
          fill: 'freeze', calcMode: 'linear' }, dot);
      });
    });
  }

  /* =========================================================
     3. 問題排除流程：切換情境，四個層級依序出現
     ========================================================= */
  function initTroubleshoot() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('#scenario-tabs [role="tab"]'));
    var list = document.getElementById('steps');
    var exp = document.getElementById('steps-exp');
    if (!tabs.length || !list) return;
    var checks = list.querySelectorAll('.step__check');
    var steps = list.querySelectorAll('.step');
    steps.forEach(function (s, i) { s.style.setProperty('--d', (i * 0.18) + 's'); });

    // 重播「依序出現」：先瞬間隱藏，下一個畫格再移除隱藏
    function replay() {
      if (reduceMotion) return;
      list.classList.add('is-hidden');
      void list.offsetWidth;
      list.classList.remove('is-hidden');
    }

    function select(tab) {
      var data = SCENARIOS[tab.getAttribute('data-key')];
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1; // 只有選中的頁籤在 Tab 順序中，其餘用方向鍵切換
      });
      data.steps.forEach(function (text, i) { checks[i].textContent = text; });
      exp.innerHTML = '<b>相關經驗</b>：' + data.exp;
      replay();
    }

    tabs.forEach(function (t, i) {
      t.tabIndex = i === 0 ? 0 : -1;
      t.addEventListener('click', function () { select(t); });
      // 左右方向鍵切換頁籤（WAI-ARIA tabs 慣例）
      t.addEventListener('keydown', function (e) {
        var dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!dir) return;
        var next = tabs[(i + dir + tabs.length) % tabs.length];
        next.focus();
        select(next);
      });
    });

    // 第一次進入畫面時播放一次
    if (!reduceMotion) list.classList.add('is-hidden');
    onVisible(list, function () { list.classList.remove('is-hidden'); });
  }

  /* =========================================================
     4. 職缺對照：勾勾依序畫出
     ========================================================= */
  function initChecklist() {
    var list = document.getElementById('checklist');
    if (!list) return;
    list.querySelectorAll('.mark path').forEach(function (p, i) {
      p.style.setProperty('--d', (0.2 + i * 0.15) + 's');
    });
    onVisible(list, function () { list.classList.add('is-in'); });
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
          var on = a.getAttribute('href') === '#' + entry.target.id;
          a.classList.toggle('is-active', on);
          if (on) scrollTabIntoView(a);
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('main > section[id]').forEach(function (s) { io.observe(s); });
  }

  // 手機上導覽列會超出畫面寬度（可橫向捲動）：把目前章節的頁籤水平捲到導覽列中間
  // 只捲導覽列本身，不用 scrollIntoView，避免連整頁一起垂直捲動、干擾使用者往下滑
  function scrollTabIntoView(a) {
    var bar = a.parentElement;
    if (bar.scrollWidth <= bar.clientWidth) return; // 導覽列沒有超出寬度（桌機）就不用捲
    var offset = a.getBoundingClientRect().left - bar.getBoundingClientRect().left;
    var left = bar.scrollLeft + offset - (bar.clientWidth - a.offsetWidth) / 2;
    bar.scrollTo({ left: left, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  /* =========================================================
     6. 列印前：展開表格檢視、顯示全部內容、工單直接顯示已解決
     ========================================================= */
  function initPrint() {
    window.addEventListener('beforeprint', function () {
      document.querySelectorAll('details').forEach(function (d) { d.open = true; });
      document.querySelectorAll('[data-reveal], .topo, .checklist').forEach(function (el) { el.classList.add('is-in'); });
      document.getElementById('steps').classList.remove('is-hidden');
      boardTimers.forEach(clearTimeout);
      var tickets = document.querySelectorAll('#board .ticket');
      document.getElementById('board-sum').textContent = tickets.length + ' / ' + tickets.length + ' 已解決';
      document.querySelectorAll('#board .ticket').forEach(function (t) {
        var s = t.querySelector('.state');
        s.setAttribute('data-state', 'done');
        s.firstElementChild.textContent = STATE_TEXT.done;
        t.classList.remove('is-pending');
      });
    });
  }

  /* ---------- 啟動 ---------- */
  initBoard();
  initTopo();
  initTroubleshoot();
  initChecklist();
  initReveal();
  initNav();
  initPrint();
})();
