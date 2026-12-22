"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../assets/tier.js");
const R = require("../assets/rules.js");

/* ---------------------------------------------------------------------------------------
   Test fixture. These figures are INVENTED FOR THE TESTS and are not FSSAI thresholds —
   the shipped criteria are blank (see the guard tests at the bottom).
   Registration up to and including Rs 5,00,000; State up to and including Rs 50,00,000;
   above that, Central. Capacity: up to 100 units Registration, up to 1000 State, then Central.
   --------------------------------------------------------------------------------------- */
const RS = (rupees) => rupees * 100; // test helper only: build paise from whole rupees

function fixture(over) {
  const base = {
    activities: [
      { id: "caterer", label: "Caterer", ruleset: "general" },
      { id: "dairy-unit", label: "Dairy unit", ruleset: null, why: "Separate per-day criterion." }
    ],
    criteria: [
      {
        id: "turnover", ruleset: "general", kind: "turnover", label: "Annual turnover", unit: "INR", dp: 2,
        bands: [{ upTo: RS(500000), tier: "registration" }, { upTo: RS(5000000), tier: "state" }],
        above: "central", source: "test fixture", effectiveDate: "2026-01-01", verified: true
      },
      {
        id: "capacity", ruleset: "general", kind: "capacity", label: "Handling capacity", unit: "meals/day", dp: 3,
        bands: [{ upTo: 100000, tier: "registration" }, { upTo: 1000000, tier: "state" }],
        above: "central", source: "test fixture", effectiveDate: "2026-01-01", verified: true
      }
    ],
    triggers: [],
    activityId: "caterer",
    values: {},
    triggersOn: {}
  };
  return Object.assign(base, over || {});
}

const unverify = (f, id) => {
  f.criteria.find((c) => c.id === id).verified = false;
  return f;
};

/* ---- nothing entered must show no tier, never a default ------------------------------ */

test("no activity and no figures: no tier at all", () => {
  const v = T.determine(fixture({ activityId: "" }));
  assert.equal(v.status, "none");
  assert.equal(v.tier, null);
  assert.match(v.statusLabel, /No tier/);
});

test("activity chosen but nothing entered: still no tier", () => {
  const v = T.determine(fixture());
  assert.equal(v.status, "none");
  assert.equal(v.tier, null);
  assert.equal(v.decisive.length, 0);
  assert.ok(v.gaps.some((g) => /Annual turnover is not entered/.test(g)));
});

test("turnover entered but no thresholds loaded: no tier, and it says so loudly", () => {
  const f = fixture({ values: { turnover: "900000" } });
  f.criteria[0].bands = [{ upTo: null, tier: "registration" }, { upTo: null, tier: "state" }];
  f.criteria[0].verified = false;
  const v = T.determine(f);
  assert.equal(v.status, "none");
  assert.equal(v.tier, null);
  assert.ok(v.gaps.some((g) => /No figures are loaded for Annual turnover/.test(g)));
  assert.equal(v.lines.find((l) => l.criterionId === "turnover").state, "no-figures");
});

/* ---- the boundary -------------------------------------------------------------------- */

test("turnover exactly on the threshold falls in the lower band", () => {
  const v = T.determine(fixture({ values: { turnover: "500000" } }));
  assert.equal(v.tier, "registration");
  assert.equal(v.status, "determined");
  const line = v.lines.find((l) => l.criterionId === "turnover");
  assert.equal(line.entered, RS(500000));
  assert.match(line.comparedTo, /at or below ₹5,00,000\.00/);
});

test("one rupee either side of the threshold", () => {
  assert.equal(T.determine(fixture({ values: { turnover: "499999" } })).tier, "registration");
  assert.equal(T.determine(fixture({ values: { turnover: "500001" } })).tier, "state");
});

test("one paisa above the threshold already crosses it", () => {
  assert.equal(T.determine(fixture({ values: { turnover: "500000.01" } })).tier, "state");
  assert.equal(T.determine(fixture({ values: { turnover: "499999.99" } })).tier, "registration");
});

test("the top band is open-ended", () => {
  const v = T.determine(fixture({ values: { turnover: "5000001" } }));
  assert.equal(v.tier, "central");
  assert.match(v.lines[0].comparedTo, /above ₹50,00,000\.00/);
  assert.equal(T.determine(fixture({ values: { turnover: "5000000" } })).tier, "state");
});

/* ---- two criteria disagreeing -------------------------------------------------------- */

