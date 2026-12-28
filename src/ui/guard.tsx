import { Component, type ReactNode } from 'react'; import { store } from '../store'; import { save } from '../persistence';
/** If a screen fails, keep the campaign: save it and offer the way back to the map. */
export class Guard extends Component<{ children: ReactNode }, { err: string }> {
  state = { err: '' }; static getDerivedStateFromError(e: unknown) { return { err: String((e as Error)?.message || e) }; }
  componentDidCatch(e: unknown) { console.error(e); store.paused = true; if (store.game) save('auto', store.game).catch(() => {}); }
  render() { if (!this.state.err) return this.props.children; return <div className="veil"><div className="modal pan" style={{ padding: 22, maxWidth: 460 }}><h2>That screen failed to open</h2><p style={{ margin: '10px 0' }}>Your campaign is safe and was autosaved.</p><p className="mu">{this.state.err}</p><button className="btn pri" style={{ marginTop: 14 }} onClick={() => { this.setState({ err: '' }); store.set({ modal: null, ageShow: 0, wonder: '', battle: 0, plan: null, sel: null, view: store.game ? 'world' : 'menu' }); }}>Back to the game</button></div></div>; }
}
