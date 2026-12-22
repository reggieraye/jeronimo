// Runs steps against the app's page over the DevTools protocol. Each argument is one expression.
// A step that returns {click:[x,y]} gets a real mouse click there; {keys:"text"} gets typed text. `out` is printed.
const steps = process.argv.slice(2);
const targets = await (await fetch('http://127.0.0.1:9333/json')).json();
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await new Promise((r) => (ws.onopen = r));
const helpers = (await import('node:fs')).readFileSync(new URL('./h.js', import.meta.url), 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (const step of steps) {
  if (step.startsWith('shot:')) { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 55 }); (await import('node:fs')).writeFileSync(step.slice(5), Buffer.from(r.result.data, 'base64')); continue; }
  const r = await send('Runtime.evaluate', { expression: `(async()=>{${helpers}\n${step}})()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) { console.log('ERROR ' + r.result.exceptionDetails.exception?.description); continue; }
  const v = r.result?.result?.value;
  if (v && typeof v === 'object') {
    if (v.click) { const [x, y] = v.click; for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); await wait(500); }
    if (v.keys) { await send('Input.insertText', { text: v.keys }); await wait(200); }
    if (v.out) console.log(v.out);
  } else if (v !== undefined) console.log(v);
}
ws.close();
