/* ChannelDesk frontend — shared shell + page renderers */
(function () {
  'use strict';

  const BUILD = '20270102-2000';
  const API_BASE = ((window.CD_CONFIG && window.CD_CONFIG.apiBase) || '').replace(/\/$/, '');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const nf = new Intl.NumberFormat('en-IN');

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => nf.format(Number(n || 0));
  const money = (cents) => '₹' + nf.format(Math.round(Number(cents || 0) / 100));
  const CUR_SYM = { USD: '$', INR: '₹', EUR: '€', GBP: '£', AUD: 'A$', CAD: 'C$', SGD: 'S$', AED: 'AED ',
    SAR: 'SAR ', JPY: '¥', PKR: '₨', BDT: '৳', LKR: 'Rs ', NPR: 'रु' };
  function moneyIn(cents, cur) {
    const c = String(cur || 'USD').toUpperCase();
    return (CUR_SYM[c] || c + ' ') + nf.format(Math.round(Number(cents || 0) / 100));
  }

  async function api(path, opts) {
    const res = await fetch(API_BASE + path, Object.assign({ credentials: 'include' }, opts || {}, {
      headers: Object.assign({ 'Content-Type': 'application/json' }, (opts && opts.headers) || {})
    }));
    if (res.status === 401) { location.href = '/login.html'; throw new Error('Not signed in'); }
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch (e) { json = { error: text }; }
    if (!res.ok) throw new Error(json.error || ('HTTP ' + res.status));
    return json;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  function fmtTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  }
  // Channel label used in pickers/chips: the same page can exist on Facebook and
  // Instagram under one name, so the platform goes in brackets.
  const PLATFORM_LABEL = { youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook' };
  function chLabel(x) {
    if (!x) return '';
    // YouTube is the default and its name is unique — only Facebook / Instagram
    // share names, so only those carry the bracket.
    if (!x.platform || x.platform === 'youtube') return x.name;
    return x.name + ' (' + (PLATFORM_LABEL[x.platform] || x.platform) + ')';
  }

  // ---- last-synced indicator (top bar, every page)
  let syncedAt = null;
  function agoText(d) {
    const sec = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
    if (sec < 60) return sec + 's ago';
    const min = Math.round(sec / 60);
    if (min < 60) return min + ' min ago';
    const hr = Math.round(min / 60);
    if (hr < 24) return hr + ' h ago';
    return fmtDate(d) + ', ' + fmtTime(d);
  }
  function renderSynced() {
    const el = document.getElementById('synced');
    if (!el) return;
    if (!syncedAt) { el.textContent = ''; el.classList.add('off'); return; }
    el.classList.remove('off');
    el.textContent = 'Synced ' + agoText(syncedAt);
    el.title = 'Last synced ' + fmtDate(syncedAt) + ', ' + fmtTime(syncedAt);
  }
  function setSynced(v) {
    const d = v ? new Date(v) : null;
    syncedAt = d && !isNaN(d.getTime()) ? d : null;
    renderSynced();
  }
  setInterval(renderSynced, 30000);

  function fmtDateTime(iso) {
    if (!iso) return '—';
    return fmtDate(iso) + ' ' + new Date(iso).getFullYear() + ', ' + fmtTime(iso);
  }
  function daysAgo(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  const PLAT_LABEL = { youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook' };
  const PC = { youtube: 'yt', instagram: 'ig', facebook: 'fb' };
  const pclass = (p) => PC[p] || 'yt';
  const dot = (p) => '<i class="dot ' + pclass(p) + '"></i>';
  const platPill = (p) => '<span class="plat ' + pclass(p) + '">' + dot(p) + (PLAT_LABEL[p] || p) + '</span>';
  const statusPill = (s) => '<span class="pill ' + ({ published: 'ok', scheduled: 'sched', draft: 'draft' }[s] || 'draft') + '">' +
    (s ? s[0].toUpperCase() + s.slice(1) : 'Draft') + '</span>';

  const ICON = {
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5.5" width="13" height="13" rx="3"/><path d="M15.5 10.5l5.5-3v9l-5.5-3z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8.5 21h7M12 17v4"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20.5h18"/><path d="M7 20.5v-7M12 20.5V7.5M17 20.5v-4.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 5.5v13M5.5 12h13"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15.5V10a6 6 0 1 0-12 0v5.5L4.5 18h15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.6 4.6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 16.5 16.5 7.5M9.5 7.5h7v7"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5.5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="18.5" r="1.3"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5h3.2a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3.2"/><path d="M10 8.2 13.8 12 10 15.8"/><path d="M13.8 12H4.5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7 10 5 5 5-5"/></svg>'
  };

  const NAV = [
    ['overview', 'Overview', 'grid', '/'],
    ['uploads', 'Uploads', 'video', '/uploads.html'],
    ['calendar', 'Calendar', 'cal', '/calendar.html'],
    ['channels', 'Channels', 'monitor', '/channels.html'],
    ['analytics', 'Analytics', 'chart', '/analytics.html']
  ];

  // ---------------------------------------------------------------- shell
  let meCache = null;   // /api/me is stable for the session — fetched once

  async function renderShell(page, title) {
    const side = $('#side');
    const top = $('#topbar');
    const me = meCache || (meCache = await api('/api/me'));
    const user = me.user;
    if (!user) {
      // Not signed in: leave for the login page before drawing anything, so the
      // dashboard never flashes on screen first.
      location.replace('/login.html');
      const e = new Error('login required');
      e.code = 'LOGIN';
      throw e;
    }

    side.innerHTML =
      '<a class="brand" href="' + esc(location.pathname + location.search) + '" title="Reload this page">' +
      '<img class="brandlogo" src="/logo-lockup.webp" width="137" height="52" alt="ChannelDesk" decoding="async"></a>' +
      '<nav class="nav">' +
      NAV.map((n) => '<a class="' + (n[0] === page ? 'on' : '') + '" href="' + n[3] + '">' + ICON[n[2]] + '<span>' + n[1] + '</span></a>').join('') +
      '</nav>' +
      '<div class="sidenote"><span class="k">Next up</span><b id="nextup-title">—</b><span class="m" id="nextup-meta">—</span></div>' +
      '<div class="sidefoot">' +
        '<div class="acct">' +
          ((user && user.avatar)
            ? '<img class="avatar avimg" src="' + esc(user.avatar) + '" alt="" referrerpolicy="no-referrer">'
            : '<span class="avatar">' + esc((user && user.name ? user.name : 'U').slice(0, 2).toUpperCase()) + '</span>') +
          '<span class="who"><b title="' + esc((user && user.name) || 'Signed in') + '">' + esc((user && user.name) || 'Signed in') + '</b>' +
          '<span id="user-channels">—</span></span>' +
          '<a class="signout" id="signout" href="' + esc(API_BASE) + '/auth/logout" title="Sign out" aria-label="Sign out">' + ICON.logout + '</a>' +
        '</div>' +
        '<div class="sidebuild"><span>v0.2.0</span><i></i><span>build ' + BUILD + '</span></div>' +
      '</div>';

    const avImg = side.querySelector('img.avatar');
    if (avImg) {
      avImg.onerror = function () {
        const sp = document.createElement('span');
        sp.className = 'avatar';
        sp.textContent = (user && user.name ? user.name : 'U').slice(0, 2).toUpperCase();
        avImg.replaceWith(sp);
      };
    }

    top.innerHTML =
      '<button class="iconbtn m-menu" aria-label="Menu">' + ICON.menu + '</button>' +
      '<h1>' + esc(title) + '</h1><span class="grow"></span>' +
      '<span class="synced off" id="synced"></span>' +
      '<div class="searchwrap"><div class="search">' + ICON.search +
        '<input id="gsearch" type="search" placeholder="Search uploads" autocomplete="off" spellcheck="false" aria-label="Search uploads">' +
        '<button class="sp-cancel" id="sp-cancel" type="button">Cancel</button>' +
        '</div><div class="searchpop off" id="gsearch-pop"></div></div>' +
      '<button class="iconbtn m-search" id="m-search" aria-label="Search uploads">' + ICON.search + '</button>' +
      '<button class="iconbtn" aria-label="Notifications">' + ICON.bell + '</button>' +
      '<a class="btn btn-primary" href="/log-upload.html">' + ICON.plus + '<span>Schedule upload</span></a>';

    // global upload search: type -> instant results (server-side index), Enter -> the uploads page
    (function wireGlobalSearch() {
      const inp = document.getElementById('gsearch');
      const pop = document.getElementById('gsearch-pop');
      if (!inp || !pop) return;

      const f = { channel: '', from: '', to: '' };   // filters kept for this page view
      let channels = null, timer = null, seq = 0;

      function close() {
        pop.classList.add('off'); pop.innerHTML = '';
        if (!inp.value.trim()) document.body.classList.remove('search-open');
      }
      function closeMobile() {
        inp.value = ''; close(); document.body.classList.remove('search-open'); inp.blur();
      }

      function query() {
        const p = new URLSearchParams();
        p.set('q', inp.value.trim());
        if (f.channel) p.set('channel', f.channel);
        if (f.from) p.set('from', f.from);
        if (f.to) p.set('to', f.to);
        return p.toString();
      }

      function filtersHTML() {
        return '<div class="sp-filters">' +
          '<select id="sp-ch" class="sp-sel" aria-label="Filter by channel"><option value="">All channels</option>' +
            (channels || []).map(function (c) {
              return '<option value="' + c.id + '"' + (String(c.id) === String(f.channel) ? ' selected' : '') + '>' +
                esc(chLabel(c)) + '</option>';
            }).join('') +
          '</select>' +
          '<label class="sp-datewrap">From <input type="date" id="sp-from" class="sp-date" value="' + esc(f.from) + '"></label>' +
          '<label class="sp-datewrap">To <input type="date" id="sp-to" class="sp-date" value="' + esc(f.to) + '"></label>' +
          '<span class="sp-btns">' +
            ((f.from || f.to) ? '<button class="sp-clear" id="sp-reset-dates" type="button">Reset dates</button>' : '') +
            ((f.channel || f.from || f.to) ? '<button class="sp-clear" id="sp-clear" type="button">Clear all</button>' : '') +
          '</span>' +
        '</div>';
      }

      function resultsHTML(d) {
        const list = d.uploads || [];
        if (!list.length) {
          return '<div class="sp-empty">No uploads match' + (d.q ? ' "' + esc(d.q) + '"' : '') +
            ((f.channel || f.from || f.to) ? ' with these filters' : '') + '</div>';
        }
        return list.slice(0, 8).map(function (u) {
          return '<a class="sp-row" href="/video.html?id=' + u.id + '">' +
            '<span class="sp-dot ' + (u.platform || '') + '"></span>' +
            '<span class="sp-txt"><b>' + esc(u.title || 'Untitled') + '</b>' +
            '<span>' + esc((u.channel || '') + (u.publish_at ? ' · ' + fmtDate(u.publish_at) : '')) + '</span></span>' +
            '<span class="sp-v">' + (u.status === 'published' ? num(u.views) : '—') + '</span></a>';
        }).join('') +
        (d.total > 8 ? '<a class="sp-all" href="/uploads.html?' + query() + '">All ' + d.total + ' results →</a>' : '');
      }

      function bindFilters() {
        const ch = document.getElementById('sp-ch');
        const from = document.getElementById('sp-from');
        const to = document.getElementById('sp-to');
        const clear = document.getElementById('sp-clear');
        const resetDates = document.getElementById('sp-reset-dates');
        if (ch) ch.onchange = function () { f.channel = this.value; run(); };
        if (from) from.onchange = function () { f.from = this.value; run(); };
        if (to) to.onchange = function () { f.to = this.value; run(); };
        if (resetDates) resetDates.onclick = function () { f.from = ''; f.to = ''; run(); };
        if (clear) clear.onclick = function () { f.channel = ''; f.from = ''; f.to = ''; run(); };
      }

      async function run() {
        if (!inp.value.trim()) { close(); return; }
        const my = ++seq;
        try {
          if (!channels) {
            const c = await api('/api/channels').catch(function () { return { channels: [] }; });
            channels = c.channels || [];
          }
          const d = await api('/api/search?' + query());
          if (my !== seq) return;
          pop.innerHTML = filtersHTML() + resultsHTML(d);
          bindFilters();
          pop.classList.remove('off');
        } catch (e) { close(); }
      }

      inp.addEventListener('input', function () {
        clearTimeout(timer);
        if (!inp.value.trim()) { close(); return; }
        timer = setTimeout(run, 140);
      });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && inp.value.trim()) location.href = '/uploads.html?' + query();
        if (e.key === 'Escape') closeMobile();
      });
      const cancel = document.getElementById('sp-cancel');
      if (cancel) cancel.addEventListener('click', closeMobile);
      const mBtn2 = document.getElementById('m-search');
      if (mBtn2) mBtn2.addEventListener('click', function () {
        document.body.classList.add('search-open');
        inp.focus();
        if (inp.value.trim()) run();
      });
      if (window.__cdSearchCleanup) { try { window.__cdSearchCleanup(); } catch (e) { /* ignore */ } }
      function onDocClick(e) {
        if (e.target.closest('.searchwrap') || e.target.closest('#m-search')) return;
        close();
      }
      document.addEventListener('click', onDocClick);
      window.__cdSearchCleanup = function () { document.removeEventListener('click', onDocClick); };
      window.__cdCloseSearch = function () { document.body.classList.remove('search-open'); close(); };
      inp.addEventListener('focus', function () { if (inp.value.trim()) run(); });
    })();

    // mobile bottom tab bar (the sidebar is hidden under 900px)
    let tab = document.getElementById('tabbar');
    if (!tab) { tab = document.createElement('nav'); tab.id = 'tabbar'; tab.className = 'tabbar'; document.body.appendChild(tab); }
    tab.innerHTML = NAV.map((n) => '<a class="' + (n[0] === page ? 'on' : '') + '" href="' + n[3] + '">' + ICON[n[2]] + '<span>' + n[1] + '</span></a>').join('');

    // mobile menu: the hamburger opens the sidebar as a drawer over the page
    const mBtn = document.querySelector('.m-menu');
    if (mBtn) {
      let back = document.querySelector('.mnav-back');
      if (!back) { back = document.createElement('div'); back.className = 'mnav-back'; document.body.appendChild(back); }
      mBtn.addEventListener('click', function () { document.body.classList.toggle('menu-open'); });
      back.addEventListener('click', function () { document.body.classList.remove('menu-open'); });
      if (!window.__cdEscWired) {
        window.__cdEscWired = true;
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('menu-open'); });
      }
    }

    // next-up card from the overview endpoint
    api('/api/overview').then(function (d) {
      const up = d.upcoming && d.upcoming[0];
      $('#nextup-title').textContent = up ? up.title : 'Nothing scheduled';
      $('#nextup-meta').innerHTML = up
        ? dot(up.platform) + esc((up.channel || '—') + ' · ' + fmtDate(up.publish_at) + ', ' + fmtTime(up.publish_at))
        : 'Schedule an upload to plan one';
      $('#user-channels').textContent = d.kpi.channels + ' channel' + (d.kpi.channels === 1 ? '' : 's');
    }).catch(function () { /* shell still renders */ });

    // "Synced 3 min ago" — the most recent last_synced_at across the channels
    api('/api/channels').then(function (c) {
      const times = (c.channels || []).map(function (x) { return x.last_synced_at ? new Date(x.last_synced_at).getTime() : 0; })
        .filter(function (t) { return t > 0; });
      if (times.length) setSynced(new Date(Math.max.apply(null, times)));
    }).catch(function () { /* the note just stays hidden */ });
  }

  // ---------------------------------------------------------------- helpers
  function barsHTML(weekly, max) {
    const top = max || Math.max.apply(null, weekly.map((w) => w.views).concat([1]));
    return weekly.map((w, i) =>
      '<div class="bcol"><span class="bv">' + shortNum(w.views) + '</span>' +
      '<div class="bar' + (i === weekly.length - 1 ? ' hot' : '') + '" style="height:' +
      Math.max(2, Math.round((w.views / top) * 118)) + 'px"></div></div>').join('');
  }
  function shortNum(n) {
    n = Number(n || 0);
    if (n >= 10000000) return (n / 10000000).toFixed(1) + 'Cr';
    if (n >= 100000) return (n / 100000).toFixed(1) + 'L';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return String(n);
  }
  function labelsHTML(weekly) {
    return weekly.map((w) => '<span>' + esc(w.label) + '</span>').join('');
  }
  function whenText(u) {
    if (!u.publish_at) return '—';
    if (u.status === 'scheduled') return 'Scheduled ' + fmtDateTime(u.publish_at);
    return daysAgo(u.publish_at);
  }
  function fmtDur(sec) {
    sec = Math.round(Number(sec || 0));
    if (!sec) return '—';
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60;
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0')
      : m + ':' + String(x).padStart(2, '0');
  }
  function fmtWatch(sec) {
    sec = Number(sec || 0);
    if (sec >= 3600) return (sec / 3600).toFixed(1).replace(/\.0$/, '') + ' hrs';
    if (sec >= 60) return Math.round(sec / 60) + ' min';
    return sec + ' sec';
  }
  function pct(v) { return (Math.round(Number(v || 0) * 10) / 10) + '%'; }
  function irow(label, val) { return '<div class="irow"><span>' + label + '</span><b>' + val + '</b></div>'; }
  const BD_TITLES = { traffic_source: 'Traffic source', age_gender: 'Age & gender', country: 'Country', device: 'Device',
    playback_location: 'Playback location', subscriber_status: 'Subscribers', device_os: 'Device OS',
    search_term: 'YouTube search terms', external_site: 'External sites',
    ig_country: 'Followers by country', ig_city: 'Followers by city', ig_age: 'Followers by age', ig_gender: 'Followers by gender' };
  const BD_WORD = { SUBSCRIBED: 'Subscribed', UNSUBSCRIBED: 'Not subscribed', ANDROID: 'Android', IOS: 'iOS',
    WINDOWS: 'Windows', MACOS: 'macOS', LINUX: 'Linux', CHROMEOS: 'ChromeOS', OTHER: 'Other', WEB: 'Web',
    WATCH: 'Watch page', SHORTS: 'Shorts feed', EMBEDDED: 'Embedded player', CHANNEL: 'Channel page',
    SEARCH: 'YouTube search', BROWSE: 'Browse', EXTERNAL: 'External' };
  const BD_SOURCE = { YT_SEARCH: 'YouTube search', SUGGESTED_VIDEO: 'Suggested videos', BROWSE: 'Browse features',
    SHORTS_FEED: 'Shorts feed', YT_CHANNEL: 'Channel pages', YT_OTHER: 'Other YouTube features', EXTERNAL: 'External',
    PLAYLIST: 'Playlists', END_SCREEN: 'End screens', HASHTAGS: 'Hashtags', ADVERTISING: 'Advertising',
    NO_LINK_OTHER: 'Direct / unknown', LIVE_REDIRECT: 'Live redirect' };
  function bdLabel(kind, label) {
    const raw = String(label || '');
    if (kind === 'search_term' || kind === 'external_site') return raw || '(not set)';
    if (BD_WORD[raw]) return BD_WORD[raw];
    if (kind === 'traffic_source') return BD_SOURCE[raw] || raw.replace(/_/g, ' ').toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
    if (kind === 'age_gender') return raw.replace('age', '').replace('gender', ' · ').replace(/^([0-9]+-[0-9]+)/, '$1 ').trim();
    if (kind === 'country') { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(raw) || raw; } catch (e) { return raw; } }
    if (kind === 'device') return raw.charAt(0) + raw.slice(1).toLowerCase();
    return raw;
  }
  function plural(n, one, many) { return num(n) + ' ' + (Number(n) === 1 ? one : many); }
  function breakdownHTML(kind, rows) {
    const list = (rows || []).slice().sort(function (a, b) { return b.views - a.views; }).slice(0, 8);
    const max = Math.max.apply(null, list.map(function (r) { return r.views; }).concat([1]));
    return '<div class="bdhead">' + esc(BD_TITLES[kind] || kind) + '</div>' + list.map(function (r) {
      return '<div class="hrow"><span class="hl">' + esc(bdLabel(kind, r.label)) + '</span>' +
        '<span class="htrack"><i style="width:' + Math.round((r.views / max) * 100) + '%"></i></span>' +
        '<span class="hv">' + num(r.views) + '</span></div>';
    }).join('');
  }
  function thumbHTML(u) {
    return u.thumbnail_url ? '<img class="uthumb" src="' + esc(u.thumbnail_url) + '" alt="" loading="lazy">' : '';
  }
  function kpiCard(label, value, sub) {
    return '<div class="kpi"><span class="lbl">' + esc(label) + '</span><span class="val">' + esc(value) + '</span>' +
      (sub ? '<span class="delta">' + esc(sub) + '</span>' : '') + '</div>';
  }

  // ---------------------------------------------------------------- pages
  const pages = {};

  pages.overview = async function () {
    const sel = new URLSearchParams(location.search).get('channel') || '';
    const [d, chs] = await Promise.all([
      api('/api/overview' + (sel ? '?channel=' + encodeURIComponent(sel) : '')),
      api('/api/channels')
    ]);
    const c = $('#content');
    const picked = chs.channels.filter(function (x) { return String(x.id) === sel; })[0];
    const picker = chs.channels.length > 1
      ? '<div class="filters"><label class="chpick">Channel: <select id="ov-ch">' +
        '<option value="">All channels</option>' +
        chs.channels.map(function (x) {
          return '<option value="' + x.id + '"' + (String(x.id) === sel ? ' selected' : '') + '>' +
            esc(chLabel(x)) + '</option>';
        }).join('') + '</select></label></div>'
      : '';
    const scope = picked ? picked.name : 'All channels';
    c.innerHTML = picker +
      '<div class="kpis">' +
      kpiCard('Uploads this month', num(d.kpi.uploadsMonth)) +
      kpiCard('Scheduled · next 14 days', num(d.kpi.scheduled14d)) +
      kpiCard('Views · last 30 days', num(d.kpi.views30d)) +
      kpiCard('Total audience', shortNum(d.kpi.audience)) +
      '</div>' +
      '<section class="panel"><div class="panel-head"><div><h2>Views by week</h2><p>' + esc(scope) + ' · last 8 weeks</p></div></div>' +
      '<div class="bars">' + barsHTML(d.weekly) + '</div><div class="blabels">' + labelsHTML(d.weekly) + '</div></section>' +
      '<div class="grid2">' +
      '<section class="panel"><div class="panel-head"><div><h2>Upcoming</h2><p>Next 7 days · scheduled</p></div><a class="link" href="/calendar.html">Open calendar →</a></div>' +
      '<div id="up-list"></div></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>Recent uploads</h2><p>Latest 5 · ' + esc(scope) + '</p></div><a class="link" href="/uploads.html">All uploads →</a></div>' +
      '<div class="thead t3"><span>Video</span><span>Channel</span><span style="text-align:right">Views</span></div><div id="recent-list"></div></section></div>';

    $('#up-list').innerHTML = d.upcoming.length ? d.upcoming.map((u) =>
      '<div class="listrow"><div class="datebox"><b>' + new Date(u.publish_at).getDate() + '</b><span>' +
      new Date(u.publish_at).toLocaleString('en-IN', { month: 'short' }) + '</span></div>' +
      '<div class="lrmain"><b>' + esc(u.title) + '</b><span>' + dot(u.platform) + esc((u.channel || '—') + ' · ' + fmtTime(u.publish_at)) + '</span></div>' +
      statusPill(u.status) + '</div>').join('')
      : '<p class="note-line">Nothing scheduled. <a class="link" href="/log-upload.html">Schedule an upload →</a></p>';

    $('#recent-list').innerHTML = d.recent.length ? d.recent.map((u) =>
      '<div class="trow t3"><div class="c-title"><b>' + esc(u.title) + '</b><span>Published ' + fmtDate(u.publish_at) + '</span></div>' +
      '<div class="c-ch"><span class="ch">' + dot(u.platform) + esc(u.channel || '—') + '</span></div>' +
      '<div class="c-views">' + num(u.views) + '</div></div>').join('')
      : '<p class="note-line">No uploads yet.</p>';

    const ovCh = document.getElementById('ov-ch');
    if (ovCh) ovCh.onchange = function () {
      location.href = '/' + (this.value ? '?channel=' + encodeURIComponent(this.value) : '');
    };
  };

  pages.uploads = async function () {
    const us0 = new URLSearchParams(location.search);
    const state = {
      platform: '', status: '',
      channel: us0.get('channel') || '',
      from: us0.get('from') || '', to: us0.get('to') || '',
      q: us0.get('q') || '',
      items: [], total: 0, channelTotals: {}, loading: false,
      collapsed: new Set()          // channel ids the user has folded away
    };
    const c = $('#content');
    const chs = await api('/api/channels');
    const chPick = chs.channels.length > 1
      ? '<label class="chpick">Channel: <select id="ch-sel">' +
        '<option value="">All channels</option>' +
        chs.channels.map(function (x) {
          return '<option value="' + x.id + '"' + (String(x.id) === String(state.channel) ? ' selected' : '') + '>' + esc(chLabel(x)) + '</option>';
        }).join('') + '</select></label>'
      : '';
    c.innerHTML =
      '<div class="filters">' +
      '<div class="seg" id="seg-platform"><button class="on" data-v="">All</button><button data-v="youtube">YouTube</button><button data-v="instagram">Instagram</button><button data-v="facebook">Facebook</button></div>' +
      '<div class="seg" id="seg-status"><button class="on" data-v="">Any status</button><button data-v="published">Published</button><button data-v="scheduled">Scheduled</button><button data-v="draft">Draft</button></div>' +
      chPick +
      '<label class="chpick">From <input type="date" id="up-from" class="sp-date" value="' + esc(state.from) + '"></label>' +
      '<label class="chpick">To <input type="date" id="up-to" class="sp-date" value="' + esc(state.to) + '"></label>' +
      '<button class="f-reset" id="up-reset-dates" type="button"' + ((state.from || state.to) ? '' : ' disabled') + '>Reset dates</button>' +
      '<span class="count" id="count"></span></div>' +
      '<section class="panel tblpanel"><div class="thead t4"><span>Video</span><span>Channel</span><span style="text-align:right">Views</span><span style="text-align:right">Status</span></div>' +
      '<div id="rows"></div><div class="morewrap" id="morewrap"></div></section>';

    function rowHTML(u) {
      return '<div class="trow t4"><div class="c-title">' + thumbHTML(u) + '<div class="ctxt"><a class="tlink" href="/video.html?id=' + u.id + '"><b>' + esc(u.title) + '</b></a><span>' +
        (u.format ? u.format[0].toUpperCase() + u.format.slice(1) : 'Video') +
        (u.duration_seconds ? ' · ' + fmtDur(u.duration_seconds) : '') +
        ' · ' + whenText(u) +
        (u.likes || u.comments ? ' · ' + plural(u.likes, 'like', 'likes') + ' · ' + plural(u.comments, 'comment', 'comments') : '') + '</span></div></div>' +
        '<div class="c-ch"><span class="ch">' + dot(u.platform) + esc(u.channel || '—') + '</span></div>' +
        '<div class="c-views">' + (u.status === 'published' ? num(u.views) : '—') + '</div>' +
        '<div class="c-status">' + statusPill(u.status) + '</div></div>';
    }

    function render() {
      const rows = state.items;
      if (!rows.length) {
        $('#count').textContent = '0 uploads';
        $('#rows').innerHTML = '<p class="note-line" style="padding:14px 2px">No uploads match. <a class="link" href="/log-upload.html">Schedule an upload →</a></p>';
        $('#morewrap').innerHTML = '';
        return;
      }
      // group the loaded uploads by channel, alphabetically by channel name
      const groups = [], byKey = new Map();
      rows.forEach(function (u) {
        const k = String(u.channel_id || 'none');
        let g = byKey.get(k);
        if (!g) { g = { id: k, name: u.channel || 'Unknown channel', platform: u.platform, items: [] }; byKey.set(k, g); groups.push(g); }
        g.items.push(u);
      });
      groups.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
      $('#rows').innerHTML = groups.map(function (g) {
        const total = Number(state.channelTotals[g.id] || g.items.length);
        const left = total - g.items.length;
        const closed = state.collapsed.has(g.id);
        return '<div class="chgroup' + (closed ? ' collapsed' : '') + '">' +
          '<button class="chgroup-head" type="button" data-ch="' + esc(g.id) + '" aria-expanded="' + (!closed) + '">' +
            dot(g.platform) + '<b>' + esc(chLabel({ name: g.name, platform: g.platform })) + '</b>' +
            '<span>' + g.items.length + ' of ' + total + ' shown</span>' +
            '<i class="chgroup-chev" aria-hidden="true">' + ICON.chevron + '</i>' +
          '</button>' +
          (closed ? '' :
            g.items.map(rowHTML).join('') +
            (left > 0
              ? '<div class="morewrap"><button class="btn btn-ghost btn-line up-more" data-ch="' + esc(g.id) + '">Load ' +
                Math.min(5, left) + ' more<span> · ' + left + ' left</span></button></div>'
              : '')) +
          '</div>';
      }).join('');
      $$('#rows .up-more').forEach(function (b) {
        b.onclick = function () { loadMore(b.dataset.ch); };
      });
      $$('#rows .chgroup-head').forEach(function (h) {
        h.onclick = function () {
          const id = h.dataset.ch;
          if (state.collapsed.has(id)) state.collapsed.delete(id); else state.collapsed.add(id);
          render();
        };
      });
      $('#count').textContent = 'Showing ' + rows.length + ' of ' + state.total + ' upload' + (state.total === 1 ? '' : 's');
      $('#morewrap').innerHTML = '';
    }

    function queryParams() {
      const q = new URLSearchParams();
      if (state.platform) q.set('platform', state.platform);
      if (state.status) q.set('status', state.status);
      if (state.channel) q.set('channel', state.channel);
      if (state.q) q.set('q', state.q);
      if (state.from) q.set('from', state.from);
      if (state.to) q.set('to', state.to);
      return q;
    }

    // load the next 5 uploads of ONE channel (keeps the other groups as they are)
    async function loadMore(chId) {
      if (state.loading) return;
      state.loading = true;
      const loaded = state.items.filter(function (u) { return String(u.channel_id) === String(chId); }).length;
      const q = queryParams();
      q.set('channel', chId);
      q.set('limit', '5');
      q.set('offset', String(loaded));
      try {
        const d = await api('/api/uploads?' + q.toString());
        state.items = state.items.concat(d.uploads || []);
        if (d.channelTotals) state.channelTotals = Object.assign({}, state.channelTotals, d.channelTotals);
        render();
      } catch (e) { alert(e.message); }
      state.loading = false;
    }

    async function load(reset) {
      if (state.loading) return;
      state.loading = true;
      try {
        if (reset) { state.items = []; state.total = 0; }
        const q = queryParams();
        q.set('limit', '10');           // first 10 overall; each channel then pages 5 at a time
        q.set('offset', '0');
        const d = await api('/api/uploads?' + q.toString());
        state.items = d.uploads || [];
        state.total = Number(d.total || state.items.length);
        state.channelTotals = d.channelTotals || {};
        render();
      } catch (e) {
        $('#rows').innerHTML = '<p class="note-line" style="padding:14px 2px">Could not load uploads: ' + esc(e.message) + '</p>';
      }
      state.loading = false;
    }

    $('#seg-platform').addEventListener('click', function (e) {
      const b = e.target.closest('button'); if (!b) return;
      $$('#seg-platform button').forEach((x) => x.classList.toggle('on', x === b));
      state.platform = b.dataset.v; load(true);
    });
    $('#seg-status').addEventListener('click', function (e) {
      const b = e.target.closest('button'); if (!b) return;
      $$('#seg-status button').forEach((x) => x.classList.toggle('on', x === b));
      state.status = b.dataset.v; load(true);
    });
    const upCh = document.getElementById('ch-sel');
    if (upCh) upCh.onchange = function () { state.channel = this.value; syncUrl(); load(true); };

    const upFrom = document.getElementById('up-from');
    const upTo = document.getElementById('up-to');
    function syncUrl() {
      const u = new URL(location.href);
      const set = function (k, v) { if (v) u.searchParams.set(k, v); else u.searchParams.delete(k); };
      set('q', state.q); set('channel', state.channel); set('from', state.from); set('to', state.to);
      history.replaceState(null, '', u.toString());
    }
    const upReset = document.getElementById('up-reset-dates');
    function syncResetBtn() { if (upReset) upReset.disabled = !(state.from || state.to); }
    if (upFrom) upFrom.onchange = function () { state.from = this.value; syncUrl(); syncResetBtn(); load(true); };
    if (upTo) upTo.onchange = function () { state.to = this.value; syncUrl(); syncResetBtn(); load(true); };
    if (upReset) upReset.onclick = function () {
      state.from = ''; state.to = '';
      if (upFrom) upFrom.value = '';
      if (upTo) upTo.value = '';
      syncUrl(); syncResetBtn(); load(true);
    };

    await load(true);
  };

  pages.calendar = async function () {
    const c = $('#content');
    let month = new Date().toISOString().slice(0, 7);
    let channel = new URLSearchParams(location.search).get('channel') || '';
    const chs = await api('/api/channels');
    const picker = chs.channels.length > 1
      ? '<div class="filters"><label class="chpick">Channel: <select id="cal-ch">' +
        '<option value="">All channels</option>' +
        chs.channels.map(function (x) {
          return '<option value="' + x.id + '"' + (String(x.id) === channel ? ' selected' : '') + '>' +
            esc(chLabel(x)) + '</option>';
        }).join('') + '</select></label></div>'
      : '';
    c.innerHTML = picker + '<div class="calwrap"><section class="panel" id="cal-panel"></section><aside class="panel calside" id="cal-side"></aside></div>';

    const calCh = document.getElementById('cal-ch');
    if (calCh) calCh.onchange = function () {
      channel = this.value;
      const u = new URL(location.href);
      if (channel) u.searchParams.set('channel', channel); else u.searchParams.delete('channel');
      history.replaceState(null, '', u);
      load();
    };

    async function load() {
      const d = await api('/api/calendar?month=' + encodeURIComponent(month) +
        (channel ? '&channel=' + encodeURIComponent(channel) : ''));
      const [y, m] = month.split('-').map(Number);
      const first = new Date(Date.UTC(y, m - 1, 1));
      const start = new Date(first);
      const offset = (start.getUTCDay() + 6) % 7; // Monday first
      start.setUTCDate(start.getUTCDate() - offset);

      const byDay = {};
      d.items.forEach(function (it) {
        const k = new Date(it.publish_at).toISOString().slice(0, 10);
        (byDay[k] = byDay[k] || []).push(it);
      });

      const today = new Date().toISOString().slice(0, 10);
      const cells = [];
      for (let i = 0; i < 42; i++) {
        const day = new Date(start.getTime() + i * 86400000);
        const key = day.toISOString().slice(0, 10);
        const out = day.getUTCMonth() !== m - 1;
        const evs = byDay[key] || [];
        cells.push('<div class="cell' + (out ? ' out' : '') + (key === today ? ' today' : '') + '" data-day="' + key + '">' +
          '<span class="dn">' + day.getUTCDate() + '</span>' +
          evs.map((e) => '<div class="ev ' + pclass(e.platform) + (e.status === 'scheduled' ? ' sch' : '') + '" title="' +
            esc(e.title + ' · ' + fmtTime(e.publish_at) + (e.status === 'scheduled' ? ' · scheduled' : '')) + '">' +
            '<b class="evt">' + fmtTime(e.publish_at) + '</b><span>' + esc(e.title) + '</span></div>').join('') +
          '<div class="edots">' + evs.map((e) => '<i class="dot ' + pclass(e.platform) + '"></i>').join('') + '</div></div>');
      }

      const monthName = first.toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
      $('#cal-panel').innerHTML =
        '<div class="calhead"><div><h2>' + monthName + '</h2><p>' + d.items.length + ' uploads in view</p></div>' +
        '<div class="calnav"><button class="iconbtn" id="prev" aria-label="Previous month">‹</button>' +
        '<button class="btn btn-ghost" id="today">Today</button>' +
        '<button class="iconbtn" id="next" aria-label="Next month">›</button></div></div>' +
        '<div class="calgrid"><div class="dow">Mon</div><div class="dow">Tue</div><div class="dow">Wed</div><div class="dow">Thu</div><div class="dow">Fri</div><div class="dow">Sat</div><div class="dow">Sun</div>' +
        cells.join('') + '</div>' +
        '<div class="calday" id="cal-day"></div>';

      // tapping a date shows that day's uploads below the grid (the main way on mobile,
      // where the chips inside the cells are hidden)
      const dayBox = $('#cal-day');
      function showDay(key) {
        const evs = byDay[key] || [];
        const dt = new Date(key + 'T00:00:00Z');
        const label = dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
        dayBox.innerHTML = '<div class="calday-h">' + esc(label) + '</div>' +
          (evs.length ? evs.map(function (e) {
            return '<div class="calday-row"><b>' + fmtTime(e.publish_at) + '</b>' +
              '<div class="cdr-main"><span class="cdr-t">' + esc(e.title) + '</span>' +
              '<span class="cdr-m">' + dot(e.platform) + esc(e.channel || '') + ' · ' + (e.status === 'scheduled' ? 'Scheduled' : 'Published') + '</span></div>' +
              '<a class="link" href="/video.html?id=' + e.id + '">Open</a></div>';
          }).join('') : '<p class="note-line">Nothing on this day.</p>');
        dayBox.style.display = 'block';
      }
      $$('#cal-panel .cell').forEach(function (cell) {
        cell.addEventListener('click', function () {
          $$('#cal-panel .cell').forEach(function (x) { x.classList.remove('sel'); });
          cell.classList.add('sel');
          showDay(cell.dataset.day);
        });
      });

      $('#cal-side').innerHTML = '<div class="panel-head"><div><h2>Next 7 days</h2><p>' + d.next7.length + ' scheduled</p></div></div>' +
        (d.next7.length ? d.next7.map((u) =>
          '<div class="listrow"><div class="datebox"><b>' + new Date(u.publish_at).getDate() + '</b><span>' +
          new Date(u.publish_at).toLocaleString('en-IN', { month: 'short' }) + '</span></div>' +
          '<div class="lrmain"><b>' + esc(u.title) + '</b><span>' + dot(u.platform) + esc((u.channel || '—') + ' · ' + fmtTime(u.publish_at)) + '</span></div></div>').join('')
          : '<p class="note-line">Nothing scheduled.</p>');

      $('#prev').onclick = function () { month = shiftMonth(month, -1); load(); };
      $('#next').onclick = function () { month = shiftMonth(month, 1); load(); };
      $('#today').onclick = function () { month = new Date().toISOString().slice(0, 7); load(); };
    }
    await load();
  };

  function shiftMonth(ym, delta) {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    return d.toISOString().slice(0, 7);
  }

  pages.channels = async function () {
    const d = await api('/api/channels');
    const c = $('#content');
    c.innerHTML =
      '<div class="pagehead"><div><h2>' + d.channels.length + ' channel' + (d.channels.length === 1 ? '' : 's') + '</h2>' +
      '<p>Connect more from the <a class="link" href="/connect.html">connect page</a></p></div></div>' +
      (d.channels.length ? '<div class="chgrid">' + d.channels.map(channelCard).join('') + '</div>'
        : '<section class="panel"><p class="note-line">No channels connected yet. <a class="link" href="/connect.html">Connect one →</a></p></section>');
  };

  function channelCard(ch) {
    return '<article class="chcard">' +
      '<div class="chc-top">' + platPill(ch.platform) + '</div>' +
      '<h3>' + esc(ch.name) + '</h3><p class="handle">' + esc(ch.handle || '') + '</p>' +
      '<div class="chc-num"><b>' + shortNum(ch.followers) + '</b><span>' + (ch.platform === 'youtube' ? 'subscribers' : 'followers') + '</span></div>' +
      '<div class="chc-stats"><span>' + num(ch.uploads_month) + ' uploads in ' + new Date().toLocaleString('en-IN', { month: 'short' }) + '</span>' +
      '<span>' + (ch.last_upload ? 'Last ' + fmtDate(ch.last_upload) : 'No uploads') + '</span></div>' +
      sparkline(ch.spark || []) +
      '<a class="chc-link" href="/channel.html?id=' + ch.id + '">Open channel ' + ICON.arrow + '</a></article>';
  }

  function sparkline(vals) {
    if (!vals.length) return '';
    const max = Math.max.apply(null, vals.concat([1]));
    const pts = vals.map((v, i) => ((2 + i * (96 / Math.max(1, vals.length - 1))).toFixed(1)) + ',' + (30 - (v / max) * 26).toFixed(1)).join(' ');
    return '<svg class="spark" viewBox="0 0 100 34" preserveAspectRatio="none"><polygon points="2,32 ' + pts + ' 98,32" fill="#EFF4FF"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="#0A5CFF" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }

  pages.channel = async function () {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) { location.href = '/channels.html'; return; }
    const d = await api('/api/channels/' + encodeURIComponent(id));
    const ch = d.channel;
    setSynced(ch.last_synced_at);
    const c = $('#content');
    document.title = 'ChannelDesk — ' + ch.name;
    const h1 = document.querySelector('#topbar h1'); if (h1) h1.textContent = ch.name;
    const isYt = ch.platform === 'youtube';
    const ins = d.insights || {};
    const bd = d.breakdown || {};
    const chMeta = [ch.country,
      ch.category ? ch.category : null,
      ch.website ? ch.website.replace(/^https?:\/\//, '') : null,
      ch.phone || null, ch.email || null,
      ch.channel_created_at ? 'Joined ' + fmtDate(ch.channel_created_at) : null,
      ch.total_views ? num(ch.total_views) + ' total views' : null,
      ch.video_count ? num(ch.video_count) + ' videos' : null,
      ch.default_language ? 'Language ' + ch.default_language : null
    ].filter(Boolean).join(' · ');
    const chTags = [ch.topics ? 'Topics: ' + ch.topics : null, ch.keywords ? 'Keywords: ' + ch.keywords : null]
      .filter(Boolean).join(' · ');

    c.innerHTML =
      '<section class="panel chhead">' +
      '<span class="chavatar ' + pclass(ch.platform) + '">' + (ch.avatar ? '<img src="' + esc(ch.avatar) + '" alt="">' : esc((ch.name || '?').slice(0, 2).toUpperCase())) + '</span>' +
      '<div class="chid">' + platPill(ch.platform) + '<h2>' + esc(ch.name) + '</h2><p>' + esc(ch.handle || '') + '</p>' +
      (ch.description ? '<p class="chdesc">' + esc(ch.description) + '</p>' : '') +
      (chMeta ? '<p class="chmeta">' + esc(chMeta) + '</p>' : '') +
      (chTags ? '<p class="chmeta">' + esc(chTags) + '</p>' : '') +
      (isYt ? '<p class="chmeta">Revenue currency: <select id="cur-sel" class="cur-sel">' +
        ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'SGD', 'AED'].map(function (c) {
          return '<option' + ((ch.currency || 'USD') === c ? ' selected' : '') + '>' + c + '</option>';
        }).join('') + '</select></p>' : '') + '</div>' +
      '<div class="chacts"><span class="pill ok">Connected</span>' +
      '<button class="btn btn-ghost" id="sync-btn">Sync now</button>' +
      '<button class="iconbtn" id="disconnect" title="Disconnect">' + ICON.dots + '</button></div>' +
      '<div class="chstats">' +
      '<div><b>' + shortNum(ch.followers) + '</b><span>' + (isYt ? 'subscribers' : 'followers') + '</span></div>' +
      '<div><b>' + num(ch.uploads_month) + '</b><span>uploads this month</span></div>' +
      '<div><b>' + num(ins.views || (isYt ? 0 : ins.reach)) + '</b><span>views · last 30 days</span></div>' +
      '<div><b>' + (ch.last_upload ? fmtDate(ch.last_upload) : '—') + '</b><span>last upload</span></div>' +
      '</div></section>' +
      '<div class="grid2">' +
      '<section class="panel"><div class="panel-head"><div><h2>Views by week</h2><p>' + esc(ch.name) + ' · last 8 weeks</p></div></div>' +
      '<div class="bars">' + barsHTML(d.weekly) + '</div><div class="blabels">' + labelsHTML(d.weekly) + '</div></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>Insights</h2><p>Last 30 days</p></div></div>' +
      '<div class="ilist">' +
      (isYt
        ? irow('Views', num(ins.views)) +
          irow('Watch time', fmtWatch(ins.watch_time_seconds)) +
          irow('Avg view duration', fmtDur(ins.average_view_duration)) +
          irow('Avg view %', ins.views ? pct(ins.avg_view_percentage) : '—') +
          irow('Likes', num(ins.likes)) +
          irow('Comments', num(ins.comments)) +
          irow('Shares', num(ins.shares)) +
          irow('Subscribers', '+' + num(ins.subscribers_gained) + ' / -' + num(ins.subscribers_lost)) +
          irow('Revenue', moneyIn(ins.revenue_cents, ch.currency))
        : irow('Views', num(ins.views)) +
          irow('Video views', num(ins.video_views)) +
          irow('Profile views', num(ins.profile_views)) +
          irow('Engagements', num(ins.engagements)) +
          irow('New follows', num(ins.new_follows)) +
          irow('Total interactions', num(ins.total_interactions)) +
          irow('Likes', num(ins.likes)) +
          irow('Comments', num(ins.comments)) +
          irow('Shares', num(ins.shares)) +
          irow('Saves', num(ins.saves))) +
      '</div></section></div>' +
      (Object.keys(bd).length ? '<section class="panel"><div class="panel-head"><div><h2>Where views come from</h2><p>Last 30 days</p></div></div>' +
        ['traffic_source', 'search_term', 'external_site', 'playback_location', 'age_gender', 'country', 'device_os', 'device', 'ig_country', 'ig_city', 'ig_age', 'ig_gender'].filter(function (k) { return bd[k] && bd[k].length; })
          .map(function (k) { return breakdownHTML(k, bd[k]); }).join('') + '</section>' : '') +
      (d.playlists && d.playlists.length ? '<section class="panel"><div class="panel-head"><div><h2>Playlists</h2><p>' + d.playlists.length + ' on this channel</p></div></div>' +
        d.playlists.map(function (p) {
          const maxPl = Math.max.apply(null, d.playlists.map(function (x) { return x.item_count; }).concat([1]));
          return '<div class="hrow"><span class="hl">' + esc(p.title) + '</span>' +
            '<span class="htrack"><i style="width:' + Math.round((p.item_count / maxPl) * 100) + '%"></i></span>' +
            '<span class="hv">' + num(p.item_count) + '</span></div>';
        }).join('') + '</section>' : '') +
      '<section class="panel tblpanel"><div class="panel-head" style="padding:10px 2px 0;margin-bottom:6px">' +
      '<div><h2>Uploads on this channel</h2><p>' + d.uploads.length + ' shown</p></div>' +
      '<a class="link" href="/log-upload.html">Schedule an upload →</a></div>' +
      '<div class="thead t4"><span>Video</span><span>Channel</span><span style="text-align:right">Views</span><span style="text-align:right">Status</span></div>' +
      (d.uploads.length ? d.uploads.map((u) =>
        '<div class="trow t4"><div class="c-title">' + thumbHTML(u) + '<div class="ctxt"><a class="tlink" href="/video.html?id=' + u.id + '"><b>' + esc(u.title) + '</b></a><span>' +
        (u.format ? u.format[0].toUpperCase() + u.format.slice(1) : 'Video') +
        (u.duration_seconds ? ' · ' + fmtDur(u.duration_seconds) : '') +
        ' · ' + whenText(u) +
        (u.likes || u.comments ? ' · ' + plural(u.likes, 'like', 'likes') + ' · ' + plural(u.comments, 'comment', 'comments') : '') + '</span></div></div>' +
        '<div class="c-ch"><span class="ch">' + dot(ch.platform) + esc(ch.name) + '</span></div>' +
        '<div class="c-views">' + num(u.views) + '</div><div class="c-status">' + statusPill(u.status) + '</div></div>').join('')
        : '<p class="note-line">No uploads yet.</p>') + '</section>';

    const curSel = document.getElementById('cur-sel');
    if (curSel) curSel.onchange = async function () {
      const val = this.value;
      try { await api('/api/channels/' + ch.id, { method: 'PATCH', body: JSON.stringify({ currency: val }) }); location.reload(); }
      catch (e) { alert(e.message); }
    };
    $('#sync-btn').onclick = async function () {
      const btn = this;
      btn.disabled = true; btn.textContent = 'Syncing…';
      // the sync runs as a background job — poll its status, then reload
      let jobId = null;
      try { const r = await api('/api/channels/' + ch.id + '/sync', { method: 'POST' }); jobId = r.jobId; }
      catch (e) { alert(e.message); btn.disabled = false; btn.textContent = 'Sync now'; return; }
      let tries = 0;
      const timer = pageInterval(async function () {
        tries++;
        try {
          const j = await api('/api/jobs/' + jobId);
          if (j.status === 'done') { clearInterval(timer); location.reload(); return; }
          if (j.status === 'failed') { clearInterval(timer); btn.disabled = false; btn.textContent = 'Sync now'; alert('Sync failed: ' + (j.error || 'unknown error')); return; }
        } catch (e) { /* keep polling */ }
        if (tries >= 180) { clearInterval(timer); btn.disabled = false; btn.textContent = 'Sync now'; alert('Still syncing — refresh the page in a moment.'); }
      }, 1000);
    };
    $('#disconnect').onclick = async function () {
      if (!confirm('Disconnect ' + ch.name + '? Its synced uploads and analytics will be removed from ChannelDesk.')) return;
      await api('/api/channels/' + ch.id, { method: 'DELETE' });
      location.href = '/channels.html';
    };
  };

  pages.video = async function () {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) { location.href = '/uploads.html'; return; }
    const d = await api('/api/uploads/' + encodeURIComponent(id));
    const u = d.upload;
    const c = $('#content');
    document.title = 'ChannelDesk — ' + u.title;
    const h1 = document.querySelector('#topbar h1'); if (h1) h1.textContent = u.title;

    const ret = d.retention || [];
    const maxRatio = Math.max.apply(null, ret.map(function (r) { return r.watch_ratio; }).concat([0.0001]));
    const avgDur = u.views ? Math.round((u.watch_time_seconds || 0) / u.views) : 0;

    c.innerHTML =
      '<section class="panel">' +
      '<div class="vhead">' + (u.thumbnail_url ? '<img class="vthumb" src="' + esc(u.thumbnail_url) + '" alt="">' : '') +
      '<div class="vmeta"><h2>' + esc(u.title) + '</h2>' +
      '<p>' + esc((d.channel && d.channel.name) || '') + (u.publish_at ? ' · ' + fmtDate(u.publish_at) : '') +
      (u.duration_seconds ? ' · ' + fmtDur(u.duration_seconds) : '') +
      (u.privacy_status ? ' · ' + esc(u.privacy_status) : '') + '</p></div>' +
      '</div>' +
      '<div class="chstats">' +
      '<div><b>' + num(u.views) + '</b><span>views</span></div>' +
      '<div><b>' + num(u.likes) + '</b><span>likes</span></div>' +
      '<div><b>' + num(u.comments) + '</b><span>comments</span></div>' +
      '<div><b>' + num(u.shares) + '</b><span>shares</span></div>' +
      '</div>' +
      '<div class="chstats" style="margin-top:14px">' +
      '<div><b>' + fmtDur(avgDur) + '</b><span>avg view duration</span></div>' +
      '<div><b>' + (u.avg_view_percentage ? pct(u.avg_view_percentage) : '—') + '</b><span>avg view %</span></div>' +
      '<div><b>' + (u.duration_seconds ? fmtDur(u.duration_seconds) : '—') + '</b><span>length</span></div>' +
      '<div><b>' + (u.category ? esc(u.category) : '—') + '</b><span>category</span></div>' +
      '</div>' +
      ((u.reach || u.total_interactions) ? '<div class="chstats" style="margin-top:14px">' +
        '<div><b>' + num(u.reach) + '</b><span>reach</span></div>' +
        '<div><b>' + num(u.total_interactions) + '</b><span>interactions</span></div>' +
        '<div><b>' + num(u.saves) + '</b><span>saves</span></div>' +
        '<div><b>' + (u.skip_rate ? pct(u.skip_rate) : '—') + '</b><span>skip rate</span></div>' +
        '</div>' : '') +
      ((u.clicks || u.reactions) ? '<div class="chstats" style="margin-top:14px">' +
        '<div><b>' + num(u.clicks) + '</b><span>clicks</span></div>' +
        '<div style="grid-column:span 3"><b style="font-size:14px">' + (u.reactions ? esc(u.reactions) : '—') + '</b><span>reactions</span></div>' +
        '</div>' : '') + '</section>' +
      ((d.daily || []).length ? '<section class="panel"><div class="panel-head"><div><h2>Views per day</h2><p>Last 30 days</p></div></div>' +
        '<div class="bars">' + barsHTML(d.daily.map(function (x) { return { views: x.views }; })) + '</div>' +
        '<div class="blabels">' + d.daily.map(function (x) { return '<span>' + (x.day ? fmtDate(x.day).replace(/ \d{4}$/, '') : '') + '</span>'; }).join('') + '</div></section>' : '') +
      '<div class="grid2">' +
      '<section class="panel"><div class="panel-head"><div><h2>Audience retention</h2><p>Share still watching, start to end</p></div></div>' +
      (ret.length ? '<div class="ret">' + ret.map(function (r) {
        return '<i style="height:' + Math.max(2, Math.round((r.watch_ratio / maxRatio) * 110)) + 'px" title="' +
          Math.round(r.bucket * 100) + '% · ' + (r.watch_ratio * 100).toFixed(1) + '% still watching"></i>';
      }).join('') + '</div><div class="blabels"><span>0%</span><span>50%</span><span>100%</span></div>'
        : '<p class="note-line">No retention data yet — it needs a few more views, then a channel sync.</p>') +
      '</section>' +
      '<section class="panel"><div class="panel-head"><div><h2>Traffic sources</h2><p>Last 30 days</p></div></div>' +
      ((d.traffic || []).length ? breakdownHTML('traffic_source', d.traffic) : '<p class="note-line">No traffic data yet — run a channel sync.</p>') +
      '</section></div>' +
      '<section class="panel"><div class="panel-head"><div><h2>Comments</h2><p>' + (d.comments || []).length + ' stored · top comments + replies</p></div></div>' +
      ((d.comments || []).length ? d.comments.map(function (cm) {
        return '<div class="cm' + (cm.is_reply ? ' reply' : '') + '"><b>' + esc(cm.author) + '</b>' +
          (cm.likes ? ' <span class="cmlikes">' + plural(cm.likes, 'like', 'likes') + '</span>' : '') +
          '<p>' + esc(cm.text) + '</p><span class="cmtime">' + (cm.published_at ? fmtDate(cm.published_at) : '') + '</span></div>';
      }).join('') : '<p class="note-line">No comments stored yet — run a sync on the channel.</p>') +
      '</section>';
  };

  pages.analytics = async function () {
    const sel = new URLSearchParams(location.search).get('channel') || '';
    const [d, chs] = await Promise.all([
      api('/api/analytics' + (sel ? '?channel=' + encodeURIComponent(sel) : '')),
      api('/api/channels')
    ]);
    const c = $('#content');
    const pickedCh = chs.channels.filter(function (x) { return String(x.id) === sel; })[0];
    const scope = pickedCh ? chLabel(pickedCh) : 'All channels';
    const maxCh = Math.max.apply(null, d.byChannel.map((x) => Number(x.uploads)).concat([1]));
    const picker = '<div class="filters">' +
      (chs.channels.length > 1
        ? '<div class="chips" id="ch-chips">' +
          '<button class="chip' + (sel === '' ? ' on' : '') + '" data-ch="">All channels</button>' +
          chs.channels.map(function (x) {
            return '<button class="chip' + (String(x.id) === sel ? ' on' : '') + '" data-ch="' + x.id + '">' +
              esc(chLabel(x)) + '</button>';
          }).join('') + '</div>'
        : '') +
      '<button class="btn btn-ghost btn-sm btn-line" id="refresh-btn" title="Fetch the latest numbers from YouTube">Refresh</button>' +
      '</div>';
    c.innerHTML = picker +
      '<div class="kpis">' +
      kpiCard('Views · last 30 days', num(d.kpi.views30d)) +
      kpiCard('Watch time · last 30 days', num(Math.round(d.kpi.watchTimeSeconds / 3600)) + ' hrs') +
      kpiCard('Avg view duration', d.kpi.avgViewDurationSeconds ? Math.floor(d.kpi.avgViewDurationSeconds / 60) + ':' + String(d.kpi.avgViewDurationSeconds % 60).padStart(2, '0') : '—') +
      kpiCard('Revenue · last 30 days', moneyIn(d.kpi.revenueCents, d.kpi.currency)) +
      '</div>' +
      '<div class="kpis">' +
      kpiCard('Subscribers gained / lost · 30 days', '+' + num(d.kpi.subscribersGained) + ' / -' + num(d.kpi.subscribersLost)) +
      kpiCard('Avg view %', d.kpi.views30d ? pct(d.kpi.avgViewPercentage) : '—') +
      kpiCard('Likes', num(d.kpi.likes)) +
      kpiCard('Comments · shares', num(d.kpi.comments) + ' · ' + num(d.kpi.shares)) +
      '</div>' +
      '<div class="grid2">' +
      '<section class="panel"><div class="panel-head"><div><h2>Views by week</h2><p>' + esc(scope) + ' · last 8 weeks</p></div></div>' +
      '<div class="bars">' + barsHTML(d.weekly) + '</div><div class="blabels">' + labelsHTML(d.weekly) + '</div></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>Uploads by channel</h2><p>This month</p></div></div>' +
      (d.byChannel.length ? d.byChannel.map((x) =>
        '<div class="hrow"><span class="hl">' + dot(x.platform) + esc(x.name) + '</span>' +
        '<span class="htrack"><i style="width:' + Math.round((Number(x.uploads) / maxCh) * 100) + '%"></i></span>' +
        '<span class="hv">' + num(x.uploads) + '</span></div>').join('') : '<p class="note-line">No channels yet.</p>') +
      '</section></div>' +
      '<section class="panel tblpanel"><div class="panel-head" style="padding:10px 2px 0;margin-bottom:6px"><div><h2>Top videos</h2><p>By views · last 30 days</p></div></div>' +
      '<div class="thead t3"><span>Video</span><span>Channel</span><span style="text-align:right">Views</span></div>' +
      (d.topVideos.length ? d.topVideos.map((u) =>
        '<div class="trow t3"><div class="c-title"><b>' + esc(u.title) + '</b><span>Published ' + fmtDate(u.publish_at) + '</span></div>' +
        '<div class="c-ch"><span class="ch">' + dot(u.platform) + esc(u.channel || '—') + '</span></div>' +
        '<div class="c-views">' + num(u.views) + '</div></div>').join('') : '<p class="note-line">No data yet.</p>') +
      '</section>';

    const chipBox = document.getElementById('ch-chips');
    if (chipBox) chipBox.addEventListener('click', function (e) {
      const b = e.target.closest('button'); if (!b) return;
      location.href = '/analytics.html' + (b.dataset.ch ? '?channel=' + encodeURIComponent(b.dataset.ch) : '');
    });

    // Refresh: manual sync of all channels, at most once every 5 minutes.
    const rb = document.getElementById('refresh-btn');
    if (rb) {
      const GAP = 5 * 60 * 1000;
      const mark = function () { try { localStorage.setItem('cd_refresh', String(Date.now())); } catch (e) {} };
      const lockIfRecent = function () {
        let t = 0;
        try { t = Number(localStorage.getItem('cd_refresh') || 0); } catch (e) {}
        if (t && Date.now() - t < GAP) {
          const left = Math.ceil((GAP - (Date.now() - t)) / 60000);
          rb.disabled = true;
          rb.textContent = 'Refresh in ' + left + ' min';
          return true;
        }
        return false;
      };
      lockIfRecent();
      rb.onclick = async function () {
        rb.disabled = true; rb.textContent = 'Refreshing…';
        try {
          const r0 = await api('/api/refresh', { method: 'POST' });
          mark();
          // one background job per channel — reload once they all finish
          const jobIds = (r0 && r0.jobs) || [];
          let tries = 0;
          const timer = pageInterval(async function () {
            tries++;
            try {
              let done = 0;
              for (const jid of jobIds) {
                const j = await api('/api/jobs/' + jid);
                if (j.status === 'done' || j.status === 'failed') done++;
              }
              if (done >= jobIds.length || tries >= 60) { clearInterval(timer); location.reload(); }
            } catch (e) { if (tries >= 60) { clearInterval(timer); location.reload(); } }
          }, 1000);
        } catch (e) {
          alert(e.message);
          if (!lockIfRecent()) { rb.disabled = false; rb.textContent = 'Refresh'; }
        }
      };
    }
  };

  pages.connect = async function () {
    const d = await api('/api/channels');
    const q = new URLSearchParams(location.search);
    const c = $('#content');
    const ok = q.get('connected');
    const err = q.get('error');

    c.innerHTML =
      (ok ? '<div class="setupnote" id="conn-note" style="margin-top:0"><span>Connected ' + esc(ok) + ' — syncing your uploads and analytics…</span></div>' : '') +
      (err ? '<div class="setupnote" style="margin-top:0"><span>Connection failed: ' + esc(err) + '</span></div>' : '') +
      '<section class="panel"><div class="panel-head"><div><h2>Connect a channel</h2><p>One sign-in per platform — read-only access</p></div></div>' +
      '<div class="conn">' +
      connectRow('youtube', 'YouTube', 'All 3 channels on a Google account', API_BASE + '/auth/connect/google') +
      connectRow('facebook', 'Facebook Page', 'Every Page your account manages', API_BASE + '/auth/connect/facebook') +
      connectRow('instagram', 'Instagram', 'Professional account linked to a Facebook Page', API_BASE + '/auth/connect/instagram') +
      connectRow('instagram', 'Instagram (no Page)', 'Professional account with no Facebook Page — signs in with Instagram', API_BASE + '/auth/connect/instagram-login') +
      '</div></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>Connected (' + d.channels.length + ')</h2><p>Synced automatically</p></div></div>' +
      (d.channels.length ? '<div class="conn">' + d.channels.map((ch) =>
        '<div class="connrow"><span class="ptile ' + ch.platform + '">' + dot(ch.platform) + '</span>' +
        '<div class="cmain"><b>' + esc(ch.name) + '</b><span>' + esc(ch.handle || '') + '</span></div>' +
        '<div class="cact"><span class="pill ok">Connected</span><a class="link" href="/channel.html?id=' + ch.id + '">Open</a></div></div>').join('') + '</div>'
        : '<p class="note-line">Nothing connected yet.</p>') + '</section>';

    // After a connect the first sync runs in the background — watch for it to land,
    // so the page tells the truth instead of leaving the user with empty numbers.
    if (ok) {
      const note = document.getElementById('conn-note');
      let tries = 0;
      const timer = pageInterval(async function () {
        tries++;
        try {
          const r = await api('/api/channels');
          const mine = (r.channels || []).filter(function (x) { return x.platform === ok; });
          const fresh = mine.some(function (x) {
            const t = x.last_synced_at ? new Date(x.last_synced_at).getTime() : 0;
            return Date.now() - t < 5 * 60 * 1000;
          });
          if (fresh) {
            clearInterval(timer);
            const url = '/channel.html?id=' + mine[0].id;
            note.innerHTML = '<span>Synced — ' + esc(ok) + ' is up to date. Opening the channel… <a class="link" href="' + url + '">Open now →</a></span>';
            setTimeout(function () { location.href = url; }, 2200);
            return;
          }
        } catch (e) { /* keep polling */ }
        if (tries >= 30) {
          clearInterval(timer);
          note.innerHTML = '<span>Still syncing — the first sync can take a minute. Refresh the page in a moment.</span>';
        }
      }, 3000);
    }
  };

  function connectRow(platform, name, desc, href) {
    return '<div class="connrow"><span class="ptile ' + platform + '">' + dot(platform) + '</span>' +
      '<div class="cmain"><b>' + esc(name) + '</b><span>' + esc(desc) + '</span></div>' +
      '<div class="cact"><a class="btn btn-ghost btn-sm btn-line" href="' + href + '">Connect</a></div></div>';
  }

  pages['log-upload'] = async function () {
    const d = await api('/api/channels');
    const c = $('#content');
    c.innerHTML =
      '<div class="formwrap"><section class="panel"><form class="formgrid" id="upload-form">' +
      '<div class="field"><label for="f-title">What are you uploading?</label><input class="inp" id="f-title" name="title" required maxlength="200" placeholder="e.g. EP 16 | King in Disguise"></div>' +
      '<div class="field"><label>Channel</label><div class="chips" id="chips"></div></div>' +
      '<div class="fieldrow"><div class="field"><label for="f-format">Format</label><select class="inp" id="f-format" name="format">' +
      '<option value="video">Video</option><option value="short">Short</option><option value="reel">Reel</option><option value="post">Post</option></select></div>' +
      '<div class="field"><label for="f-date">Upload date</label><input class="inp" type="date" id="f-date" name="date" required></div></div>' +
      '<div class="fieldrow"><div class="field"><label for="f-time">Time</label><input class="inp" type="time" id="f-time" name="time" value="20:00"></div>' +
      '<div class="field"><label>&nbsp;</label><span class="note-line" style="padding-top:10px">Shown as a reminder on the calendar and in Upcoming.</span></div></div>' +
      '<div class="field"><label for="f-desc">Notes (optional)</label><textarea class="inp ta" id="f-desc" name="description" rows="3" placeholder="Idea, script link, thumbnail note…"></textarea></div>' +
      '<div class="formfoot"><a class="btn btn-ghost" href="/calendar.html">Cancel</a><span class="spacer"></span>' +
      '<button class="btn btn-primary" type="submit" id="save-btn">Schedule upload</button></div>' +
      '</form></section>' +
      '<aside class="panel"><div class="panel-head" style="margin-bottom:6px"><div><h2>Preview</h2><p>How it will look</p></div></div>' +
      '<div class="prevcard" id="preview"></div></aside></div>';

    const chips = $('#chips');
    chips.innerHTML = d.channels.length ? d.channels.map((ch) =>
      '<label class="cchip"><input type="radio" name="channel_id" value="' + ch.id + '" style="display:none">' + dot(ch.platform) + esc(ch.name) + '</label>').join('')
      : '<span class="note-line">No channels yet — <a class="link" href="/connect.html">connect one</a>.</span>';

    chips.addEventListener('click', function (e) {
      const chip = e.target.closest('.cchip'); if (!chip) return;
      $$('.cchip', chips).forEach((x) => x.classList.remove('on'));
      chip.classList.add('on');
      const input = chip.querySelector('input'); if (input) input.checked = true;
      updatePreview();
    });

    function selectedChannel() {
      const input = $('input[name="channel_id"]:checked');
      if (!input) return null;
      return d.channels.find((x) => String(x.id) === input.value) || null;
    }
    function updatePreview() {
      const ch = selectedChannel();
      $('#preview').innerHTML = '<span class="pk">Preview</span><h4>' + esc($('#f-title').value || 'Untitled upload') + '</h4>' +
        '<div class="pm">' + (ch ? dot(ch.platform) + esc(ch.name) : 'No channel') + ' · ' + esc($('#f-format').value) + '</div>' +
        '<div class="prow">' + statusPill('scheduled') + '<span class="pm" style="margin:0">' +
        esc($('#f-date').value ? $('#f-date').value + ' · ' + ($('#f-time').value || '20:00') : 'No date') + '</span></div>';
    }
    ['f-title', 'f-format', 'f-date', 'f-time'].forEach((id) => $('#' + id).addEventListener('input', updatePreview));
    updatePreview();

    $('#upload-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = $('#save-btn'); btn.disabled = true; btn.textContent = 'Saving…';
      try {
        const ch = selectedChannel();
        const date = $('#f-date').value, time = $('#f-time').value || '20:00';
        if (!date) throw new Error('Pick the upload date');
        const publishAt = new Date(date + 'T' + time).toISOString();
        await api('/api/uploads', {
          method: 'POST',
          body: JSON.stringify({
            title: $('#f-title').value,
            channel_id: ch ? ch.id : null,
            format: $('#f-format').value,
            status: 'scheduled',
            publish_at: publishAt,
            description: $('#f-desc').value || null
          })
        });
        location.href = '/calendar.html';
      } catch (err) {
        alert(err.message);
        btn.disabled = false; btn.textContent = 'Schedule upload';
      }
    });
  };

  // ---------------------------------------------------------------- build check
  // A deploy changes version.json; an open tab notices and reloads once with
  // the new build id in the URL so the browser fetches the new files.
  let lastCheck = 0;
  // Returns true when it has started a reload to a newer build — the caller
  // must then stop, the page is going away.
  async function checkVersion(force) {
    if (!force && Date.now() - lastCheck < 60000) return false;
    lastCheck = Date.now();
    try {
      const ctl = new AbortController();
      const timer = setTimeout(function () { ctl.abort(); }, 2500);
      const res = await fetch('/version.json?t=' + Date.now(), { cache: 'no-store', signal: ctl.signal });
      clearTimeout(timer);
      if (!res.ok) return false;
      const v = await res.json();
      if (!v.build || v.build === BUILD) return false;
      const key = 'cd_reload_' + v.build;
      if (sessionStorage.getItem(key)) return false;
      sessionStorage.setItem(key, '1');
      const params = new URLSearchParams(location.search);
      params.set('v', v.build);
      location.replace(location.pathname + '?' + params.toString() + location.hash);
      return true;
    } catch (e) {
      return false; // offline / slow / blocked — carry on with the current page
    }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') checkVersion();
  });

  // ---------------------------------------------------------------- router
  // Client-side navigation: the shell (sidebar, topbar, search) stays put and
  // only #content is re-rendered. Every .html file still works on its own.
  const PAGE_BY_PATH = {
    '/': 'overview', '/index.html': 'overview',
    '/uploads.html': 'uploads', '/calendar.html': 'calendar', '/channels.html': 'channels',
    '/analytics.html': 'analytics', '/channel.html': 'channel', '/video.html': 'video',
    '/connect.html': 'connect', '/log-upload.html': 'log-upload'
  };
  const PAGE_TITLES = {
    overview: 'Overview', uploads: 'Uploads', calendar: 'Calendar', channels: 'Channels',
    channel: 'Channel', video: 'Video', analytics: 'Analytics', connect: 'Connect channels',
    'log-upload': 'Schedule upload'
  };

  // timers started by a page (sync polling, refresh polling) — cleared on navigation
  let pageTimers = [];
  function pageInterval(fn, ms) { const id = setInterval(fn, ms); pageTimers.push(id); return id; }
  function clearPageTimers() { pageTimers.forEach(function (id) { clearInterval(id); }); pageTimers = []; }

  function pageFromPath(pathname) { return PAGE_BY_PATH[pathname] || null; }

  async function renderPage(page) {
    clearPageTimers();
    document.body.classList.remove('menu-open');
    if (window.__cdCloseSearch) window.__cdCloseSearch();
    try {
      await renderShell(page, PAGE_TITLES[page] || 'ChannelDesk');
      document.title = 'ChannelDesk — ' + (PAGE_TITLES[page] || 'ChannelDesk');
      if (pages[page]) await pages[page]();
    } catch (e) {
      if (e && e.code === 'LOGIN') return;   // already heading to the login page
      const c = document.getElementById('content');
      if (c) c.innerHTML = '<section class="panel"><p class="note-line">Could not load: ' + esc(e.message) + '</p></section>';
      console.error(e);
    }
  }

  async function navigate(href) {
    const u = new URL(href, location.origin);
    const page = pageFromPath(u.pathname);
    if (!page) { location.href = href; return; }
    const next = u.pathname + u.search;
    if (next !== location.pathname + location.search) history.pushState({ page: page }, '', next + u.hash);
    await renderPage(page);
    window.scrollTo(0, 0);
  }

  // Same-origin page links are handled in place; anything else (the API origin
  // used by sign out and the OAuth connects, external links, new-tab clicks)
  // stays a normal browser navigation.
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const raw = a.getAttribute('href') || '';
    if (!raw || raw.charAt(0) === '#' || raw.indexOf('mailto:') === 0 || raw.indexOf('tel:') === 0) return;
    const u = new URL(a.href, location.origin);
    if (u.origin !== location.origin) return;
    if (!pageFromPath(u.pathname)) return;
    e.preventDefault();
    navigate(u.pathname + u.search);
  });

  window.addEventListener('popstate', function () {
    renderPage(pageFromPath(location.pathname) || 'overview');
  });

  // ---------------------------------------------------------------- boot
  function hideBoot() { const b = document.getElementById('boot'); if (b) b.remove(); }

  async function boot() {
    const page = document.body.dataset.page;
    if (page === 'login') return;

    // A cached older copy of this page is possible (Slate caches long): check
    // version.json first and reload if a newer build exists, before drawing
    // anything at all.
    if (await checkVersion(true)) return;

    await renderPage(page);
    hideBoot();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
