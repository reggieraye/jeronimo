// On the Course Art page: counts the pictures, and names those that did not load.
// Run it in the packaged app after a change to how its pictures are made.
// Every picture is counted, whether or not it has been drawn yet: a picture waiting to load has no size, and a count of
// those with a size came to 2 of 354 in a slow start.
const works = [...document.querySelectorAll('.artwork-work img')];
works.forEach((e) => (e.loading = 'eager'));
await sleep(15000);
const bad = works.filter((e) => !(e.naturalWidth > 0));
return JSON.stringify({ pictures: works.length, notLoaded: bad.length, names: bad.map((e) => (e.currentSrc || e.src).split('/').pop()) });