test("capacity and turnover point to different tiers: the higher one wins and is named", () => {
  const v = T.determine(fixture({ values: { turnover: "1000", capacity: "4000" } }));
  assert.equal(v.tier, "central");
  const cap = v.lines.find((l) => l.criterionId === "capacity");
  const to = v.lines.find((l) => l.criterionId === "turnover");
  assert.equal(cap.decisive, true);
  assert.equal(to.decisive, false);
  assert.equal(to.tier, "registration");
  assert.deepEqual(v.decisive, ["capacity"]);
  assert.match(T.reason(v), /Handling capacity of 4000 meals\/day is above 1000 meals\/day/);
});

test("when both criteria give the same tier both are decisive", () => {
  const v = T.determine(fixture({ values: { turnover: "600000", capacity: "500" } }));
  assert.equal(v.tier, "state");
  assert.deepEqual(v.decisive.sort(), ["capacity", "turnover"]);
});

test("a blank criterion is reported as a gap, not treated as zero", () => {
  const v = T.determine(fixture({ values: { turnover: "600000" } }));
  assert.equal(v.tier, "state");
  assert.ok(v.gaps.some((g) => /Handling capacity is not entered/.test(g)));
  assert.equal(v.lines.find((l) => l.criterionId === "capacity").state, "not-entered");
});

/* ---- an activity with no rule loaded ------------------------------------------------- */

test("activity with no rule loaded is blocked, never answered with a guess", () => {
  const v = T.determine(fixture({ activityId: "dairy-unit", values: { turnover: "100" } }));
  assert.equal(v.status, "blocked");
  assert.equal(v.tier, null);
  assert.match(v.errors[0], /no criteria loaded for “Dairy unit”/);
  assert.match(v.errors[0], /Separate per-day criterion/);
  assert.match(v.errors[0], /will not fall back/);
});

test("an unknown activity id answers nothing", () => {
  const v = T.determine(fixture({ activityId: "no-such-thing", values: { turnover: "100" } }));
  assert.equal(v.status, "none");
  assert.equal(v.tier, null);
});

/* ---- verification is structurally blocking ------------------------------------------- */

test("an unverified decisive threshold stamps the verdict DRAFT", () => {
  const v = T.determine(unverify(fixture({ values: { turnover: "600000" } }), "turnover"));
  assert.equal(v.tier, "state");
  assert.equal(v.status, "draft");
  assert.equal(v.statusLabel, "DRAFT — thresholds not verified");
  assert.deepEqual(v.unverified, ["Annual turnover"]);
});

test("an unverified threshold that did not contribute does not stamp DRAFT", () => {
  const f = unverify(fixture({ values: { capacity: "50" } }), "turnover");
  const v = T.determine(f);
  assert.equal(v.tier, "registration");
  assert.equal(v.status, "determined");
});

test("verifyErrors gates the tick on citing a source and a date", () => {
  const c = { bands: [{ upTo: 1, tier: "registration" }], source: "", effectiveDate: "", verified: true };
  assert.deepEqual(T.verifyErrors(c), ["the source must be named", "the effective date must be given"]);
  assert.equal(T.isVerified(c), false);
  c.source = "   ";
  assert.equal(T.isVerified(c), false, "whitespace is not a source");
  c.source = "Regulation X";
  c.effectiveDate = "2026-04-01";
  assert.equal(T.isVerified(c), true);
  c.verified = false;
  assert.equal(T.isVerified(c), false, "sourced but unconfirmed is still unverified");
  assert.deepEqual(T.verifyErrors({ bands: [{ upTo: null }], source: "s", effectiveDate: "d" }), ["every figure must be entered"]);
});

/* ---- bad input fails loudly ---------------------------------------------------------- */

test("unparseable turnover blocks the verdict", () => {
  const v = T.determine(fixture({ values: { turnover: "12 lakh" } }));
  assert.equal(v.status, "blocked");
  assert.equal(v.tier, null);
  assert.match(v.errors[0], /is not a number/);
});

test("a negative figure is refused, not silently absolute", () => {
  const v = T.determine(fixture({ values: { turnover: "-5000" } }));
  assert.equal(v.status, "blocked");
  assert.equal(v.tier, null);
});

test("bands out of order block the verdict instead of comparing nonsense", () => {
  const f = fixture({ values: { turnover: "600000" } });
  f.criteria[0].bands = [{ upTo: RS(5000000), tier: "registration" }, { upTo: RS(500000), tier: "state" }];
  const v = T.determine(f);
  assert.equal(v.status, "blocked");
  assert.match(v.errors[0], /larger than the one before/);
});

