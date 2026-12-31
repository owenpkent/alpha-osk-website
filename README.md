# alphaosk.com

The marketing site for [Alpha-OSK](https://github.com/owenpkent/alpha-osk), an on-screen
keyboard for Windows and Linux with on-device word prediction.

No build step, no dependencies. Open `index.html` in a browser and what you see is what
deploys. Nearly all of it is that one page; `/study` is the exception, and is separate
because it is linked from outside the site and has to keep its own URL.

## Layout

```
index.html            The product site. Everything about the app is on this one page.
study.html            The research study, served at /study. Carries the only form
                      on the site; see Forms below.
study-thanks.html     Where that form lands after a submission, at /study-thanks.
404.html              Not-found page, styled from the same stylesheet.
styles/alphaosk.css   All styling. Palette tokens at the top.
scripts/alphaosk.js   Theme toggle, mobile menu, release lookup (version
                      labels and direct download links), the hero's
                      usage-figure lookup, and the on-demand loader for the
                      two files below.
scripts/demo.js       The live prediction demo's engine and keyboard.
scripts/demo-data.js  GENERATED. The demo's dictionary. Do not edit by hand.
images/               Logo, favicons, OG card, and the app screenshots.
netlify.toml          Publish config, security headers, cache rules, redirects.
site.webmanifest      Icons and colours for browsers that ask for them.
robots.txt            Allows everything, points at the sitemap.
sitemap.xml           The two indexable URLs. Update `lastmod` when the copy
                      changes materially. study-thanks.html is deliberately absent.
tools/                Generators for the demo data and the images. Publicly served.
.gitattributes        Line-ending normalisation. See Conventions.
.git-blame-ignore-revs  Formatting-only commits for blame to skip.
```

## Breakpoints

The stylesheet is one file and mobile-first only in the sense that nothing in it
assumes a wide screen. Five widths change the layout, and they are all in
`styles/alphaosk.css` beside the component they affect rather than collected at
the bottom:

| Width     | What changes |
| --------- | ------------ |
| `860px`   | The header links fold into a menu panel behind the button in the header. Matched by `narrow` in `initNav`; change one and change the other. The footer's about block also takes a row of its own here, and its three link columns divide the row below it. |
| `600px`   | The header gives up its own Download button, which moves to the top of the menu panel, so that the brand and the two controls still fit at 320px. |
| `560px`   | Section padding tightens, the hero's two calls to action stack to a single width, and the demo panel breaks out of the page gutter to buy its keys back to about 26px. |
| `400px`   | The brand and its logo shrink a step. |
| `23.5em`  | The footer drops from three link columns to two. The only query here in `em`, and the reason is in the comment above it: it is asking whether the words still fit rather than how wide the device is. |

The footer is two nested grids, the same shape atdev.com uses: `.footer-grid`
decides whether the about block sits beside the links or above them, and
`.footer-links` inside it decides how many columns the links use. Keep them
separate. What was here before was one flat four-track row whose template mixed
`repeat(auto-fit, ...)` with a leading `minmax(0, 1.4fr)`, and those two fight:
auto-fit counts tracks by measuring the whole row, the `fr` track's minimum is
0, so the fitted tracks take what they want and the `fr` track lives on the
remainder. At 600px that remainder was 24 CSS px of about-paragraph, one word
per line, in a band of widths covering small tablets and any large phone held
sideways. Replacing auto-fit with `repeat(3, ...)` in a flat grid also works,
but it makes the two decisions share a template again and the next person has
to rediscover why the numbers are what they are.

`@media (hover: hover)` guards every `:hover` rule in the file. A touchscreen has
no hover, so the browser fakes one and leaves the last thing tapped looking
hovered until something else is tapped: buttons stayed lifted, cards stayed
raised, and keys in the demo panel stayed lit. If you add a `:hover` rule, put it
in one of those blocks and give touch the equivalent `:active`.

The narrowest viewport the site claims to support is 320px. `tools/` has no
harness for this; the check is a browser at that width with no horizontal
scrollbar on the page.

## Section rhythm

`main` alternates `.section` and `.section--alt` all the way down, and
`.section--alt` carries both a background and a top and bottom border, so two
of them in a row read as one long band with a seam through it. Inserting a
section therefore flips the parity of every section after it.

Add and remove sections **in pairs** where you can: two changes leave the tail
of the page untouched and only the sections between them have to flip. Merging
the prediction demo into `#how` and the screenshots into `#features` was a pair
for exactly this reason, so the footer's join never moved. If you change an odd
number, walk the rest of the page and flip each one, and check the join at the
footer, which expects to follow a plain `.section`.

That join is not a style preference. `.site-footer` and `.section--alt` both
paint `--bg-alt` and both draw a 1px border, so an alt section landing on the
footer merges the two into one tall band with a doubled seam through it.

**`#community` and `#faq` are both plain, and that is deliberate.** Removing
the closing CTA band left an odd number of sections, and with eight of them
after the hero there is no arrangement that both alternates strictly and ends
plain: one repeat has to go somewhere. It is parked here because `.faq` carries
its own border and `--surface` background, so the FAQ still reads as a distinct
card against the plain section behind it. Two plain sections in a row cost
nothing; two `--alt` ones would show a seam. If you add a section, prefer
restoring the alternation over preserving this pair.

## The hero aura

Two soft colour fields drift behind the hero, on `.hero::before` and
`.hero::after`. They are the only animation on the site that runs on its own,
so they carry three rules rather than one:

- **Only `transform` animates.** A drifting `background-position`, an animated
  `filter`, or anything that changes geometry would repaint a viewport-sized
  area sixty times a second. Measured over three seconds of animation with the
  DevTools performance metrics: zero layouts, and 0.1ms of style recalculation
  in total. That is the whole budget a decoration gets.
- **`prefers-reduced-motion` sets `animation: none`, not a fast-forward.** The
  blanket rule in the Motion block stops an animation by running it to its end
  in a millisecond, which would park the two fields on their `to` keyframe: an
  arrangement picked for the far end of a drift, not for standing still. The
  aura overrides that with `none`, so it sits where the CSS put it, and the
  gradients still paint. Someone who has asked for less motion gets the same
  decoration, still.
- **The alphas in `--aura-1` and `--aura-2` are set by measurement.** The
  fields sit under the hero's muted text, and the file already warned that the
  single static bloom they replaced lifted the effective background enough to
  drag `--ink-faint` under AA. Both were swept across 25 combinations of the
  two animation phases, in both themes, at 1280px and 390px, sampling the
  composited pixels behind each block of hero text rather than the token
  colour: the worst frame in that sweep was `.hero__lede` at 6.11:1 against a
  4.5 requirement.

  The home page no longer has a `.hero__lede`, and the two blocks that replaced
  it were measured the same way: `.usage__label` at worst 6.31:1, `.hero__source`
  at 6.42:1, and the link inside `.hero__source` at 4.86:1. That was five aura
  phases in both themes at 1280px and 390px, sampling the composited backdrop
  with the hero's glyphs made transparent, so it is a narrower sweep than the
  original 25 and worth redoing in full if the alphas move. `.hero__lede` still
  exists on `/study`, `/study-thanks` and `404.html`, so its figure still stands
  there.

  The `.eyebrow` added above the home headline for the web filters (see "Web
  filters" below) went through the full 25-phase sweep, same themes and widths:
  worst frame **4.72:1**, light theme at 390px, where it sits on the densest
  part of the blue field. That makes it the tightest text on the page and the
  number to watch. `/study`'s hero eyebrow, measured the same way, is at 4.63:1.

  Raise either alpha and all of that has to be re-measured, because axe will not
  do it for you: it returns "incomplete" rather than a verdict whenever the
  background it would sample is a gradient.

`initAura` in `scripts/alphaosk.js` pauses the pair once the hero scrolls out
of view, which is a battery question rather than a correctness one. Nothing
depends on it: with scripts off the animation simply runs.

## Local preview

There is no build. Any static server works; a plain `file://` open works too, apart from the
absolute `/styles/...` paths, so prefer a server:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

Netlify headers are not applied by a local server, so a Content-Security-Policy mistake will not
show up until it is deployed. Check the browser console on the deploy preview after changing
`netlify.toml` or adding any external resource.

Nothing in `netlify.toml` applies locally either, so the study page is at `/study.html` rather
than `/study`, and every root-relative link between pages assumes the deployed shape. The study
form does not work locally at all: form handling is Netlify's, so a local submission goes
nowhere. It has to be tested against a deploy, and a submission from a deploy preview still
lands in the same dashboard as a real one, so delete test entries either way.

## Where the content comes from

The copy is derived from the app's own `README.md` and `docs/PRIVACY.md`, and `/study` from
`docs/research/STUDY_PROTOCOL.md` and `STUDY_CONSENT.md`. When a claim on this site and a claim
in that repo disagree, **the repo is right and this site is stale**. The claims most likely to
go stale, in rough order:

- the platform table in the Download section (macOS is listed as not yet released)
- the hero's two usage figures. They are fetched from the published aggregate at runtime, but
  the numbers in the markup are the fallback shown with scripts off or the fetch blocked, and
  nothing refreshes those but a person. Source of truth is the last row of
  `telemetry-aggregate.csv` on the app repo's orphan `telemetry-data` branch
- the privacy prose. It said for a long time that the telemetry endpoint was not deployed;
  it now is, and the app repo's own `README.md` and `CLAUDE.md` still say otherwise, so
  check `src/telemetry.py` rather than the prose around it
- the "2,250+ tests" figure in the stat strip
- the screenshots in `#features`, whenever the UI they show changes

The study page needs checking against different files from the rest of the site, and its claims
are the ones an outside reader is most likely to hold the project to:

| Claim on `/study` | Where it comes from |
| --- | --- |
| Prediction "avoids about half of all keystrokes" offline | `docs/research/STUDY_PROTOCOL.md`, the 49.1 / 50.4% held-out splits. If those move, the word "half" moves with them. |
| The ten numbers the stats option sends | The table in `docs/PRIVACY.md`. Ten rows, listed in the same order. Add an eleventh there and this page is wrong, and wrong about a privacy promise. |
| "Settings → Data & Privacy → Privacy" | `docs/PRIVACY.md`. A renamed settings panel silently makes the instructions unfollowable. |
| Opting out discards the ID, so a later opt-in cannot be linked back | `src/telemetry.py`, `disable()`. This one is a behavioural guarantee, not prose: check the code, not the docs. |
| "Not open for enrolment yet", and the four measures | `STUDY_PROTOCOL.md` |

Enrolment status is the odd one out and the likeliest to be wrong at any given moment, because
it is the only claim on the site that goes stale without anything in the app changing. Nothing
prompts you to update it; opening enrolment is a decision, not a commit.

`#features` is screenshots and nothing else, on purpose: a shipped feature does not
automatically earn a paragraph there. Before adding one, check whether a screenshot already
shows it and whether the FAQ is the better home, because the section grew to ten prose cards
beside seven captioned screenshots once already and half of it was saying things twice.

The version number is **not** in this repo. `scripts/alphaosk.js` reads the newest release from
the GitHub releases API at page load, so a release never requires a site edit. If that fails the
buttons fall back to the static text in the markup, which is why none of them say a version
number on their own.

"Newest" is not the release GitHub marks `latest`. That mark is parked on v2.0.1 for good, for
the sake of installs that can update no further (see *When the certificate is renewed* in the
app repo's `docs/build/AUTO_UPDATE.md`), and every later release is published with
`--latest=false`. So the script makes two requests, `releases/latest` and
`releases?per_page=10`, and offers the highest version found in either, by the updater's own
rules (`check_for_update` in the app's `src/updater.py`): drafts and pre-releases are skipped,
the tag must be `MAJOR.MINOR.PATCH` with nothing after it, and the release must carry
`Alpha-OSK-Setup-{version}.exe` with its upload finished. If the list request fails, or has not
answered after 8 seconds, the buttons offer `latest`; if both fail, the static text stands.
`tests/release-lookup.test.js` covers each of those cases against the real script with no
dependencies: `node --test`.

Two of those rules are easy to misread:

- **Publish tags as `vX.Y.Z`. That is the convention, not the parser.** `2.0.2` and `V2.0.2` are
  accepted as well, because the installed app accepts them (it strips any leading `v` or `V`)
  and the site must not disagree with it about which release exists. What is refused is
  anything after the numbers: `v2.0.2-rc1` is skipped, not read as 2.0.2. So a release that does
  not show up is not explained by a missing `v`.
- **A file that is listed is not always a file that is there.** A failed upload leaves an asset
  under the right name with `state: "starter"` and a size of 0, and one still in progress is
  `open`. A release whose installer is in either state, or is empty, is skipped as if the
  installer were missing, so the buttons stay on the newest release that can be downloaded
  and never move to an empty file. The same goes for the AppImage on the Linux card.

**The rules live in two programs, so they are pinned by one file.**
`tests/release-selection-cases.json` is a list of API answers and the version each must produce.
The same file, byte for byte, is `tests/data/release_selection_cases.json` in the app repo, where
it runs against the updater. A change to what either program accepts starts as a change to that
file, copied to both repos in the same sitting.

Known limit: the Linux card looks for an AppImage on the offered release only. No release has
carried one. Once one does, a later Windows-only release would put the card back on "Build it
from source" although an older AppImage exists, so from then on either every release carries
one or the card has to look back through the list.

That same response is what makes a Download button download. Every one of them carries a
`data-download` attribute and ships with an href that is a page rather than a file; when the
response lands, the button is repointed at an asset's own URL and starts downloading on click.
The attribute names an extension rather than a filename because the version is part of every
asset name, so there is no stable name to hard-code.

| Button | `data-download` | Ships pointing at | Becomes |
| --- | --- | --- | --- |
| Header, mobile menu, hero | `auto` | `#download` | the file for the visitor's own platform |
| Windows card | `exe` | the releases page | `Alpha-OSK-Setup-X.Y.Z.exe` |
| Linux card | `AppImage` | the releases page | the AppImage |

`auto` resolves through `platformExtension()`, which rules out Android and ChromeOS first because
both say Linux in a user agent string and neither runs a desktop AppImage, and lets macOS fall
through to null because the build is not released. A null platform, and a platform whose file the
release does not carry, are both ordinary results rather than errors: the button keeps the href it
was served with, which is a page that says what does exist. That is also the whole no-script story.

The three `auto` buttons also move to `#download` on click. A cross-origin file served as an
attachment downloads without the page navigating, so without that they look like they do nothing
at all, and `#download` is the section worth landing on anyway because the note about Windows
holding the installer at first run is in it.

**No release has ever carried an AppImage**, only `Alpha-OSK-Setup-X.Y.Z.exe` with its lockfile
and SBOM, though `build/linux/build.py` in the app repo builds one and CI never packages it. So a
Linux visitor reaches the Download section from every button, and the Linux card would once have
offered them a releases page with no AppImage on it, which is the one fallback that leads nowhere.

It carries `data-download-fallback` for that: a URL, a label and a sub-label, applied by
`applyFallback` when and only when the release does not contain the file, which turns the button
into *Build it from source* pointing at `docs/build/LINUX.md`. Every string is an attribute in the
markup next to the copy it replaces; the function states nothing itself.

None of this is a decision the site has taken about Linux, and there is nothing to undo when that
changes. The card reads the release: **attach an AppImage to one and the button goes back to being
a download**, sub-label and file size and all, with no edit here. Only the no-script path still
shows the releases page, because nothing has told it what the release contains.

## Screenshots

Copied from `alpha-osk/assets/screenshots/`, which are generated by that repo's
`scripts/capture_screenshots.py` against a sandboxed config directory and a demo vocabulary.
Nothing in them is anybody's real typing. To refresh them, regenerate there and copy across:

```bash
cp ../alpha-osk/assets/screenshots/*.png images/screenshots/
```

**Then check each `<img>`'s `width` / `height` against the file it points at.**
The CSS gives these images `width: 100%` and no height, so those attributes are
not a size: they are the aspect ratio the browser reserves space with before the
file arrives, and the whole point of having them is that the page does not jump
when it does. A screenshot that comes back a different shape silently undoes
that, and it undoes it worst where nobody would look, since the picture still
renders correctly once loaded. They were all six wrong at once this way: the
Compact View shot was declared 1080x380 against a real 808x452, and the Snippets
shot 340x480 against 360x307, which reserved 190 px of empty column for it.

The favicons and the Open Graph card are generated from the app's own logo by
`tools/gen_assets.py`, so the site's icon and the app's icon cannot drift apart.

## The live demo

The keyboard at the foot of the `#how` section is real: `scripts/demo.js` runs a
prediction pass on every keypress, over the application's own wordlist, in the
visitor's browser. Nothing typed into it is sent anywhere and nothing is
persisted, so there is no privacy claim on the rest of the page that it
undermines.

It keeps its own `#prediction` anchor even though it no longer has a section to
itself, because that anchor is linked to from outside the site. The same goes
for `#pointer` on the right-click section, which nothing on the page links to
any more.

**Neither of the demo's two files is in `index.html`, on purpose.** They are 108
KB between them, all of it for one panel two thirds of the way down the page, and
in the markup they were the largest thing a phone downloaded whether or not the
visitor ever scrolled that far. `initDemo` in `scripts/alphaosk.js` fetches them
when the panel comes within a screen of the viewport, in order and with the same
`?v=` query `alphaosk.js` was itself requested with. Adding script tags back to
the markup would load both twice, and `demo.js` runs a full keyboard build on
each pass. If the panel ever shows its fallback paragraph and nothing else, check
that loader before anything in `demo.js`.

**The panel reserves its built height before it is built.** `initDemo` puts
`data-demo-reserved` on it as soon as scripts run, and the stylesheet turns that into
`min-height: 26rem`, which is the built panel rounded up: 415px wide, 397px at 360px, so one
value holds every width and the keyboard appearing inside it moves nothing. Without it the panel
went from about 84px to about 415px at the moment it loaded, and since it sits above five of the
page's six anchors, every jump to one of them from higher up the page landed correctly and was
then shoved a third of a screen out of place, because the jump is what scrolls the panel into
view and starts the load. The attribute is set from script rather than the stylesheet so that a
visitor with no scripts, whose panel is never going to grow, still gets a panel the size of the
message actually in it.

**It is a reimplementation, not the Python engine compiled to the web,** and the
page says so in as many words. Pyodide or a WASM build would be tens of
megabytes on a page whose entire current weight is under one, for a demo most
visitors interact with for ten seconds.

What is genuinely shared is the data and the constants:

- `scripts/demo-data.js` is generated by `tools/gen_demo_data.py` straight from
  the app repo's `data/google-10000-english-usa-no-swears.txt` and
  `data/common_bigrams.txt`, filtered through the app's own
  `language.ENGLISH` profile. The fragment filter is not reimplemented; the
  profile's vowel, semivowel and short-word sets are imported and used, so
  changing them in the app reaches the demo the next time the generator runs.
- The scoring constants taken from the engine name the Python attribute they
  came from, so the two can be diffed: `KEY_SIGMA`, `FREQ_WEIGHT`, `LOG_OMIT`,
  `LOG_EXTRA`, `LOG_TRANSPOSE`, `FREQUENCY_MAY_BUY`, `MIN_FUZZY_PREFIX` and
  `POS`. The header comment in `demo.js` carries the mapping.
- The rest are this file's own and have no counterpart in the engine, so tuning
  the engine should not be expected to move them: `FIRST_KEY_ANCHOR`,
  `NEIGHBOUR_RADIUS2`, `BIGRAM_TOP`, `BIGRAM_STEP`, `PRUNE_FLOOR`,
  `MAX_EXTRA_KEYS`, `MAX_PILLS`. They are pruning and presentation choices for
  a panel on a marketing page. `FIRST_KEY_ANCHOR` is the interesting one and is
  documented at length where it is declared: it exists because the real engine
  has the user's own vocabulary and live sentence context to rank with, and
  this page has neither.

Regenerate the dictionary after the app's wordlist changes:

```bash
python tools/gen_demo_data.py            # assumes ../alpha-osk
python tools/gen_demo_data.py path/to/alpha-osk
```

Measured behaviour, worth re-checking if you touch the scoring: typing `hwllo`
(W instead of the adjacent E) puts `hello` first; `keybpa` puts `keyboard`
first; `accesd` puts `access` first; `prwdic` puts `prediction` second. A
*missed* click is weaker than a slipped one (`thn` does not surface `then`),
which matches the shipped engine's own measured profile, where a dropped click
recovers far less often than a neighbour slip. Cost is 0.5 to 1.6 ms per
keystroke including the pill rebuild.

## Forms

One form on the site: "Register interest" on `/study`. It is a
[Netlify form](https://docs.netlify.com/manage/forms/setup/), which means the
markup is the configuration and there is no server-side code to read. That also
means every way it can break is a way that breaks quietly: a form that has come
unregistered still renders perfectly and still thanks the person who filled it
in. Nothing on the page can tell you it is working. Only a submission can.

### What has to stay true

- The `<form>` keeps its `name` **and** the hidden `form-name` input, and the two
  keep matching. The attribute registers the form; the hidden input identifies it
  on POST.
- The markup stays static. Netlify parses files at deploy time, so a form built
  by script at runtime is never seen.
- The `action` resolves to a **real file** in the published tree. See below.
- **Form detection stays enabled** in the Netlify UI, under Project configuration
  → Forms. This is the one part not in this repo, and it is off by default on
  newer projects.

### Nothing emails you until you say so

Detection and notification are two separate settings, and getting the first one
right buys you nothing on the second. A working form quietly accumulates
submissions in the dashboard and sends nothing at all: no email, no warning that
no email is going out, and no hint on the page that anybody has filled it in.
For a form whose whole job is to tell you somebody wants to take part, that is
indistinguishable from nobody having applied.

Turn it on at **Project configuration → Notifications → Form submission
notifications → Add notification → Email notification**, then pick the
`study-interest` form and the address to send to. There is no `netlify.toml`
equivalent; notifications live in the dashboard or the API and nothing in this
repo can set them.

Two habits worth keeping, since neither failure announces itself: read
**Forms → study-interest** directly rather than trusting an empty inbox, and
re-check the notification after anything that recreates the project, because it
does not come back with it.

### Detection happens at deploy time, not when you enable it

Turning the setting on does not reach back into the build that is already live.
A site deployed while it was off has no registered form, and enabling it
afterwards changes nothing until the next deploy. The symptom is a form that is
correct in the served HTML and still 404s every POST, which reads like a markup
fault and is not one. The fix is a fresh deploy.

### The action must be a file, not a rewrite

`action` is where a person is sent afterwards, not where the data goes. It is
`/study-thanks`, and it deliberately has **no rule in `netlify.toml`** even
though `/study` next to it has two. Netlify's form handler looks the success page
up in the published file tree rather than through the redirect engine, so an
action pointing at a rewrite does not fail: it quietly serves Netlify's own
generic "Thank you!" page instead of yours. `/study/thanks` did exactly that.
`study-thanks.html` is a real file and Netlify serves it at `/study-thanks`
unaided. Do not give that URL the tidier `/study/...` shape; the tidiness is
what breaks it.

### Checking it actually works

Submitting is the only real test, and the response tells you which of the two
failures you have:

```sh
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://alphaosk.com/study-thanks \
  --data-urlencode 'form-name=study-interest' \
  --data-urlencode 'email=test@example.com'
```

| Response | Meaning |
| --- | --- |
| `404` | Not registered. Redeploy. |
| `200`, Netlify's "Thank you!" page | Registered, but the `action` does not resolve. |
| `200`, "Thanks. That is all we needed." | Working. Delete the submission you just made. |

Every one of these leaves a real row in the dashboard, so keep the count low and
tidy up afterwards.

### The honeypot

`bot-field`, declared by `data-netlify-honeypot`. It is hidden in CSS rather than
with the `hidden` attribute, because a bot that skips hidden inputs would step
around the trap; `.form__hp` moves it out of view while leaving it in the layout,
and `aria-hidden` with `tabindex="-1"` keeps it away from screen readers and the
tab order. Netlify strips both `data-netlify` attributes from the served HTML
once it has registered the form, so their absence on the live page is normal and
not a sign the honeypot has stopped working.

### What it collects

An email address and an optional free-text note. No name, no organisation,
nothing else. Registering interest in this particular study can imply something
about the person doing it, which is also why it is a form rather than a
`mailto:` link: a `mailto:` would have put that in their sent items, in their
provider's logs, and beside a real address on both ends.

### The address is off this site but not off the path

Taking the `mailto:` out removed a personal address from this repo. It did not
remove it from the route a participant walks, and it is worth being accurate
about how far the change actually got.

`docs/research/STUDY_CONSENT.md` in the app repo still carries the maintainer's
personal address, under "Questions, or to withdraw", and `/study` links straight
to it. Anyone who reads the consent form before deciding, which is the one thing
that page asks them to do, has the address one click from the form built to
avoid handing it out. It is deliberately not spelled out here: writing it into
the file that records it should not be on this site would put it back on this
site.

That is a known gap rather than an oversight, because it does not have a
find-and-replace fix. The address there is the only withdrawal route in the
consent form, and a consent form with no way to withdraw is worse than one with
an email in it. Whatever replaces it has to accept a random participant code
from somebody already enrolled: a second form on this site, or a role address
that is not a person's own. Deleting the line is not one of the options.

Two more sit in files this site links from its footer, and both are conventional
and probably right where they are: `SECURITY.md` (disclosure fallback behind
GitHub private advisories) and `CODE_OF_CONDUCT.md` (the Contributor Covenant
requires a contact). The Windows installer opens `alphaosk.com/study` and carries
no address, so that route is clean.

## Web filters

School and workplace networks run the site through a category filter (GoGuardian, Securly,
Lightspeed, Fortinet, Cisco Umbrella and the like) before the page is allowed to load. A domain
the filter has not categorised yet is often blocked outright, and a newly registered one can sit
in an "uncategorised" or "newly registered" bucket for days or weeks; how long varies by vendor
and changes without notice, so check with the vendor rather than trusting a number here. When it
is categorised, the classifier leans heavily on the `<title>`, the meta description and the text
at the top of the page, and a page that opens on "types into any app" and "learns your
vocabulary" can be filed next to keyloggers rather than assistive technology.

So those places say "assistive" before they say anything else: the title, the meta description
(and its Open Graph and Twitter copies), and the `.eyebrow` above the hero headline, which is the
first text in `<main>` (only the header's brand and nav links come before it). The JSON-LD
description, `site.webmanifest` and `llms.txt` say it too, so nothing a crawler reads describes
the site differently. Keep it that way when rewriting any of them. The "Keystrokes saved" tile
is deliberately left alone, because its label is the app's own dashboard tile, word for word.

Copy only helps once a filter re-crawls. Getting unblocked sooner is done off the site, by
looking the domain up and requesting a category change with each vendor that takes public
requests (Securly, FortiGuard, Palo Alto's Test A Site and Cisco Talos have had lookup forms;
confirm each is still open before relying on it). Vendors that do not take public requests route
changes through the school's own admin, so for a blocked student the practical route is the
school's IT department.

## Deployment

Netlify, publishing the repo root on every push to `main`. There is no build step:
`netlify.toml` sets `publish = "."` and no build command, so a push *is* the deploy.

Publishing the repo root means everything in it is fetchable. Verified against the live site:
`/tools/gen_demo_data.py` and `/LICENSE` return 200, `/README.md` returns 404 through the
redirect in `netlify.toml`, and dotfiles like `/.gitattributes` are refused by Netlify. Nothing
in here is secret, so that is fine as it stands, but anything added to the repo that should not
be public needs its own redirect in the same commit that adds it.

**How it is wired now.** The Netlify project is `whimsical-clafoutis-433ae0`, connected to
`github.com/owenpkent/alpha-osk-website` with auto-publishing on, serving `alphaosk.com` as the
primary domain and redirecting `www.alphaosk.com` to it, both on Netlify DNS.

That project does **not** live under the ATDev team, which is worth writing down because it is
invisible from the CLI signed in that way: `netlify sites:list` will not list the project and
`netlify api getDnsZones` will not list the zone. Finding nothing there is not evidence that the
site is unconfigured, and creating a second project because it looked missing only produces a
duplicate serving the same content on a second hostname.

Rebuilding it from nothing, in order:

1. Netlify, **Add new site, Import an existing project**, and pick this repository. Leave the
   build command empty and set the publish directory to `.`; `netlify.toml` already declares
   both, so the UI should prefill them.
2. **Domain management, Add a custom domain**, `alphaosk.com`, and point the domain's DNS at
   Netlify as it instructs.
3. Set `alphaosk.com` as the **Primary domain** with *Redirect automatically to primary domain*
   turned on. The `www` redirect in `netlify.toml` is a second layer under that, not a
   replacement for it: the Netlify setting is what covers hosts the redirect rule does not name.
4. **Project configuration, Forms**, and turn form detection on. A new project starts with it
   off, and it only takes effect on the *next* deploy, so do this before step 5 rather than
   after: a site rebuilt in this order has a study form that renders correctly and drops every
   submission. See Forms above for how to tell that state apart from a markup fault. Add the
   **email notification** in the same visit, under Notifications; it does not come back with
   the project, and without it a working form is silent.
5. Open the first deploy preview with the browser console showing and confirm nothing is blocked.

That last step is not optional. `netlify.toml` ships an **enforced** Content-Security-Policy
rather than a report-only one, and a local server applies none of Netlify's headers, so a CSP
mistake cannot show up until the site is deployed. The four things the policy has to keep
allowing are the Google Fonts stylesheet and its font files, the inline no-flash theme script in
the `<head>`, `https://api.github.com` for the release-version lookup, and
`https://raw.githubusercontent.com` for the hero's usage figures. Adding any external
resource means adding its origin in the same commit as the tag that pulls it in.

`form-action 'self'` predates the study form and now carries it. It is why the form posts to a
path on this site rather than to a Netlify endpoint, and narrowing it to `'none'` would block
submission in the browser before the request was ever made.

### When the site looks like it is not deploying

Establish what is being served before touching anything:

```bash
curl.exe -sSI https://alphaosk.com | rg -i '^server'
```

`curl.exe`, not `curl`: PowerShell aliases `curl` to `Invoke-WebRequest`, which does not take
any of these flags and fails with "a parameter cannot be found that matches parameter name
'sSI'". Windows ships the real binary, and the `.exe` is what reaches it.

`Server: Netlify` means the deploy is fine and the question is which version, not whether. Check
the published commit in the Netlify UI, and remember the deploys list can lag a minute behind a
merge.

`Server: Squarespace` means the request never reached Netlify at all. The domain is registered
through Squarespace, and any resolver still holding the pre-delegation records keeps sending
traffic to their parking page long after the nameservers have changed. This is a local
resolution problem, it does not reproduce for anyone else, and nothing about the deploy will fix
it. Compare the authoritative answer with your own:

```bash
nslookup alphaosk.com dns1.p09.nsone.net   # authoritative: expect 52.52.192.191
nslookup alphaosk.com                      # yours: if these differ, that is the whole answer
```

The apex is a `NETLIFY` record pointing at the project's `.netlify.app` host, the same shape the
other sites on this account use. Windows caches separately from the router, so
`Clear-DnsClientCache` clears only half of it, and a `Get-DnsClientCache` entry that reappears
with a still-counting-down TTL is coming from upstream. Either wait it out, point the machine at
`1.1.1.1`, or restart the router. To confirm the live site meanwhile, bypass DNS entirely:

```bash
curl.exe -sSI --resolve alphaosk.com:443:52.52.192.191 https://alphaosk.com
```

## Repository visibility

Private at the moment. Nothing here is secret, so making it public is reasonable and is a single
command:

```bash
gh repo edit owenpkent/alpha-osk-website --visibility public --accept-visibility-change-consequences
```

It starts private only because that is the reversible direction: a repository can always be
published later, whereas un-publishing one that has already been cloned or indexed does not
really undo anything.

## Conventions

Same as the main repo: conventional commits, no em dashes anywhere, and comments that explain
the non-obvious *why* rather than restating the markup.

Line endings are normalised to LF in the repository by `.gitattributes` (`* text=auto`). This is
not cosmetic. `core.autocrlf` is unset, so before that file existed git converted nothing and
whatever an editor happened to write was what got committed, which once turned a thirty-line
change into 279 deletions and 279 insertions and moved blame for an entire file onto a single
commit. The commit that did the normalising is listed in `.git-blame-ignore-revs`; GitHub reads
that file automatically, and locally it needs enabling once:

```bash
git config blame.ignoreRevsFile .git-blame-ignore-revs
```
