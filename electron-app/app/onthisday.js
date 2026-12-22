/* 每日一言 · 撕历见言 — 历史上的今天 + 世界节日
 * 数据来源（均客观、公开、免费）：
 *  - 历史上的今天：Wikipedia OnThisDay REST API（CC BY-SA 4.0）
 *      https://{lang}.wikipedia.org/api/rest_v1/feed/onthisday/{type}/{MM}/{DD}
 *  - 世界节日：Nager.Date 公共假日 API（公开数据，覆盖 100+ 国家）
 *      https://date.nager.at/api/v3/PublicHolidays/{year}/{countryCode}
 *      https://date.nager.at/api/v3/AvailableCountries
 */
(function () {
  'use strict';
  if (typeof window.__world !== 'undefined') return; // 防重复
  window.__world = true;

  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* netFetch 复用：优先 Electron 主进程代理，回退原生 fetch（与 app.js 同源逻辑，独立一份以解耦加载顺序） */
  function netFetch(url, ms) {
    ms = ms || 12000;
    var parse = function (text) { return Promise.resolve(JSON.parse(text)); };
    if (window.__electronNet && window.__electronNet.fetchText) {
      return window.__electronNet.fetchText(url).then(function (text) {
        return { ok: true, json: function () { return parse(text); } };
      });
    }
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, ms);
    return fetch(url, { signal: ctl.signal }).then(function (r) { clearTimeout(timer); return r; }).catch(function (e) { clearTimeout(timer); throw e; });
  }

  /* ---------- 多语文案 ---------- */
  var I18N = {
    zh: { worldKicker: '今古 · 世界', worldTitle: '历史上的今天 · 世界节日', tabHistory: '历史上的今天', tabHoliday: '世界节日', today: '回到今天', pick: '另择一日 ↗',
      historyEmpty: '这一天暂无收录的历史事件。', historyLoading: '正在翻阅史册…', historyFail: '史册暂不可达，请稍后再试。',
      holidayEmpty: '这一天没有检索到法定节日。', holidayLoading: '正在查阅全球节日…', holidayFail: '节日数据暂不可达，请稍后再试。',
      holidayCount: '共 {n} 个国家/地区有节日', srcHistory: '来源：Wikipedia「历史上的今天」（CC BY-SA 4.0）', srcHoliday: '来源：Nager.Date 公共假日数据库（覆盖全球主要国家）',
      national: '全国性', partial: '部分地区' },
    en: { worldKicker: 'On this day · World', worldTitle: 'On this day · Holidays', tabHistory: 'On this day', tabHoliday: 'World holidays', today: 'Back to today', pick: 'Pick a day ↗',
      historyEmpty: 'No events recorded for this day.', historyLoading: 'Leafing through history…', historyFail: 'History is unreachable, try again later.',
      holidayEmpty: 'No public holidays found for this day.', holidayLoading: 'Checking holidays worldwide…', holidayFail: 'Holiday data unreachable, try again later.',
      holidayCount: '{n} countries/regions observing a holiday', srcHistory: 'Source: Wikipedia "On this day" (CC BY-SA 4.0)', srcHoliday: 'Source: Nager.Date public holiday database',
      national: 'National', partial: 'Regional' },
    ja: { worldKicker: '今日 · 世界', worldTitle: '今日は何の日 · 祝祭日', tabHistory: '今日は何の日', tabHoliday: '世界の祝日', today: '今日に戻る', pick: '日を選ぶ ↗',
      historyEmpty: 'この日に記録された出来事はありません。', historyLoading: '歴史を繰っています…', historyFail: '履歴に接続できません。後ほどお試しください。',
      holidayEmpty: 'この日の祝日は見つかりません。', holidayLoading: '世界の祝日を確認中…', holidayFail: '祝日データに接続できません。後ほどお試しください。',
      holidayCount: '{n}の国・地域が祝日', srcHistory: '出典：Wikipedia「今日は何の日」（CC BY-SA 4.0）', srcHoliday: '出典：Nager.Date 祝日データベース',
      national: '全国', partial: '一部地域' }
  };
  var langOrder = ['zh', 'en', 'ja'];
  var langIndex = function () {
    var l = (document.documentElement.getAttribute('data-lang') || 'zh');
    return langOrder.indexOf(l) >= 0 ? l : 'zh';
  };
  var t = function (k) { var d = I18N[langIndex()] || I18N.zh; return d[k] !== undefined ? d[k] : I18N.zh[k]; };

  /* 应用静态 data-i18n 文案（由 app.js 的 applyLang 触发时也会覆盖；这里独立兜底） */
  function applyStaticLabels() {
    document.querySelectorAll('.world-drawer [data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (t(k)) el.textContent = t(k);
    });
  }
  /* 监听语言切换（app.js 切换 data-lang 后触发） */
  document.addEventListener('DOMContentLoaded', function () {
    var langBtn = $('langBtn');
    if (langBtn) langBtn.addEventListener('click', function () { setTimeout(function () { applyStaticLabels(); if (worldOpen()) { if (worldState.tab === 'history') loadHistory(); else loadHoliday(); } }, 0); });
    applyStaticLabels();
  });

  /* ---------- 状态 ---------- */
  var drawer = $('worldDrawer');
  var worldState = { tab: 'history', date: null }; // date: Date 对象；null = 今天
  var cacheHistory = {};   // key 'MM-DD' -> {lang: {events, selected, births, deaths}}
  var cacheHoliday = {};   // key 'YYYY-MM-DD' -> 结果
  var countriesList = null; // Nager 国家列表缓存（内存 + localStorage）

  function worldOpen() { return drawer && drawer.classList.contains('open'); }

  function fmtDate(d) {
    var m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return { y: d.getFullYear(), m: m, d: dd, key: m + '-' + dd, ymd: d.getFullYear() + '-' + m + '-' + dd };
  }
  function currentDate() { return worldState.date || new Date(); }

  /* ---------- 抽屉开合 ---------- */
  function openWorld() {
    drawer.hidden = false; drawer.setAttribute('aria-hidden', 'false');
    $('worldTrigger').setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { drawer.classList.add('open'); });
    syncDateLabel();
    applyStaticLabels();
    if (worldState.tab === 'history') loadHistory(); else loadHoliday();
  }
  function closeWorld() {
    drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
    $('worldTrigger').setAttribute('aria-expanded', 'false');
    setTimeout(function () { drawer.hidden = true; }, reduceMotion ? 0 : 520);
    $('worldTrigger').focus();
  }
  $('worldTrigger').addEventListener('click', openWorld);
  $('worldClose').addEventListener('click', closeWorld);
  $('worldScrim').addEventListener('click', closeWorld);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && worldOpen()) closeWorld(); });

  /* ---------- Tab 切换 ---------- */
  function setTab(name) {
    worldState.tab = name;
    $('tabHistory').classList.toggle('active', name === 'history');
    $('tabHoliday').classList.toggle('active', name === 'holiday');
    $('tabHistory').setAttribute('aria-selected', name === 'history');
    $('tabHoliday').setAttribute('aria-selected', name === 'holiday');
    if (name === 'history') loadHistory(); else loadHoliday();
  }
  $('tabHistory').addEventListener('click', function () { setTab('history'); });
  $('tabHoliday').addEventListener('click', function () { setTab('holiday'); });

  /* ---------- 日期选择 ---------- */
  function syncDateLabel() {
    var d = currentDate(), f = fmtDate(d);
    $('worldDateLabel').textContent = (langIndex() === 'zh') ? (f.y + ' 年 ' + (+f.m) + ' 月 ' + (+f.d) + ' 日') : (f.m + '/' + f.d + '/' + f.y);
  }
  $('worldTodayBtn').addEventListener('click', function () {
    worldState.date = null; syncDateLabel();
    if (worldState.tab === 'history') loadHistory(); else loadHoliday();
  });

  /* 复用主日历抽屉来选日：临时挂一个回调，选中后回到世界面板 */
  $('worldPickBtn').addEventListener('click', function () {
    var app = window.__appPickDay; // app.js 暴露的选日接口
    if (app) {
      app(function (d) { worldState.date = d; syncDateLabel(); if (worldState.tab === 'history') loadHistory(); else loadHoliday(); });
    } else {
      // 降级：内联一个简单日期输入
      inlineDatePrompt();
    }
  });
  function inlineDatePrompt() {
    var inp = document.createElement('input');
    inp.type = 'date'; inp.max = '2099-12-31'; inp.value = fmtDate(currentDate()).ymd;
    inp.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:999;padding:10px 14px;font-size:16px;border:1px solid var(--line-hi);border-radius:8px;background:var(--surface-hi);color:var(--ink)';
    document.body.appendChild(inp);
    inp.focus();
    inp.addEventListener('change', function () {
      var v = inp.value; document.body.removeChild(inp);
      if (!v) return;
      var parts = v.split('-'); worldState.date = new Date(+parts[0], +parts[1] - 1, +parts[2]);
      syncDateLabel();
      if (worldState.tab === 'history') loadHistory(); else loadHoliday();
    });
    inp.addEventListener('blur', function () { setTimeout(function () { if (inp.parentNode) document.body.removeChild(inp); }, 200); });
  }

  /* ---------- 历史上的今天 ---------- */
  function historyUrls(f) {
    var L = langIndex();
    var langs = L === 'zh' ? ['zh', 'en'] : L === 'ja' ? ['ja', 'en'] : ['en'];
    return langs.map(function (l) {
      return { lang: l, events: 'https://' + l + '.wikipedia.org/api/rest_v1/feed/onthisday/events/' + f.m + '/' + f.d,
               births: 'https://' + l + '.wikipedia.org/api/rest_v1/feed/onthisday/births/' + f.m + '/' + f.d,
               deaths: 'https://' + l + '.wikipedia.org/api/rest_v1/feed/onthisday/deaths/' + f.m + '/' + f.d };
    });
  }
  function renderHistory(data, f) {
    var box = $('worldBody'), lang = langIndex();
    var events = data.events || [], births = data.births || [], deaths = data.deaths || [];
    var srcNote = data.fallback ? ' <span class="world-fallback">(EN)</span>' : '';
    if (!events.length && !births.length && !deaths.length) {
      box.innerHTML = '<p class="world-empty">' + t('historyEmpty') + '</p>';
      $('worldSource').textContent = t('srcHistory') + srcNote;
      return;
    }
    var html = '';
    function section(title, list, cls) {
      if (!list || !list.length) return;
      html += '<div class="world-sec"><h3 class="world-sec-title">' + title + '</h3><ul class="world-list">';
      list.slice(0, 12).forEach(function (it) {
        var text = it.text || '';
        // 去除标题里的年份重复（维基有时 text 已含年份）
        html += '<li class="world-item ' + cls + '"><span class="world-year">' + it.year + '</span><span class="world-txt">' + esc(text) + '</span></li>';
      });
      html += '</ul></div>';
    }
    var L = lang;
    section(L === 'zh' ? '事件' : L === 'ja' ? '出来事' : 'Events', events, 'ev');
    section(L === 'zh' ? '出生' : L === 'ja' ? '誕生' : 'Births', births, 'bi');
    section(L === 'zh' ? '逝世' : L === 'ja' ? '死去' : 'Deaths', deaths, 'de');
    box.innerHTML = html;
    $('worldSource').innerHTML = t('srcHistory') + srcNote;
  }
  function loadHistory() {
    var f = fmtDate(currentDate()), box = $('worldBody'), lang = langIndex();
    var cacheKey = f.key + ':' + lang;
    if (cacheHistory[cacheKey]) { renderHistory(cacheHistory[cacheKey], f); return; }
    box.innerHTML = '<p class="world-loading"><span class="world-spin"></span> ' + t('historyLoading') + '</p>';
    $('worldSource').textContent = '';
    var urls = historyUrls(f);
    // 先尝试首选语言，失败回退英文
    function tryLang(i) {
      if (i >= urls.length) { box.innerHTML = '<p class="world-empty">' + t('historyFail') + '</p>'; return; }
      var u = urls[i];
      Promise.all([
        netFetch(u.events).then(function (r) { return r.json(); }).catch(function () { return { events: [] }; }),
        netFetch(u.births).then(function (r) { return r.json(); }).catch(function () { return { births: [] }; }),
        netFetch(u.deaths).then(function (r) { return r.json(); }).catch(function () { return { deaths: [] }; })
      ]).then(function (arr) {
        var res = { events: arr[0].events || [], births: arr[1].births || [], deaths: arr[2].deaths || [], fallback: i > 0 };
        if (!res.events.length && !res.births.length && !res.deaths.length && i < urls.length - 1) { tryLang(i + 1); return; }
        cacheHistory[cacheKey] = res;
        renderHistory(res, f);
      });
    }
    tryLang(0);
  }

  /* ---------- 世界节日 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* 覆盖主要国家/地区的 ISO 3166-1 alpha-2 代码（Nager.Date 支持列表的子集，含全部大国与人口大区） */
  var COUNTRY_CODES = [
    'AD','AE','AF','AL','AM','AO','AR','AT','AU','AZ','BA','BB','BD','BE','BF','BG','BH','BI','BJ','BN','BO','BR','BS','BW','BY','BZ','CA','CD','CG','CH','CI','CL','CM','CN','CO','CR','CU','CY','CZ','DE','DJ','DK','DO','DZ','EC','EE','EG','ER','ES','ET','FI','FJ','FR','GA','GB','GD','GE','GH','GM','GN','GQ','GR','GT','GW','GY','HN','HR','HT','HU','ID','IE','IL','IN','IQ','IR','IS','IT','JM','JO','JP','KE','KG','KH','KM','KP','KR','KW','KZ','LA','LB','LI','LK','LR','LS','LT','LU','LV','LY','MA','MC','MD','ME','MG','MK','ML','MM','MN','MO','MR','MT','MU','MV','MW','MX','MY','MZ','NA','NE','NG','NI','NL','NO','NP','NZ','OM','PA','PE','PG','PH','PK','PL','PT','PY','QA','RO','RS','RU','RW','SA','SD','SE','SG','SI','SK','SL','SM','SN','SO','SR','SS','ST','SV','SY','SZ','TD','TG','TH','TJ','TL','TM','TN','TO','TR','TT','TW','TZ','UA','UG','US','UY','UZ','VA','VE','VN','XK','YE','ZA','ZM','ZW'
  ];

  function loadCountries() {
    if (countriesList) return Promise.resolve(countriesList);
    try {
      var cached = localStorage.getItem('world.countries');
      if (cached) { countriesList = JSON.parse(cached); return Promise.resolve(countriesList); }
    } catch (e) {}
    return netFetch('https://date.nager.at/api/v3/AvailableCountries').then(function (r) { return r.json(); }).then(function (arr) {
      countriesList = arr || [];
      try { localStorage.setItem('world.countries', JSON.stringify(countriesList)); } catch (e) {}
      return countriesList;
    }).catch(function () { countriesList = []; return countriesList; });
  }

  /* 按「国家 + 年」缓存全年节日，避免每次换日期都重新拉取全部国家 */
  var yearCache = {};   // 'YYYY' -> { code: [holidays...] }（内存）
  function ensureYear(year) {
    if (yearCache[year]) return Promise.resolve(yearCache[year]);
    try {
      var stored = localStorage.getItem('world.year.' + year);
      if (stored) { yearCache[year] = JSON.parse(stored); return Promise.resolve(yearCache[year]); }
    } catch (e) {}
    // 优先用 Nager 官方支持列表，失败回退到内置代码表
    return loadCountries().then(function (list) {
      var codes = (list && list.length) ? list.map(function (c) { return c.countryCode || c.key || ''; }).filter(Boolean) : COUNTRY_CODES;
      if (!codes.length) codes = COUNTRY_CODES;
      var acc = {};
      var CONCURRENCY = 10, i = 0;
      function worker() {
        if (i >= codes.length) return Promise.resolve();
        var code = codes[i++];
        return netFetch('https://date.nager.at/api/v3/PublicHolidays/' + year + '/' + code)
          .then(function (r) { return r.json(); })
          .then(function (lst) { acc[code] = Array.isArray(lst) ? lst : []; })
          .catch(function () { acc[code] = []; })
          .then(worker);
      }
      var pool = [];
      for (var k = 0; k < CONCURRENCY; k++) pool.push(worker());
      return Promise.all(pool).then(function () {
        yearCache[year] = acc;
        try { localStorage.setItem('world.year.' + year, JSON.stringify(acc)); } catch (e) {}
        return acc;
      });
    });
  }

  function holidayForDate(year, monthDay) {
    return ensureYear(year).then(function (acc) {
      var results = [];
      Object.keys(acc).forEach(function (code) {
        var arr = acc[code] || [];
        arr.forEach(function (h) {
          if (h.date && h.date.slice(5) === monthDay && h.name) {
            results.push({ code: code, name: h.name, localName: h.localName || h.name, national: h.global !== false });
          }
        });
      });
      return results;
    });
  }

  function renderHoliday(list, f) {
    var box = $('worldBody'), lang = langIndex();
    if (!list.length) {
      box.innerHTML = '<p class="world-empty">' + t('holidayEmpty') + '</p>';
      $('worldSource').textContent = t('srcHoliday');
      return;
    }
    // 按国家代码排序，全国性优先
    list.sort(function (a, b) { if (a.national !== b.national) return a.national ? -1 : 1; return a.code < b.code ? -1 : 1; });
    var html = '<p class="world-count">' + t('holidayCount').replace('{n}', list.length) + '</p><div class="world-holiday-grid">';
    list.forEach(function (h) {
      html += '<div class="wh-item"><span class="wh-flag">' + flagOf(h.code) + '</span><span class="wh-name">' + esc(h.name) + '</span><span class="wh-meta">' + esc(h.code) + (h.localName && h.localName !== h.name ? ' · ' + esc(h.localName) : '') + (h.national ? '' : ' · ' + t('partial')) + '</span></div>';
    });
    html += '</div>';
    box.innerHTML = html;
    $('worldSource').textContent = t('srcHoliday');
  }
  function loadHoliday() {
    var f = fmtDate(currentDate()), box = $('worldBody');
    var cacheKey = f.ymd;
    if (cacheHoliday[cacheKey]) { renderHoliday(cacheHoliday[cacheKey], f); return; }
    box.innerHTML = '<p class="world-loading"><span class="world-spin"></span> ' + t('holidayLoading') + '</p>';
    $('worldSource').textContent = '';
    holidayForDate(f.y, f.key).then(function (list) {
      cacheHoliday[cacheKey] = list;
      renderHoliday(list, f);
    });
  }

  /* 国家代码 -> 国旗 emoji（区域指示符） */
  function flagOf(code) {
    var c = String(code).toUpperCase();
    if (c === 'XK') return '🇽🇰';
    if (c.length !== 2) return '';
    if (!/[A-Z]{2}/.test(c)) return '';
    return String.fromCodePoint.apply(null, c.split('').map(function (ch) { return 127397 + ch.charCodeAt(0); }));
  }

  /* 暴露给 app.js：世界面板由本文件自持 */
})();
