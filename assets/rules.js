/* fssai-licence-tier-display-kit — THE data file.
 *
 * Every threshold, every board field and every checklist item this tool knows about lives
 * in this one file. Nothing numeric is shipped: the figures that decide the licence tier
 * have been amended more than once and are NOT stated here from memory. You load them from
 * the current regulation, with the source and the effective date, and confirm each one.
 * Until you do, the tool refuses to call its answer a determination (see tier.js).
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
     given business falls in is decided by figures that are not shipped (see CRITERIA). */
  var TIERS = {
    registration: { id: "registration", rank: 1, label: "Basic Registration", short: "Registration" },
    state: { id: "state", rank: 2, label: "State Licence", short: "State" },
    central: { id: "central", rank: 3, label: "Central Licence", short: "Central" }
  };

  var TIER_SOURCE =
    "Food Safety and Standards Act, 2006 and the Food Safety and Standards (Licensing and " +
    "Registration of Food Businesses) Regulations, 2011 made under it — registration, State " +
    "licence and Central licence. Tier names only; no figure is taken from recall.";

  var TIER_ORDER = ["registration", "state", "central"];

  /* ---------------------------------------------------------------------------
     CRITERIA — the figures that decide the tier. Shipped with every value null.

     A band means: value <= upTo  =>  this band's tier. Bands run in ascending order
     and `above` is the tier when the value exceeds the last band. Writing a band as
     "up to and including X" covers a regulation worded "exceeding X" too — you enter
     the same X either way, so there is no inclusive/exclusive guess to make.

     `unit` for a capacity criterion is yours to write: the regulations set capacity
     criteria in different units for different kinds of business (per-day quantity,
     per-day volume, head count), so this tool does not assume one.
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
    },
    {
      id: "capacity",
      ruleset: "general",
      kind: "capacity",
      label: "Handling / production capacity",
      unit: "",
      dp: 3,
      bands: [
        {
          upTo: null,
          tier: "registration",
          lookFor: "Upper capacity limit for basic Registration, in the unit the regulation uses for your kind of business."
        },
        {
          upTo: null,
          tier: "state",
          lookFor: "Upper capacity limit for a State Licence. Above this figure a Central Licence applies."
        }
      ],
      above: "central",
      source: "",
      effectiveDate: "",
      verified: false
    }
  ];

  /* Activity types. `ruleset: null` means this tool has NO criteria loaded for that kind of
     business — the tool says so and refuses to guess, it does not fall back to the general
     turnover bands. The regulations set separate capacity criteria for several of these. */
  var ACTIVITIES = [
    { id: "caterer", label: "Caterer / outdoor catering", ruleset: "general" },
    { id: "cloud-kitchen", label: "Cloud kitchen (delivery only)", ruleset: "general" },
    { id: "restaurant", label: "Restaurant / small-hotel F&B outlet", ruleset: "general" },
    { id: "homestay-kitchen", label: "Homestay or guest-house kitchen", ruleset: "general" },
    { id: "canteen", label: "Institutional canteen or mess", ruleset: "general" },
    {
      id: "dairy-unit", label: "Milk chilling or dairy processing unit", ruleset: null,
      why: "The regulations set a separate per-day capacity criterion for milk and milk products. It is not loaded in this tool."
    },
    {
      id: "manufacturer", label: "Food manufacturing or processing unit", ruleset: null,
      why: "The regulations set a separate per-day production-capacity criterion for manufacturers. It is not loaded in this tool."
    },
    {
      id: "slaughterhouse", label: "Meat processing or slaughterhouse", ruleset: null,
      why: "The regulations set a separate criterion based on animals or birds slaughtered per day. It is not loaded in this tool."
    },
    {
      id: "other", label: "Something else", ruleset: null,
      why: "No criteria are loaded for this activity in this tool's data file."
    }
  ];

  /* Activity-based triggers: conditions that force a tier whatever the turnover is. Shipped
     EMPTY on purpose. Several kinds of food business need a Central licence regardless of
     size; which ones, and under which clause, is for you to read off the regulation and add
     here. An empty list is reported as a gap in every verdict — it is never read as
     "no trigger applies". */
  var TRIGGERS = [];

  var TRIGGER_NOTE =
    "Some food businesses need a Central Licence whatever their turnover. This tool ships no " +
    "list of those conditions, because an incomplete list would read as a clean bill. Add each " +
    "condition that applies to you from the current regulation, with its source.";

  /* ---------------------------------------------------------------------------
     DISPLAY BOARD — this tool's own working layout. NOT the prescribed display.
     The prescribed content and format of a licence display are set by regulation; they are
     not reproduced here and nothing below should be taken for them. Keep this the only place
     the layout is defined.
     --------------------------------------------------------------------------- */
  var BOARD = {
    version: "board-layout-v1",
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
      { id: "tier", label: "Licence tier held", required: true, derived: true },
      { id: "validFrom", label: "Valid from", required: true, date: true },
      { id: "validTo", label: "Valid up to", required: true, date: true },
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
    { id: "a-fee", text: "The fee for this tier and the period applied for, paid as the authority directs.", tiers: ["registration", "state", "central"], src: "", verified: false }
  ];

  var APPLY_NOTE =
    "A working list, not the prescribed annexure. The documents a licensing authority asks for " +
    "differ by state, by tier and by kind of business, and the list changes. Confirm it against " +
    "the current application requirements published by your licensing authority before you apply, " +
    "and record where you confirmed each line.";

  /* No fee, validity period, penalty, form number or section number is shipped by this tool.
     Where one is needed it is a field you fill in, not a value this tool asserts. */

  var api = {
    DATA_VERSION: DATA_VERSION,
    TIERS: TIERS, TIER_SOURCE: TIER_SOURCE, TIER_ORDER: TIER_ORDER,
    CRITERIA: CRITERIA, ACTIVITIES: ACTIVITIES,
    TRIGGERS: TRIGGERS, TRIGGER_NOTE: TRIGGER_NOTE,
    BOARD: BOARD,
    HYGIENE: HYGIENE, HYGIENE_SOURCE_NOTE: HYGIENE_SOURCE_NOTE,
    APPLY: APPLY, APPLY_NOTE: APPLY_NOTE
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Rules = api;
})(typeof self !== "undefined" ? self : this);
