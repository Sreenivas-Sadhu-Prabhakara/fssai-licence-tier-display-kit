/* fssai-licence-tier-display-kit — the engine. Pure functions: no DOM, no storage, no network.
 *
 * It decides nothing on its own. Every figure it compares against comes from rules.js, which
 * ships blank, and a figure counts only once the operator has recorded a source and an
 * effective date for it and confirmed it. Until then the verdict is stamped DRAFT and is not
 * a determination. Money and capacity are integers in minor units — never binary floats.
 *
 * Loaded as a browser global (window.Tier) and as a CommonJS module for node --test.
 */
(function (root) {
  "use strict";

  var RANK = { registration: 1, state: 2, central: 3 };
  var LABEL = { registration: "Basic Registration", state: "State Licence", central: "Central Licence" };

  function rankOf(tierId) { return RANK[tierId] || 0; }
  function labelOf(tierId) { return LABEL[tierId] || String(tierId); }

  /* ---- exact decimal parsing -------------------------------------------------------- */

  /* Text -> integer minor units (paise for money at dp 2, thousandths for capacity at dp 3).
     String surgery only, so 12,00,000.07 is exactly 120000007 paise and never 120000006.99…
     Returns {minor, empty, error}; exactly one of minor / empty / error is meaningful. */
  function parseMinor(text, dp) {
    var raw = String(text == null ? "" : text).trim();
    var s = raw.replace(/[,\s₹]/g, "");
    if (s === "") return { minor: null, empty: true, error: null };
    if (!/^\d+(\.\d+)?$/.test(s)) {
      return { minor: null, empty: false, error: "“" + raw + "” is not a number. Enter digits only, no minus sign." };
    }
    var parts = s.split(".");
    var frac = parts[1] || "";
    if (frac.length > dp) {
      return {
        minor: null, empty: false,
        error: "“" + raw + "” has more than " + dp + " decimal place" + (dp === 1 ? "" : "s") + "."
      };
    }
    var digits = (parts[0] + (frac + "0000000000").slice(0, dp)).replace(/^0+(?=\d)/, "");
    if (digits.length > 15) return { minor: null, empty: false, error: "“" + raw + "” is too large for this tool to hold exactly." };
    return { minor: Number(digits), empty: false, error: null };
  }

  function formatMinor(minor, dp) {
    if (minor == null) return "";
    var s = String(minor);
    if (dp === 0) return s;
    while (s.length <= dp) s = "0" + s;
    return s.slice(0, s.length - dp) + "." + s.slice(s.length - dp);
  }

  /* Indian grouping: last three digits, then pairs. 120000007 paise -> 12,00,000.07 */
  function groupIndian(intStr) {
    if (intStr.length <= 3) return intStr;
    var head = intStr.slice(0, intStr.length - 3), tail = intStr.slice(intStr.length - 3), out = [];
    while (head.length > 2) { out.unshift(head.slice(-2)); head = head.slice(0, -2); }
    if (head) out.unshift(head);
    return out.join(",") + "," + tail;
  }

  function formatINR(paise) {
    if (paise == null) return "";
    var s = formatMinor(paise, 2).split(".");
    return "₹" + groupIndian(s[0]) + "." + s[1];
  }

  function formatValue(minor, criterion) {
    if (minor == null) return "";
    if (criterion.unit === "INR") return formatINR(minor);
    var n = formatMinor(minor, criterion.dp).replace(/\.?0+$/, "");
    return criterion.unit ? n + " " + criterion.unit : n;
  }

  /* ---- criterion state -------------------------------------------------------------- */

  function isLoaded(criterion) {
    return criterion.bands.length > 0 && criterion.bands.every(function (b) { return b.upTo != null; });
  }

  /* What still stands between this criterion and being usable as a determination.
     Confirming is structurally gated on citing: no source or no effective date, no tick. */
  function verifyErrors(criterion) {
    var out = [];
    if (!isLoaded(criterion)) out.push("every figure must be entered");
    if (!String(criterion.source || "").trim()) out.push("the source must be named");
    if (!String(criterion.effectiveDate || "").trim()) out.push("the effective date must be given");
    return out;
  }

  function isVerified(criterion) {
    return criterion.verified === true && verifyErrors(criterion).length === 0;
  }

  /* Ascending bands, upper bound inclusive: value <= upTo wins that band, otherwise `above`.
     "Up to and including X" and "exceeding X" are the same X, so there is nothing to guess. */
  function bandFor(criterion, minor) {
    for (var i = 0; i < criterion.bands.length; i++) {
      if (minor <= criterion.bands[i].upTo) {
        return {
          tier: criterion.bands[i].tier,
          comparedTo: "at or below " + formatValue(criterion.bands[i].upTo, criterion),
          index: i
        };
      }
    }
    var last = criterion.bands[criterion.bands.length - 1];
    return { tier: criterion.above, comparedTo: "above " + formatValue(last.upTo, criterion), index: criterion.bands.length };
  }

  /* Bands must be strictly ascending or the comparison is meaningless. */
  function bandOrderError(criterion) {
    for (var i = 1; i < criterion.bands.length; i++) {
      var p = criterion.bands[i - 1].upTo, c = criterion.bands[i].upTo;
      if (p != null && c != null && c <= p) {
        return criterion.label + ": each figure must be larger than the one before it.";
      }
    }
    return null;
  }

  /* ---- the verdict ------------------------------------------------------------------ */

  /* input = {
       activityId, values: {<criterionId>: "<text>"}, triggersOn: {<triggerId>: true},
       activities, criteria, triggers
     }
     Returns a verdict whose status is one of:
       "none"       nothing to go on — show no tier at all
       "blocked"    something failed and the tool will not answer (bad input, no rule loaded)
       "draft"      a tier follows from the figures, but a figure is unverified
       "determined" every figure the answer rests on is sourced, dated and confirmed  */
  function determine(input) {
    var activities = input.activities || [];
    var criteria = input.criteria || [];
    var triggers = input.triggers || [];
    var values = input.values || {};
    var on = input.triggersOn || {};

    var v = {
      status: "none", tier: null, tierLabel: null, statusLabel: "",
      activity: null, lines: [], gaps: [], errors: [], unverified: [], decisive: []
    };

    var activity = null;
    for (var i = 0; i < activities.length; i++) if (activities[i].id === input.activityId) activity = activities[i];
    v.activity = activity;

    if (!activity) {
      v.gaps.push("No kind of food business chosen yet.");
      v.statusLabel = "No tier — nothing entered";
      return v;
    }

    if (!activity.ruleset) {
      v.status = "blocked";
      v.statusLabel = "No rule loaded — this tool cannot tell you the tier";
      v.errors.push(
        "This tool has no criteria loaded for “" + activity.label + "”." +
        (activity.why ? " " + activity.why : "") +
        " It will not fall back to another activity's figures: read the criterion for your kind of business off the regulation."
      );
      return v;
    }

    var applicable = criteria.filter(function (c) { return c.ruleset === activity.ruleset; });
    if (applicable.length === 0) {
      v.status = "blocked";
      v.statusLabel = "No rule loaded — this tool cannot tell you the tier";
      v.errors.push("No criteria are loaded for the “" + activity.ruleset + "” rule set.");
      return v;
    }

    var contributors = [];

    applicable.forEach(function (c) {
      var parsed = parseMinor(values[c.id], c.dp);
      var line = {
        criterionId: c.id, label: c.label, kind: c.kind, unit: c.unit,
        enteredText: String(values[c.id] == null ? "" : values[c.id]).trim(),
        entered: null, enteredShown: "", tier: null, comparedTo: "", decisive: false,
        verified: isVerified(c), source: c.source || "", effectiveDate: c.effectiveDate || "",
        loaded: isLoaded(c), state: ""
      };

      if (parsed.error) {
        v.errors.push(c.label + ": " + parsed.error);
        line.state = "error";
        v.lines.push(line);
        return;
      }
      var orderErr = bandOrderError(c);
      if (orderErr) {
        v.errors.push(orderErr);
        line.state = "error";
        v.lines.push(line);
        return;
      }
      if (parsed.empty) {
        line.state = "not-entered";
        v.gaps.push(c.label + " is not entered. If this criterion applies to you, the tier below may be too low.");
        v.lines.push(line);
        return;
      }
      line.entered = parsed.minor;
      line.enteredShown = formatValue(parsed.minor, c);
      if (!line.loaded) {
        line.state = "no-figures";
        v.gaps.push("No figures are loaded for " + c.label + ", so your " + line.enteredShown + " was not compared against anything.");
        v.lines.push(line);
        return;
      }
      var b = bandFor(c, parsed.minor);
      line.tier = b.tier;
      line.tierLabel = labelOf(b.tier);
      line.comparedTo = b.comparedTo;
      line.state = "compared";
      if (!line.verified) v.unverified.push(c.label);
      v.lines.push(line);
      contributors.push(line);
    });

    triggers.forEach(function (t) {
      if (!on[t.id]) return;
      var line = {
        criterionId: t.id, label: t.label, kind: "activity", unit: "",
        enteredText: "yes", entered: null, enteredShown: "applies to this business",
        tier: t.tier || null, tierLabel: t.tier ? labelOf(t.tier) : null,
        comparedTo: "condition applies", decisive: false,
        verified: !!(t.verified && String(t.source || "").trim() && String(t.effectiveDate || "").trim()),
        source: t.source || "", effectiveDate: t.effectiveDate || "", loaded: !!t.tier, state: "compared"
      };
      if (!t.tier) {
        line.state = "no-figures";
        v.gaps.push("“" + t.label + "” is ticked but no tier is set for it.");
        v.lines.push(line);
        return;
      }
      if (!line.verified) v.unverified.push(t.label);
      v.lines.push(line);
      contributors.push(line);
    });

    if (triggers.length === 0) {
      v.gaps.push(
        "No activity-based triggers are loaded. Some food businesses need a Central Licence " +
        "whatever their turnover; this tool ships none of those conditions, so an empty list here " +
        "means unchecked, not clear."
      );
    }

    if (v.errors.length > 0) {
      v.status = "blocked";
      v.statusLabel = "Cannot answer — fix the input above";
      return v;
    }

    if (contributors.length === 0) {
      v.status = "none";
      v.statusLabel = "No tier — nothing to compare yet";
      return v;
    }

    var best = 0;
    contributors.forEach(function (l) { if (rankOf(l.tier) > best) best = rankOf(l.tier); });
    contributors.forEach(function (l) {
      if (rankOf(l.tier) === best) { l.decisive = true; v.decisive.push(l.criterionId); }
    });
    for (var k in RANK) if (RANK[k] === best) v.tier = k;
    v.tierLabel = labelOf(v.tier);

    var unverifiedContributors = contributors.filter(function (l) { return !l.verified; });
    if (unverifiedContributors.length > 0) {
      v.status = "draft";
      v.statusLabel = "DRAFT — thresholds not verified";
    } else {
      v.status = "determined";
      v.statusLabel = "Tier from the figures you verified";
    }
    return v;
  }

  /* One sentence naming the rule the answer rests on, for the verdict and for print. */
  function reason(verdict) {
    if (verdict.status === "none" || verdict.status === "blocked" || !verdict.tier) return "";
    var d = verdict.lines.filter(function (l) { return l.decisive; });
    return d.map(function (l) {
      return l.kind === "activity"
        ? l.label + " applies, which this tool has recorded as requiring " + labelOf(l.tier)
        : l.label + " of " + l.enteredShown + " is " + l.comparedTo + ", which this tool has recorded as " + labelOf(l.tier);
    }).join("; and ") + ".";
  }

  /* Checklist scoring. An unverified item is never counted as a pass — it is counted, and
     reported, separately, so a full-looking score cannot be mistaken for a clean inspection. */
  function auditSummary(items, state) {
    state = state || {};
    var s = { total: items.length, yes: 0, no: 0, na: 0, unanswered: 0, unsourced: 0, sourcedYes: 0 };
    items.forEach(function (it) {
      var a = state[it.id] || "";
      if (a === "yes") s.yes++;
      else if (a === "no") s.no++;
      else if (a === "na") s.na++;
      else s.unanswered++;
      var sourced = !!(it.verified && String(it.src || "").trim());
      if (!sourced) s.unsourced++;
      else if (a === "yes") s.sourcedYes++;
    });
    s.answered = s.yes + s.no + s.na;
    return s;
  }

  var api = {
    RANK: RANK, rankOf: rankOf, labelOf: labelOf,
    parseMinor: parseMinor, formatMinor: formatMinor, formatINR: formatINR,
    groupIndian: groupIndian, formatValue: formatValue,
    isLoaded: isLoaded, isVerified: isVerified, verifyErrors: verifyErrors,
    bandFor: bandFor, bandOrderError: bandOrderError,
    determine: determine, reason: reason, auditSummary: auditSummary
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Tier = api;
})(typeof self !== "undefined" ? self : this);
