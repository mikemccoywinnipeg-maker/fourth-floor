/* The live link between the TV and the phones.
   Messages are short JSON notes on one channel named after the room code.
   With Supabase settings it works across devices. Without them, only tabs of one browser can talk (handy for testing). */
const Net = (() => {
  const cfg = window.FF_CONFIG || {}, url = String(cfg.supabaseUrl || '').trim().replace(/\/(rest\/v1\/?)?$/, ''), key = String(cfg.publishableKey || '').trim();
  const secret = /^sb_secret_/.test(key), live = /^https:\/\/[\w.-]+$/.test(url) && key.length > 20 && !secret && !!window.supabase;
  const local = !live && /[?&]local\b/.test(location.search) && 'BroadcastChannel' in window;
  const open = (code, onMsg, onState) => {
    const name = 'fourth-floor-' + code;
    if (live) {
      let ch, dead = false, tries = 0; const client = window.supabase.createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const join = () => { ch = client.channel(name, { config: { broadcast: { self: false } } }); ch.on('broadcast', { event: 'm' }, e => { try { onMsg(e.payload); } catch (x) { console.error(x); } })
        .subscribe(s => { if (dead) return; if (s === 'SUBSCRIBED') { tries = 0; onState('on'); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { onState('off'); const old = ch; ch = null; if (tries++ < 40) setTimeout(() => { if (!dead) { try { client.removeChannel(old); } catch (x) {} join(); } }, Math.min(8000, 800 * tries)); } }); };
      join();
      return { send: m => { if (ch) ch.send({ type: 'broadcast', event: 'm', payload: m }); }, close: () => { dead = true; try { client.removeAllChannels(); } catch (x) {} } };
    }
    if (local) { const b = new BroadcastChannel(name); b.onmessage = e => onMsg(e.data); setTimeout(() => onState('on'), 30); return { send: m => b.postMessage(m), close: () => b.close() }; }
    return null;
  };
  return { live, local, ready: live || local, secret, open };
})();
const newCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ', r = crypto.getRandomValues(new Uint32Array(4)); return [...r].map(n => a[n % a.length]).join(''); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
