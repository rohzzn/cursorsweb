// The two keys. The address of the download always leads to the newest release. The star shows today's number: GitHub is
// asked for it, and if it doesn't answer, the page keeps the one written in index.html.
(() => {
  const get = document.querySelector('.get');
  const stars = document.querySelector('.stars');

  fetch('https://api.github.com/repos/rohzzn/cursors').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(({ stargazers_count: n }) => {
    if (!Number.isInteger(n) || n < 1) return;
    stars.querySelector('b').textContent = n.toLocaleString('en-US');
    stars.setAttribute('aria-label', `${n} ${n === 1 ? 'star' : 'stars'} on GitHub`);
  }).catch(() => {});

  // the app isn't code-signed yet, so the browser and Windows may ask; the line above the keys says what to do once it matters
  get.addEventListener('click', () => {
    document.querySelector('.words p').innerHTML = 'if it warns you: keep it,<br> more info, run anyway.';
  });
})();
