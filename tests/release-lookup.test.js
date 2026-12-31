/* Which release the download buttons offer.

   Runs the real scripts/alphaosk.js in a bare context with a page of five
   buttons shaped like the ones in index.html and a stubbed fetch, so every
   case is the script's own code path and none of it touches the network.

   No dependencies:  node --test                                             */

"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const SOURCE = fs.readFileSync(path.join(__dirname, "..", "scripts", "alphaosk.js"), "utf8");
// The updater in the app repo runs this same file; see its "about".
const SHARED = JSON.parse(fs.readFileSync(path.join(__dirname, "release-selection-cases.json"), "utf8"));
const API = "https://api.github.com/repos/owenpkent/alpha-osk-releases/releases";
const LATEST = API + "/latest";
const LIST = API + "?per_page=10";
const RELEASES_PAGE = "https://github.com/owenpkent/alpha-osk-releases/releases";

/* ---------- A release as the API describes one ---------- */

function installerUrl(number, name) {
  return "https://github.com/owenpkent/alpha-osk-releases/releases/download/v" + number + "/" + name;
}

function release(number, overrides) {
  const name = "Alpha-OSK-Setup-" + number + ".exe";
  return Object.assign(
    {
      tag_name: "v" + number,
      draft: false,
      prerelease: false,
      assets: [
        // Listed first on purpose: a second .exe must not be taken for the
        // installer just because of where it sits.
        { name: "aaa-helper.exe", state: "uploaded", size: 1048576, browser_download_url: installerUrl(number, "aaa-helper.exe") },
        { name: name + ".sbom.json", state: "uploaded", size: 2048, browser_download_url: installerUrl(number, name + ".sbom.json") },
        { name: name, state: "uploaded", size: 95420416, browser_download_url: installerUrl(number, name) }
      ]
    },
    overrides || {}
  );
}

/* ---------- The page ---------- */

function label(text) {
  return { textContent: text, dataset: {} };
}

function button(download, sub, extra) {
  const el = {
    dataset: Object.assign({ download: download }, extra || {}),
    href: download === "auto" ? "#download" : RELEASES_PAGE,
    attributes: {},
    sub: sub || null,
    downloadLabel: download === "AppImage" ? { textContent: "Download AppImage" } : null,
    querySelector: function (selector) {
      if (selector === "[data-version-label]") return el.sub;
      if (selector === "[data-download-label]") return el.downloadLabel;
      return null;
    },
    setAttribute: function (name, value) {
      el.attributes[name] = value;
    },
    addEventListener: function () {}
  };
  return el;
}

function page() {
  const header = button("auto");
  const hero = button("auto", label("Windows and Linux"));
  const windows = button("exe", label("Latest release"));
  const linux = button("AppImage", label("Latest release"), {
    downloadFallback: "https://github.com/owenpkent/alpha-osk/blob/main/docs/build/LINUX.md",
    downloadFallbackLabel: "Build it from source",
    downloadFallbackSub: "Not yet in a release"
  });
  const buttons = [header, hero, windows, linux];
  return {
    header: header,
    hero: hero,
    windows: windows,
    linux: linux,
    buttons: buttons,
    labels: [hero.sub, windows.sub, linux.sub]
  };
}

/* ---------- Running the script ---------- */

