// The week rules. Plain JavaScript, no libraries.
// Loads with a <script> tag (global `Week`) and with require() in node.
// Every function takes "today" as a YYYY-MM-DD key; nothing here reads the clock.
(function (root) {
  "use strict";

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function toKey(date) {
    return date.getUTCFullYear() + "-" + pad(date.getUTCMonth() + 1) + "-" + pad(date.getUTCDate());
  }

  // A real calendar day written as YYYY-MM-DD, or null.
  function parseKey(key) {
    if (typeof key !== "string") return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return toKey(d) === key ? d : null;
  }

  // 7 keys, oldest first, ending with today (pure calendar arithmetic on UTC dates).
  function lastSeven(today) {
    var d = parseKey(today);
    if (!d) throw new Error("today must be a YYYY-MM-DD key");
    var keys = [];
    for (var i = 6; i >= 0; i--) {
      var x = new Date(d.getTime());
      x.setUTCDate(x.getUTCDate() - i);
      keys.push(toKey(x));
    }
    return keys;
  }

  // Short weekday name of a calendar day; locale undefined = the device's language.
  function weekdayLabel(key, locale) {
    var d = parseKey(key);
    if (!d) throw new Error("key must be a YYYY-MM-DD key");
    return d.toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" });
  }

  // True only for the seven days ending today.
  function canFix(key, today) {
    if (!parseKey(key) || !parseKey(today)) return false;
    return lastSeven(today).indexOf(key) !== -1;
  }

  var api = {
    lastSeven: lastSeven,
    weekdayLabel: weekdayLabel,
    canFix: canFix,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Week = api;
})(typeof self !== "undefined" ? self : this);
