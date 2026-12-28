// Referral partner links (kronara.app/?ref=CODE, or start.kronara.app/r/CODE
// which lands here). Keeps the code for 90 days so a demo request made later,
// on any page, still says who sent them. window.kronaraRef() gives it back.
(function () {
  "use strict";
  var KEY = "kronaraRef", DAYS = 90;
  function clean(v) { v = String(v || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, ""); return /^[A-Z0-9]{3,20}$/.test(v) ? v : ""; }
  try {
    var c = clean(new URLSearchParams(location.search).get("ref"));
    if (c) localStorage.setItem(KEY, JSON.stringify({ code: c, at: Date.now() }));
  } catch (e) {}
  window.kronaraRef = function () {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!s || !s.code) return "";
      if (Date.now() - s.at > DAYS * 864e5) { localStorage.removeItem(KEY); return ""; }
      return clean(s.code);
    } catch (e) { return ""; }
  };
})();
