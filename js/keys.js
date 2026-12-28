// The two keys. Download always hands out the newest release and the star shows today's number: GitHub is asked for both.
// If it doesn't answer, the page keeps the ones written in index.html.
(() => {
  const get = document.querySelector('.get');
  const stars = document.querySelector('.stars');
  const ask = (what) => fetch(`https://api.github.com/repos/rohzzn/cursors${what}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

  ask('').then(({ stargazers_count: n }) => {
    if (!Number.isInteger(n) || n < 1) return;
    stars.querySelector('b').textContent = n.toLocaleString('en-US');
    stars.setAttribute('aria-label', `${n} ${n === 1 ? 'star' : 'stars'} on GitHub`);
  }).catch(() => {});

  ask('/releases/latest').then(({ assets }) => {
    const zip = assets.find((a) => /windows.*\.zip$/i.test(a.name));
    if (zip?.browser_download_url.startsWith('https://github.com/rohzzn/cursors/')) get.href = zip.browser_download_url;
  }).catch(() => {});

  // the app isn't code-signed yet, so Windows may ask; the line above the keys says what to do once it matters
  get.addEventListener('click', () => {
    document.querySelector('.words p').innerHTML = 'if windows warns you:<br> more info, then run anyway.';
  });
})();
