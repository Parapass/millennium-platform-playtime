import { definePlugin, findModuleExport, findModule } from 'millennium';
import { useEffect, useState } from 'react';

const steam = window as any;
type Rows = Record<string, (number | null)[]>;
let data: Rows = {};
let owner = '';
let next = 0;
let busy = false;
let stopped = false;
let status = 'Waiting for Steam…',
  playClass = '_1aKegVl9_lSdNAyWYZQlr9';
let detailClass = '_2TYVGoD27ZMfjRirKQNLfk';

function connection() {
  return (
    steam.settingsStore?.m_CMInterface ??
    steam.userProfileStore?.m_CMInterface ??
    steam.trendingStore?.m_CMInterface
  );
}

function account() {
  const id = connection()?.steamid;
  return id?.GetAccountID?.() ? id.ConvertTo64BitString() : '';
}

async function refresh(force = false) {
  if (stopped) return;
  const id = account();
  if (owner !== id) {
    owner = id;
    data = {};
    next = 0;
    status = 'Waiting for Steam…';
  }
  if (!id || busy || (!force && Date.now() < next)) return;
  busy = true;
  status = 'Reading your Steam library…';
  next = Date.now() + 30000;
  try {
    const service = findModuleExport(
      (x) =>
        typeof x?.GetOwnedGames === 'function' && typeof x?.GetProfileItemsOwned === 'function',
    );
    if (!service) {
      status = 'Steam player service unavailable. Retrying…';
      return;
    }
    const transport = connection().GetServiceTransport();
    // A borrowed game can have play history without an owned license.
    const [owned, history] = await Promise.allSettled([
      service.GetOwnedGames(transport, {
        steamid: id,
        include_played_free_games: true,
        skip_unvetted_apps: false,
      }),
      Promise.resolve().then(() =>
        service.ClientGetLastPlayedTimes(transport, { min_last_played: 0 }),
      ),
    ]);
    if (stopped || account() !== id || owner !== id) return;
    const rows: Rows = {};
    let sources = 0;
    for (const result of [owned, history]) {
      if (result.status !== 'fulfilled' || result.value.GetEResult() !== 1) continue;
      sources++;
      for (const g of result.value.Body().games()) {
        const app = g.appid();
        if (rows[app]?.some((n) => n != null && n > 0)) continue;
        const minutes = ['windows_', 'mac_', 'linux_'].map((os) => {
          const n = g['playtime_' + os + 'forever']?.();
          return Number.isFinite(n) ? n : null;
        });
        if (!rows[app] || minutes.some((n) => n != null && n > 0)) rows[app] = minutes;
      }
    }
    if (!sources) throw Error();
    data = sources === 2 ? rows : { ...data, ...rows };
    status = Object.keys(data).length + ' games loaded · ' + new Date().toLocaleTimeString();
    if (sources < 2) status += ' · Partial library data';
    next = Date.now() + 600000;
  } catch {
    status = 'Steam library request failed. Retrying in 30 seconds.';
  } finally {
    busy = false;
  }
}

function Settings() {
  const [message, set] = useState(status);
  useEffect(() => {
    const timer = setInterval(() => set(status), 500);
    return () => clearInterval(timer);
  }, []);
  return (
    <div>
      <p>{message}</p>
      <button onClick={() => refresh(true)}>Refresh playtime</button>
    </div>
  );
}

function appId(el: any) {
  for (let node = el; node; node = node.parentElement) {
    const attr = node.getAttribute('data-appid');
    if (attr) return attr;
    const key = Object.keys(node).find((k) => k.startsWith('__reactFiber$'));
    if (!key) continue;
    for (let f = node[key]; f; f = f.return) {
      const p = f.memoizedProps;
      const id =
        p?.details?.unAppID ||
        p?.details?.appid ||
        p?.overview?.appid ||
        p?.appOverview?.appid ||
        p?.appid ||
        p?.appID ||
        p?.nAppID ||
        p?.app?.appid;
      if (id) return String(id);
    }
  }
  const path =
    steam.SteamUIStore?.m_history?.location?.pathname || el.ownerDocument.location.pathname;
  return path.match(/\/app\/(\d+)/)?.[1];
}

