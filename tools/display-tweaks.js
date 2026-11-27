/*!
 * HireHop Tool: Display Tweaks
 * Load-and-run bucket for small, cosmetic display reformats. Only the on-screen
 * text is changed; the values HireHop computes are never touched. More tweaks
 * will be added here over time.
 *
 * Version: 0.1.0
 *
 * Current tweaks:
 *   Supplying tab (items widget) footer:
 *     - Weight total shown in tonnes instead of kg (e.g. "3,479 kg" -> "3.48 t").
 *       2 dp, thousands-separated, trailing zeros dropped ("2,000 kg" -> "2 t").
 *       The footer total re-renders as HireHop recomputes, so this is re-applied
 *       idempotently by polling (converted "N t" text no longer matches "kg").
 */
(function () {
  // "<number> kg" -> "<tonnes> t", or null if it isn't a kg figure.
  function kgToTonnes(txt) {
    var m = txt.match(/^\s*([\d.,]+)\s*kg\s*$/i);
    if (!m) return null;
    var kg = parseFloat(m[1].replace(/,/g, ""));
    if (isNaN(kg)) return null;
    return (kg / 1000).toLocaleString("en-GB", { maximumFractionDigits: 2 }) + " t";
  }

  // self-check (silent unless broken)
  console.assert(kgToTonnes("3,479 kg") === "3.48 t", "3,479 kg -> 3.48 t");
  console.assert(kgToTonnes("1,250 kg") === "1.25 t", "1,250 kg -> 1.25 t");
  console.assert(kgToTonnes("2,000 kg") === "2 t",    "2,000 kg -> 2 t");
  console.assert(kgToTonnes("already 3.48 t") === null, "non-kg left alone");

  // The footer total is a bare <span> preceded by a "Weight :" text node inside
  // the Supplying tab (.custom_itemsFrame). That text-node label is unique to the
  // footer total, so grid "Weight" column cells (plain values, no label) are not
  // matched.
  function isWeightTotal(span) {
    var prev = span.previousSibling;
    return prev && prev.nodeType === 3 && /weight\s*:/i.test(prev.textContent);
  }

  function scan() {
    document.querySelectorAll(".custom_itemsFrame td > span").forEach(function (span) {
      if (!isWeightTotal(span)) return;
      var t = kgToTonnes(span.textContent);
      if (t !== null) span.textContent = t;
    });
  }

  setInterval(scan, 500);
  scan();
})();
