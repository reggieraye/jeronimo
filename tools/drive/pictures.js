// On the Course Art page: counts the pictures, and names those that did not load.
// Run it in the packaged app after a change to how its pictures are made.
const works = all('.artwork-work img');
works.forEach((e) => (e.loading = 'eager'));
await sleep(8000);
const bad = works.filter((e) => !(e.naturalWidth > 0));
return JSON.stringify({ pictures: works.length, notLoaded: bad.length, names: bad.map((e) => (e.currentSrc || e.src).split('/').pop()) });