function duration(n: number | null) {
  if (n == null || n < 0) return '—';
  return n < 60 ? n + ' min' : Math.floor(n / 60) + ' h ' + (n % 60) + ' min';
}

function attach(doc: Document) {
  let tip: HTMLElement | undefined, active: Element | undefined;
  function hide() {
    tip?.remove();
    tip = undefined;
    active = undefined;
  }
  function over(e: MouseEvent) {
    const el = e.target as Element;
    const target =
      el.closest?.('.' + CSS.escape(playClass)) ||
      el.closest?.('[class*="Playtime" i], [class*="GameStat"], [class*="LastPlayed"]');
    if (!target || target === active) return;
    if (
      !target.classList.contains(playClass) &&
      !/play\s*time/i.test(target.className + ' ' + target.textContent) &&
      !target.querySelector('[class*="Playtime" i]')
    )
      return;
    if (owner !== account()) return;
    const row = data[appId(target)];
    if (!row) return;
    hide();
    active = target;
    tip = doc.createElement('div');
    tip.style.cssText = `
     pointer-events:none;
     position:fixed;
     z-index:2147483647;
     width:max-content;
     min-width:140px;
     padding:8px 12px;
     background:#3d4450;
     color:#dcdedf;
     border-radius:2px;
     box-shadow:1px 1px 8px #0005,2px 2px 16px #0004;
     font:400 13px/20px "Motiva Sans",sans-serif;
     font-variant-numeric:tabular-nums;
     white-space:nowrap;
     text-align:left;
   `;
    const labels = ['Windows', 'macOS', 'Linux'];
    labels.forEach((label, i) => {
      const line = doc.createElement('div');
      line.style.cssText = 'display:flex;justify-content:space-between;gap:22px';
      const value = doc.createElement('strong');
      value.style.cssText = 'color:#fff;font-weight:500';
      value.textContent = duration(row[i]);
      line.append(label, value);
      tip!.append(line);
    });
    doc.body.append(tip);
    const hours =
      target.querySelector(
        '.' + CSS.escape(detailClass) + ', [class*="PlayBarDetailLabel"], [class*="PlaytimeInfo"]',
      ) ?? target;
    const range = doc.createRange();
    range.selectNodeContents(hours);
    const textBox = range.getBoundingClientRect?.();
    const box = textBox?.width ? textBox : hours.getBoundingClientRect();
    const left = box.left + (box.width - tip.offsetWidth) / 2;
    tip.style.left =
      Math.max(4, Math.min(left, doc.documentElement.clientWidth - tip.offsetWidth - 6)) + 'px';
    tip.style.top = box.bottom + 6 + 'px';
  }
  function out(e: MouseEvent) {
    if (active && !active.contains(e.relatedTarget as Node | null)) hide();
  }
  doc.addEventListener('mouseover', over, true);
  doc.addEventListener('mouseout', out, true);
  doc.addEventListener('scroll', hide, true);
  return () => {
    hide();
    doc.removeEventListener('mouseover', over, true);
    doc.removeEventListener('mouseout', out, true);
    doc.removeEventListener('scroll', hide, true);
  };
}

export default definePlugin(() => {
  stopped = false;
  const styles = findModule((x) => x?.Playtime && x?.PlaytimeIcon && x?.GameStat);
  if (styles?.PlayBarDetailLabel) detailClass = styles.PlayBarDetailLabel.split(' ')[0];
  if (styles) playClass = styles.Playtime.split(' ')[0];
  const docs = new Map<Document, () => void>();
  function scan() {
    void refresh();
    const live = new Set([document]);
    for (const popup of steam.g_PopupManager?.m_mapPopups?.values?.() ?? []) {
      const d = popup.m_popup?.document || popup.window?.document;
      if (d) live.add(d);
    }
    for (const d of live) if (!docs.has(d)) docs.set(d, attach(d));
    for (const [d, remove] of docs)
      if (!live.has(d)) {
        remove();
        docs.delete(d);
      }
  }
  scan();
  const timer = setInterval(scan, 1500);
  return {
    title: 'Platform Playtime',
    icon: <span>◷</span>,
    content: <Settings />,
    onDismount() {
      stopped = true;
      next = 0;
      clearInterval(timer);
      docs.forEach((remove) => remove());
      data = {};
    },
  };
});
