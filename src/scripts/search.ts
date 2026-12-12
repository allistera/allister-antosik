(() => {
  type SearchModal = HTMLElement & { open: () => void; readonly isOpen: boolean };

  let loadPromise: Promise<void> | undefined;
  let loadAttempt = 0;
  const status = document.getElementById('site-search-status');
  const trigger = document.querySelector('.site-search-trigger');
  const button = trigger?.querySelector<HTMLButtonElement>('button');
  const modal = document.querySelector<SearchModal>('pagefind-modal');

  const reportLoadFailure = () => {
    if (!status) return;
    status.textContent = 'Search failed to load. Try again.';
    status.classList.remove('hidden');
  };

  const load = () => {
    if (loadPromise) return loadPromise;

    const cacheBuster = loadAttempt > 0 ? `?retry=${loadAttempt}` : '';
    loadAttempt += 1;
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = `/pagefind/pagefind-component-ui.css${cacheBuster}`;
    const styleLoaded = new Promise<void>((resolve, reject) => {
      stylesheet.addEventListener('load', () => resolve(), { once: true });
      stylesheet.addEventListener('error', () => reject(new Error('Unable to load search styles')), { once: true });
    });
    document.head.appendChild(stylesheet);

    let script: HTMLScriptElement | undefined;
    const scriptLoaded = customElements.get('pagefind-modal')
      ? Promise.resolve()
      : new Promise<void>((resolve, reject) => {
        script = document.createElement('script');
        script.src = `/pagefind/pagefind-component-ui.js${cacheBuster}`;
        script.type = 'module';
        script.addEventListener('load', () => resolve(), { once: true });
        script.addEventListener('error', () => reject(new Error('Unable to load search')), { once: true });
        document.head.appendChild(script);
      });

    let timeout: number | undefined;
    loadPromise = Promise.race([
      Promise.all([styleLoaded, scriptLoaded]).then(async () => {
        await customElements.whenDefined('pagefind-modal');
        if (!modal?.querySelector('dialog') || typeof modal.open !== 'function') {
          throw new Error('Search is not ready');
        }
      }),
      new Promise<never>((_, reject) => {
        timeout = window.setTimeout(() => reject(new Error('Search loading timed out')), 10000);
      }),
    ]).then(() => {
      status?.classList.add('hidden');
    }).catch((error: unknown) => {
      stylesheet.remove();
      script?.remove();
      loadPromise = undefined;
      throw error;
    }).finally(() => {
      window.clearTimeout(timeout);
    });

    return loadPromise;
  };

  const openSearch = async () => {
    try {
      await load();
      const dialog = modal?.querySelector('dialog');
      if (!dialog) throw new Error('Search dialog is missing');
      // Pagefind updates isOpen in the native close event, after dialog.close().
      // Wait for that event if a shortcut reopens search immediately after Escape.
      if (modal?.isOpen && !dialog.open) {
        await new Promise<void>((resolve) => dialog.addEventListener('close', () => resolve(), { once: true }));
      }
      button?.setAttribute('aria-controls', dialog.id);
      modal?.open();
      button?.setAttribute('aria-expanded', 'true');
    } catch {
      reportLoadFailure();
    }
  };

  ['pointerenter', 'focusin', 'pointerdown'].forEach((eventName) => {
    trigger?.addEventListener(eventName, () => void load().catch(reportLoadFailure), { once: true, passive: true });
  });
  button?.addEventListener('click', () => void openSearch());
  modal?.addEventListener('close', () => {
    button?.setAttribute('aria-expanded', 'false');
    button?.focus({ preventScroll: true });
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.key.toLowerCase() !== 'k' || (!event.metaKey && !event.ctrlKey)) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && (active.matches('input, textarea, select') || active.isContentEditable)) return;
    event.preventDefault();
    void openSearch();
  });
})();
