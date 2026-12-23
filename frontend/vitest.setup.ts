import "@testing-library/jest-dom/vitest"

// jsdom doesn't implement scrollIntoView at all (not even a no-op) — polyfill
// it so components that auto-scroll (e.g. chat threads) don't crash in tests.
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

// jsdom has <dialog> but not its methods.
if (!HTMLDialogElement.prototype.show) {
  HTMLDialogElement.prototype.show = function () {
    this.setAttribute("open", "")
  }
  HTMLDialogElement.prototype.showModal = HTMLDialogElement.prototype.show
  HTMLDialogElement.prototype.close = function () {
    if (!this.hasAttribute("open")) return
    this.removeAttribute("open")
    this.dispatchEvent(new Event("close"))
  }
}

// jsdom has no layout, so no media query matches.
if (!window.matchMedia) {
  window.matchMedia = (query) =>
    ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList
}

// Node 25 ships a built-in (but incomplete) `localStorage`/`sessionStorage`
// global that prevents jsdom's full Storage implementation from being used.
// vitest's populateGlobal skips keys that already exist on the global and are
// not in its hard-coded KEYS list — so `localStorage` stays as Node's broken
// stub.  We fix it here by pulling the real Storage from jsdom's own window.
const jsdomWindow = (globalThis as unknown as { jsdom?: { window: Window } }).jsdom?.window
if (jsdomWindow) {
  Object.defineProperty(globalThis, "localStorage", {
    get: () => jsdomWindow.localStorage,
    configurable: true,
  })
  Object.defineProperty(globalThis, "sessionStorage", {
    get: () => jsdomWindow.sessionStorage,
    configurable: true,
  })
}
