import { WebWorkerMLCEngineHandler } from '@mlc-ai/web-llm';
/** The language model runs beside the game, so that the picture keeps moving while a leader thinks. */
const h = new WebWorkerMLCEngineHandler(); self.onmessage = m => h.onmessage(m);
