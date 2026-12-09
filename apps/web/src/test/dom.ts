import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
for (const key of Object.getOwnPropertyNames(dom.window)) {
	if (!(key in globalThis) || /^(Event|EventTarget|Node|.*(Event|Element))$/.test(key))
		Reflect.set(globalThis, key, Reflect.get(dom.window, key));
}
Object.assign(globalThis, { window: dom.window, document: dom.window.document, navigator: dom.window.navigator });
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
