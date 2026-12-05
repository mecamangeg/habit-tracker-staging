// The only file that touches browser storage. Plain JavaScript, no libraries.
// Loads with a <script> tag (global `FactoryStorage`) and with require() in node.
// Every key is "habit-tracker:" + env + ":" + name, so copies of the page that
// live in different folders of one site keep their data apart.
//   envFrom(location)  -> first folder of the page's path, or "local"
//   keyFor(env, name)  -> the full key
//   open(rawStore, location) -> { getItem(name), setItem(name, value) }
// open() itself never throws. The returned methods pass a failing or missing
// store's error on to the caller (so saving code can report it) instead of
// pretending it worked.
(function (root) {
  "use strict";

  var PREFIX = "habit-tracker:";
  var LOCAL = "local";
  var HOME = "habit-tracker";

  function envFrom(location) {
    try {
      if (!location || location.protocol === "file:") return LOCAL;
      var parts = String(location.pathname || "").split("/");
      // parts[0] is "" before the first slash; a real folder is followed by another part.
      if (parts.length >= 3 && parts[1]) return parts[1];
    } catch (e) {
      // fall through
    }
    return LOCAL;
  }

  function keyFor(env, name) {
    return PREFIX + env + ":" + name;
  }

  function usable(s) {
    return !!s && typeof s.getItem === "function" && typeof s.setItem === "function";
  }

  function missing(v) {
    return v === null || v === undefined;
  }

  // One-time copy of the old unprefixed data. The new key always wins; the old key is left alone.
  function migrate(raw, env, name) {
    if (env !== HOME) return;
    try {
      var next = keyFor(env, name);
      if (!missing(raw.getItem(next))) return;
      var old = raw.getItem(PREFIX + name);
      if (missing(old)) return;
      raw.setItem(next, old);
    } catch (e) {
      // leave everything as it is
    }
  }

  function open(rawStore, location) {
    var env = envFrom(location);
    var raw = null;
    try { if (usable(rawStore)) raw = rawStore; } catch (e) { raw = null; }
    if (raw) migrate(raw, env, "v1");
    return {
      env: env,
      getItem: function (name) {
        if (!raw) throw new Error("Storage is not available");
        return raw.getItem(keyFor(env, name));
      },
      setItem: function (name, value) {
        if (!raw) throw new Error("Storage is not available");
        raw.setItem(keyFor(env, name), value);
      },
    };
  }

  var api = { envFrom: envFrom, keyFor: keyFor, open: open };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FactoryStorage = api;
})(typeof self !== "undefined" ? self : this);
