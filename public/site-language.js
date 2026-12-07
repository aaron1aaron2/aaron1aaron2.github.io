// Plain language links work without JavaScript; enhance them with the current view and section.
function syncLanguageLinks() {
 for (const link of document.querySelectorAll('.language-link')) {
  const target = new URL(link.href);
  target.search = location.search;
  target.hash = location.hash;
  link.href = target.href;
 }
}
syncLanguageLinks();
addEventListener('hashchange', syncLanguageLinks);
addEventListener('popstate', syncLanguageLinks);

const downloadControl = document.querySelector(".site-download");
if (downloadControl) {
 const trigger = downloadControl.querySelector("summary");
 function closeDownloadOnExit(event) {
  if (downloadControl.open && !downloadControl.contains(event.target)) downloadControl.open = false;
 }
 document.addEventListener("click", closeDownloadOnExit);
 document.addEventListener("focusin", closeDownloadOnExit);
 downloadControl.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !downloadControl.open) return;
  event.preventDefault();
  downloadControl.open = false;
  trigger.focus({preventScroll:true});
 });
 downloadControl.addEventListener("click", event => {
  if (!event.target.closest("a[download]")) return;
  downloadControl.open = false;
  trigger.focus({preventScroll:true});
 });
}

const caseContents = document.querySelector('.case-toc');
if (caseContents) {
 const links = Array.from(caseContents.querySelectorAll('a[href^="#"]'), link => ({
  link,
  target: document.getElementById(link.hash.slice(1)),
 })).filter(entry => entry.target);
 function revealDetails(target) {
  for (let details = target.closest('details'); details; details = details.parentElement.closest('details')) {
   details.open = true;
  }
 }
 function revealHash() {
  const entry = links.find(({link}) => link.hash === location.hash);
  if (!entry) return;
  revealDetails(entry.target);
  entry.target.scrollIntoView({block:'start',behavior:'instant'});
 }
 function highlight() {
  const header = document.querySelector('.masthead');
  const cutoff = header && getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().bottom + 24 : 24;
  let active = links[0];
  for (const entry of links) {
   if (entry.link.hash !== '#main' && entry.target.getClientRects().length &&
       entry.target.getBoundingClientRect().top <= cutoff) active = entry;
  }
  for (const entry of links) {
   if (entry === active) entry.link.setAttribute('aria-current','location');
   else entry.link.removeAttribute('aria-current');
  }
 }
 let pending = false;
 function queueHighlight() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
   pending = false;
   highlight();
  });
 }
 caseContents.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
  const entry = links.find(({link}) => link === event.target.closest('a'));
  if (!entry) return;
  event.preventDefault();
  if (location.hash !== entry.link.hash) history.pushState(null, '', entry.link.hash);
  syncLanguageLinks();
  revealDetails(entry.target);
  entry.target.scrollIntoView({block:'start',behavior:'instant'});
  entry.target.setAttribute('tabindex','-1');
  entry.target.focus({preventScroll:true});
  queueHighlight();
 });
 window.addEventListener('scroll', queueHighlight, {passive:true});
 window.addEventListener('resize', queueHighlight);
 window.addEventListener('hashchange', revealHash);
 if (location.hash) window.addEventListener('load', revealHash, {once:true});
 queueHighlight();
}
