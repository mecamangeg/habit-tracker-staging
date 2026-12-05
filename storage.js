// Saving on this device. Plain JavaScript, no libraries.
// Loads with a <script> tag (global `HabitStorage`) and with require() in node.
// The whole state is kept under one versioned name; nothing leaves the device.
// `store` is an object with getItem and setItem (see factory-storage.js), passed in as an argument.
// Both functions never throw; they report problems in their return value:
//   load(store) -> { ok, state, error? }   (state is { habits: [] } when nothing usable)
//   save(store, state) -> { ok, error? }
// If saved data exists but is unreadable, load reports it and save is refused,
// leaving the old data untouched so no ticks are quietly lost.
(function (root) {
  "use strict";

  var KEY = "v1";
  var VERSION = 1;

  function empty() {
    return { habits: [] };
  }

  function validState(s) {
    if (!s || typeof s !== "object" || !Array.isArray(s.habits)) return false;
    return s.habits.every(function (h) {
      return (
        h && typeof h === "object" &&
        typeof h.id === "string" && typeof h.name === "string" &&
        Array.isArray(h.days) &&
        h.days.every(function (d) { return typeof d === "string"; })
      );
    });
  }

  function usable(store) {
    return !!store && typeof store.getItem === "function" && typeof store.setItem === "function";
  }

  // Reads the raw value: { ok:true, raw } or { ok:false, error }.
  function read(store) {
    if (!usable(store)) return { ok: false, error: "Storage is not available on this device" };
    try {
      return { ok: true, raw: store.getItem(KEY) };
    } catch (e) {
      return { ok: false, error: "Storage could not be read" };
    }
  }

  // Parses a raw value: { ok:true, state } or { ok:false, error }.
  function parse(raw) {
    if (raw === null || raw === undefined) return { ok: true, state: empty() };
    try {
      var data = JSON.parse(raw);
      if (data && data.version === VERSION && validState(data.state)) {
        return { ok: true, state: data.state };
      }
    } catch (e) {
      // fall through
    }
    return { ok: false, error: "The saved data could not be read" };
  }

  function load(store) {
    var r = read(store);
    if (!r.ok) return { ok: false, state: empty(), error: r.error };
    var p = parse(r.raw);
    if (!p.ok) return { ok: false, state: empty(), error: p.error };
    return { ok: true, state: p.state };
  }

  function save(store, state) {
    if (!validState(state)) return { ok: false, error: "There is nothing valid to save" };
    var r = read(store);
    if (!r.ok) return { ok: false, error: r.error };
    if (!parse(r.raw).ok) {
      return { ok: false, error: "Saving is blocked: the saved data is unreadable and was kept as it is" };
    }
    try {
      store.setItem(KEY, JSON.stringify({ version: VERSION, state: state }));
    } catch (e) {
      return { ok: false, error: "Could not save on this device" };
    }
    return { ok: true };
  }

  var api = { KEY: KEY, load: load, save: save };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HabitStorage = api;
})(typeof self !== "undefined" ? self : this);
