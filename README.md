# FSSAI licence tier &amp; display kit

Work out which licence tier a food business needs — **Basic Registration**, a **State Licence**
or a **Central Licence** — from turnover and capacity, with the rule and the numbers shown;
then prepare the application checklist, a display board and a hygiene self-audit. Runs entirely
in your browser. Part of the **Open MSME** family of free tools for micro and small businesses
in **India and the Philippines**.

Live tool: <https://sreenivas-sadhu-prabhakara.github.io/fssai-licence-tier-display-kit/>

## Read this first

This tool's whole output is a statement about which licence someone must hold, so it is built
to refuse to guess:

- **It ships no threshold figures at all.** The turnover and capacity figures that decide the
  tier have been amended more than once. Rather than print a remembered number with a warning
  next to it, this tool ships them blank. You enter each figure from the current regulation.
- **The unverified state is structurally blocking.** A figure counts only once you have
  recorded where it came from and the date it took effect, and ticked the confirmation — and
  the tick is refused until all three are there. Until then the verdict is stamped
  `DRAFT — thresholds not verified` and is not presented as a determination.
- **With nothing loaded, it shows no tier.** Not a default, not a best guess, not "probably
  Registration".
- **It is not legal advice**, not an application, and it makes nobody compliant, certified or
  eligible.

## What it does

1. **Licence tier.** Enter your kind of business, your annual turnover and your handling or
   production capacity. Each criterion you loaded is compared against its band, and **the
   highest tier any criterion requires is the one you need**. Every verdict shows, for each
   criterion: what you entered, the threshold it was compared against, which tier that gives,
   and where that threshold came from — with the **decisive** criterion marked, because that is
   the figure you have to watch.
2. **Conditions that force a tier.** Some food businesses need a Central Licence whatever their
   turnover. This tool ships none of those conditions (an incomplete list would read as a clean
   bill); you add the ones that apply to you, with their source. An empty list is reported in
   every verdict as *unchecked*, never as clear.
3. **Application checklist.** A working list of documents, filtered to the tier that came out,
   each item editable and each marked unverified until you record what it comes from.
4. **Hygiene self-audit.** A yes / no / not-applicable checklist you answer and print. Every
   seeded item is this tool's own wording of general food-hygiene practice, marked unverified;
   the summary always states how many items are unverified, so a full-looking score cannot be
   mistaken for a clean inspection.
5. **Display board.** An A4 board with the licence particulars you type in — see the warning
   below.
6. **Export / import.** Your figures, sources, confirmations, answers and board text are saved
   in this browser only. Export them as JSON to keep a copy or hand a verified set to another
   branch. Nothing is ever sent anywhere.

## The display board is NOT the prescribed display

The content and format of a mandatory licence display are **prescribed by regulation**. This
tool does **not** reproduce them and does not claim to. The board in section 5 is **this tool's
own working layout**; it has not been checked against the prescribed display, and it says so on
screen and on every printed copy. Check it against the current regulation, or against the
display format your licensing authority publishes, before you put anything on a wall. The
layout lives in exactly one place, `assets/rules.js` (`BOARD`), so it can be corrected once.

The official FSSAI logo and the licence-number format are not reproduced by this tool. Copy
every particular from the licence or registration certificate itself.

## Who it's for

Caterers, cloud kitchens, homestay and guest-house kitchens, institutional canteens and
small-hotel F&amp;B — businesses that are over the registration line, or about to cross it, and
need to know which door to knock on.

## The named rules it works with

| Rule | What this tool does with it |
|---|---|
| **Food Safety and Standards Act, 2006** | Named as the Act under which food businesses in India are registered or licensed. No section number is cited and none is invented. |
| **Food Safety and Standards (Licensing and Registration of Food Businesses) Regulations, 2011** | The source of the three-tier structure — registration, State licence, Central licence. The tier **names** are taken from it; **every figure that decides between them is left blank for you to load**, with its source and effective date. |
| Hygienic and sanitary practices in the schedules to those regulations | **Not reproduced.** The self-audit is this tool's own working checklist and says so; replace each item with the requirement that applies to you and record where you read it. |
| The prescribed licence display | **Not reproduced.** See above. |
| Fees, validity periods, penalties, form numbers, section numbers, category names | **None are stated.** Where one is needed it is a field you fill in. |

## Install and run

No build, no server, no dependencies.

```sh
git clone https://github.com/Sreenivas-Sadhu-Prabhakara/fssai-licence-tier-display-kit.git
cd fssai-licence-tier-display-kit
open index.html          # or: python3 -m http.server 8000
```

Tests (Node 18+, no packages to install):

```sh
node --test
```

The tests cover the engine — boundary behaviour, exact paise arithmetic, two criteria
disagreeing, an activity with no rule loaded, the DRAFT gate — and also **guard the shipped
data file**: they fail the build if anyone ever seeds a threshold figure, marks shipped data
verified, or flips the display board to "prescribed".

## How the tier is decided

A band is written as **"up to and including X"**. A regulation worded "exceeding X" gives the
same X, so there is no inclusive-or-exclusive guess to make: a turnover exactly equal to X sits
in the lower band and one paisa more crosses into the next.

Where more than one criterion applies, the **highest** tier any of them requires wins, and the
verdict names which one was decisive.

Money is held as an exact whole number of **paise** and capacity to three decimal places of
whatever unit you write in — parsed by string surgery, never by binary floating point — so a
comparison against a threshold never turns on a rounding artefact.

## Scope and accuracy — what it does NOT do

- It does not know any threshold until you load one, and will not infer one.
- It has **no criteria for dairy units, manufacturers or slaughterhouses**, which the
  regulations treat with their own capacity criteria. Choosing one of those says so and
  refuses to answer, rather than falling back on the catering figures.
- It does not reproduce the prescribed display board, the hygiene schedules, or any prescribed
  application annexure.
- It states no fee, no validity period and no penalty, and invents no form number, section
  number or licence-category name.
- It does not apply for anything, submit anything, or talk to any FSSAI system. There are no
  outbound network calls of any kind.
- It is a working aid, not a legal opinion. Confirm the tier with your licensing authority or
  an adviser before you act on it.

## Where your data lives

In your browser's local storage on this device, and in any JSON file you choose to export.
Nothing is uploaded; the page makes no network requests at all (enforced by a
`Content-Security-Policy` meta tag that allows `self` only). Anyone with access to this browser
profile, or to a JSON file you export, can read what you entered.

## Related Open MSME tools

- [Food permit &amp; licence renewal tracker](https://sreenivas-sadhu-prabhakara.github.io/food-permit-license-renewal-tracker/) — once you hold the licence, track its expiry and renewal window.
- [Nutrition panel builder](https://sreenivas-sadhu-prabhakara.github.io/nutrition-panel-builder/) — for packaged food, the nutrition information panel.
- [All Open MSME tools](https://sreenivas-sadhu-prabhakara.github.io/openmsme/)

## Licence

MIT — see [LICENSE](LICENSE). Corrections to the wording, the engine or the checklists are
welcome; corrections that add a threshold figure to the shipped data file will be declined, by
design.