/* ---- activity triggers --------------------------------------------------------------- */

test("an empty trigger list is reported as unchecked, never as clear", () => {
  const v = T.determine(fixture({ values: { turnover: "1000" } }));
  assert.ok(v.gaps.some((g) => /No activity-based triggers are loaded/.test(g) && /unchecked, not clear/.test(g)));
});

test("a ticked trigger can raise the tier above what turnover alone gives", () => {
  const f = fixture({ values: { turnover: "1000" }, triggersOn: { imp: true } });
  f.triggers = [{ id: "imp", label: "We import food", tier: "central", source: "operator's reading", effectiveDate: "2026-01-01", verified: true }];
  const v = T.determine(f);
  assert.equal(v.tier, "central");
  assert.deepEqual(v.decisive, ["imp"]);
  assert.match(T.reason(v), /We import food applies/);
});

test("a ticked trigger with no tier set is a gap, not an answer", () => {
  const f = fixture({ values: { turnover: "1000" }, triggersOn: { x: true } });
  f.triggers = [{ id: "x", label: "Odd case", tier: null }];
  const v = T.determine(f);
  assert.equal(v.tier, "registration");
  assert.ok(v.gaps.some((g) => /no tier is set for it/.test(g)));
});

test("an unverified ticked trigger stamps DRAFT", () => {
  const f = fixture({ values: { turnover: "1000" }, triggersOn: { imp: true } });
  f.triggers = [{ id: "imp", label: "We import food", tier: "central", source: "", effectiveDate: "", verified: false }];
  assert.equal(T.determine(f).status, "draft");
});

/* ---- exact money arithmetic ----------------------------------------------------------- */

test("money parses to exact paise with no float anywhere", () => {
  assert.equal(T.parseMinor("1200000.07", 2).minor, 120000007);
  assert.equal(T.parseMinor("12,00,000.07", 2).minor, 120000007);
  assert.equal(T.parseMinor("₹ 12,00,000.07", 2).minor, 120000007);
  assert.equal(T.parseMinor("0.1", 2).minor, 10);
  assert.equal(T.parseMinor("0.01", 2).minor, 1);
  assert.equal(T.parseMinor("200000000", 2).minor, 20000000000);
  assert.equal(T.parseMinor("", 2).empty, true);
  assert.equal(T.parseMinor("   ", 2).empty, true);
  assert.equal(T.parseMinor(null, 2).empty, true);
  assert.match(T.parseMinor("1.005", 2).error, /more than 2 decimal places/);
  assert.match(T.parseMinor("1e5", 2).error, /is not a number/);
  assert.match(T.parseMinor("abc", 2).error, /is not a number/);
  assert.match(T.parseMinor("1.2.3", 2).error, /is not a number/);
  assert.match(T.parseMinor("9".repeat(16), 2).error, /too large/);
  assert.equal(T.parseMinor("2.5", 3).minor, 2500);
  assert.equal(T.parseMinor("0.125", 3).minor, 125);
});

test("paise formatting groups the Indian way", () => {
  assert.equal(T.formatINR(120000007), "₹12,00,000.07");
  assert.equal(T.formatINR(2000000000000), "₹20,00,00,00,000.00");
  assert.equal(T.formatINR(0), "₹0.00");
  assert.equal(T.formatINR(7), "₹0.07");
  assert.equal(T.formatINR(50000), "₹500.00");
  assert.equal(T.groupIndian("1"), "1");
  assert.equal(T.groupIndian("1234"), "1,234");
  assert.equal(T.groupIndian("1234567"), "12,34,567");
});

test("0.1 + 0.2 class of error cannot occur: comparison is integer", () => {
  const a = T.parseMinor("0.1", 2).minor + T.parseMinor("0.2", 2).minor;
  assert.equal(a, 30);
  assert.equal(T.formatMinor(a, 2), "0.30");
});

/* ---- checklist scoring ---------------------------------------------------------------- */