// answers maps a URL to: a value (200 with that JSON), a number (that HTTP
// status), "offline" (the request rejects) or "stall" (it never answers
// until it is aborted, and not even then in a browser that cannot abort).
// options.abortController false is such a browser.
async function load(answers, options) {
  const canAbort = !options || options.abortController !== false;
  const dom = page();
  const timers = [];
  const requested = [];

  const sandbox = {
    document: {
      currentScript: { src: "https://alphaosk.com/scripts/alphaosk.js?v=1" },
      documentElement: { getAttribute: function () { return "dark"; }, setAttribute: function () {} },
      getElementById: function () { return null; },
      querySelector: function () { return null; },
      querySelectorAll: function (selector) {
        if (selector === "[data-version-label]") return dom.labels;
        if (selector === "[data-download]") return dom.buttons;
        return [];
      }
    },
    navigator: { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    location: { hash: "" },
    URL: URL,
    AbortController: canAbort ? AbortController : undefined,
    setTimeout: function (fn, ms) {
      timers.push({ fn: fn, ms: ms, cleared: false });
      return timers.length;
    },
    clearTimeout: function (id) {
      if (id && timers[id - 1]) timers[id - 1].cleared = true;
    },
    fetch: function (url, options) {
      requested.push(url);
      const answer = answers[url];
      if (answer === "offline") return Promise.reject(new TypeError("Failed to fetch"));
      if (answer === "stall") {
        return new Promise(function (resolve, reject) {
          if (!options.signal) return;
          options.signal.addEventListener("abort", function () {
            reject(new Error("aborted"));
          });
        });
      }
      if (typeof answer === "number") {
        return Promise.resolve({ ok: false, status: answer, json: function () { return Promise.resolve({}); } });
      }
      return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(answer); } });
    }
  };
  sandbox.window = sandbox;

  vm.runInNewContext(SOURCE, sandbox, { filename: "alphaosk.js" });

  async function settle() {
    for (let i = 0; i < 10; i++) await new Promise(function (resolve) { setImmediate(resolve); });
  }
  await settle();

  return {
    dom: dom,
    requested: requested,
    settle: settle,
    // What the clock would do: run every timer still pending.
    runTimers: function () {
      timers.forEach(function (timer) {
        if (!timer.cleared) {
          timer.cleared = true;
          timer.fn();
        }
      });
    },
    pendingTimers: function () {
      return timers.filter(function (timer) { return !timer.cleared; }).length;
    }
  };
}

function offers(dom, number) {
  const name = "Alpha-OSK-Setup-" + number + ".exe";
  assert.equal(dom.windows.href, installerUrl(number, name));
  assert.equal(dom.windows.sub.textContent, "v" + number + " · 91.0 MB");
  assert.equal(dom.hero.href, installerUrl(number, name));
  assert.equal(dom.hero.sub.textContent, "v" + number + " · Windows · 91.0 MB");
  assert.equal(dom.header.href, installerUrl(number, name));
  assert.equal(dom.header.attributes["aria-label"], "Download Alpha-OSK v" + number + " for Windows, 91.0 MB");
  // No release here carries an AppImage, so the Linux card says so.
  assert.equal(dom.linux.href, "https://github.com/owenpkent/alpha-osk/blob/main/docs/build/LINUX.md");
  assert.equal(dom.linux.sub.textContent, "Not yet in a release");
}

function untouched(dom) {
  assert.equal(dom.windows.href, RELEASES_PAGE);
  assert.equal(dom.windows.sub.textContent, "Latest release");
  assert.equal(dom.hero.href, "#download");
  assert.equal(dom.hero.sub.textContent, "Windows and Linux");
  assert.equal(dom.header.href, "#download");
  assert.deepEqual(dom.header.attributes, {});
  assert.equal(dom.linux.href, RELEASES_PAGE);
  assert.equal(dom.linux.sub.textContent, "Latest release");
}

/* ---------- The cases ---------- */

test("a release that is not marked latest is offered when it is the newest", async function () {
  const run = await load({
    [LATEST]: release("2.0.1"),
    [LIST]: [release("2.1.0"), release("2.0.2"), release("2.0.1"), release("2.0.0")]
  });
  assert.deepEqual(run.requested, [LATEST, LIST]);
  offers(run.dom, "2.1.0");
  assert.equal(run.pendingTimers(), 0);
});

test("versions compare as numbers, wherever they sit in the list", async function () {
  const run = await load({
    [LATEST]: release("2.0.1"),
    [LIST]: [release("2.0.9"), release("2.0.10"), release("2.0.2")]
  });
  offers(run.dom, "2.0.10");
});

test("latest still wins when it is the newest", async function () {
  const run = await load({
    [LATEST]: release("2.0.1"),
    [LIST]: [release("2.0.1"), release("2.0.0"), release("1.10.0")]
  });
  offers(run.dom, "2.0.1");
});

for (const failure of [403, 500, "offline", { message: "API rate limit exceeded" }]) {
  test("a list request that fails (" + JSON.stringify(failure) + ") falls back to latest", async function () {
    const run = await load({ [LATEST]: release("2.0.1"), [LIST]: failure });
    offers(run.dom, "2.0.1");
  });
}

