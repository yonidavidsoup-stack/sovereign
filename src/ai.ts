/** Real conversation for the leaders: a small language model that runs on the player's own device, if they switch it on. Nothing that is typed leaves the device.
 *  It only finds the words. What a leader agrees to is always decided by the rules in sim/talk.ts. */
import { store } from './store'; import { air, copied, persona, type Chat } from './sim/persona'; import { normalize } from './sim/talk';
export const MODEL = 'Llama-3.2-1B-Instruct-q4f16_1-MLC', SIZE = 'about 700 MB'; const KEY = 'sov_ai';
export const ai: { on: boolean; state: 'off' | 'loading' | 'ready' | 'failed'; p: number; why: string; /** Who is thinking about an answer. */ busy: number; /** The message being written. */ msg: number } = { on: false, state: 'off', p: 0, why: '', busy: -1, msg: -1 };
try { ai.on = localStorage.getItem(KEY) === '1'; } catch { /* blocked */ }
const put = (x: Partial<typeof ai>) => { Object.assign(ai, x); store.bump(); }; let eng: any = null, wk: Worker | null = null, loading: Promise<void> | null = null, rest = 0, cancel: (() => void) | null = null;
/** Why it cannot run here, or nothing. */
export async function lack(): Promise<string> { const gpu = (navigator as any).gpu; if (!gpu) return 'This browser cannot run it. Try a new version of Chrome or Edge on a computer.'; const a = await gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null); if (!a) return 'No suitable graphics chip was found on this device.'; if (!a.features.has('shader-f16')) return 'The graphics chip of this device is too old for it.'; return ''; }
export function load() {
  return loading ??= (async () => {
    put({ state: 'loading', p: 0, why: '' }); try {
      const no = await lack(); if (no) throw new Error(no); const L = await import('@mlc-ai/web-llm'); wk = new Worker(new URL('./aiworker.ts', import.meta.url), { type: 'module' });
      const made = L.CreateWebWorkerMLCEngine(wk, MODEL, { initProgressCallback: (r: any) => put({ p: r.progress }), logLevel: 'WARN' }, { context_window_size: 2048 }); eng = await Promise.race([made, new Promise<never>((_, no) => { cancel = () => no(new Error('')); })]); put({ state: 'ready', p: 1 });
    } catch (e: any) { drop(); if (e?.message !== '') put({ state: 'failed', why: String(e?.message || e).slice(0, 160) }); }
  })().finally(() => { loading = cancel = null; });
}
/** Gives the graphics memory back. The download stays stored. */
export function drop() { cancel?.(); try { eng?.unload?.().catch?.(() => { }); } catch { /* gone */ } const w = wk; setTimeout(() => w?.terminate(), 300); eng = wk = null; if (ai.state !== 'off') put({ state: 'off', busy: -1, msg: -1 }); }
export async function turnOn(on: boolean) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* blocked */ } ai.on = on; if (on) await load(); else drop(); if (ai.state === 'failed') { ai.on = false; try { localStorage.setItem(KEY, '0'); } catch { /* blocked */ } } store.bump(); }
/** Removes the downloaded files. */
export async function forget() { await turnOn(false); const L = await import('@mlc-ai/web-llm'); await L.deleteModelAllInfoInCache(MODEL); store.toast('The download was removed from this device.', 'goal'); }
/** Called while a conversation is open: gets ready, and lets go of the memory some minutes after the last one. */
export function near() { if (!ai.on) return; clearTimeout(rest); rest = window.setTimeout(() => { if (ai.busy < 0) drop(); }, 180e3); if (ai.state === 'off') void load(); }
const BAD = /\b(as an ai|language model|i cannot (assist|help|fulfill|engage)|i can't (assist|help|fulfill|engage)|fuck\w*|shit\w*|bitch\w*|cunt|nigg\w*|fag\w*|rape\w*|porn\w*|sex\w*|naked|nude|suicide)\b/i;
/** Promises that only the rules may make. */
const DEAL = /\b(i (accept|agree)|we (accept|agree)|it('s| is) a deal|deal!|you (can|may) have (my|our|the)|i('ll| will) (give|send|pay|grant|cede) you|we('ll| will) (give|send|pay|grant|cede) you|consider it done|we are now allies|peace is made|i surrender|we surrender|i declare war|we declare war)\b/i;
export const clean = (t: string, name: string) => { let s = t.replace(/\*[^*]*\*|\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[(\[*][^)\]*]*$/, ' ').trim().replace(/^\s*["“]|["”]\s*$/g, '').replace(new RegExp(`^\\s*${name.split(' ')[0]}[^:]{0,24}:\\s*`, 'i'), '').replace(/\s+/g, ' ').trim(); if (!/[.!?…]["”]?$/.test(s)) s = s.replace(/^(.*[.!?…]["”]?)[^.!?…]*$/, '$1'); return s.split(/(?<=[.!?…]["”]?)\s+/).slice(0, 3).join(' ').replace(/^[^"“”]*["”]$/, q => q.slice(0, -1)).replace(/^["“](.*)["”]$/, '$1'); };
export const usable = (s: string) => s.length > 3 && s.length < 420 && !BAD.test(s) && !DEAL.test(s);
/** Finds better words for the last thing a leader said. The built-in answer stays when nothing good comes out. */
export async function reword(who: number, id: number) {
  const g = store.game; if (!g || ai.state !== 'ready' || ai.busy >= 0) return; const m = g.s.inbox.find(x => x.id === id); if (!m || !m.free) return; const plain = m.txt; const asked = g.s.inbox.slice(0, g.s.inbox.indexOf(m)).filter(x => x.from === who && x.me).at(-1); put({ busy: who, msg: id });
  try {
    const chat: Chat[] = persona(g, g.s.player, who, m, air(normalize(asked?.txt || ''))); let out = ''; const t0 = performance.now(); for (let n = 0; n < 2 && (!n || performance.now() - t0 < 7e3); n++) { const job = eng.chat.completions.create({ messages: chat, temperature: n ? .85 : .65, top_p: .9, max_tokens: 56, frequency_penalty: .3, presence_penalty: .2 }), r: any = await Promise.race([job, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 18e3))]); out = clean(r.choices[0]?.message?.content || '', g.civ(who).leader); if (usable(out) && !copied(g.civ(who), out) && !g.s.inbox.some(x => x.from === who && !x.me && x !== m && x.txt === out)) break; out = ''; }
    if (out && store.game === g) m.txt = out; else m.txt = plain;
  } catch { try { await eng?.interruptGenerate?.(); } catch { /* gone */ } m.txt = plain; } finally { if (ai.msg === id) put({ busy: -1, msg: -1 }); }
}
