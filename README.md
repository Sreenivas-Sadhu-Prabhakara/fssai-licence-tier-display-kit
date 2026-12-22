# FSSAI licence tier &amp; display kit

Work out which licence tier a food business needs — **Basic Registration**, a **State Licence**
or a **Central Licence** — from its kind and its turnover, with the rule and the numbers shown;
then prepare the application checklist, a display board and a hygiene self-audit. Runs entirely
in your browser. Part of the **Open MSME** family of free tools for micro and small businesses
in **India and the Philippines**.

Live tool: <https://sreenivas-sadhu-prabhakara.github.io/fssai-licence-tier-display-kit/>

**Changed in December 2026.** FSSAI replaced the rules on 10 March and 1 April 2026: higher
turnover limits, no more daily capacity limits, and no expiry date. See
[If you used an earlier version](#if-you-used-an-earlier-version).

## Read this first

This tool's whole output is a statement about which licence someone must hold, so it is built
to refuse to guess:

- **The limits start blank.** One button fills in the turnover limits of the FSSAI order of
  13 March 2026, with its source and date. If they are amended later, you type the new ones.
- **The unverified state is structurally blocking.** A figure counts only once you have
  recorded where it came from and the date it took effect, and ticked the confirmation — and
  the tick is refused until all three are there. Until then the verdict is stamped
  `DRAFT — thresholds not verified` and is not presented as a determination.
- **With nothing loaded, it shows no tier.** Not a default, not a best guess, not "probably
  Registration".
- **It is not legal advice**, not an application, and it makes nobody compliant, certified or
  eligible.

## What it does

1. **Licence tier.** Enter your kind of business and your annual turnover. Turnover is compared
   against the limits you confirmed, then the rule for your kind of business applies: **a caterer
   needs at least a State Licence, however small**. **The highest tier any of them requires is
   the one you need.** Every verdict shows what you entered, what it was compared against, which
   tier that gives and where the rule came from, with the **decisive** one marked. Where the
   official list can be read more than one way, the verdict stays a draft.
2. **Conditions that force a tier.** Some food businesses need a Central Licence whatever their
   turnover. The tool names the ones on the official list and ticks none for you; you add the ones
   that apply to you, with their source. An empty list is reported in
   every verdict as *unchecked*, never as clear.
3. **Application checklist.** A working list of documents, filtered to the tier that came out,
   each item editable and each marked unverified until you record what it comes from.
4. **Hygiene self-audit.** A yes / no / not-applicable checklist you answer and print. Every
   seeded item is this tool's own wording of general food-hygiene practice, marked unverified;
   the summary always states how many items are unverified, so a full-looking score cannot be
   mistaken for a clean inspection.
5. **Display board.** An A4 board with the licence particulars you type in — see the warning
   below. For a licence valid from 1 April 2026 or later, with no printed end date, it says
   "No expiry date".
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
| **Food Safety and Standards (Licensing and Registration of Food Businesses) Regulations, 2011** | The source of the three-tier structure — registration, State licence, Central licence. As amended on 10 March 2026. |
| Turnover limits: Registration up to ₹1.5 crore, State Licence up to ₹50 crore, Central above. For applications from 1 April 2026. | Filled in on request, then confirmed by you. [FSSAI order, 13 March 2026](https://www.fssai.gov.in/upload/advisories/2026/03/69b4054bb6cd6Order%20dated%2013thMarch2026_Revised%20Turnover%20threshold.pdf). |
| Limits until 31 March 2026: ₹12 lakh and ₹20 crore, with daily capacity limits. | Used only to recognise figures you saved earlier. Replaced by the same order, paragraph 4. |
| Kinds of business with their own rule: caterers, star hotels, mills, canteens, guest houses. | Applied by kind. [FoSCoS kind of business list, updated 1 April 2026](https://foscos.fssai.gov.in/assets/docs/Revised_2ndApril2026KindofBusinessEligibility.pdf). |
| No expiry date for a licence issued on or after 1 April 2026; annual fee for any number of years at once. | Shown on the board and in the checklist. [FSSAI FAQ, 27 March 2026](https://www.fssai.gov.in/upload/advisories/2026/03/69c6a23234827order_27032026.pdf), questions 4, 5 and 12. |
| Suspension for a missed annual fee or return, and surrender within 30 days of closing: regulation 2.1.7, from 10 March 2026. | Explained on the page. [Gazette text](https://taxguru.in/?p=1031206). |
| Annual return by 31 May, for licence holders who make, repack, relabel or import. | Mentioned on the page. [FSSAI licensing FAQ, 21 July 2022](https://www.fssai.gov.in/upload/uploadfiles/files/FAQs_Licensing_Registration_26_07_2022.pdf), questions 47, 95 and 96. |
| Central Licences that come on top of a kitchen's own: head office of a business in two or more states, and selling food on your own website, app or platform. | Explained beside the conditions, not added to the tier. Same FAQ, questions 31, 80 and 117: a seller only listed on somebody else's platform is not an e-commerce operator. |
| Hygienic and sanitary practices in the schedules to those regulations | **Not reproduced.** The self-audit is this tool's own working checklist and says so; replace each item with the requirement that applies to you and record where you read it. |
| The prescribed licence display | **Not reproduced.** See above. |
| Fee amounts, penalties, form numbers | **None are stated.** Where one is needed it is a field you fill in. |

## If you used an earlier version

Everything you saved in this browser, or exported, still opens and is not changed. If it holds
something the 2026 rules overtook, a box at the top names it: turnover limits recorded before
1 April 2026, daily capacity limits, or the old wording of the fee line. The tier still follows
your saved turnover limits, but it is marked as a draft. Saved capacity limits are no longer
compared. **Take the current rules** replaces what the box names in one step; you then confirm
the new limits as before. Dates on a saved board stay as you typed them, and the tool asks you
to check an end date on a licence valid from 1 April 2026 or later. On a board for an older
licence, choose the tier your certificate prints: it is no longer taken from the tier worked out
today.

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
disagreeing, the rules by kind of business, an activity with no rule loaded, the DRAFT gate,
figures saved before the change — and also **guard the shipped data file**: they fail the build
if anyone fills in a limit in advance, marks shipped data verified, or flips the display board
to "prescribed".

## How the tier is decided

A band is written as **"up to and including X"**. A regulation worded "exceeding X" gives the
same X, so there is no inclusive-or-exclusive guess to make: a turnover exactly equal to X sits
in the lower band and one paisa more crosses into the next.

Where more than one rule applies, the **highest** tier any of them requires wins, and the
verdict names which one was decisive. Canteens, guest houses, hotels below five stars and mills
have no Central Licence for size on the official list, so turnover alone takes them no higher
than a State Licence.

Money is held as an exact whole number of **paise** — parsed by string surgery, never by binary floating point — so a
comparison against a threshold never turns on a rounding artefact.

## Scope and accuracy — what it does NOT do

- It gives no tier until the limits are loaded, and only a draft until you confirm them.
- It leaves these open and asks you to confirm on FoSCoS: a mill or a one to four star hotel with
  turnover up to ₹1.5 crore, and a canteen, guest house or hotel above ₹50 crore.
- It has no rule for "Something else". Look up your kind of business on the official list.
- Whether an older licence needs one last renewal on its printed date, and on what day the annual
  fee falls due, was not found in an official text. The page says so.
- It does not reproduce the prescribed display board, the hygiene schedules, or any prescribed
  application annexure.
- It states no fee amount and no penalty, and invents no form number, section number or
  licence-category name.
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

- [Food permit &amp; licence renewal tracker](https://sreenivas-sadhu-prabhakara.github.io/food-permit-license-renewal-tracker/) — once you hold the licence, keep its annual fee and other permit dates in view.
- [FSSAI License Navigator](https://sreenivas-sadhu-prabhakara.github.io/fssai-license-navigator/) — tier, fee and documents for every kind of food business.
- [Nutrition panel builder](https://sreenivas-sadhu-prabhakara.github.io/nutrition-panel-builder/) — for packaged food, the nutrition information panel.
- [All Open MSME tools](https://sreenivas-sadhu-prabhakara.github.io/openmsme/)

## Licence

MIT — see [LICENSE](LICENSE). Corrections to the wording, the engine or the checklists are
welcome. The limits stay blank until the user asks for them, by design.