test("a list request that never answers is given up on, and latest is offered", async function () {
  const run = await load({ [LATEST]: release("2.0.1"), [LIST]: "stall" });
  // Still waiting: nothing is shown early and then changed under the visitor.
  untouched(run.dom);
  assert.equal(run.pendingTimers(), 1);
  run.runTimers();
  await run.settle();
  offers(run.dom, "2.0.1");
});

test("a failed latest request does not cost the list's answer", async function () {
  const run = await load({ [LATEST]: 403, [LIST]: [release("2.0.2"), release("2.0.1")] });
  offers(run.dom, "2.0.2");
});

for (const failure of [403, "offline", "stall"]) {
  test("both requests failing (" + failure + ") leaves the page as it was served", async function () {
    const run = await load({ [LATEST]: failure, [LIST]: failure });
    run.runTimers();
    await run.settle();
    untouched(run.dom);
  });
}

test("drafts, pre-releases and tags that are not MAJOR.MINOR.PATCH are skipped", async function () {
  const run = await load({
    [LATEST]: release("2.0.1"),
    [LIST]: [
      release("9.0.0", { draft: true }),
      release("8.0.0", { prerelease: true }),
      release("7.0.0", { tag_name: "v7.0.0-rc1" }),
      release("7.0.0", { tag_name: "v7.0" }),
      release("7.0.0", { tag_name: "release-7.0.0" }),
      release("7.0.0", { tag_name: null }),
      null,
      "v6.0.0",
      release("2.0.2")
    ]
  });
  offers(run.dom, "2.0.2");
});

test("a release without the installer under its exact name is skipped", async function () {
  const run = await load({
    [LATEST]: release("2.0.1"),
    [LIST]: [
      // No assets yet: the release was created and the upload has not finished.
      release("6.0.0", { assets: [] }),
      release("5.0.0", { assets: null }),
      // The right kind of file under the wrong name.
      release("4.0.0", {
        assets: [{ name: "Alpha-OSK-Setup-4.0.exe", size: 1, browser_download_url: installerUrl("4.0.0", "Alpha-OSK-Setup-4.0.exe") }]
      }),
      release("3.5.0", {
        assets: [{ name: "alpha-osk-setup-3.5.0.exe", size: 1, browser_download_url: installerUrl("3.5.0", "alpha-osk-setup-3.5.0.exe") }]
      }),
      // Another version's installer attached to this tag.
      release("3.0.0", {
        assets: [{ name: "Alpha-OSK-Setup-2.0.0.exe", size: 1, browser_download_url: installerUrl("3.0.0", "Alpha-OSK-Setup-2.0.0.exe") }]
      })
    ]
  });
  offers(run.dom, "2.0.1");
});

test("an installer served from anywhere but GitHub is not put behind a button", async function () {
  const elsewhere = ["https://example.com/Alpha-OSK-Setup-3.0.0.exe", "http://github.com/x/Alpha-OSK-Setup-3.0.0.exe",
    "javascript:alert(1)", "https://github.com.example.com/Alpha-OSK-Setup-3.0.0.exe", 42];
  const run = await load({
    [LATEST]: release("2.0.1"),
    [LIST]: elsewhere.map(function (url) {
      return release("3.0.0", { assets: [{ name: "Alpha-OSK-Setup-3.0.0.exe", size: 1, browser_download_url: url }] });
    })
  });
  offers(run.dom, "2.0.1");
});

test("nothing offerable in either answer leaves the page as it was served", async function () {
  const run = await load({
    [LATEST]: release("2.0.1", { assets: [] }),
    [LIST]: [release("2.0.2", { prerelease: true })]
  });
  untouched(run.dom);
});

/* ---------- An upload that did not finish ---------- */

function withInstaller(number, fields) {
  const name = "Alpha-OSK-Setup-" + number + ".exe";
  return release(number, {
    assets: [Object.assign(
      { name: name, state: "uploaded", size: 95420416, browser_download_url: installerUrl(number, name) },
      fields
    )]
  });
}

