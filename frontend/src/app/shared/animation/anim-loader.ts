// Lazy loaders for the vendored animation libraries in public/vendor/.
//
// Each loader injects its script tag at most once and resolves with the
// library global (window.Proton / window.lottie). Nothing loads on the
// critical path: callers invoke these only at the moment an animation is
// actually about to run. A failed load clears the cache entry so a later
// call may retry.

const cache = new Map<string, Promise<any>>();

function loadScript(src: string, globalName: string): Promise<any> {
  const existing = cache.get(src);
  if (existing) return existing;

  const promise = new Promise<any>((resolve, reject) => {
    const w = window as any;
    if (w[globalName]) {
      resolve(w[globalName]);
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => {
      if (w[globalName]) {
        resolve(w[globalName]);
      } else {
        cache.delete(src);
        reject(new Error(`Loaded ${src} but window.${globalName} is missing`));
      }
    };
    script.onerror = () => {
      cache.delete(src);
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(script);
  });

  cache.set(src, promise);
  return promise;
}

/** Resolves with the global Proton particle engine (vendored 6.0.3). */
export function loadProton(): Promise<any> {
  return loadScript('/vendor/proton.min.js', 'Proton');
}

/** Resolves with the global lottie player (vendored lottie-web 5.13.0). */
export function loadLottie(): Promise<any> {
  return loadScript('/vendor/lottie.min.js', 'lottie');
}

let thinkingOrbsPromise: Promise<boolean> | null = null;

/**
 * Registers the <thinking-orb> custom element (vendored thinking-orbs
 * 0.1.0, bundled to a single file). The bundle defines the element as a
 * side effect and sets no window global, so this loader resolves with
 * whether the element is defined. Resolves false off-browser or on a
 * failed load, and a later call may retry.
 */
export function loadThinkingOrbs(): Promise<boolean> {
  if (typeof document === 'undefined' || typeof customElements === 'undefined') {
    return Promise.resolve(false);
  }
  if (customElements.get('thinking-orb')) {
    return Promise.resolve(true);
  }
  if (thinkingOrbsPromise) return thinkingOrbsPromise;

  thinkingOrbsPromise = new Promise<boolean>((resolve) => {
    const script = document.createElement('script');
    script.src = '/vendor/thinking-orbs.min.js';
    script.async = true;
    script.onload = () => resolve(!!customElements.get('thinking-orb'));
    script.onerror = () => {
      thinkingOrbsPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return thinkingOrbsPromise;
}
