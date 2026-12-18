const ts = require('typescript'),
  { JSDOM } = require('jsdom'),
  assert = require('assert');
const { window } = new JSDOM(
  '<section ><div class="_1aKegVl9_lSdNAyWYZQlr9">PLAY TIME<span class="_2TYVGoD27ZMfjRirKQNLfk">10.5 hours</span></div></section>',
);
const document = window.document;
const src = require('fs')
  .readFileSync('frontend/index.tsx', 'utf8')
  .split('export default')[0]
  .replace(/^import.*$/gm, '');
const code = ts.transpile(
  src,
  { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020 },
  'index.tsx',
);
const CSS = { escape: (x) => x };
let id = '76561198000000000';
window.settingsStore = {
  m_CMInterface: {
    steamid: { GetAccountID: () => 1, ConvertTo64BitString: () => id },
    GetServiceTransport: () => ({}),
  },
};
let historyAvailable = true;
const findModuleExport = () => ({
  ClientGetLastPlayedTimes: async (t, p) => {
    assert.equal(p.min_last_played, 0);
    if (!historyAvailable) throw Error();
    return {
      GetEResult: () => 1,
      Body: () => ({
        games: () =>
          [43, 42].map((app) => ({
            appid: () => app,
            playtime_windows_forever: () => 0,
            playtime_mac_forever: () => 0,
            playtime_linux_forever: () => 39,
          })),
      }),
    };
  },
  GetOwnedGames: async (t, p) => {
    assert.equal(p.steamid, id);
    return {
      GetEResult: () => 1,
      Body: () => ({
        games: () => [
          {
            appid: () => 42,
            playtime_windows_forever: () => 90,
            playtime_mac_forever: () => 0,
            playtime_linux_forever: () => 20,
            playtime_forever: () => 125,
          },
        ],
      }),
    };
  },
});
const { refresh, attach, getData } = new Function(
  'window',
  'CSS',
  'findModuleExport',
  code + '\nreturn {refresh,attach,getData:()=>data}',
)(window, CSS, findModuleExport);
async function testHover() {
  await refresh();
  const off = attach(document);
  const el = document.querySelector('div');
  el.getBoundingClientRect = () => ({ left: 673, width: 144, bottom: 124 });
  el.querySelector('span').getBoundingClientRect = () => ({ left: 720, width: 62, bottom: 65 });
  Object.defineProperty(document.documentElement, 'clientWidth', { value: 998 });
  Object.defineProperty(window.HTMLElement.prototype, 'offsetWidth', { get: () => 168 });
  el.__reactFiber$test = { memoizedProps: { details: { unAppID: 42 } } };
  el.dispatchEvent(new window.MouseEvent('mouseover'));
  assert.equal(document.body.lastChild.style.top, '71px');
  assert.equal(document.body.lastChild.style.left, '667px');
  assert(!document.body.textContent.includes('Unassigned'));
  assert.deepEqual(
    [...document.querySelectorAll('strong')].map((n) => n.textContent),
    ['1 h 30 min', '0 min', '20 min'],
  );
  el.dispatchEvent(new window.MouseEvent('mouseout'));
  assert(!document.querySelector('strong'));
  el.__reactFiber$test.memoizedProps.details.unAppID = 43;
  el.dispatchEvent(new window.MouseEvent('mouseover'));
  assert.deepEqual(
    [...document.querySelectorAll('strong')].map((n) => n.textContent),
    ['0 min', '0 min', '39 min'],
  );
  el.dispatchEvent(new window.MouseEvent('mouseout'));
  historyAvailable = false;
  await refresh(true);
  assert.equal(getData()[42][0], 90);
  assert.equal(getData()[43][2], 39);
  id = '';
  await refresh();
  assert.deepEqual(getData(), {});
  off();
  console.log('Hover passed');
}
testHover().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
