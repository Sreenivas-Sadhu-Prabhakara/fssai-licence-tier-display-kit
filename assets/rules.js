/* fssai-licence-tier-display-kit — THE data file.
 *
 * Every threshold, every board field and every checklist item this tool knows about lives
 * in this one file. The criteria ship blank. CURRENT holds the turnover limits FSSAI
 * published, with the source and the effective date; they are used only when you press the
 * button that fills them in, and count only once you confirm them. Until you do, the tool
 * refuses to call its answer a determination (see tier.js).
 *
 * Loaded as a browser global (window.Rules) and as a CommonJS module for node --test.
 */
(function (root) {
  "use strict";

  var DATA_VERSION = "rules-v1";

  /* The three tiers. The Food Safety and Standards Act, 2006 and the Food Safety and
     Standards (Licensing and Registration of Food Businesses) Regulations, 2011 made under
     it set up a registration-or-licence structure with a State and a Central licensing
     authority. These are the tier NAMES, which is all that is asserted here: which tier a
     given business falls in is decided by the criteria and the kind of business. */
  var TIERS = {
    registration: { id: "registration", rank: 1, label: "Basic Registration", short: "Registration" },
    state: { id: "state", rank: 2, label: "State Licence", short: "State" },
    central: { id: "central", rank: 3, label: "Central Licence", short: "Central" }
  };

  var TIER_SOURCE =
    "Food Safety and Standards Act, 2006 and the Food Safety and Standards (Licensing and " +
    "Registration of Food Businesses) Regulations, 2011 made under it, as amended on " +
    "10 March 2026 — registration, State licence and Central licence.";

  var TIER_ORDER = ["registration", "state", "central"];

  /* ---------------------------------------------------------------------------
     CRITERIA — the figures that decide the tier. Shipped with every value null.

     A band means: value <= upTo  =>  this band's tier. Bands run in ascending order
     and `above` is the tier when the value exceeds the last band. Writing a band as
     "up to and including X" covers a regulation worded "exceeding X" too — you enter
     the same X either way, so there is no inclusive/exclusive guess to make.

     Turnover is the only one. Until 31 March 2026 daily capacity limits counted too; the
     FSSAI order of 13 March 2026 (CURRENT.source) replaced them from 1 April 2026.
     --------------------------------------------------------------------------- */
  var CRITERIA = [
    {
      id: "turnover",
      ruleset: "general",
      kind: "turnover",
      label: "Annual turnover",
      unit: "INR",
      dp: 2,
      bands: [
        {
          upTo: null,
          tier: "registration",
          lookFor: "Upper annual-turnover limit for basic Registration (petty food business operator). In rupees."
        },
        {
          upTo: null,
          tier: "state",
          lookFor: "Upper annual-turnover limit for a State Licence. Above this figure a Central Licence applies. In rupees."
        }
      ],
      above: "central",
      source: "",
      effectiveDate: "",
      verified: false
    }
  ];

  /* The turnover limits in force: Registration up to one and a half crore rupees, State Licence
     up to fifty crore, Central above. In paise. FSSAI order dated 13 March 2026, effective
     1 April 2026, which replaces every earlier threshold or criterion. */
  var CURRENT = {
    turnover: [1500000000, 50000000000],
    source: "FSSAI order of 13 March 2026, F. No. RCD-01002/1/2021-Regulatory-FSSAI-Part(1)",
    url: "https://www.fssai.gov.in/upload/advisories/2026/03/69b4054bb6cd6Order%20dated%2013thMarch2026_Revised%20Turnover%20threshold.pdf",
    effectiveDate: "2026-04-01",
    /* The limits before that date: twelve lakh and twenty crore rupees. Kept only to
       recognise them in figures saved earlier. */
    before: [120000000, 20000000000]
  };

  /* Kinds of business with their own rule. FoSCoS list of kinds of business, updated on
     1 April 2026. */
  var KIND_SOURCE = {
    source: "FoSCoS kind of business list, updated 1 April 2026",
    url: "https://foscos.fssai.gov.in/assets/docs/Revised_2ndApril2026KindofBusinessEligibility.pdf",
    effectiveDate: "2026-04-01"
  };

  var NO_CENTRAL = {
    tier: "state", open: true,
    text: "The FoSCoS list shows no Central Licence for size for this kind of business, but the order of 13 March 2026 puts turnover this high under one. Confirm on FoSCoS which applies."
  };

  /* Activity types.
     `floor` is the lowest tier for that kind of business whatever the turnover.
     `cap` is the highest tier that turnover alone can give it.
     `open: true` means the official list can be read more than one way there: the verdict
     stays a draft and says so.
     `ruleset: null` means this tool has NO criteria for that kind of business — the tool says
     so and refuses to guess, it does not fall back to the general turnover bands. */
  var ACTIVITIES = [
    {
      id: "caterer", label: "Caterer / outdoor catering / mid-day meal caterer", ruleset: "general",
      floor: { tier: "state", text: "A caterer needs at least a State Licence, however small the turnover. Registration is not open to caterers." },
      note: "At a railway station or in a Central Government establishment it is different: see the conditions below."
    },
    {
      id: "cloud-kitchen", label: "Cloud kitchen (delivery only)", ruleset: "general",
      note: "Turnover decides the tier. Being listed on a platform such as Swiggy or Zomato does not change it."
    },
    {
      id: "restaurant", label: "Restaurant / small-hotel F&B outlet", ruleset: "general",
      note: "If you run the hotel itself, pick one of the hotel kinds instead: star hotels have their own rule."
    },
    { id: "hotel", label: "Hotel without a star rating", ruleset: "general", cap: NO_CENTRAL },
    {
      id: "hotel-star", label: "Hotel, one to four star", ruleset: "general", cap: NO_CENTRAL,
      floor: {
        tier: "state", open: true,
        text: "The FoSCoS list gives hotels up to four stars a State Licence, and small hotels a Registration. It does not say which applies to a small star hotel. Confirm on FoSCoS."
      }
    },
    {
      id: "hotel-five", label: "Hotel, five star or above", ruleset: "general",
      floor: { tier: "central", text: "A hotel of five stars or above needs a Central Licence at any turnover." }
    },
    { id: "homestay-kitchen", label: "Homestay or guest-house kitchen", ruleset: "general", cap: NO_CENTRAL },
    { id: "canteen", label: "Institutional canteen or mess", ruleset: "general", cap: NO_CENTRAL },
    { id: "dairy-unit", label: "Milk chilling or dairy processing unit", ruleset: "general" },
    {
      id: "manufacturer", label: "Food manufacturing or processing unit", ruleset: "general",
      note: "If you make proprietary food, health supplements or nutraceuticals, non-specified food or Ayurveda Aahara, or irradiate food, you need a Central Licence at any turnover: add that as a condition below."
    },
    {
      id: "mill", label: "Grain, cereal or pulse mill", ruleset: "general",
      floor: {
        tier: "state", open: true,
        text: "The FoSCoS list gives mills a State Licence without any limit on turnover, but its Registration row makes no exception for small mills. Confirm on FoSCoS."
      },
      cap: { tier: "state", text: "A mill takes a State Licence with no upper turnover limit." }
    },
    { id: "slaughterhouse", label: "Meat processing or slaughterhouse", ruleset: "general" },
    {
      id: "other", label: "Something else", ruleset: null,
      why: "Look up your kind of business on the FoSCoS list: some kinds have their own rule."
    }
  ];

  /* Activity-based triggers: conditions that force a tier whatever the turnover is. Shipped
     EMPTY on purpose: the note names what the FoSCoS list holds, and you add what applies to
     you. An empty list is reported as a gap in every verdict — it is never read as
     "no trigger applies".
     The two licences that come on top of the kitchen's own are kept apart, because ticking them
     here would hide the kitchen's own tier. FSSAI licensing FAQ of 21 July 2022, questions 31,
     80 and 117
     (https://www.fssai.gov.in/upload/uploadfiles/files/FAQs_Licensing_Registration_26_07_2022.pdf). */
  var TRIGGERS = [];

  var TRIGGER_NOTE =
    "Some food businesses need a Central Licence whatever their turnover. The FoSCoS kind of " +
    "business list (updated 1 April 2026) names importers, trader exporters, makers " +
    "of an export product that does not meet FSSAI standards, export oriented units, proprietary " +
    "food, supplements and nutraceuticals, non-specified food, Ayurveda Aahara, food irradiation, " +
    "and premises in an airport or seaport. Food service at railway stations and in Central " +
    "Government establishments goes to the Central authority at every size: as a Registration in " +
    "the lower turnover band, as a licence above it. Add each condition that applies to you, with " +
    "its source. Two Central Licences come on top of each kitchen's own, so do not add them here: " +
    "one for the head office of a business in two or more states, and one for selling food on your " +
    "own website, app or platform. Being listed on somebody else's, such as Swiggy or Zomato, does " +
    "not need one.";

  /* ---------------------------------------------------------------------------
     DISPLAY BOARD — this tool's own working layout. NOT the prescribed display.
     The prescribed content and format of a licence display are set by regulation; they are
     not reproduced here and nothing below should be taken for them. Keep this the only place
     the layout is defined.
     --------------------------------------------------------------------------- */
  var BOARD = {
    version: "board-layout-v2",
    prescribed: false,
    source: "",
    stamp: "THIS TOOL'S OWN WORKING LAYOUT — NOT THE PRESCRIBED DISPLAY",
    disclaimer:
      "The content and format of a mandatory licence display are prescribed by regulation. " +
      "This layout is this tool's own and has not been checked against the prescribed display. " +
      "Check it against the current regulation, or against the display format your licensing " +
      "authority publishes, before you put anything on a wall.",
    title: "Food business — licence particulars",
    fields: [
      { id: "fbo", label: "Name of the food business operator", required: true },
      { id: "brand", label: "Trade / brand name of the premises", required: false },
      { id: "address", label: "Address of the licensed premises", required: true, multiline: true },
      { id: "licenceNo", label: "Licence / registration number", required: true, mono: true },
      {
        id: "tier", label: "Licence tier held", required: true, derived: true,
        hint: "As printed on your certificate. An older licence keeps its tier until you move it on FoSCoS, even if the tier worked out above is now a lower one."
      },
      { id: "validFrom", label: "Valid from", required: true, date: true },
      {
        id: "validTo", label: "Valid up to", required: true, date: true,
        hint: "A licence issued on or after 1 April 2026 has no expiry date: leave this empty and the board says so. If yours is older, check its status and the annual fee due date on FoSCoS before the printed date."
      },
      { id: "categories", label: "Kind of food business carried on", required: false, multiline: true },
      { id: "fsSupervisor", label: "Person responsible for food safety at the premises", required: false },
      { id: "grievance", label: "Where a customer can complain", required: false, multiline: true }
    ],
    notes: [
      "Copy every particular from the licence or registration certificate itself. Do not type a number from memory.",
      "A display board does not replace the licence certificate, which the regulation may require to be displayed in its own right.",
      "The official FSSAI logo and licence number format are not reproduced by this tool."
    ]
  };

  /* A licence or registration issued on or after this date has no expiry date: it stays valid
     until it is suspended, cancelled or surrendered. Regulation 2.1.7 as replaced on
     10 March 2026 (https://taxguru.in/?p=1031206) and the FSSAI FAQ of 27 March 2026,
     questions 4 and 12
     (https://www.fssai.gov.in/upload/advisories/2026/03/69c6a23234827order_27032026.pdf). */
  var NO_EXPIRY = {
    from: "2026-04-01",
    text: "No expiry date. Valid until suspended, cancelled or surrendered."
  };

  /* ---------------------------------------------------------------------------
     HYGIENE SELF-AUDIT — a working checklist, not the regulation's list.
     Hygienic and sanitary practices for food businesses are set out in the schedules to the
     Food Safety and Standards (Licensing and Registration of Food Businesses) Regulations,
     2011. Those schedules are NOT transcribed here. Each item below is general food-hygiene
     practice, written by this tool, with `src` empty = unverified. Replace each with the
     actual requirement that applies to you, record where you got it, and tick "sourced".
     --------------------------------------------------------------------------- */
  var HYGIENE = [
    { id: "h-water", area: "Water and ice", text: "Water and ice that touch food or food-contact surfaces are of potable quality, and you hold a current test report for the supply.", src: "", verified: false },
    { id: "h-pest", area: "Premises", text: "Premises are kept free of pests, with openings screened and a record of pest-control visits.", src: "", verified: false },
    { id: "h-surfaces", area: "Premises", text: "Floors, walls and work surfaces in food areas are smooth, washable and in sound repair.", src: "", verified: false },
    { id: "h-waste", area: "Premises", text: "Waste is held in covered, marked containers away from food areas and removed daily.", src: "", verified: false },
    { id: "h-handwash", area: "Personnel", text: "Hand-washing points with soap and clean water are available in or next to every food-handling area.", src: "", verified: false },
    { id: "h-health", area: "Personnel", text: "Food handlers hold a medical fitness record and anyone with an illness that can be passed on through food is kept off food handling.", src: "", verified: false },
    { id: "h-clothing", area: "Personnel", text: "Food handlers wear clean protective clothing and hair covering, and do not smoke, spit or eat in food areas.", src: "", verified: false },
    { id: "h-training", area: "Personnel", text: "Food handlers have had food-safety training appropriate to what they do, with a record of it.", src: "", verified: false },
    { id: "h-coldchain", area: "Storage", text: "Chilled and frozen food is held at its stated temperature, with the temperature logged and the thermometer calibrated.", src: "", verified: false },
    { id: "h-raw-cooked", area: "Storage", text: "Raw and ready-to-eat food are stored and prepared separately, with separate equipment or a cleaning step between them.", src: "", verified: false },
    { id: "h-offfloor", area: "Storage", text: "Food is stored off the floor and away from walls, covered, and used in first-in-first-out order.", src: "", verified: false },
    { id: "h-labels", area: "Storage", text: "Every ingredient container carries the product name and its use-by or best-before date.", src: "", verified: false },
    { id: "h-supplier", area: "Traceability", text: "You keep purchase records that identify each supplier and each lot, so a batch can be traced and recalled.", src: "", verified: false },
    { id: "h-cleaning", area: "Cleaning", text: "A written cleaning schedule names what is cleaned, how often, with what, and by whom, and it is signed off.", src: "", verified: false },
    { id: "h-equipment", area: "Cleaning", text: "Equipment that touches food is cleaned and sanitised, and damaged or chipped utensils are taken out of use.", src: "", verified: false },
    { id: "h-display", area: "Display", text: "The licence or registration certificate is displayed at the premises as required.", src: "", verified: false }
  ];

  var HYGIENE_SOURCE_NOTE =
    "Hygienic and sanitary practices for food businesses are set out in the schedules to the " +
    "Food Safety and Standards (Licensing and Registration of Food Businesses) Regulations, 2011. " +
    "This tool does not reproduce them. Every item here is this tool's own wording of general " +
    "food-hygiene practice and is marked unverified until you record the requirement it comes from.";

  /* The fee is now an annual one, and can be paid for any number of years at once (FSSAI FAQ
     of 27 March 2026, question 5). `before` is the old wording, to recognise it in a list
     saved earlier. */
  var APPLY_FEE = {
    text: "The annual fee for this tier, for one year or for several at once, paid as the authority directs.",
    before: "The fee for this tier and the period applied for, paid as the authority directs."
  };

  /* Application checklist — a working list, per tier. Same deal: unverified until sourced
     against what the licensing authority actually asks for. */
  var APPLY = [
    { id: "a-form", text: "The application form the licensing authority currently prescribes for this tier, filled and signed.", tiers: ["registration", "state", "central"], src: "", verified: false },
    { id: "a-photo", text: "Passport photograph of the proprietor / partners / authorised signatory.", tiers: ["registration", "state", "central"], src: "", verified: false },
    { id: "a-id", text: "Photo identity and address proof of the proprietor / partners / directors.", tiers: ["registration", "state", "central"], src: "", verified: false },
    { id: "a-premises", text: "Proof of possession of the premises — ownership document, rent agreement or consent letter.", tiers: ["registration", "state", "central"], src: "", verified: false },
    { id: "a-constitution", text: "Proof of the business constitution — partnership deed, certificate of incorporation, shop and establishment registration or equivalent.", tiers: ["state", "central"], src: "", verified: false },
    { id: "a-layout", text: "Layout plan of the processing or kitchen area with measurements and area allocation.", tiers: ["state", "central"], src: "", verified: false },
    { id: "a-equipment", text: "List of equipment and machinery with number and horsepower or capacity.", tiers: ["state", "central"], src: "", verified: false },
    { id: "a-categories", text: "List of the food products or categories you will handle.", tiers: ["state", "central"], src: "", verified: false },
    { id: "a-water", text: "Water analysis report from a recognised or notified laboratory for the water used in the process.", tiers: ["state", "central"], src: "", verified: false },
    { id: "a-fsms", text: "Food safety management system plan, or a statement of the safety measures you take.", tiers: ["state", "central"], src: "", verified: false },
    { id: "a-nocs", text: "Any no-objection certificate or municipal / local-body licence your authority asks for.", tiers: ["registration", "state", "central"], src: "", verified: false },
    { id: "a-fee", text: APPLY_FEE.text, tiers: ["registration", "state", "central"], src: "", verified: false }
  ];

  var APPLY_NOTE =
    "A working list, not the prescribed annexure. The documents a licensing authority asks for " +
    "differ by state, by tier and by kind of business, and the list changes. Confirm it against " +
    "the current application requirements published by your licensing authority before you apply, " +
    "and record where you confirmed each line.";

  /* No fee amount, penalty, form number or section number is shipped by this tool.
     Where one is needed it is a field you fill in, not a value this tool asserts. */

  var api = {
    DATA_VERSION: DATA_VERSION,
    TIERS: TIERS, TIER_SOURCE: TIER_SOURCE, TIER_ORDER: TIER_ORDER,
    CRITERIA: CRITERIA, CURRENT: CURRENT, ACTIVITIES: ACTIVITIES, KIND_SOURCE: KIND_SOURCE,
    TRIGGERS: TRIGGERS, TRIGGER_NOTE: TRIGGER_NOTE,
    BOARD: BOARD, NO_EXPIRY: NO_EXPIRY,
    HYGIENE: HYGIENE, HYGIENE_SOURCE_NOTE: HYGIENE_SOURCE_NOTE,
    APPLY: APPLY, APPLY_FEE: APPLY_FEE, APPLY_NOTE: APPLY_NOTE
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Rules = api;
})(typeof self !== "undefined" ? self : this);