// A failed upload leaves the file's name on the release with no bytes behind
// it. Before this was checked the buttons moved to that empty file and away
// from a release that could be downloaded.
for (const unfinished of [{ state: "starter", size: 0 }, { state: "open" }, { size: 0 }, { size: -1 }, { size: "95420416" }]) {
  test("an installer whose upload did not finish (" + JSON.stringify(unfinished) + ") does not replace a working download", async function () {
    const run = await load({
      [LATEST]: release("2.0.1"),
      [LIST]: [withInstaller("2.0.3", unfinished), release("2.0.2"), release("2.0.1")]
    });
    offers(run.dom, "2.0.2");
  });
}

test("the same release is offered once its upload has finished", async function () {
  const run = await load({
    [LATEST]: release("2.0.1"),
    [LIST]: [withInstaller("2.0.3", {}), release("2.0.2"), release("2.0.1")]
  });
  offers(run.dom, "2.0.3");
});

test("an asset that does not say how its upload went is not refused for it", async function () {
  const name = "Alpha-OSK-Setup-2.0.3.exe";
  const run = await load({
    [LATEST]: release("2.0.1"),
    [LIST]: [release("2.0.3", { assets: [{ name: name, browser_download_url: installerUrl("2.0.3", name) }] })]
  });
  assert.equal(run.dom.windows.href, installerUrl("2.0.3", name));
  // No size to state, so the card keeps the words it was served with.
  assert.equal(run.dom.windows.sub.textContent, "v2.0.3 · Latest release");
});

function withAppImage(number, fields) {
  const name = "Alpha-OSK-" + number + "-x86_64.AppImage";
  const record = release(number);
  record.assets.push(Object.assign(
    { name: name, state: "uploaded", size: 120000000, browser_download_url: installerUrl(number, name) },
    fields
  ));
  return record;
}

test("an AppImage on the offered release is what the Linux card downloads", async function () {
  const run = await load({ [LATEST]: withAppImage("2.0.1", {}), [LIST]: 403 });
  assert.equal(run.dom.linux.href, installerUrl("2.0.1", "Alpha-OSK-2.0.1-x86_64.AppImage"));
  assert.equal(run.dom.linux.sub.textContent, "v2.0.1 · 114.4 MB");
});

test("an AppImage whose upload did not finish is not offered", async function () {
  const run = await load({ [LATEST]: withAppImage("2.0.1", { state: "starter", size: 0 }), [LIST]: 403 });
  offers(run.dom, "2.0.1");
});

/* ---------- What a tag may look like ---------- */

// Releases are published as vX.Y.Z. These two spellings are not, and are
// accepted anyway because the installed app accepts them: pinned so that a
// tidy-up of the pattern cannot quietly change which versions visitors see.
for (const tag of ["2.0.2", "V2.0.2"]) {
  test("a release tagged " + tag + " is offered, and shown as v2.0.2", async function () {
    const run = await load({ [LATEST]: release("2.0.1"), [LIST]: [release("2.0.2", { tag_name: tag })] });
    offers(run.dom, "2.0.2");
  });
}

/* ---------- A browser that cannot cancel a request ---------- */

test("without AbortController a list that never answers still gives way to latest", async function () {
  const run = await load({ [LATEST]: release("2.0.1"), [LIST]: "stall" }, { abortController: false });
  untouched(run.dom);
  assert.equal(run.pendingTimers(), 1);
  run.runTimers();
  await run.settle();
  offers(run.dom, "2.0.1");
});

test("without AbortController, neither request answering leaves the page as it was served", async function () {
  const run = await load({ [LATEST]: "stall", [LIST]: "stall" }, { abortController: false });
  run.runTimers();
  await run.settle();
  untouched(run.dom);
});

/* ---------- The cases shared with the updater ---------- */

for (const shared of SHARED.cases) {
  test("shared with the updater: " + shared.name, async function () {
    const run = await load({
      [LATEST]: shared.latest === null ? 403 : shared.latest,
      [LIST]: shared.list === null ? 403 : shared.list
    });
    if (shared.offered === null) {
      untouched(run.dom);
      return;
    }
    // By file name, not whole URL: the path carries the tag as it was spelled.
    const name = "/Alpha-OSK-Setup-" + shared.offered + ".exe";
    assert.equal(run.dom.windows.href.slice(-name.length), name);
    assert.equal(run.dom.windows.sub.textContent, "v" + shared.offered + " · 91.0 MB");
    assert.equal(run.dom.hero.href, run.dom.windows.href);
    assert.equal(run.dom.header.href, run.dom.windows.href);
  });
}