test("an unsourced checklist item never counts as a sourced pass", () => {
  const items = [
    { id: "a", src: "", verified: false },
    { id: "b", src: "Schedule cited by operator", verified: true },
    { id: "c", src: "Schedule cited by operator", verified: true }
  ];
  const s = T.auditSummary(items, { a: "yes", b: "yes", c: "no" });
  assert.equal(s.yes, 2);
  assert.equal(s.unsourced, 1);
  assert.equal(s.sourcedYes, 1, "item a answered yes but is unsourced, so it is not a sourced pass");
  assert.equal(s.unanswered, 0);
  const empty = T.auditSummary(items, {});
  assert.equal(empty.unanswered, 3);
  assert.equal(empty.yes, 0);
});

/* ---- the FSSAI rules in force from 1 April 2026 --------------------------------------- */

/* The shipped rules with the published limits filled in and confirmed, as a user has them. */
function shipped(activityId, turnover, over) {
  const criteria = JSON.parse(JSON.stringify(R.CRITERIA));
  criteria[0].bands.forEach((b, i) => { b.upTo = R.CURRENT.turnover[i]; });
  Object.assign(criteria[0], { source: R.CURRENT.source, effectiveDate: R.CURRENT.effectiveDate, verified: true }, over || {});
  return T.determine({
    activityId, values: { turnover }, triggersOn: {}, activities: R.ACTIVITIES, criteria, triggers: [],
    current: R.CURRENT, kindSource: R.KIND_SOURCE
  });
}
const CRORE_1_5 = "15000000", OVER_1_5 = "15000000.01", CRORE_50 = "500000000", OVER_50 = "500000000.01";

test("the published limits: 1.5 crore and 50 crore, each inclusive", () => {
  assert.equal(shipped("restaurant", "3000000").tier, "registration", "above the old twelve lakh limit");
  assert.equal(shipped("restaurant", CRORE_1_5).tier, "registration");
  assert.equal(shipped("restaurant", OVER_1_5).tier, "state");
  assert.equal(shipped("restaurant", "300000000").tier, "state", "above the old twenty crore limit");
  assert.equal(shipped("restaurant", CRORE_50).tier, "state");
  assert.equal(shipped("restaurant", OVER_50).tier, "central");
  assert.equal(shipped("restaurant", CRORE_50).status, "determined");
});

test("a caterer is never told Registration is enough", () => {
  const small = shipped("caterer", "100000");
  assert.equal(small.tier, "state");
  assert.equal(small.status, "determined");
  assert.deepEqual(small.decisive, ["kind"]);
  assert.match(T.reason(small), /State Licence is the lowest tier/);
  assert.equal(shipped("caterer", CRORE_50).tier, "state");
  assert.equal(shipped("caterer", OVER_50).tier, "central");
});

test("dairies, makers and slaughterhouses are answered from turnover alone", () => {
  for (const id of ["dairy-unit", "manufacturer", "slaughterhouse"]) {
    assert.equal(shipped(id, CRORE_1_5).tier, "registration", id);
    assert.equal(shipped(id, OVER_1_5).tier, "state", id);
    assert.equal(shipped(id, OVER_50).tier, "central", id);
    assert.equal(shipped(id, OVER_1_5).status, "determined", id);
  }
});

test("where the official list is open, the verdict stays a draft and says so", () => {
  for (const [id, turnover, status] of [
    ["mill", CRORE_1_5, "draft"], ["mill", OVER_1_5, "determined"], ["mill", OVER_50, "determined"],
    ["hotel-star", CRORE_1_5, "draft"], ["hotel-star", OVER_1_5, "determined"], ["hotel-star", OVER_50, "draft"],
    ["canteen", OVER_1_5, "determined"], ["canteen", OVER_50, "draft"],
    ["homestay-kitchen", OVER_50, "draft"], ["hotel", OVER_50, "draft"]
  ]) {
    const v = shipped(id, turnover);
    assert.equal(v.tier, "state", id + " at " + turnover);
    assert.equal(v.status, status, id + " at " + turnover);
    if (status === "draft") {
      assert.equal(v.statusLabel, "DRAFT — confirm on FoSCoS");
      assert.ok(v.gaps.some((g) => /Confirm on FoSCoS/.test(g)));
    }
  }
  assert.equal(shipped("canteen", CRORE_1_5).tier, "registration");
  assert.equal(shipped("hotel", CRORE_1_5).tier, "registration");
});

test("a five star hotel is Central at any turnover, and even before one is entered", () => {
  assert.equal(shipped("hotel-five", "1").tier, "central");
  assert.equal(shipped("hotel-five", "").tier, "central");
  assert.equal(shipped("caterer", "").tier, null, "a lowest tier alone is not an answer");
});

