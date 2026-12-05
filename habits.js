// The habit rules. Plain JavaScript, no libraries.
// Loads with a <script> tag (global `Habits`) and with require() in node.
// State: { habits: [ { id, name, days: ["YYYY-MM-DD", ...] } ] }.
// Days are local calendar dates on the device; a day ends at midnight (D13).
// Every function takes "today" as an argument and returns new state; inputs are never changed.
(function (root) {
  "use strict";

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  // Local calendar date of a Date, as YYYY-MM-DD.
  function dateKey(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  // The calendar day before a YYYY-MM-DD key (pure calendar arithmetic, no time zones).
  function previousDay(key) {
    var p = key.split("-");
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    d.setUTCDate(d.getUTCDate() - 1);
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }

  function emptyState() {
    return { habits: [] };
  }

  // Adds a habit with a trimmed name. An empty name is refused (throws).
  function addHabit(state, name) {
    var trimmed = typeof name === "string" ? name.trim() : "";
    if (trimmed === "") throw new Error("A habit needs a name");
    var next = 1;
    state.habits.forEach(function (h) {
      var n = parseInt(String(h.id).replace(/^h/, ""), 10);
      if (n >= next) next = n + 1;
    });
    var habit = { id: "h" + next, name: trimmed, days: [] };
    return { habits: state.habits.concat([habit]) };
  }

  // Ticks or un-ticks one day of one habit. Nothing else changes.
  function toggleDay(state, id, day) {
    return {
      habits: state.habits.map(function (h) {
        if (h.id !== id) return h;
        var has = h.days.indexOf(day) !== -1;
        var days = has
          ? h.days.filter(function (d) { return d !== day; })
          : h.days.concat([day]).sort();
        return { id: h.id, name: h.name, days: days };
      }),
    };
  }

  // Renames one habit (trimmed). Id, days and position stay. Throws on an empty name,
  // a name equal (ignoring case) to another habit's, or an unknown id.
  function renameHabit(state, id, name) {
    var trimmed = typeof name === "string" ? name.trim() : "";
    if (trimmed === "") throw new Error("A habit needs a name");
    if (!state.habits.some(function (h) { return h.id === id; })) {
      throw new Error("Unknown habit");
    }
    var lower = trimmed.toLowerCase();
    state.habits.forEach(function (h) {
      if (h.id !== id && h.name.trim().toLowerCase() === lower) {
        throw new Error("Another habit already has that name");
      }
    });
    return {
      habits: state.habits.map(function (h) {
        if (h.id !== id) return h;
        return { id: h.id, name: trimmed, days: h.days.slice() };
      }),
    };
  }

  // Returns state without that habit. An unknown id changes nothing.
  function deleteHabit(state, id) {
    return {
      habits: state.habits.filter(function (h) { return h.id !== id; }),
    };
  }

  function findHabit(state, id) {
    for (var i = 0; i < state.habits.length; i++) {
      if (state.habits[i].id === id) return state.habits[i];
    }
    return null;
  }

  function isTicked(state, id, day) {
    var h = findHabit(state, id);
    return !!h && h.days.indexOf(day) !== -1;
  }

  // Ticked days in a row ending today; if today is not ticked yet, ending yesterday.
  function streak(state, id, today) {
    var h = findHabit(state, id);
    if (!h) return 0;
    var day = h.days.indexOf(today) !== -1 ? today : previousDay(today);
    var count = 0;
    while (h.days.indexOf(day) !== -1) {
      count++;
      day = previousDay(day);
    }
    return count;
  }

  var api = {
    dateKey: dateKey,
    emptyState: emptyState,
    addHabit: addHabit,
    toggleDay: toggleDay,
    renameHabit: renameHabit,
    deleteHabit: deleteHabit,
    isTicked: isTicked,
    streak: streak,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Habits = api;
})(typeof self !== "undefined" ? self : this);
