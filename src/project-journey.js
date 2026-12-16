// Fast arrival, full-surface fade-out, and immediate offscreen recall.
const projectNodes = [...document.querySelectorAll('.project')];
const colors = ['#c4a2ff', '#83dbe9', '#e5a0d5', '#a8afff', '#8fc8ff', '#f2c5a3'];
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const ARRIVAL_SECONDS = 0.78;
const RETURN_SECONDS = 0.32;
let paused = motionQuery.matches || document.body.classList.contains('motion-off');
let animation = 0, previousTime = null, needsMeasure = true;
const items = projectNodes.map((node, index) => {
  const shell = node.querySelector('.project-shell');
  const flood = node.querySelector('.project-flood');
  const dock = node.querySelector('.project-dock');
  const flight = document.createElement('div');
  flight.className = 'satellite-flight'; flight.setAttribute('aria-hidden', 'true');
  flight.style.setProperty('--orbit-color', colors[index]);
  node.style.setProperty('--orbit-color', colors[index]);
  document.body.append(flight);
  document.querySelector(`.orbit-index a[href="#${node.id}"]`)?.style.setProperty('--orbit-color', colors[index]);
  return { node, index, shell, flood, dock, flight,
    contents: [...shell.children].filter(child => child !== flood),
    progress: 0, desired: false, source: null, sourceLocked: false,
    width: 0, height: 0, target: { x: 0, y: 0 },
    detached: false, priorProgress: -1, state: 'orbit',
    returning: false, returnProgress: 0, returnOrigin: null, flightPoint: null, trail: [] };
});
// Short-lived screen-space trails follow the actual curved departure/return path.
const trailCanvas = document.createElement('canvas');
trailCanvas.className = 'flight-trail-canvas';
trailCanvas.setAttribute('aria-hidden','true');
const trailContext = trailCanvas.getContext('2d');
document.body.append(trailCanvas);
function resizeTrails() {
  const ratio=Math.min(devicePixelRatio||1,1.75);
  trailCanvas.width=innerWidth*ratio;trailCanvas.height=innerHeight*ratio;
  trailContext?.setTransform(ratio,0,0,ratio,0,0);
}
function paintTrails(dt) {
  if(!trailContext)return false;
  trailContext.clearRect(0,0,innerWidth,innerHeight);
  let pending=false;
  trailContext.save();trailContext.globalCompositeOperation='lighter';trailContext.lineCap='round';
  for(const item of items){
    for(const point of item.trail)point.age+=dt;
    item.trail=item.trail.filter(point=>point.age<0.22);
    if(item.trail.length)pending=true;
    let distance=0;
    for(let i=item.trail.length-1;i>0;i--){
      const a=item.trail[i-1],b=item.trail[i];
      distance+=Math.hypot(b.x-a.x,b.y-a.y);
      if(distance>200){item.trail.splice(0,i);break;}
      const strength=(1-b.age/0.22)*(1-distance/220);
      trailContext.strokeStyle=colors[item.index];trailContext.globalAlpha=strength*.65;
      trailContext.shadowColor=colors[item.index];trailContext.shadowBlur=9;
      trailContext.lineWidth=1+strength*2.5;
      trailContext.beginPath();trailContext.moveTo(a.x-scrollX,a.y-scrollY);trailContext.lineTo(b.x-scrollX,b.y-scrollY);trailContext.stroke();
    }
  }
  trailContext.restore();return pending;
}
resizeTrails();addEventListener('resize',resizeTrails,{passive:true});
function heroPoint(index) {
  const point = window.portfolioOrbit?.getScreenPoint(index);
  if (point) return { x: point.x + scrollX, y: point.y + scrollY };
  const bounds = document.querySelector('.orbit-scene').getBoundingClientRect();
  return { x: bounds.left + bounds.width / 2 + scrollX, y: bounds.top + bounds.height / 2 + scrollY };
}
function setDetached(item, detached) {
  if (item.detached === detached && window.portfolioOrbit) return;
  item.detached = detached;
  window.portfolioOrbit?.setDetached(item.index, detached);
}
function hideContent(item) {
  item.shell.style.visibility = 'hidden'; item.shell.style.clipPath = 'none';
  item.shell.inert = true; item.shell.setAttribute('aria-hidden', 'true');
  item.flood.style.opacity = '0';
  item.dock.firstElementChild.style.opacity = '0';
  item.dock.style.setProperty('--impact-opacity', '0');
  item.node.querySelectorAll('video').forEach(video => { if (!video.paused) video.pause(); });
}
function startReturn(item) {
  item.desired = false;
  item.returnOrigin = item.flightPoint || { ...item.target };
  // Open content is already outside the bottom of the viewport: hide it now.
  item.progress = 0; item.priorProgress = -1; hideContent(item);
  item.returning = !paused;
  item.returnProgress = paused ? 1 : 0;
  if (paused) { setDetached(item, false); item.flight.style.opacity = '0'; }
}
function measure() {
  for (const item of items) {
    const bounds = item.node.getBoundingClientRect();
    const dockBounds = item.dock.getBoundingClientRect();
    item.width = item.shell.offsetWidth; item.height = item.shell.offsetHeight;
    item.target = { x: dockBounds.left + scrollX, y: dockBounds.top + scrollY };
    if (bounds.top < innerHeight * 0.79) {
      if (item.returning) {
        item.source = item.flightPoint || heroPoint(item.index);
        item.sourceLocked = true; item.returning = false;
      }
      item.desired = true;
    } else if (bounds.top >= innerHeight && item.desired) startReturn(item);
    // Long navigation jumps should not animate sections above the viewport.
    if (bounds.bottom < 0 && item.desired) item.progress = 1;
  }
  needsMeasure = false;
}
function visiblePoint(point) {
  return { x: point.x, y: clamp(point.y, scrollY - 28, scrollY + innerHeight + 28) };
}
function moveLight(item, start, end, progress, scale = 1) {
  const cx = start.x + (end.x - start.x) * 0.72 + 50 + item.index * 6;
  const cy = start.y + (end.y - start.y) * 0.35;
  const t = progress;
  const x = (1-t)*(1-t)*start.x + 2*(1-t)*t*cx + t*t*end.x;
  const y = (1-t)*(1-t)*start.y + 2*(1-t)*t*cy + t*t*end.y;
  item.flightPoint = { x, y };
  const prior=item.trail[item.trail.length-1];
  if(!paused&&(!prior||Math.hypot(prior.x-x,prior.y-y)>1))item.trail.push({x,y,age:0});
  item.flight.style.transform = `translate(${x-scrollX-5}px,${y-scrollY-5}px) scale(${scale})`;
  item.flight.style.opacity = '1';
}
function paintReturn(item) {
  setDetached(item, true);
  hideContent(item);
  item.node.dataset.journeyState = 'returning';
  item.node.dataset.revealProgress = '0.000';
  item.node.dataset.returnProgress = item.returnProgress.toFixed(3);
  item.shell.dataset.transitioning = 'false';
  const start = visiblePoint(item.returnOrigin || item.target);
  const end = visiblePoint(heroPoint(item.index));
  const t = 1 - Math.pow(1 - item.returnProgress, 2);
  moveLight(item, start, end, t);
}
function paint(item) {
  if (item.returning) { paintReturn(item); return; }
  const p = item.progress;
  const changed = Math.abs(p - item.priorProgress) > 0.00001;
  setDetached(item, p > 0);
  if (p > 0 && p < 0.29) {
    const t = smooth(p / 0.24);
    const start = visiblePoint(item.source || heroPoint(item.index));
    const flare = p > 0.24 ? 1 + Math.sin(clamp((p - 0.24) / 0.05) * Math.PI) * 0.45 : 1;
    moveLight(item, start, item.target, t, flare);
  } else { item.flight.style.opacity = '0'; item.flightPoint = null; }
  if (!changed) return;
  item.priorProgress = p;
  item.state = p === 0 ? 'orbit' : p === 1 ? 'open' : 'arriving';
  item.node.dataset.journeyState = item.state;
  item.node.dataset.revealProgress = p.toFixed(3);
  item.node.dataset.returnProgress = '0.000';
  item.shell.dataset.transitioning = String(p > 0 && p < 1);
  item.shell.inert = p < 0.9;
  item.shell.setAttribute('aria-hidden', String(p < 0.58));
  if (p === 0) { hideContent(item); return; }
  const diagonal = Math.hypot(item.width, item.height) + 5;
  const fill = smooth((p - 0.25) / 0.33);
  const fade = smooth((p - 0.58) / 0.42);
  item.shell.style.visibility = p > 0.24 ? 'visible' : 'hidden';
  item.shell.style.clipPath = p >= 0.58 ? 'none' : `circle(${diagonal * fill}px at 0px 0px)`;
  // After filling the complete surface, fade the whole veil uniformly.
  item.flood.style.maskImage = 'none'; item.flood.style.webkitMaskImage = 'none';
  item.flood.style.opacity = String(1 - fade);
  for (const child of item.contents) child.style.opacity = p >= 0.58 ? '1' : '0';
  const impact = clamp((p - 0.24) / 0.28);
  item.dock.style.setProperty('--impact-opacity', String(Math.sin(impact * Math.PI) * 0.25));
  item.dock.style.setProperty('--impact-scale', String(0.35 + impact * 2.5));
  item.dock.firstElementChild.style.opacity = p > 0.27 ? String(0.16 + (1-fade)*0.24) : '0';
}
function tick(time) {
  animation = 0;
  const dt = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;
  if (needsMeasure) measure();
  let moving = false;
  for (const item of items) {
    if (item.returning) {
      item.returnProgress = paused ? 1 : clamp(item.returnProgress + dt / RETURN_SECONDS);
      if (item.returnProgress >= 1) {
        item.returning = false; item.flightPoint = null;
        item.progress = 0; item.priorProgress = -1;
      } else moving = true;
    } else if (item.desired && item.progress < 1) {
      if (item.progress === 0 && !item.sourceLocked) item.source = heroPoint(item.index);
      item.progress = paused ? 1 : clamp(item.progress + dt / ARRIVAL_SECONDS);
      if (item.progress > 0) item.sourceLocked = false;
      if (item.progress < 1) moving = true;
    }
    paint(item);
  }
  const trailsMoving=paintTrails(dt);
  if ((moving || trailsMoving) && !document.hidden) schedule(); else previousTime = null;
}
function schedule() { if (!animation && !document.hidden) animation = requestAnimationFrame(tick); }
function invalidate() { needsMeasure = true; schedule(); }
function selectProject(index) {
  const item = items[index]; if (!item) return;
  item.source = heroPoint(index);
  item.node.scrollIntoView({ behavior: paused ? 'instant' : 'smooth', block: 'start' });
  invalidate();
}
document.body.classList.add('journey-enabled');
document.querySelectorAll('.orbit-index a').forEach((link, index) => {
  link.addEventListener('click', event => { event.preventDefault(); selectProject(index); });
});
document.addEventListener('portfolio:project-select', event => selectProject(event.detail.index));
document.addEventListener('portfolio:motion', event => { paused = event.detail.paused; if(paused)items.forEach(item=>item.trail=[]); previousTime = null; invalidate(); });
addEventListener('scroll', invalidate, { passive: true });
addEventListener('resize', invalidate, { passive: true });
document.addEventListener('visibilitychange', () => {
  previousTime = null;
  if (document.hidden) { cancelAnimationFrame(animation); animation = 0; } else invalidate();
});
const resizeObserver = new ResizeObserver(() => {
  for (const item of items) item.priorProgress = -1;
  invalidate();
});
items.forEach(item => resizeObserver.observe(item.shell));
window.addEventListener('pageshow', invalidate);
schedule();