test("limits saved from before 1 April 2026 still decide, but as an out-of-date draft", () => {
  const old = { bands: [{ upTo: 120000000, tier: "registration" }, { upTo: 20000000000, tier: "state" }], effectiveDate: "2020-10-01" };
  const v = shipped("restaurant", "3000000", old);
  assert.equal(v.tier, "state", "the saved figure is not changed silently");
  assert.equal(v.status, "draft");
  assert.equal(v.statusLabel, "DRAFT — saved limits out of date");
  assert.ok(v.gaps.some((g) => /out of date/.test(g)));
});

test("which saved limits count as out of date", () => {
  const c = (a, b, date) => ({ kind: "turnover", bands: [{ upTo: a }, { upTo: b }], effectiveDate: date });
  const [lo, hi] = R.CURRENT.turnover;
  assert.equal(T.isOutdated(c(lo, hi, ""), R.CURRENT), false, "the current limits");
  assert.equal(T.isOutdated(c(RS(1200000), RS(200000000), "2026-12-01"), R.CURRENT), true, "the replaced limits, whatever date was typed");
  assert.equal(T.isOutdated(c(RS(500000), hi, "2026-04-01"), R.CURRENT), true);
  assert.equal(T.isOutdated(c(RS(20000000), hi, "2026-04-02"), R.CURRENT), false, "a later amendment is the user's to record");
  assert.equal(T.isOutdated(c(null, null, ""), R.CURRENT), false, "blank is not out of date");
});

test("the board: no expiry date from 1 April 2026, the printed date before that", () => {
  assert.equal(T.validUpTo("2026-04-01", "", R.NO_EXPIRY), R.NO_EXPIRY.text);
  assert.equal(T.validUpTo("2026-03-31", "", R.NO_EXPIRY), "", "an older licence prints a date, so the board asks for it");
  assert.equal(T.validUpTo("", "", R.NO_EXPIRY), "");
  assert.equal(T.validUpTo("2024-01-01", "2028-12-31", R.NO_EXPIRY), "2028-12-31");
  assert.equal(T.validUpTo("2026-04-01", "2031-03-31", R.NO_EXPIRY), "2031-03-31", "a date copied from the certificate is not overruled");
});

test("no capacity criterion ships, and the fee line names an annual fee", () => {
  assert.deepEqual(R.CRITERIA.map((c) => c.id), ["turnover"]);
  const fee = R.APPLY.find((i) => i.id === "a-fee");
  assert.match(fee.text, /annual fee/);
  assert.notEqual(fee.text, R.APPLY_FEE.before);
});

/* ---- guards on the shipped data file --------------------------------------------------
   These fail the build if anyone ever fills in a threshold in advance, or marks shipped data verified,
   or flips the display board to "prescribed". That is the whole safety property of this tool.
   --------------------------------------------------------------------------------------- */

test("the shipped criteria are blank and nothing is verified", () => {
  assert.ok(R.CRITERIA.length > 0);
  for (const c of R.CRITERIA) {
    assert.equal(c.verified, false, c.id + " must ship unverified");
    assert.equal(c.source, "", c.id + " must ship with no source");
    assert.equal(c.effectiveDate, "", c.id + " must ship with no effective date");
    assert.equal(T.isLoaded(c), false, c.id + " must ship with no figures");
    assert.equal(T.isVerified(c), false);
    for (const b of c.bands) {
      assert.equal(b.upTo, null, c.id + ": every band must ship blank");
      assert.ok(b.lookFor && b.lookFor.length > 20, c.id + ": every blank band must say what to look up");
      assert.ok(R.TIER_ORDER.includes(b.tier));
    }
    assert.ok(R.TIER_ORDER.includes(c.above));
  }
});

test("the shipped data file ships no activity triggers", () => {
  assert.deepEqual(R.TRIGGERS, []);
  assert.match(R.TRIGGER_NOTE, /whatever their turnover/);
});

test("a shipped activity either names a rule set that exists or explains why it has none", () => {
  const sets = new Set(R.CRITERIA.map((c) => c.ruleset));
  for (const a of R.ACTIVITIES) {
    assert.ok(a.id && a.label, "activity needs id and label");
    if (a.ruleset) assert.ok(sets.has(a.ruleset), a.id + " points at a missing rule set");
    else assert.ok(a.why && a.why.length > 20, a.id + " has no rule and no explanation");
  }
  assert.ok(R.ACTIVITIES.some((a) => a.ruleset === null), "the no-rule path must be reachable from the UI");
});

