// Headless gameplay smoke test via Chrome DevTools Protocol.
// Launches the game, presses Enter to start, swims around, and reports
// live state. Usage: node smoke-test.mjs [url]
import { execFile } from 'node:child_process';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const url = process.argv[2] || 'http://localhost:8080/index.html';
const port = 9333;

const chrome = execFile(CHROME, [
  '--headless', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`,
  '--window-size=1280,480',
  'about:blank',
], () => {});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      const j = await res.json();
      return j.webSocketDebuggerUrl;
    } catch { await sleep(250); }
  }
  throw new Error('chrome devtools did not come up');
}

const ws = new WebSocket(await getWsUrl());
await new Promise((r) => { ws.onopen = r; });
let id = 0;
const pending = new Map();
const events = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method) events.push(d);
};
function send(method, params = {}) {
  return new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}
async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error('JS error: ' + JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
}
const errors = [];
// Collect console errors via Runtime events.
const origOnMessage = ws.onmessage;

await send('Target.createTarget', { url });
await sleep(1500);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === 'page' && t.url.includes('localhost'));
const pageWs = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { pageWs.onopen = r; });
let pid = 0;
const ppending = new Map();
const consoleErrors = [];
pageWs.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && ppending.has(d.id)) { ppending.get(d.id)(d); ppending.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') consoleErrors.push(JSON.stringify(d.params.exceptionDetails).slice(0, 500));
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') consoleErrors.push(JSON.stringify(d.params.args).slice(0, 500));
};
function psend(method, params = {}) {
  return new Promise((resolve) => {
    const mid = ++pid;
    ppending.set(mid, resolve);
    pageWs.send(JSON.stringify({ id: mid, method, params }));
  });
}
async function peval(expr) {
  const r = await psend('Runtime.evaluate', { expression: expr, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error('JS error: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 500));
  return r.result?.result?.value;
}
async function key(type, code, keyName) {
  await psend('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: keyName === 'Enter' ? 13 : 32 });
}
await psend('Runtime.enable');
await psend('Page.enable');
await sleep(1200);
console.log('title state:', JSON.stringify(await peval('window.__abyssal.getState()')));
// Start the game with Enter.
await key('keyDown', 'Enter', 'Enter');
await key('keyUp', 'Enter', 'Enter');
await sleep(500);
console.log('after Enter:', JSON.stringify(await peval('window.__abyssal.getState()')));
// Swim: hold ArrowRight + ArrowDown for 2s via key events.
await psend('Input.dispatchKeyEvent', { type: 'keyDown', code: 'ArrowRight', key: 'ArrowRight', windowsVirtualKeyCode: 39 });
await psend('Input.dispatchKeyEvent', { type: 'keyDown', code: 'ArrowDown', key: 'ArrowDown', windowsVirtualKeyCode: 40 });
await sleep(2000);
await psend('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ArrowRight', key: 'ArrowRight', windowsVirtualKeyCode: 39 });
await psend('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ArrowDown', key: 'ArrowDown', windowsVirtualKeyCode: 40 });
console.log('after swim 2s:', JSON.stringify(await peval('window.__abyssal.getState()')));
// Dash.
await key('keyDown', 'Space', ' ');
await key('keyUp', 'Space', ' ');
await sleep(1500);
console.log('after dash +1.5s:', JSON.stringify(await peval('window.__abyssal.getState()')));
// Pause and resume.
await psend('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyP', key: 'p', windowsVirtualKeyCode: 80 });
await psend('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyP', key: 'p', windowsVirtualKeyCode: 80 });
await sleep(300);
console.log('paused:', JSON.stringify(await peval('window.__abyssal.getState()')));
await psend('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyP', key: 'p', windowsVirtualKeyCode: 80 });
await psend('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyP', key: 'p', windowsVirtualKeyCode: 80 });
await sleep(300);
console.log('resumed:', JSON.stringify(await peval('window.__abyssal.getState()')));
// Let it run to check oxygen drains and fish spawn.
await sleep(5000);
console.log('after +5s:', JSON.stringify(await peval('window.__abyssal.getState()')));
console.log('console errors:', consoleErrors.length ? consoleErrors : 'none');
chrome.kill();
process.exit(0);
