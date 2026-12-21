// Sostituti minimi dei moduli Node "util" e "stream" usati da printf (dipendenza di JSCPP) nel browser.
export function inspect(x) { try { return JSON.stringify(x); } catch (e) { return String(x); } }
export class Stream {}
export default { inspect, Stream };
