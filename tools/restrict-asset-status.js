/*!
 * HireHop Tool: Restrict Asset Status
 * For configured permission groups, restricts the asset STATUS control in the
 * stock module's asset Edit dialog (select[name="STATUS"]):
 *   - the list of statuses they can change TO is limited (the field is shown,
 *     never hidden): from an active status only Lost is offered; from Lost only
 *     a revert to In stock; any other status is locked (no change possible);
 *   - and every status change must be confirmed via HireHop's own confirm_message
 *     dialog — Yes keeps the change, Cancel reverts the dropdown to its original
 *     value.
 * Client-side UI restriction only — NOT server-enforced.
 *
 * Version: 0.1.4
 *
 * Asset statuses: 0 In stock, 1 Flagged, 2 In repair, 3 Write off, 4 Sold,
 *                 5 Stolen, 6 Lost, 7 Erased.
 * HireHop keeps the <select> value set to the real status (Lost stays value 6,
 * not blanked) and natively offers only valid transitions (e.g. a Lost asset
 * shows {In stock, Lost}). So the current status is read straight from sel.value.
 *
 * Allowed targets per current status (restricted groups):
 *   0 In stock -> {In stock, Lost}      1 Flagged -> {Flagged, Lost}
 *   6 Lost     -> {Lost, In stock}      anything else -> locked (current only)
 */
(function () {
  // ---- CONFIG ---------------------------------------------------------------
  var RESTRICTED_GROUPS = [2, 9];   // user.PERMISSION_GROUP ids: 2 = Office, 9 = WarehouseManager
  // current status value -> the status values that stay selectable (the current
  // one plus the one allowed target). Any status not listed is locked to itself.
  var ALLOWED = { 0: [0, 6], 1: [1, 6], 6: [6, 0] };
  // ---------------------------------------------------------------------------

  function restricted() {
    return typeof user !== "undefined" && user &&
           RESTRICTED_GROUPS.indexOf(user.PERMISSION_GROUP) >= 0;
  }

  // Tell the asset-status <select> (In stock / Lost / In repair / ...) apart from
  // the item-status one (Active / Hidden in picklist / Deleted).
  var ASSET_LABEL = /\b(in stock|flagged|in repair|write[-\s]?off|sold|stolen|lost|erased)\b/i;
  function isAssetStatus(sel) {
    return sel.name === "STATUS" &&
      Array.prototype.some.call(sel.options, function (o) { return ASSET_LABEL.test(o.text); });
  }

  // Values that remain selectable for a given current status (locked to itself
  // when the status isn't one we allow a change from; NaN/blank -> nothing).
  function allowedFor(cur) {
    if (ALLOWED[cur]) return ALLOWED[cur];
    return isNaN(cur) ? [] : [cur];
  }

  function prune(sel) {
    var keep = allowedFor(parseInt(sel.value, 10));
    Array.prototype.slice.call(sel.options).forEach(function (o) {
      if (keep.indexOf(parseInt(o.value, 10)) < 0) o.remove();
    });
  }

  // self-check (silent unless broken)
  (function () {
    console.assert(allowedFor(0).join() === "0,6", "in stock -> lost");
    console.assert(allowedFor(1).join() === "1,6", "flagged -> lost");
    console.assert(allowedFor(6).join() === "6,0", "lost -> in stock");
    console.assert(allowedFor(2).join() === "2",   "in repair locked");
    console.assert(allowedFor(NaN).join() === "",  "blank -> locked");
  })();

  // Confirm every user-made status change through HireHop's own dialog; revert
  // the dropdown on Cancel. HireHop keeps the value set (not blanked) and fires a
  // jQuery change() on populate, but that is not a trusted event, so only genuine
  // user selections (e.isTrusted) are gated here. __committed is the value last
  // accepted; it's (re)set by scan() when a dialog opens for an asset.
  document.addEventListener("change", function (e) {
    if (!e.isTrusted) return;
    var sel = e.target;
    if (!sel || sel.tagName !== "SELECT" || !isAssetStatus(sel) || !restricted()) return;
    var v = sel.value, prev = sel.__committed;
    if (v === prev) return;
    var label = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text.trim() : "";
    var msg = "Change this asset’s status to “" + label + "”?";
    var keep = function () { sel.__committed = v; };
    var revert = function () { sel.value = prev; sel.dispatchEvent(new Event("change", { bubbles: true })); };
    if (typeof confirm_message === "function") confirm_message(msg, keep, revert);
    else if (window.confirm(msg)) keep(); else revert();
  });

  // The Edit dialog's DOM is reused and repopulated per asset, so re-prune and
  // re-baseline whenever a select's state (value + option count) changes. Gate on
  // the dialog FORM's visibility so closed dialogs are ignored.
  function scan() {
    if (!restricted()) return;
    Array.prototype.forEach.call(document.querySelectorAll('select[name="STATUS"]'), function (sel) {
      if (!isAssetStatus(sel)) return;
      var form = sel.closest("form");
      if (!form || form.getClientRects().length === 0) return;   // dialog not open
      var sig = sel.value + "|" + sel.options.length;
      if (sel.__hhSig === sig) return;
      prune(sel);
      sel.__committed = sel.value;
      sel.__hhSig = sel.value + "|" + sel.options.length;         // post-prune
    });
  }

  setInterval(scan, 500);
  scan();
})();
