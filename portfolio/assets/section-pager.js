/* Wheel gestures turn chapters. Native scroll snap also supports touch/scrollbars.
   Long chapters and expanded notes keep ordinary scrolling until their edge. */
(() => {
  const pages = [...document.querySelectorAll('[data-snap-section]')];
  const header = document.querySelector('header');
  if (!pages.length) return;
  let lockUntil = 0, lastWheel = 0, sum = 0, lastDirection = 0;
  const inset = () => header.getBoundingClientRect().height;
  const top = page => page.getBoundingClientRect().top + scrollY - inset();
  const nearest = () => pages.reduce((best, page, i) =>
    Math.abs(top(page) - scrollY) < Math.abs(top(pages[best]) - scrollY) ? i : best, 0);
  const current = () => {
    const y = scrollY + 3;
    let i = 0;
    pages.forEach((page, n) => { if (top(page) <= y) i = n; });
    return i;
  };
  const goTo = page => {
    if (!page) return;
    lockUntil = performance.now() + 750;
    sum = 0;
    page.scrollIntoView({block:'start', behavior:
      document.body.classList.contains('motion-off') || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    document.documentElement.dataset.activeChapter = String(pages.indexOf(page));
  };
  const interactive = target => target.closest('dialog[open],input,textarea,select,[contenteditable="true"]');
  const nestedScroll = (target, direction) => {
    for(let node = target; node && node !== document.body; node = node.parentElement){
      if (/(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight + 2 &&
        (direction > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 2 : node.scrollTop > 2)) return true;
    }
    return false;
  };
  addEventListener('wheel', event => {
    if(event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY || interactive(event.target)) return;
    const now = performance.now(), gap = now - lastWheel;
    const direction = Math.sign(event.deltaY);
    lastWheel = now;
    if(nestedScroll(event.target, direction)) return;
    if(now < lockUntil){event.preventDefault();return;}
    // Drain the momentum of a trackpad gesture after a chapter transition.
    if(lockUntil && gap < 150){event.preventDefault();return;}
    lockUntil = 0;
    const i = current(), rect = pages[i].getBoundingClientRect();
    const atTop = rect.top >= inset() - 4;
    const atBottom = rect.bottom <= innerHeight + 4;
    if(direction > 0 && !atBottom && rect.height > innerHeight - inset() + 4 || direction < 0 && !atTop){
      sum = 0; return;
    }
    event.preventDefault();
    if(gap > 180 || direction !== lastDirection) sum = 0;
    lastDirection = direction;
    sum += Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if(sum >= 18){goTo(pages[Math.max(0,Math.min(pages.length-1,i+direction))]);}
  }, {passive:false});
  addEventListener('keydown', event => {
    if(interactive(event.target) || event.altKey || event.metaKey || event.ctrlKey) return;
    const i = current(), rect = pages[i].getBoundingClientRect();
    let destination;
    if(event.key === 'Home') destination = pages[0];
    if(event.key === 'End') destination = pages.at(-1);
    if(event.key === 'PageDown' && rect.bottom <= innerHeight + 4) destination = pages[i+1];
    if(event.key === 'PageUp' && rect.top >= inset() - 4) destination = pages[i-1];
    if(destination){event.preventDefault();goTo(destination);}
  });
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href^="#"]');
    if(!anchor || anchor.getAttribute('href') === '#') return;
    const target = document.getElementById(anchor.hash.slice(1));
    const page = target?.matches('[data-snap-section]') ? target : (target?.closest('[data-snap-section]') || target?.querySelector('[data-snap-section]'));
    if(page){event.preventDefault();goTo(page);history.replaceState(null,'',anchor.hash);}
  });
  window.portfolioPager = {goTo};
  addEventListener('scroll', () => {document.documentElement.dataset.activeChapter = String(nearest());}, {passive:true});
  document.documentElement.dataset.chapterCount = String(pages.length);
})();
