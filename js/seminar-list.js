(function () {
  'use strict';
  const origin = 'https://opus-ai-forms.pages.dev';
  const week = ['日', '月', '火', '水', '木', '金', '土'];
  const freeKey = 'ai-katsuyo';
  const handsonKey = 'ai-lab-handson';
  const urlFor = key => origin + '/s/' + encodeURIComponent(key);
  const startsAt = e => Date.parse(e.eventDate + 'T' + e.startsAt + '+09:00');
  const weekday = e => week[new Date(e.eventDate + 'T12:00:00+09:00').getUTCDay()];
  const hours = e => e.startsAt.slice(0, 5) + '〜' + e.endsAt.slice(0, 5);
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

  function venueClosed(e, now) {
    if (!e.venueDeadlineAt) return !!e.isVenueClosed;
    const deadline = Date.parse(e.venueDeadlineAt);
    return e.isVenueClosed || !Number.isFinite(deadline) || deadline <= now;
  }

  function isUpcoming(e, now = Date.now()) {
    if (!e || !validDate(e.eventDate) || !time.test(e.startsAt) || !time.test(e.endsAt) ||
        !['online', 'venue', 'hybrid'].includes(e.format) || e.isFull || e.isClosed) return false;
    if (e.applicationDeadline && (!validDate(e.applicationDeadline) ||
        Date.parse(e.applicationDeadline + 'T23:59:59.999+09:00') < now)) return false;
    if (e.format === 'venue' && (e.isVenueFull || venueClosed(e, now))) return false;
    return startsAt(e) > now && Date.parse(e.eventDate + 'T' + e.endsAt + '+09:00') > startsAt(e);
  }

  // The forms API charges for venue seats only. Never infer a zero venue fee.
  function price(e, now = Date.now()) {
    if (e.format === 'online') return '参加無料';
    let label = '会場参加費は詳細をご確認ください';
    if (e.venuePriceYen === 0) label = '会場参加無料';
    if (Number.isSafeInteger(e.venuePriceYen) && e.venuePriceYen > 0) {
      label = '会場 ' + e.venuePriceYen.toLocaleString('ja-JP') + '円（税込）';
    }
    if (e.isVenueFull) label += '（満席）';
    else if (venueClosed(e, now)) label += '（受付終了）';
    return e.format === 'hybrid' ? label + '\nオンライン無料' : label;
  }

  function venue(e) {
    if (e.format === 'online') return 'オンライン';
    return (e.venueName || '会場は詳細をご確認ください') + (e.format === 'hybrid' ? '＋オンライン' : '');
  }

  function isFreeOnline(e) {
    return e.key === freeKey && e.format === 'online' &&
      (e.venuePriceYen == null || e.venuePriceYen === 0);
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { isUpcoming, price, isFreeOnline };
  if (typeof document === 'undefined') return;
  const byId = id => document.getElementById(id);
  const list = byId('upcoming-seminars');
  const section = byId('seminar');
  if (!list && !section) return;
  const templates = list ? [...byId('seminar-templates').content.querySelectorAll('[data-series]')] : [];
  const keys = list ? templates.map(node => node.dataset.series) : [freeKey, handsonKey];
  const defaultWhen = Array.from(byId('nextWhen')?.childNodes || []);
  const defaultLink = byId('nextLink')?.href;
  const defaultButton = Array.from(byId('nextLinkText')?.childNodes || []);

  function notice(node, failed) {
    node.hidden = !failed.length;
    node.replaceChildren();
    if (node.hidden) return;
    node.append('開催日程を取得できませんでした。最新の情報は案内ページでご確認ください。');
    for (const key of failed) {
      const link = document.createElement('a');
      link.href = urlFor(key);
      link.textContent = { 'ai-katsuyo': 'AI活用セミナー', 'ai-lab-handson': 'ハンズオン',
        'shukyaku-epark': '共催セミナー' }[key];
      node.append(document.createElement('br'), link);
    }
  }

  function renderList(events, failed) {
    list.replaceChildren(...events.map(e => {
      const node = templates.find(el => el.dataset.series === e.key).cloneNode(true);
      const [year, month, day] = e.eventDate.split('-').map(Number);
      const set = (part, value) => { node.querySelector('.seminar-event__' + part).textContent = value; };
      node.dataset.startsAt = e.eventDate + 'T' + e.startsAt + '+09:00';
      set('year', year);
      set('day', month + '/' + day);
      set('weekday', '（' + weekday(e) + '）');
      const date = node.querySelector('time');
      date.dateTime = e.eventDate;
      date.setAttribute('aria-label', year + '年' + month + '月' + day + '日');
      set('time', hours(e));
      set('venue', venue(e));
      set('price', price(e));
      set('status', '受付中');
      if (e.title) {
        node.querySelector('h3').textContent = e.title;
        node.querySelector('a').setAttribute('aria-label', '詳細・お申し込み：' + e.title);
      }
      if (e.key === freeKey && !isFreeOnline(e)) set('kind', 'AI活用セミナー');
      if (e.key === handsonKey) set('kind', 'ハンズオン');
      return node;
    }));
    byId('seminar-empty').hidden = !!(events.length || failed.length);
    notice(byId('seminar-fallback'), failed);
    list.dataset.loaded = 'true';
    loadMissingGlyphs(list.textContent);
  }

  function when(e) {
    const [, month, day] = e.eventDate.split('-').map(Number);
    return month + '/' + day + '（' + weekday(e) + '） ' + hours(e);
  }

  function labEvent(e) {
    const item = document.createElement('li');
    const date = document.createElement('time');
    date.className = 'se__when';
    date.dateTime = e.eventDate + 'T' + e.startsAt + '+09:00';
    date.textContent = when(e);
    const body = document.createElement('div');
    const name = document.createElement('p');
    name.className = 'se__name';
    name.textContent = String(e.title || '').replace(/^仕事で使えるAIラボ\s*/, '');
    const meta = document.createElement('p');
    meta.className = 'se__meta';
    meta.textContent = venue(e) + '｜' + price(e);
    body.append(name, meta);
    const link = document.createElement('a');
    link.className = 'bt bt--fill';
    link.href = urlFor(e.key);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.append('詳細・お申し込み', Object.assign(document.createElement('span'), { className: 'ring' }));
    item.append(date, body, link);
    return item;
  }

  function renderLab(events, failed) {
    const free = events.filter(isFreeOnline);
    const other = events.filter(e => !isFreeOnline(e));
    const first = free[0];
    const error = failed.includes(freeKey);
    const state = first ? 'open' : error ? 'error' : 'none';
    byId('next').dataset.state = section.dataset.state = state;
    if (first || error) byId('nextWhen').textContent = first ? when(first) : '日程を取得できませんでした';
    else byId('nextWhen').replaceChildren(...defaultWhen);
    byId('nextMeta').textContent = first ? venue(first) + '｜' + price(first) : '';
    byId('nextLink').href = first ? urlFor(first.key) : defaultLink;
    if (first) byId('nextLinkText').textContent = '詳細・お申し込み';
    else byId('nextLinkText').replaceChildren(...defaultButton);
    byId('semEvents').replaceChildren(...free.map(labEvent));
    byId('otherEvents').replaceChildren(...other.map(labEvent));
    notice(byId('freeNotice'), failed.filter(key => key === freeKey));
    notice(byId('otherNotice'), failed.filter(key => key === handsonKey));
    byId('otherSeminars').hidden = !other.length && byId('otherNotice').hidden;
    section.dataset.loaded = 'true';
    loadMissingGlyphs(byId('semEvents').textContent + byId('otherEvents').textContent);

    const schema = document.querySelector('script[type="application/ld+json"]');
    const data = JSON.parse(schema.textContent);
    const series = data['@graph'].find(item => item['@id'] === 'https://opus-net.net/ailab/#seminar-series');
    if (!series) return;
    series.subEvent = free.map(e => ({
      '@type': 'Event', name: e.title || '実務に使えるAI活用無料セミナー',
      startDate: e.eventDate + 'T' + e.startsAt + '+09:00', endDate: e.eventDate + 'T' + e.endsAt + '+09:00',
      eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode', isAccessibleForFree: true,
      organizer: series.organizer, location: { '@type': 'VirtualLocation', url: urlFor(e.key) }, url: 'https://opus-net.net/ailab/#seminar'
    }));
    schema.textContent = JSON.stringify(data);
  }

  async function fetchSeries(key) {
    try {
      const options = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? { signal: AbortSignal.timeout(10000) } : {};
      const response = await fetch(origin + '/api/events?series=' + encodeURIComponent(key), options);
      if (!response.ok) throw new Error('Unavailable');
      const events = await response.json();
      if (!Array.isArray(events)) throw new Error('Invalid list');
      return { key, events: events.map(event => ({ ...event, key })) };
    } catch {
      return { key, failed: true, events: [] };
    }
  }

  let results, lastView, loading = false;
  function render() {
    if (!results) return;
    const now = Date.now();
    const failed = results.filter(group => group.failed).map(group => group.key);
    const events = results.flatMap(group => group.events).filter(e => isUpcoming(e, now))
      .sort((a, b) => startsAt(a) - startsAt(b));
    const view = JSON.stringify([events, failed, events.map(e => price(e, now))]);
    if (view === lastView) return;
    if (list) renderList(events, failed);
    else renderLab(events, failed);
    lastView = view;
  }

  async function refresh() {
    // Expire stale links immediately, even if a fresh request is slow.
    render();
    if (loading || document.hidden) return;
    loading = true;
    try {
      results = await Promise.all(keys.map(fetchSeries));
      render();
    } finally {
      loading = false;
    }
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  setInterval(refresh, 60000);
  refresh();

  // Venue names come from the API and may use characters outside the self-hosted
  // font subset; fetch just those glyphs from Google Fonts so they match.
  function loadMissingGlyphs(text) {
    if (!text) return;
    fetch('/assets/fonts/noto-sans-jp-subset.chars.txt').then(function (response) {
      return response.ok ? response.text() : '';
    }).then(function (covered) {
      if (!covered) return;
      var missing = Array.from(new Set(Array.from(text))).filter(function (c) {
        return c.charCodeAt(0) > 0x7f && !/\s/.test(c) && covered.indexOf(c) < 0;
      }).join('');
      if (!missing) return;
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap&text=' + encodeURIComponent(missing);
      document.head.appendChild(link);
    }).catch(function () {});
  }
})();
