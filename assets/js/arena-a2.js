/* Media is requested only after an explicit preview / listening action. */
(() => {
  const root = document.querySelector('[data-arena-library]');
  if (!root) return;
  let activeFrame;
  let activeAudio;
  // Switching skill tabs stops the hidden test media, using the shared tab state.
  if (typeof MutationObserver !== 'undefined') new MutationObserver(() => {
    if (!root.hidden) return;
    activeAudio?.pause();
    activeFrame?.remove();
    root.querySelectorAll('[data-arena-preview]').forEach(button => button.setAttribute('aria-pressed', 'false'));
  }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  root.addEventListener('click', event => {
    const preview = event.target.closest('[data-arena-preview]');
    if (preview) {
      const panel = preview.closest('[data-arena-panel]');
      const viewer = panel.querySelector('[data-arena-viewer]');
      activeFrame?.remove();
      const frame = document.createElement('iframe');
      frame.title = preview.dataset.title;
      frame.src = preview.dataset.arenaPreview;
      viewer.replaceChildren(frame);
      activeFrame = frame;
      panel.querySelectorAll('[data-arena-preview]').forEach(button => button.setAttribute('aria-pressed', String(button === preview)));
      root.querySelectorAll('[data-arena-preview]').forEach(button => {
        if (!panel.contains(button)) button.setAttribute('aria-pressed', 'false');
      });
    }
    const track = event.target.closest('[data-arena-track]');
    if (track) {
      const panel = track.closest('[data-arena-panel]');
      const audio = panel.querySelector('audio');
      if (activeAudio && activeAudio !== audio) activeAudio.pause();
      activeAudio = audio;
      if (audio.dataset.track !== track.dataset.arenaTrack) {
        audio.src = track.dataset.arenaTrack;
        audio.dataset.track = track.dataset.arenaTrack;
        panel.querySelector('[data-arena-now]').textContent = track.dataset.title;
        const link = panel.querySelector('[data-arena-audio-link]');
        link.href = track.dataset.arenaTrack;
        link.hidden = false;
      }
      root.querySelectorAll('[data-arena-track]').forEach(button => button.setAttribute('aria-pressed', String(button === track)));
      audio.play().catch(() => {
        panel.querySelector('[data-arena-now]').textContent = 'Bitte im Audioplayer auf Play drücken oder die MP3-Datei öffnen.';
      });
    }
  });
  root.querySelectorAll('details.arena-test').forEach(details => {
    details.addEventListener('toggle', () => {
      if (details.open) return;
      details.querySelector('audio')?.pause();
      const frame = details.querySelector('iframe');
      if (frame) {
        frame.remove();
        details.querySelectorAll('[data-arena-preview]').forEach(button => button.setAttribute('aria-pressed', 'false'));
      }
    });
  });
})();
