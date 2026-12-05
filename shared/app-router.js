(function () {
  const app = window.IRISCOPE_APP || {};
  app.session = app.session || {
    image: { kind: "none", file: null, sampleKey: null, metadata: null },
    compareMode: true,
    preferences: { viewingDistance: 1 },
    conditionSettings: {}
  };
  app.session.preferences ||= { viewingDistance: 1 };
  app.session.preferences.viewingDistance ??= 1;

  let navigationVersion = 0;
  let desiredStylesheetHrefs = new Set();
  const ownScriptUrl = document.currentScript ? new URL(document.currentScript.src) : null;

  function isSimulatorUrl(url) {
    return /\/Simulate\/simulate\.html$/i.test(url.pathname);
  }

  function isSharedStylesheet(link) {
    const url = new URL(link.href, window.location.href);
    return url.hostname === "fonts.googleapis.com" || /\/shared\/design-tokens\.css$/i.test(url.pathname);
  }

  async function updatePageStyles(parsedDocument, targetUrl, version) {
    const nextSheets = Array.from(parsedDocument.querySelectorAll('link[rel="stylesheet"]'))
      .filter((link) => !isSharedStylesheet(link));
    const nextHrefs = nextSheets.map((link) => new URL(link.getAttribute("href"), targetUrl).href);
    desiredStylesheetHrefs = new Set(nextHrefs);
    const oldSheets = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .filter((link) => !isSharedStylesheet(link));
    const additions = [];

    nextSheets.forEach((source) => {
      const href = new URL(source.getAttribute("href"), targetUrl).href;
      if (oldSheets.some((existing) => new URL(existing.href, window.location.href).href === href)) return;

      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      if (source.media) link.media = source.media;
      const ready = new Promise((resolve) => {
        const finish = () => {
          window.clearTimeout(timeout);
          resolve();
        };
        link.addEventListener("load", finish, { once: true });
        link.addEventListener("error", finish, { once: true });
        const timeout = window.setTimeout(finish, 2000);
      });
      document.head.append(link);
      additions.push({ href, link, ready });
    });

    await Promise.all(additions.map((addition) => addition.ready));
    if (version !== navigationVersion) {
      additions.forEach(({ href, link }) => {
        if (!desiredStylesheetHrefs.has(href)) link.remove();
      });
      return;
    }

    oldSheets.forEach((link) => {
      if (!nextHrefs.includes(new URL(link.href, window.location.href).href)) link.remove();
    });
  }

  async function runPageScripts(parsedDocument, targetUrl, version) {
    const sources = Array.from(parsedDocument.querySelectorAll("script[src]"));
    for (const source of sources) {
      if (version !== navigationVersion) return;
      const scriptUrl = new URL(source.getAttribute("src"), targetUrl);
      if (ownScriptUrl && scriptUrl.pathname === ownScriptUrl.pathname) continue;

      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = scriptUrl.href;
        script.async = false;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Could not load ${scriptUrl.pathname}`));
        document.body.append(script);
      });
    }
  }

  function saveCurrentScroll() {
    const current = history.state && typeof history.state === "object" ? history.state : {};
    history.replaceState({ ...current, iriscope: true, scrollY: window.scrollY }, "", window.location.href);
  }

  async function navigate(destination, options = {}) {
    const targetUrl = new URL(destination, window.location.href);
    if (targetUrl.origin !== window.location.origin) return false;

    const historyMode = options.historyMode || "push";
    const currentUrl = new URL(window.location.href);

    if (isSimulatorUrl(targetUrl) && isSimulatorUrl(currentUrl) && app.simulator) {
      const requested = targetUrl.searchParams.get("condition") || "myopia";
      const validCondition = window.IRISCOPE_CONDITIONS?.[requested] ? requested : "myopia";
      targetUrl.searchParams.set("condition", validCondition);
      targetUrl.searchParams.delete("subtype");
      if (historyMode === "push" && targetUrl.href !== currentUrl.href) {
        saveCurrentScroll();
        history.pushState({ iriscope: true, scrollY: 0 }, "", targetUrl.href);
      } else if (historyMode === "replace" && targetUrl.href !== currentUrl.href) {
        history.replaceState({ iriscope: true, scrollY: window.scrollY }, "", targetUrl.href);
      }
      app.simulator.setCondition(validCondition, { updateHistory: false });
      if (options.restoreScroll !== undefined) window.scrollTo(0, options.restoreScroll);
      return true;
    }

    if (targetUrl.href === currentUrl.href && historyMode === "push") return true;

    const version = ++navigationVersion;
    let parsedDocument;
    try {
      const response = await fetch(targetUrl.href, { headers: { Accept: "text/html" } });
      if (!response.ok) throw new Error(`Route returned ${response.status}`);
      parsedDocument = new DOMParser().parseFromString(await response.text(), "text/html");
      if (!parsedDocument.body || !parsedDocument.querySelector("body")) throw new Error("Route has no page body");
      await updatePageStyles(parsedDocument, targetUrl, version);
    } catch {
      if (version !== navigationVersion) return false;
      if (historyMode !== "none") window.location.assign(targetUrl.href);
      else window.location.reload();
      return false;
    }
    if (version !== navigationVersion) return false;

    if (historyMode === "push") {
      saveCurrentScroll();
      history.pushState({ iriscope: true, scrollY: 0 }, "", targetUrl.href);
    } else if (historyMode === "replace") {
      history.replaceState({ iriscope: true, scrollY: 0 }, "", targetUrl.href);
    }

    if (app.simulator) app.simulator.dispose();
    document.title = parsedDocument.title || "Iriscope";
    document.documentElement.lang = parsedDocument.documentElement.lang || "en";
    const nextBody = parsedDocument.body.cloneNode(true);
    nextBody.querySelectorAll("script").forEach((script) => script.remove());
    document.body.replaceWith(nextBody);

    // Scripts from DOMParser are inert; load the new page's scripts explicitly.
    try {
      await runPageScripts(parsedDocument, targetUrl, version);
    } catch {
      window.location.assign(targetUrl.href);
      return false;
    }

    if (options.restoreScroll !== undefined) {
      window.scrollTo(0, options.restoreScroll);
    } else {
      window.scrollTo(0, 0);
      if (options.focus !== false) {
        const heading = document.querySelector("h1");
        if (heading) {
          if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      }
    }
    return true;
  }

  app.navigate = (destination) => navigate(destination, { historyMode: "push" });
  window.IRISCOPE_APP = app;

  if (!history.state || typeof history.state !== "object" || !history.state.iriscope) {
    history.replaceState({ iriscope: true, scrollY: window.scrollY }, "", window.location.href);
  }
  history.scrollRestoration = "manual";

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const targetUrl = new URL(link.href, window.location.href);
    if (targetUrl.origin !== window.location.origin) return;
    if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search) return;

    event.preventDefault();
    navigate(targetUrl, { historyMode: "push" });
  });

  window.addEventListener("popstate", (event) => {
    navigate(window.location.href, {
      historyMode: "none",
      restoreScroll: event.state?.scrollY ?? 0,
      focus: false
    });
  });
})();
