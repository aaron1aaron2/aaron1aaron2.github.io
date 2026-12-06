const categoryIds = new Set(['platform', 'data', 'research', 'competition', 'collaboration', 'proposal', 'monitoring-cases']);

export function safeDecodeHash(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  try { return decodeURIComponent(raw); } catch { return raw; }
}

export function chooseView(search, hash) {
  const anchor = safeDecodeHash(hash);
  if (categoryIds.has(anchor)) return 'type';
  return new URLSearchParams(search).get('view') === 'time' ? 'time' : 'type';
}

export function orderedYears(records) {
  const years = [...new Set(records.map(record => record.year).filter(Number.isInteger))].sort((a, b) => b - a);
  if (records.some(record => !Number.isInteger(record.year))) years.push(null);
  return years;
}

export function viewPlan(records, view) {
  const order = view === 'time' ? orderedYears(records) : [];
  return records.map((record, index) => {
    const year = Number.isInteger(record.year) ? record.year : null;
    return {
      id: record.id,
      destination: view === 'time' ? 'time-' + (year ?? 'unknown') : record.group,
      rank: view === 'time' ? order.indexOf(year) * records.length + index : index
    };
  }).sort((a, b) => a.rank - b.rank);
}

function init() {
  const en = document.documentElement.lang === 'en';
  const label = (zh, english) => en ? english : zh;
  const typePanel = document.getElementById('catalog-type');
  const timePanel = document.getElementById('catalog-time');
  const typeButton = document.getElementById('view-type');
  const timeButton = document.getElementById('view-time');
  const status = document.getElementById('catalog-view-status');
  const toolbar = document.querySelector('.catalog-toolbar');
  const contents = document.querySelector('.catalog-toc');
  const tocType = document.getElementById('toc-type');
  const tocTime = document.getElementById('toc-time');
  if (!typePanel || !timePanel || !typeButton || !timeButton) return;

  const compact = window.matchMedia('(max-width: 900px)');
  const summary = contents?.querySelector('summary');
  function setContentsSize() {
    if (contents) contents.open = !compact.matches;
  }
  setContentsSize();
  compact.addEventListener('change', setContentsSize);
  document.body.classList.add('catalog-ready');

  const records = [...typePanel.querySelectorAll('.directory-item')].map(node => {
    const rawYear = node.dataset.recordYear;
    return {
      id: node.id,
      group: node.parentElement.dataset.series || node.closest('.catalog-group').id,
      year: rawYear === 'unknown' ? null : Number(rawYear),
      node
    };
  });
  const byId = new Map(records.map(record => [record.id, record]));
  const groupLists = new Map([...typePanel.querySelectorAll('.catalog-group')].map(group =>
    [group.id, group.querySelector('.directory-list')]));
  for (const list of typePanel.querySelectorAll('[data-series]')) groupLists.set(list.dataset.series, list);
  const timeLists = new Map([...timePanel.querySelectorAll('.catalog-year')].map(group =>
    ['time-' + group.dataset.timeYear, group.querySelector('.timeline-list')]));
  let current = 'type';

  function syncLanguageLinks() {
    for (const link of document.querySelectorAll('.language-link')) {
      const url = new URL(link.href); url.search = location.search; url.hash = location.hash; link.href = url.href;
    }
  }

  function setView(view, updateUrl = false) {
    const plan = viewPlan(records, view);
    for (const step of plan) {
      const destination = view === 'time' ? timeLists.get(step.destination) : groupLists.get(step.destination);
      if (!destination) throw new Error('Catalog destination missing: ' + step.destination);
      const node = byId.get(step.id).node;
      const nestedHeading = node.querySelector('.directory-entry-heading h4');
      if (view === 'time') nestedHeading?.setAttribute('aria-level','3');
      else nestedHeading?.removeAttribute('aria-level');
      destination.append(node);
    }
    typePanel.hidden = view !== 'type';
    timePanel.hidden = view !== 'time';
    typeButton.setAttribute('aria-pressed', String(view === 'type'));
    timeButton.setAttribute('aria-pressed', String(view === 'time'));
    current = view;
    if (tocType) tocType.hidden = view !== 'type';
    if (tocTime) tocTime.hidden = view !== 'time';
    queueActiveUpdate();
    if (status) status.textContent = view === 'time' ? label('已切換為按時間', 'Showing by year') : label('已切換為按類型', 'Showing by type');

    if (updateUrl) {
      const url = new URL(window.location.href);
      if (view === 'time') {
        url.searchParams.set('view', 'time');
        if (categoryIds.has(safeDecodeHash(url.hash))) url.hash = '';
      } else {
        url.searchParams.delete('view');
        if (safeDecodeHash(url.hash).startsWith('year-')) url.hash = '';
      }
      window.history.replaceState(null, '', url);
      syncLanguageLinks();
    }
  }

  let activeUpdate = false;
  function queueActiveUpdate() {
    if (activeUpdate) return;
    activeUpdate = true;
    window.requestAnimationFrame(() => {
      activeUpdate = false;
      const activeList = current === 'time' ? tocTime : tocType;
      const links = [...(activeList?.querySelectorAll('a[href^="#"]') ?? [])];
      const cutoff = (toolbar?.getBoundingClientRect().bottom ?? 0) + 28;
      let active = links[0];
      for (const link of links) {
        const target = document.getElementById(safeDecodeHash(link.hash));
        if (target && target.getBoundingClientRect().top <= cutoff) active = link;
      }
      for (const link of links) {
        if (link === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    });
  }
  window.addEventListener('scroll', queueActiveUpdate, {passive:true});
  window.addEventListener('resize', queueActiveUpdate);
  contents?.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(safeDecodeHash(link.hash));
    if (!target) return;
    event.preventDefault();
    const heading = target.id === 'main' ? target : target.querySelector('h2, h3, h4') || target;
    heading.setAttribute('tabindex','-1');
    if (compact.matches) contents.open = false;
    history.pushState(null,'',link.hash);
    syncLanguageLinks();
    target.scrollIntoView({behavior:'instant',block:'start'});
    heading.focus({preventScroll:true});
    queueActiveUpdate();
  });
  contents?.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !contents.open) return;
    contents.open = false;
    summary?.focus();
  });
  typeButton.addEventListener('click', () => setView('type', true));
  timeButton.addEventListener('click', () => setView('time', true));
  window.addEventListener('hashchange', () => {
    if (chooseView(window.location.search, window.location.hash) === 'type' &&
        categoryIds.has(safeDecodeHash(window.location.hash)))
      setView('type', true);
  });
  window.addEventListener('popstate', () => setView(chooseView(window.location.search, window.location.hash)));

  if (toolbar) toolbar.hidden = false;
  const initial = chooseView(window.location.search, window.location.hash);
  setView(initial, initial === 'type' && new URLSearchParams(window.location.search).get('view') === 'time');
  if (initial === 'time' && window.location.hash) {
    window.requestAnimationFrame(() => document.getElementById(safeDecodeHash(window.location.hash))?.scrollIntoView());
  }
}

if (typeof document !== 'undefined') init();