test("the display board is marked as this tool's own layout, not the prescribed one", () => {
  assert.equal(R.BOARD.prescribed, false);
  assert.equal(R.BOARD.source, "");
  assert.match(R.BOARD.stamp, /NOT THE PRESCRIBED DISPLAY/);
  assert.match(R.BOARD.disclaimer, /prescribed by regulation/);
  assert.ok(R.BOARD.fields.length > 0);
  for (const f of R.BOARD.fields) assert.ok(f.id && f.label, "board field needs id and label");
});

test("every seeded hygiene and application item ships unsourced", () => {
  for (const it of R.HYGIENE) {
    assert.equal(it.src, "", it.id + " must ship unsourced");
    assert.equal(it.verified, false, it.id + " must ship unverified");
    assert.ok(it.area && it.text);
  }
  for (const it of R.APPLY) {
    assert.equal(it.src, "", it.id + " must ship unsourced");
    assert.equal(it.verified, false);
    assert.ok(it.tiers.every((t) => R.TIER_ORDER.includes(t)), it.id + " names an unknown tier");
  }
  assert.equal(T.auditSummary(R.HYGIENE, {}).unsourced, R.HYGIENE.length);
  assert.match(R.HYGIENE_SOURCE_NOTE, /does not reproduce them/);
  assert.match(R.APPLY_NOTE, /not the prescribed annexure/);
});

test("the data file asserts no fee amount, penalty or form number", () => {
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../assets/rules.js"), "utf8");
  const numbered = src.match(/\b(Rs\.?|₹)\s?\d|\bsection\s+\d|\bForm\s+[A-Z0-9]\b|\b\d+\s?(years?|months?)\b/gi);
  assert.equal(numbered, null, "found a figure that looks asserted: " + numbered);
});

test("tier ranks order registration below state below central", () => {
  assert.ok(T.rankOf("registration") < T.rankOf("state"));
  assert.ok(T.rankOf("state") < T.rankOf("central"));
  assert.equal(T.rankOf("nonsense"), 0);
  assert.equal(T.labelOf("central"), "Central Licence");
  for (const id of R.TIER_ORDER) assert.equal(R.TIERS[id].rank, T.rankOf(id));
  assert.match(R.TIER_SOURCE, /Food Safety and Standards Act, 2006/);
});

/* ---- found in review ------------------------------------------------------------------ */

test("a board never states today's worked-out tier for an older licence", () => {
  const verdict = { tier: "registration", status: "determined", statusLabel: "" };
  assert.equal(T.boardTier("", "2024-06-01", verdict, R.NO_EXPIRY), "");
  assert.equal(T.boardTier("", "2026-03-31", verdict, R.NO_EXPIRY), "");
  assert.equal(T.boardTier("", "2026-04-01", verdict, R.NO_EXPIRY), "Basic Registration");
  assert.equal(T.boardTier("state", "2024-06-01", verdict, R.NO_EXPIRY), "State Licence");
  assert.equal(T.boardTier("", "2026-04-01", { tier: "state", status: "draft", statusLabel: "DRAFT" }, R.NO_EXPIRY), "State Licence (DRAFT)");
  assert.equal(T.boardTier("", "", null, R.NO_EXPIRY), "");
});

test("an end date on a licence valid from 1 April 2026 is questioned, an older one is not", () => {
  assert.equal(T.endDateDoubtful("2026-04-01", "2031-03-31", R.NO_EXPIRY), true);
  assert.equal(T.endDateDoubtful("2026-03-31", "2031-03-30", R.NO_EXPIRY), false);
  assert.equal(T.endDateDoubtful("2026-04-01", "", R.NO_EXPIRY), false);
  assert.equal(T.endDateDoubtful("", "2031-03-31", R.NO_EXPIRY), false);
});

test("where turnover is capped, the reason does not call the top band a State Licence", () => {
  const v = shipped("canteen", "600000000");
  assert.equal(v.tier, "state");
  assert.match(T.reason(v), /no higher than State Licence/);
  assert.doesNotMatch(T.reason(v), /recorded as State Licence/);
});

test("the conditions note keeps apart the licences that come on top of a kitchen's own", () => {
  assert.match(R.TRIGGER_NOTE, /do not add them here/);
  assert.match(R.TRIGGER_NOTE, /listed on somebody else's.*does not need one/);
});
