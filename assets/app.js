/* fssai-licence-tier-display-kit — DOM wiring. All arithmetic and every judgement lives in
   tier.js; all data lives in rules.js. This file renders and stores, nothing else.
   State is kept in this browser's local storage. No network calls of any kind. */
(function () {
  "use strict";

  var KEY = "omsme-fssai-tier-v1";
  var $ = function (id) { return document.getElementById(id); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---- state ----------------------------------------------------------------------- */

  function fresh() {
    return {
      v: Rules.DATA_VERSION,
      activityId: "",
      fbo: "",
      values: { turnover: "" },
      criteria: clone(Rules.CRITERIA),
      triggers: [],
      triggersOn: {},
      apply: clone(Rules.APPLY),
      applyAnswers: {},
      hygiene: clone(Rules.HYGIENE),
      hygieneAnswers: {},
      board: {}
    };
  }

  var S = fresh();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var got = JSON.parse(raw);
      if (!got || got.v !== Rules.DATA_VERSION) return; // a different data version re-seeds
      S = Object.assign(fresh(), got);
    } catch (e) { /* unreadable storage: start fresh rather than half-loaded */ }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: run without saving */ }
  }

  var criterion = function (id) { return S.criteria.filter(function (c) { return c.id === id; })[0]; };
  var trigger = function (id) { return S.triggers.filter(function (t) { return t.id === id; })[0]; };
  function listOf(which) { return which === "apply" ? S.apply : S.hygiene; }
  function answersOf(which) { return which === "apply" ? S.applyAnswers : S.hygieneAnswers; }
  function item(which, id) { return listOf(which).filter(function (i) { return i.id === id; })[0]; }

  /* ---- rules that changed after something was saved ------------------------------------ */

  /* Saved state is never rewritten on load. Criteria this version has no rule for (the daily
     capacity limits of earlier versions) stay in the saved data and are not compared. */
  function knownCriteria() {
    return S.criteria.filter(function (c) { return Rules.CRITERIA.some(function (r) { return r.id === c.id; }); });
  }
  function retiredCriteria() {
    return S.criteria.filter(function (c) {
      return knownCriteria().indexOf(c) < 0 && (c.bands.some(function (b) { return b.upTo != null; }) || S.values[c.id]);
    });
  }
  function oldFeeItem() {
    return S.apply.filter(function (i) { return i.id === "a-fee" && i.text === Rules.APPLY_FEE.before; })[0];
  }
  function figures(c) {
    return c.bands.map(function (b) { return b.upTo == null ? "blank" : Tier.formatValue(b.upTo, c); }).join(" and ");
  }
  function currentFigures() { return Rules.CURRENT.turnover.map(Tier.formatINR).join(" and "); }

  function renderLawNotice() {
    var out = [];
    knownCriteria().forEach(function (c) {
      if (Tier.isOutdated(c, Rules.CURRENT)) {
        out.push("Your saved " + c.label.toLowerCase() + " limits (" + figures(c) + ") are out of date: since 1 April 2026 they are " +
          currentFigures() + ". The tier still uses your saved figures.");
      }
    });
    retiredCriteria().forEach(function (c) {
      out.push((c.bands.some(function (b) { return b.upTo != null; }) ? "Your saved capacity limits (" + figures(c) + ") are" : "The capacity you entered (" + S.values[c.id] + ") is") + " no longer used: since 1 April 2026 capacity does not decide the tier.");
    });
    if (oldFeeItem()) out.push("Your saved application checklist still speaks of a fee for “the period applied for”: since 1 April 2026 the fee is an annual one.");
    $("law-notice").hidden = out.length === 0;
    $("law-notice-list").innerHTML = out.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  }

  function fillLimits(c) {
    c.bands.forEach(function (b, i) { b.upTo = Rules.CURRENT.turnover[i]; });
    c.source = Rules.CURRENT.source;
    c.effectiveDate = Rules.CURRENT.effectiveDate;
    c.verified = false;
  }

  /* One action takes everything the notice names, and nothing else. The new limits still have
     to be confirmed. */
  function takeCurrent() {
    knownCriteria().forEach(function (c) { if (Tier.isOutdated(c, Rules.CURRENT)) fillLimits(c); });
    S.criteria = knownCriteria();
    delete S.values.capacity;
    var fee = oldFeeItem();
    if (fee) fee.text = Rules.APPLY_FEE.text;
    save();
    renderAll();
  }

  /* ---- 1 · business ------------------------------------------------------------------ */

  /* Options are built once: rebuilding a <select> while handling its own change event
     detaches the element the browser is mid-way through dispatching on. */
  function renderActivityOptions() {
    var opts = ['<option value="">— choose —</option>'];
    Rules.ACTIVITIES.forEach(function (a) {
      opts.push('<option value="' + esc(a.id) + '"' + (a.id === S.activityId ? " selected" : "") + ">" + esc(a.label) + "</option>");
    });
    $("activity").innerHTML = opts.join("");
  }

  function renderActivityNote() {
    var a = Rules.ACTIVITIES.filter(function (x) { return x.id === S.activityId; })[0];
    $("activity-note").innerHTML = !a ? "" : a.ruleset
      ? esc([a.floor && a.floor.text, a.note].filter(Boolean).join(" ") || "Turnover decides the tier for this kind of business.")
      : '<b class="bad-text">No criteria are loaded for this kind of business.</b> ' + esc(a.why || "");
    $("activity-note").className = a && !a.ruleset ? "fine warn" : "fine";
  }

  /* ---- 2 · thresholds ---------------------------------------------------------------- */

  function confirmHint(c) {
    var errs = Tier.verifyErrors(c);
    return errs.length ? "Cannot be confirmed yet — " + errs.join(", ") + "." : "";
  }

  function renderCriteria() {
    var out = [];
    knownCriteria().forEach(function (c) {
      var verified = Tier.isVerified(c);
      out.push('<div class="crit" data-crit="' + esc(c.id) + '">');
      out.push('<div class="crit-head"><h3>' + esc(c.label) + "</h3>" +
        '<span class="chip ' + (verified ? "ok" : "bad") + '">' + (verified ? "confirmed" : "unverified") + "</span></div>");
      out.push('<div class="btnrow tight" data-fill-row="' + esc(c.id) + '"' + (Tier.isCurrent(c, Rules.CURRENT) ? " hidden" : "") + '>' +
        '<button class="btn ghost" type="button" data-fill="' + esc(c.id) + '">Fill in FSSAI’s limits from 1 April 2026</button></div>');
      out.push('<p class="fine">In force since 1 April 2026: Registration up to and including ' + esc(Tier.formatINR(Rules.CURRENT.turnover[0])) +
        ", State Licence up to and including " + esc(Tier.formatINR(Rules.CURRENT.turnover[1])) + ', Central Licence above. <a href="' + esc(Rules.CURRENT.url) + '">' +
        esc(Rules.CURRENT.source) + "</a>.</p>");
      c.bands.forEach(function (b, i) {
        var shown = b.upTo == null ? "" : Tier.formatMinor(b.upTo, c.dp);
        out.push('<div class="field"><label for="band-' + esc(c.id) + "-" + i + '">' +
          "Up to and including — " + esc(Tier.labelOf(b.tier)) +
          '<span class="hint"> · ' + esc(b.lookFor || "") + "</span></label>" +
          '<div class="inp' + (c.unit === "INR" ? " has-pre" : "") + '">' +
          (c.unit === "INR" ? '<span class="pre">₹</span>' : "") +
          '<input type="text" inputmode="decimal" autocomplete="off" id="band-' + esc(c.id) + "-" + i + '" ' +
          'data-c="' + esc(c.id) + '" data-f="band' + i + '" value="' + esc(shown) + '" placeholder="not loaded"></div></div>');
      });
      out.push('<p class="fine">Above the last figure: <b>' + esc(Tier.labelOf(c.above)) + "</b>.</p>");
      out.push('<div class="row2"><div class="field"><label for="src-' + esc(c.id) + '">Where these figures come from</label>' +
        '<input type="text" id="src-' + esc(c.id) + '" data-c="' + esc(c.id) + '" data-f="source" maxlength="200" ' +
        'placeholder="regulation / amendment / notification" value="' + esc(c.source) + '"></div>' +
        '<div class="field"><label for="eff-' + esc(c.id) + '">Effective from</label>' +
        '<input type="date" id="eff-' + esc(c.id) + '" data-c="' + esc(c.id) + '" data-f="effectiveDate" value="' + esc(c.effectiveDate) + '"></div></div>');
      var errs = Tier.verifyErrors(c);
      out.push('<label class="tick"><input type="checkbox" data-c="' + esc(c.id) + '" data-f="verified"' +
        (c.verified ? " checked" : "") + (errs.length ? " disabled" : "") + "> " +
        "I have checked every figure above against the current regulation</label>");
      out.push('<p class="fine confirm-hint" data-hint="' + esc(c.id) + '">' + esc(confirmHint(c)) + "</p>");
      out.push("</div>");
    });
    $("criteria").innerHTML = out.join("");
  }

  function refreshConfirm(id) {
    var c = criterion(id);
    if (!c) return;
    var box = document.querySelector('[data-c="' + id + '"][data-f="verified"]');
    var hint = document.querySelector('[data-hint="' + id + '"]');
    var errs = Tier.verifyErrors(c);
    if (box) {
      box.disabled = errs.length > 0;
      if (errs.length && c.verified) { c.verified = false; box.checked = false; }
    }
    if (hint) hint.textContent = confirmHint(c);
    var fill = document.querySelector('[data-fill-row="' + id + '"]');
    if (fill) fill.hidden = Tier.isCurrent(c, Rules.CURRENT);
    var chip = document.querySelector('[data-crit="' + id + '"] .chip');
    if (chip) {
      var ok = Tier.isVerified(c);
      chip.className = "chip " + (ok ? "ok" : "bad");
      chip.textContent = ok ? "confirmed" : "unverified";
    }
  }

  /* ---- activity triggers -------------------------------------------------------------- */

  function renderTriggers() {
    $("trigger-note").innerHTML = esc(Rules.TRIGGER_NOTE) + ' <a href="' + esc(Rules.KIND_SOURCE.url) + '">Open the list</a>.';
    if (S.triggers.length === 0) {
      $("triggers").innerHTML = '<p class="fine">None added. An empty list is reported as <b>unchecked</b> in the verdict, not as clear.</p>';
      return;
    }
    var out = [];
    S.triggers.forEach(function (t) {
      var ok = !!(t.verified && String(t.source || "").trim() && String(t.effectiveDate || "").trim());
      out.push('<div class="crit trig">');
      out.push('<div class="crit-head"><label class="tick"><input type="checkbox" data-t="' + esc(t.id) + '" data-f="on"' +
        (S.triggersOn[t.id] ? " checked" : "") + "> applies to my business</label>" +
        '<span class="chip ' + (ok ? "ok" : "bad") + '">' + (ok ? "confirmed" : "unverified") + "</span>" +
        '<button class="btn ghost del" type="button" data-del-t="' + esc(t.id) + '">Remove</button></div>');
      out.push('<div class="field"><input type="text" aria-label="The condition" data-t="' + esc(t.id) + '" data-f="label" maxlength="160" ' +
        'placeholder="the condition, in the regulation’s terms" value="' + esc(t.label) + '"></div>');
      out.push('<div class="row3"><div class="field"><label>Tier it forces</label><select data-t="' + esc(t.id) + '" data-f="tier">' +
        '<option value="">— none set —</option>' +
        Rules.TIER_ORDER.map(function (id) {
          return '<option value="' + esc(id) + '"' + (t.tier === id ? " selected" : "") + ">" + esc(Rules.TIERS[id].label) + "</option>";
        }).join("") + "</select></div>" +
        '<div class="field"><label>Source</label><input type="text" data-t="' + esc(t.id) + '" data-f="source" maxlength="200" value="' + esc(t.source || "") + '"></div>' +
        '<div class="field"><label>Effective from</label><input type="date" data-t="' + esc(t.id) + '" data-f="effectiveDate" value="' + esc(t.effectiveDate || "") + '"></div></div>');
      out.push('<label class="tick"><input type="checkbox" data-t="' + esc(t.id) + '" data-f="verified"' + (t.verified ? " checked" : "") + "> " +
        "I have checked this condition against the current regulation</label>");
      out.push("</div>");
    });
    $("triggers").innerHTML = out.join("");
  }

  /* ---- 3 and 4 · checklists ------------------------------------------------------------ */

  var ANSWERS = [["", "— not answered —"], ["yes", "Yes"], ["no", "No"], ["na", "Not applicable"]];
  var PRINT_ANSWER = { "": "☐", yes: "Yes", no: "NO", na: "n/a" };

  function printRow(it, answer) {
    var sourced = !!(it.verified && String(it.src || "").trim());
    return '<span class="pbox' + (answer === "no" ? " pno" : "") + '">' + PRINT_ANSWER[answer] + "</span>" +
      '<span class="ptext">' + esc(it.text || "(blank item)") + "</span>" +
      '<span class="psrc">' + (sourced ? "Source: " + esc(it.src) : "unverified — this tool’s own wording, not quoted from the regulation") + "</span>";
  }

  function syncPrintRow(which, id) {
    var it = item(which, id);
    var host = document.querySelector('.chk[data-list="' + which + '"][data-item="' + id + '"] .chk-print');
    if (it && host) host.innerHTML = printRow(it, answersOf(which)[id] || "");
  }

  function renderChecklist(which) {
    var items = listOf(which), answers = answersOf(which);
    var tier = which === "apply" ? (lastVerdict && lastVerdict.tier) : null;
    var shown = which === "apply" && tier ? items.filter(function (i) { return !i.tiers || i.tiers.indexOf(tier) >= 0; }) : items;
    var out = [];
    var area = null;
    shown.forEach(function (it) {
      if (it.area && it.area !== area) { area = it.area; out.push('<li class="chk-area">' + esc(area) + "</li>"); }
      var sourced = !!(it.verified && String(it.src || "").trim());
      out.push('<li class="chk" data-list="' + which + '" data-item="' + esc(it.id) + '">');
      out.push('<select class="ans" data-list="' + which + '" data-i="' + esc(it.id) + '" data-f="answer" aria-label="Answer">' +
        ANSWERS.map(function (a) {
          return '<option value="' + a[0] + '"' + ((answers[it.id] || "") === a[0] ? " selected" : "") + ">" + a[1] + "</option>";
        }).join("") + "</select>");
      out.push('<div class="chk-body"><input class="chk-text" type="text" data-list="' + which + '" data-i="' + esc(it.id) +
        '" data-f="text" maxlength="400" value="' + esc(it.text) + '" aria-label="Checklist item">');
      out.push('<div class="chk-src"><input type="text" data-list="' + which + '" data-i="' + esc(it.id) + '" data-f="src" maxlength="200" ' +
        'placeholder="which requirement is this, and where did you read it?" value="' + esc(it.src || "") + '" aria-label="Source">' +
        '<label class="tick"><input type="checkbox" data-list="' + which + '" data-i="' + esc(it.id) + '" data-f="verified"' +
        (it.verified ? " checked" : "") + (String(it.src || "").trim() ? "" : " disabled") + "> sourced</label>" +
        '<span class="chip ' + (sourced ? "ok" : "bad") + '">' + (sourced ? "sourced" : "unverified") + "</span>" +
        '<button class="btn ghost del" type="button" data-del-i="' + esc(it.id) + '" data-list="' + which + '" aria-label="Remove item">&times;</button></div>');
      /* A printed input clips its own text, so print from a plain block instead. */
      out.push('<div class="chk-print">' + printRow(it, answers[it.id] || "") + "</div>");
      out.push("</div></li>");
    });
    $(which === "apply" ? "apply-list" : "hygiene-list").innerHTML = out.join("");
    if (which === "apply") {
      $("apply-note").textContent = Rules.APPLY_NOTE;
      $("apply-tier").innerHTML = tier
        ? "Showing the documents this list marks for <b>" + esc(Tier.labelOf(tier)) + "</b>" +
          (lastVerdict.status === "draft" ? " — and the tier itself is still a <b>DRAFT</b>." : ".")
        : "No tier worked out yet, so every document in the list is shown.";
    } else {
      $("hygiene-note").textContent = Rules.HYGIENE_SOURCE_NOTE;
      renderAudit();
    }
  }

  function renderAudit() {
    var s = Tier.auditSummary(S.hygiene, S.hygieneAnswers);
    $("audit-score").textContent = s.answered === 0 ? "—" : s.yes + " / " + (s.total - s.na) + " in place";
    var bits = [];
    if (s.unanswered) bits.push(s.unanswered + " not answered");
    if (s.no) bits.push("<b>" + s.no + " answered no</b>");
    if (s.na) bits.push(s.na + " not applicable");
    bits.push(s.unsourced + " of " + s.total + " items are <b>unverified</b> wording, not the regulation's");
    $("audit-sub").innerHTML = bits.join(" · ") +
      ". A self-assessment against your own checklist — not an inspection, and not a finding of compliance.";
  }

  /* ---- 5 · display board ---------------------------------------------------------------- */

  function renderBoardFields() {
    $("board-warning").innerHTML = "<strong>" + esc(Rules.BOARD.stamp) + ".</strong> " + esc(Rules.BOARD.disclaimer);
    var out = [];
    Rules.BOARD.fields.forEach(function (f) {
      var v = esc(S.board[f.id] || "");
      var hint = f.hint ? '<p class="fine">' + esc(f.hint) + "</p>" : "";
      if (f.derived) {
        out.push('<div class="field"><label for="b-' + esc(f.id) + '">' + esc(f.label) + '</label><select id="b-' + esc(f.id) + '" data-b="' + esc(f.id) + '">' +
          '<option value="">as worked out above, if valid from 1 April 2026 or later</option>' +
          Rules.TIER_ORDER.map(function (id) {
            return '<option value="' + esc(id) + '"' + (S.board[f.id] === id ? " selected" : "") + ">" + esc(Rules.TIERS[id].label) + "</option>";
          }).join("") + "</select>" + hint + "</div>");
        return;
      }
      out.push('<div class="field' + (f.multiline ? " wide" : "") + '"><label for="b-' + esc(f.id) + '">' + esc(f.label) +
        (f.required ? ' <span class="hint">' + (f.id === "validTo" ? "only if your certificate prints it" : "required on the board") + "</span>" : "") + "</label>" +
        (f.multiline
          ? '<textarea id="b-' + esc(f.id) + '" data-b="' + esc(f.id) + '" rows="2" maxlength="300">' + v + "</textarea>"
          : '<input type="' + (f.date ? "date" : "text") + '" id="b-' + esc(f.id) + '" data-b="' + esc(f.id) + '" maxlength="120" value="' + v + '">') +
        hint + "</div>");
    });
    $("board-fields").innerHTML = out.join("");
  }

  function boardValue(f) {
    if (f.id === "fbo" && !S.board.fbo) return S.fbo || "";
    if (f.id === "validTo") return Tier.validUpTo(S.board.validFrom, S.board.validTo, Rules.NO_EXPIRY);
    if (f.id === "tier") return Tier.boardTier(S.board.tier, S.board.validFrom, lastVerdict, Rules.NO_EXPIRY);
    return S.board[f.id] || "";
  }

  function renderBoard() {
    $("board-date-note").hidden = !Tier.endDateDoubtful(S.board.validFrom, S.board.validTo, Rules.NO_EXPIRY);
    var rows = Rules.BOARD.fields.map(function (f) {
      var v = boardValue(f);
      return '<tr><th>' + esc(f.label) + "</th><td" + (f.mono ? ' class="mono"' : "") + ">" +
        (v ? esc(v).replace(/\n/g, "<br>") : '<span class="blank">' + (f.required ? "to be filled in" : "—") + "</span>") + "</td></tr>";
    }).join("");
    $("board-preview").innerHTML =
      '<div class="board-stamp">' + esc(Rules.BOARD.stamp) + "</div>" +
      "<h2>" + esc(Rules.BOARD.title) + "</h2>" +
      '<table class="board-table">' + rows + "</table>" +
      '<ul class="board-notes">' + Rules.BOARD.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" +
      '<p class="board-foot">' + esc(Rules.BOARD.disclaimer) + " Produced by the Open MSME FSSAI licence tier &amp; display kit, layout " +
      esc(Rules.BOARD.version) + ".</p>";
  }

  /* ---- verdict --------------------------------------------------------------------------- */

  var lastVerdict = null, lastTierKey = null;

  function renderVerdict() {
    var v = Tier.determine({
      activityId: S.activityId,
      values: S.values,
      triggersOn: S.triggersOn,
      activities: Rules.ACTIVITIES,
      criteria: knownCriteria(),
      triggers: S.triggers,
      current: Rules.CURRENT,
      kindSource: Rules.KIND_SOURCE
    });
    lastVerdict = v;
    renderLawNotice();

    $("verdict").setAttribute("data-status", v.status);
    $("v-status").textContent = v.statusLabel;
    $("v-tier").textContent = v.tier ? Tier.labelOf(v.tier) : (v.status === "blocked" ? "Cannot say" : "—");
    var why = Tier.reason(v);
    $("v-reason").innerHTML = why
      ? "Because " + esc(why) + (v.status === "draft" ? (v.unverified.length
        ? " <b>These figures are not confirmed, so this is a draft, not a determination.</b>"
        : " <b>This is a draft, not a determination. See below.</b>") : "")
      : (v.status === "blocked" ? "This tool will not answer. See below." : "Choose your kind of business and enter a turnover.");

    var msgs = [];
    if (v.errors.length) msgs.push('<div class="note bad"><ul><li>' + v.errors.map(esc).join("</li><li>") + "</li></ul></div>");
    if (v.gaps.length) msgs.push('<div class="note"><b>Check before you rely on this:</b><ul><li>' + v.gaps.map(esc).join("</li><li>") + "</li></ul></div>");
    $("v-msgs").innerHTML = msgs.join("");

    var rows = v.lines.map(function (l) {
      var gives = l.tier
        ? esc(Tier.labelOf(l.tier)) + (l.verified ? "" : ' <span class="chip bad">unverified</span>')
        : '<span class="chip bad">' + (l.state === "error" ? "error" : l.state === "not-entered" ? "not entered" : "no figures loaded") + "</span>";
      return "<tr" + (l.decisive ? ' class="decisive"' : "") + "><td>" + esc(l.label) +
        (l.decisive ? ' <span class="chip ok">decisive</span>' : "") + "</td><td class=\"num\" data-l=\"You entered\">" +
        (l.enteredShown ? esc(l.enteredShown) : "—") + '</td><td data-l="Compared against">' + (l.comparedTo ? esc(l.comparedTo) : "—") +
        '</td><td data-l="Gives">' + gives + "</td></tr>";
    }).join("");
    $("v-rows").innerHTML = rows || '<tr><td colspan="4">Nothing compared yet.</td></tr>';

    var srcs = v.lines.filter(function (l) { return l.state === "compared"; }).map(function (l) {
      return esc(l.label) + ": " + (l.source ? esc(l.source) + (l.effectiveDate ? ", effective " + esc(l.effectiveDate) : "") : "<b>no source recorded</b>");
    });
    $("v-sources").innerHTML = srcs.length
      ? "Figures taken from — " + srcs.join(" · ") + ". " + esc(Rules.TIER_SOURCE)
      : esc(Rules.TIER_SOURCE);

    /* The application checklist filters by tier, so it has to follow the verdict. Only on a
       real change, or typing in a checklist item would re-render the field under the cursor. */
    var key = v.tier + "/" + v.status;
    if (key !== lastTierKey) { lastTierKey = key; renderChecklist("apply"); }
  }

  /* ---- events ------------------------------------------------------------------------------ */

  function onCriterionField(el) {
    var c = criterion(el.getAttribute("data-c"));
    if (!c) return;
    var f = el.getAttribute("data-f");
    if (f === "verified") { c.verified = el.checked; }
    else if (f === "source" || f === "effectiveDate") { c[f] = el.value; }
    else if (/^band\d+$/.test(f)) {
      var i = Number(f.slice(4));
      var p = Tier.parseMinor(el.value, c.dp);
      c.bands[i].upTo = p.empty || p.error ? null : p.minor;
      el.setAttribute("aria-invalid", p.error ? "true" : "false");
      el.title = p.error || "";
    }
    refreshConfirm(c.id);
  }

  function onTriggerField(el) {
    var t = trigger(el.getAttribute("data-t"));
    if (!t) return;
    var f = el.getAttribute("data-f");
    if (f === "on") S.triggersOn[t.id] = el.checked;
    else if (f === "verified") t.verified = el.checked;
    else t[f] = el.value;
  }

  function onItemField(el) {
    var which = el.getAttribute("data-list");
    var it = item(which, el.getAttribute("data-i"));
    if (!it) return;
    var f = el.getAttribute("data-f");
    if (f === "answer") answersOf(which)[it.id] = el.value;
    else if (f === "verified") it.verified = el.checked;
    else it[f] = el.value;
    syncPrintRow(which, it.id);
  }

  function handle(e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    if (el === $("activity")) { S.activityId = el.value; renderActivityNote(); }
    else if (el === $("fbo-name")) { S.fbo = el.value; renderBoard(); }
    else if (el === $("v-turnover")) S.values.turnover = el.value;
    else if (el.hasAttribute("data-c")) onCriterionField(el);
    else if (el.hasAttribute("data-t")) onTriggerField(el);
    else if (el.hasAttribute("data-i")) onItemField(el);
    else if (el.hasAttribute("data-b")) { S.board[el.getAttribute("data-b")] = el.value; renderBoard(); }
    else return;

    save();
    renderVerdict();
    if (el.hasAttribute("data-i") && el.getAttribute("data-list") === "hygiene") {
      renderAudit();
      if (el.getAttribute("data-f") === "src") {
        var box = document.querySelector('[data-i="' + el.getAttribute("data-i") + '"][data-f="verified"]');
        if (box) box.disabled = !String(el.value).trim();
      }
    }
    if (el.getAttribute && el.getAttribute("data-f") === "verified" && el.hasAttribute("data-i")) renderChecklist(el.getAttribute("data-list"));
    if (el.hasAttribute("data-t") && (el.getAttribute("data-f") === "verified" || el.getAttribute("data-f") === "tier")) renderTriggers();
    if (el === $("activity")) renderChecklist("apply");
    renderBoard();
  }

  document.addEventListener("input", handle);
  document.addEventListener("change", handle);

  document.addEventListener("click", function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    var fillId = el.getAttribute("data-fill");
    if (fillId) { fillLimits(criterion(fillId)); save(); renderAll(); return; }
    var delT = el.getAttribute("data-del-t");
    if (delT) {
      S.triggers = S.triggers.filter(function (t) { return t.id !== delT; });
      delete S.triggersOn[delT];
      save(); renderTriggers(); renderVerdict(); return;
    }
    var delI = el.getAttribute("data-del-i");
    if (delI) {
      var which = el.getAttribute("data-list");
      if (which === "apply") S.apply = S.apply.filter(function (i) { return i.id !== delI; });
      else S.hygiene = S.hygiene.filter(function (i) { return i.id !== delI; });
      delete answersOf(which)[delI];
      save(); renderChecklist(which); return;
    }
  });

  function uid(p) { return p + "-" + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36); }

  $("take-current").addEventListener("click", takeCurrent);
  $("add-trigger").addEventListener("click", function () {
    S.triggers.push({ id: uid("t"), label: "", tier: null, source: "", effectiveDate: "", verified: false });
    save(); renderTriggers(); renderVerdict();
  });
  $("add-apply").addEventListener("click", function () {
    S.apply.push({ id: uid("a"), text: "", tiers: Rules.TIER_ORDER.slice(), src: "", verified: false });
    save(); renderChecklist("apply");
  });
  $("add-hygiene").addEventListener("click", function () {
    S.hygiene.push({ id: uid("h"), area: "Added by me", text: "", src: "", verified: false });
    save(); renderChecklist("hygiene");
  });

  $("reset-all").addEventListener("click", function () {
    if (!window.confirm("Clear every figure, source, answer and board field saved in this browser?")) return;
    S = fresh();
    try { localStorage.removeItem(KEY); } catch (e) { /* nothing saved to remove */ }
    renderAll();
  });

  /* Export / import: a plain JSON file on the user's disk. No upload, no network. */
  $("export").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "fssai-licence-thresholds.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
  });

  $("import").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var got = JSON.parse(String(r.result));
        if (!got || got.v !== Rules.DATA_VERSION) throw new Error("this file was written by a different version of the data file (" + (got && got.v) + ")");
        S = Object.assign(fresh(), got);
        save(); renderAll();
      } catch (err) {
        window.alert("Could not read that file: " + err.message + ". Nothing was changed.");
      }
      e.target.value = "";
    };
    r.onerror = function () { window.alert("Could not read that file. Nothing was changed."); e.target.value = ""; };
    r.readAsText(f);
  });

  /* Print one artifact at a time: the stylesheet hides everything but [data-print]'s target. */
  function printAs(what) {
    document.body.setAttribute("data-print", what);
    window.print();
  }
  window.addEventListener("afterprint", function () { document.body.removeAttribute("data-print"); });
  $("print-board").addEventListener("click", function () { printAs("board"); });
  $("print-apply").addEventListener("click", function () { printAs("apply"); });
  $("print-hygiene").addEventListener("click", function () { printAs("hygiene"); });
  $("print-verdict").addEventListener("click", function () { printAs("verdict"); });

  /* ---- boot --------------------------------------------------------------------------------- */

  function renderAll() {
    renderActivityOptions();
    renderActivityNote();
    renderCriteria();
    renderTriggers();
    renderVerdict();
    renderChecklist("apply");
    renderChecklist("hygiene");
    renderBoardFields();
    renderBoard();
    $("fbo-name").value = S.fbo;
    $("v-turnover").value = S.values.turnover;
  }

  load();
  renderAll();
})();
