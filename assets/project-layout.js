/* Center each column in the collapsed layout, then preserve that resting offset
   while details expand. Recalculate for viewport, font and content changes. */
(() => {
  const shells = [...document.querySelectorAll('.project-shell')];
  let scheduled = false;
  const px = value => parseFloat(value) || 0;
  function update() {
    scheduled = false;
    const changes = [];
    for (const shell of shells) {
      const media = shell.querySelector('.project-media');
      const copy = shell.querySelector('.project-copy');
      if (!media || !copy) continue;
      const style = getComputedStyle(shell);
      let mediaOffset = 0, copyOffset = 0, groupOffset = 0;
      if (shell.classList.contains('project-shell--split')) {
        const top = shell.querySelector('.project-top-row');
        const bottom = shell.querySelector('.project-bottom-row');
        if (top && bottom) {
          let bottomHeight = bottom.getBoundingClientRect().height;
          for (const details of bottom.querySelectorAll('details[open]')) {
            if (details.parentElement.closest('details[open]')) continue;
            const summary = details.querySelector(':scope > summary');
            if (!summary) continue;
            const ds = getComputedStyle(details);
            const closedHeight = summary.getBoundingClientRect().height +
              px(ds.borderTopWidth) + px(ds.borderBottomWidth) +
              px(ds.paddingTop) + px(ds.paddingBottom);
            bottomHeight -= Math.max(0, details.getBoundingClientRect().height - closedHeight);
          }
          const innerMin = px(style.minHeight) - px(style.paddingTop) - px(style.paddingBottom) -
            px(style.borderTopWidth) - px(style.borderBottomWidth);
          const collapsedHeight = top.getBoundingClientRect().height + px(style.rowGap) + bottomHeight;
          // Center the complete collapsed group, never the expanded disclosure.
          groupOffset = Math.max(0, (innerMin - collapsedHeight) / 2);
        }
      }
      if (!shell.classList.contains('project-shell--split') &&
          style.gridTemplateColumns.trim().split(/\s+/).length > 1) {
        let collapsedHeight = copy.getBoundingClientRect().height;
        for (const details of copy.querySelectorAll('details[open]')) {
          // Only outer disclosures affect the total column height.
          if (details.parentElement.closest('details[open]')) continue;
          const summary = details.querySelector(':scope > summary');
          if (!summary) continue;
          const ds = getComputedStyle(details);
          const closedHeight = summary.getBoundingClientRect().height +
            px(ds.borderTopWidth) + px(ds.borderBottomWidth) +
            px(ds.paddingTop) + px(ds.paddingBottom);
          collapsedHeight -= Math.max(0, details.getBoundingClientRect().height - closedHeight);
        }
        const mediaHeight = media.getBoundingClientRect().height;
        const innerMin = px(style.minHeight) - px(style.paddingTop) - px(style.paddingBottom) -
          px(style.borderTopWidth) - px(style.borderBottomWidth);
        const restingHeight = Math.max(innerMin, mediaHeight, collapsedHeight);
        mediaOffset = (restingHeight - mediaHeight) / 2;
        copyOffset = (restingHeight - collapsedHeight) / 2;
      }
      changes.push([shell, '--media-rest-offset', mediaOffset], [shell, '--copy-rest-offset', copyOffset],
        [shell, '--group-rest-offset', groupOffset]);
    }
    for (const [shell, key, value] of changes) {
      const next = `${value.toFixed(3)}px`;
      if (shell.style.getPropertyValue(key) !== next) shell.style.setProperty(key, next);
    }
  }
  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
  }
  const observer = new ResizeObserver(schedule);
  for (const shell of shells) {
    observer.observe(shell);
    for (const element of shell.querySelectorAll('.project-media,.project-copy,.project-top-row,.project-bottom-row')) observer.observe(element);
    for (const details of shell.querySelectorAll('details')) details.addEventListener('toggle', schedule);
  }
  addEventListener('resize', schedule, {passive:true});
  document.fonts?.ready.then(schedule);
  update();
})();
