/*!
 * HireHop Tool: Display Tweaks
 * Load-and-run bucket for small, cosmetic display reformats. Only the on-screen
 * text is changed; the values HireHop computes are never touched. More tweaks
 * will be added here over time.
 *
 * Version: 0.1.2
 *
 * Current tweaks:
 *   Supplying tab (items widget) footer:
 *     - Weight total shown as kg plus tonnes, e.g. "3,479 kg" -> "3,479 kg (3.48t)".
 *       Keeps HireHop's own kg text exactly as rendered (separators, spacing,
 *       lowercase "kg"), then appends the tonnes in parens at 2 dp with trailing
 *       zeros dropped ("2,000 kg" -> "2,000 kg (2t)"). The footer re-renders as
 *       HireHop recomputes, so this is re-applied idempotently by polling (the
 *       "kg (…t)" output no longer matches the bare "N kg" pattern).
 */
(function () {
  // "<number> kg" -> "<number> kg (<tonnes>t)", or null if it isn't a kg figure.
  function formatWeight(txt) {
    var m = txt.match(/^\s*([\d.,]+)\s*kg\s*$/i);
    if (!m) return null;
    var kg = parseFloat(m[1].replace(/,/g, ""));
    if (isNaN(kg)) return null;
    var t = (kg / 1000).toLocaleString("en-GB", { maximumFractionDigits: 2 });
    return txt.trim() + " (" + t + "t)";
  }

  // self-check (silent unless broken)
  console.assert(formatWeight("3,479 kg") === "3,479 kg (3.48t)", "3,479 kg");
  console.assert(formatWeight("1,250 kg") === "1,250 kg (1.25t)", "1,250 kg");
  console.assert(formatWeight("2,000 kg") === "2,000 kg (2t)",    "2,000 kg");
  console.assert(formatWeight("3,479 kg (3.48t)") === null, "already-formatted left alone");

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
      var t = formatWeight(span.textContent);
      if (t !== null) span.textContent = t;
    });
  }

  setInterval(scan, 500);
  scan();
})();
