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
  let mountedUrl = new URL(window.location.href);
  let activeStylesheetHrefs = new Set(
    [...document.querySelectorAll('link[rel="stylesheet"]')].filter(link => !isSharedStylesheet(link)).map(link => link.href)
  );
  let desiredStylesheetHrefs = activeStylesheetHrefs;
  const ownScriptUrl = document.currentScript ? new URL(document.currentScript.src) : null;
  const projectRoot = ownScriptUrl && new URL("../", ownScriptUrl);
  const sharedScripts = ["shared/app-router.js", "shared/condition-data.js"];
  const productionBase = "https://kneeyeti.github.io/iriScope/";
  const canonicalSelector = 'link[rel~="canonical" i]';
  const structuredDataType = "application/ld+json";
  const structuredDataSelector = `script[type="${structuredDataType}" i]`;
  const socialSelector = 'meta[property^="og:" i], meta[name^="twitter:" i], meta[name^="og:" i], meta[property^="twitter:" i]';
  const socialImage = productionBase + "assets/branding/iriscope-social-preview.png";
  const socialImageAlt = "Iriscope branding with pearlescent pink bubbles and the tagline See the world through other eyes.";
  const homepage = {
    main: "main.page-shell .lens-container",
    style: "homepage/home.css",
    scripts: ["homepage/home.js"],
    canonical: productionBase + "homepage/"
  };
  const simulator = {
    main: "main.simulator-steps #preview",
    style: "Simulate/style.css",
    canonical: productionBase + "Simulate/simulate.html?condition=myopia",
    scripts: [
      "shared/upload-validation.js",
      ...["cvd-matrices", "colour-vision", "cvd-preview", "optics", "refraction", "astigmatism", "cataract-preview"]
        .map((name) => `Simulate/engines/${name}.js`),
      "Simulate/script.js"
    ]
  };
  const guide = { main: "main#conditionContent", style: "conditions/condition.css", scripts: [] };
  const routes = new Map([
    ["homepage/", homepage], ["homepage/index.html", homepage],
    ["Simulate/simulate.html", simulator],
    ...["myopia", "hypermetropia", "cataract", "astigmatism", "colour-blindness"]
      .map((key) => [`conditions/${key}.html`, {
        ...guide, condition: key, canonical: productionBase + `conditions/${key}.html`
      }])
  ]);

  function projectPath(url) {
    if (!projectRoot || !/^https?:$/.test(url.protocol) || url.origin !== projectRoot.origin ||
        url.username || url.password || !url.pathname.startsWith(projectRoot.pathname)) return null;
    return url.pathname.slice(projectRoot.pathname.length);
  }

  function validatePage(page, targetUrl, route) {
    if (!page.body.querySelector(route.main) ||
        (route.condition && page.body.dataset.condition !== route.condition)) throw new Error("Unexpected route template");
    const canonicals = page.head.querySelectorAll(canonicalSelector);
    if (canonicals.length !== 1 || canonicals[0].getAttribute("href") !== route.canonical) {
      throw new Error("Unexpected route canonical");
    }

    const allowedScripts = new Set([...sharedScripts, ...route.scripts]);
    for (const node of page.querySelectorAll("script[src]")) {
      if (!allowedScripts.has(projectPath(new URL(node.getAttribute("src"), targetUrl)))) {
        throw new Error("Unexpected route script");
      }
    }
    for (const node of page.querySelectorAll('link[rel="stylesheet"]')) {
      const url = new URL(node.getAttribute("href"), targetUrl);
      if (url.origin === "https://fonts.googleapis.com" && url.pathname === "/css2") continue;
      if (!["shared/design-tokens.css", route.style].includes(projectPath(url))) throw new Error("Unexpected route stylesheet");
    }
    return {
      structuredData: readPageStructuredData(page, route),
      socialMetadata: readPageSocialMetadata(page, route)
    };
  }

  function readPageSocialMetadata(page, route) {
    const title = page.title;
    const description = page.head.querySelector('meta[name="description"]')?.content;
    const openGraph = {
      title, description, type: "website", url: route.canonical, site_name: "Iriscope", locale: "en_GB",
      image: socialImage, "image:type": "image/png", "image:width": "1200", "image:height": "630",
      "image:alt": socialImageAlt
    };
    const twitter = {
      card: "summary_large_image", title, description, image: socialImage, "image:alt": socialImageAlt
    };
    const expected = [
      ...Object.entries(openGraph).map(([key, value]) => ["property", "og:" + key, value]),
      ...Object.entries(twitter).map(([key, value]) => ["name", "twitter:" + key, value])
    ];
    const source = [...page.querySelectorAll(socialSelector)];
    if (!title || !description || source.length !== expected.length ||
        expected.some(([attribute, key, value]) => !source.some(node =>
          node.parentElement === page.head && node.getAttribute(attribute) === key && node.content === value &&
          !node.hasAttribute(attribute === "property" ? "name" : "property")))) {
      throw new Error("Unexpected route social metadata");
    }
    return expected;
  }

  function readPageStructuredData(page, route) {
    const scripts = page.querySelectorAll(structuredDataSelector);
    if (scripts.length !== 1 || scripts[0].parentElement !== page.head || scripts[0].hasAttribute("src")) {
      throw new Error("Unexpected route structured data script");
    }
    const data = JSON.parse(scripts[0].textContent);
    const graph = data?.["@graph"];
    const url = route.canonical;
    const siteId = homepage.canonical + "#website";
    const pageId = url + "#webpage";
    const extraId = route === homepage ? siteId : url + (route === simulator ? "#application" : "#condition");
    const extraType = route === homepage ? "WebSite" : route === simulator ? "WebApplication" : "MedicalCondition";
    if (data?.["@context"] !== "https://schema.org" || !Array.isArray(graph) || graph.length !== 2) {
      throw new Error("Unexpected route structured data graph");
    }
    const webPage = graph.find(node => node?.["@type"] === "WebPage" && node["@id"] === pageId);
    const extra = graph.find(node => node?.["@type"] === extraType && node["@id"] === extraId);
    if (webPage?.url !== url || webPage.isPartOf?.["@id"] !== siteId || !extra ||
        (route.condition && webPage.about?.["@id"] !== extraId) ||
        (route === simulator && webPage.mainEntity?.["@id"] !== extraId) ||
        (!route.condition && extra.url !== url)) {
      throw new Error("Unexpected route structured data identity");
    }
    return data;
  }

  function isSharedStylesheet(link) {
    const url = new URL(link.href, window.location.href);
    return url.hostname === "fonts.googleapis.com" || /\/shared\/design-tokens\.css$/i.test(url.pathname);
  }

  function updatePageDescription(page) {
    const selector = 'meta[name="description"]';
    const source = page.head.querySelector(selector);
    let description = document.head.querySelector(selector);
    if (!source) {
      description?.remove();
      return;
    }
    if (!description) {
      description = document.createElement("meta");
      description.name = "description";
      document.head.append(description);
    }
    description.content = source.content;
  }

  function updatePageCanonical(href) {
    const [existing, ...duplicates] = document.head.querySelectorAll(canonicalSelector);
    const link = existing || document.createElement("link");
    link.rel = "canonical";
    link.href = href;
    if (!existing) document.head.append(link);
    duplicates.forEach((duplicate) => duplicate.remove());
  }

  function updatePageStructuredData(data) {
    const script = document.createElement("script");
    script.type = structuredDataType;
    // Keep HTML delimiters escaped even if this data block is later serialized.
    script.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
    document.head.querySelectorAll(structuredDataSelector).forEach(node => node.remove());
    document.head.append(script);
  }

  function updatePageSocialMetadata(tags) {
    document.head.querySelectorAll(socialSelector).forEach(node => node.remove());
    const fragment = document.createDocumentFragment();
    for (const [attribute, key, value] of tags) {
      const meta = document.createElement("meta");
      meta.setAttribute(attribute, key);
      meta.content = value;
      fragment.append(meta);
    }
    document.head.append(fragment);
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
          link.removeEventListener("load", finish);
          link.removeEventListener("error", finish);
          resolve();
        };
        link.addEventListener("load", finish);
        link.addEventListener("error", finish);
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
    activeStylesheetHrefs = new Set(nextHrefs);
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
    history.replaceState({
      ...current,
      iriscope: true,
      scrollY: window.scrollY,
      focusId: document.activeElement?.id || null
    }, "", window.location.href);
  }

  function focusRouteContent(focusId) {
    const target = focusId && document.getElementById(focusId);
    if (target?.getClientRects().length && getComputedStyle(target).visibility === "visible") {
      target.focus({ preventScroll: true });
      return;
    }
    const heading = document.querySelector("h1");
    if (!heading) return;
    if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function supersedeNavigation() {
    desiredStylesheetHrefs = activeStylesheetHrefs;
    return ++navigationVersion;
  }

  async function navigate(destination, options = {}) {
    let targetUrl;
    try {
      targetUrl = new URL(destination, window.location.href);
    } catch {
      return false;
    }
    const route = routes.get(projectPath(targetUrl));
    if (!route) return false;

    const historyMode = options.historyMode || "push";
    const currentUrl = new URL(window.location.href);
    // Even a same-simulator change supersedes an older asynchronous route.
    const version = supersedeNavigation();

    // Native fragment jumps (including skip links) must not replace the mounted page.
    if (historyMode === "none" && mountedUrl.pathname === targetUrl.pathname &&
        mountedUrl.search === targetUrl.search) {
      mountedUrl = targetUrl;
      return true;
    }

    if (route === simulator && routes.get(projectPath(currentUrl)) === simulator && app.simulator) {
      const requested = targetUrl.searchParams.get("condition") || "myopia";
      const validCondition = window.getIriscopeCondition(requested).key;
      targetUrl.searchParams.set("condition", validCondition);
      targetUrl.searchParams.delete("subtype");
      if (historyMode === "push" && targetUrl.href !== currentUrl.href) {
        saveCurrentScroll();
        history.pushState({ iriscope: true, scrollY: 0 }, "", targetUrl.href);
      } else if (historyMode === "replace" && targetUrl.href !== currentUrl.href) {
        history.replaceState({ iriscope: true, scrollY: window.scrollY }, "", targetUrl.href);
      }
      app.simulator.setCondition(validCondition, { updateHistory: false });
      mountedUrl = targetUrl;
      if (options.restoreScroll !== undefined) window.scrollTo(0, options.restoreScroll);
      return true;
    }

    if (targetUrl.href === currentUrl.href && historyMode === "push") return true;

    let parsedDocument, metadata;
    try {
      const response = await fetch(targetUrl.href, { headers: { Accept: "text/html" }, redirect: "error" });
      if (!response.ok) throw new Error(`Route returned ${response.status}`);
      const responseUrl = new URL(response.url);
      if (response.redirected || projectPath(responseUrl) !== projectPath(targetUrl) ||
          responseUrl.search !== targetUrl.search ||
          !/^text\/html(?:\s*;|\s*$)/i.test(response.headers.get("content-type") || "")) {
        throw new Error("Unexpected route response");
      }
      parsedDocument = new DOMParser().parseFromString(await response.text(), "text/html");
      metadata = validatePage(parsedDocument, targetUrl, route);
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
    if (app.homepage) app.homepage.dispose();
    document.title = parsedDocument.title || "Iriscope";
    updatePageDescription(parsedDocument);
    updatePageCanonical(route.canonical);
    updatePageStructuredData(metadata.structuredData);
    updatePageSocialMetadata(metadata.socialMetadata);
    document.documentElement.lang = parsedDocument.documentElement.lang || "en";
    const nextBody = parsedDocument.body.cloneNode(true);
    // DOMParser exposes no-script fallback markup, but a soft mount runs with scripts enabled.
    nextBody.querySelectorAll("script, noscript").forEach((node) => node.remove());
    document.body.replaceWith(nextBody);
    mountedUrl = targetUrl;

    // Scripts from DOMParser are inert; load the new page's scripts explicitly.
    try {
      await runPageScripts(parsedDocument, targetUrl, version);
    } catch {
      if (version === navigationVersion) window.location.assign(targetUrl.href);
      return false;
    }
    if (version !== navigationVersion) return false;

    if (options.restoreScroll !== undefined) {
      window.scrollTo(0, options.restoreScroll);
    } else {
      window.scrollTo(0, 0);
    }
    focusRouteContent(options.restoreFocusId);
    return true;
  }

  app.navigate = (destination) => navigate(destination, { historyMode: "push" });
  app.cancelPendingNavigation = () => {
    mountedUrl = new URL(window.location.href);
    supersedeNavigation();
  };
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
    if (!routes.has(projectPath(targetUrl))) return;
    if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search) return;

    event.preventDefault();
    navigate(targetUrl, { historyMode: "push" });
  });

  window.addEventListener("popstate", (event) => {
    navigate(window.location.href, {
      historyMode: "none",
      restoreScroll: event.state?.scrollY ?? 0,
      restoreFocusId: event.state?.focusId
    });
  });
})();
