// Connects the page to habits.js and storage.js. Every change is saved right away.
(function () {
  "use strict";

  var store = null;
  try { store = FactoryStorage.open(window.localStorage, window.location); } catch (e) { store = null; }

  var loaded = HabitStorage.load(store);
  var state = loaded.state;

  var heading = document.getElementById("today-heading");
  var message = document.getElementById("message");
  var empty = document.getElementById("empty");
  var list = document.getElementById("list");
  var form = document.getElementById("add-form");
  var input = document.getElementById("name");

  // "Today" is worked out on every call, so a page left open past midnight uses the new date.
  function now() { return new Date(); }

  var STALE = "That day can no longer be changed.";
  var drawnDay = "";   // the day key the page was last drawn for

  // Redraws only when the day has changed since the last draw.
  function checkDay() {
    if (Habits.dateKey(now()) !== drawnDay) render();
  }

  function commit(next) {
    state = next;
    var r = HabitStorage.save(store, state);
    message.textContent = r.ok ? "" : r.error;
    render();
  }

  function weekRow(h, today) {
    var row = document.createElement("div");
    row.className = "week";
    Week.lastSeven(today).forEach(function (key) {
      var b = document.createElement("button");
      var label = Week.weekdayLabel(key, "en");   // every word is English (D13), the day names too
      b.type = "button";
      b.className = "day";
      b.textContent = label;
      b.setAttribute("data-day", key);
      b.setAttribute("aria-pressed", Habits.isTicked(state, h.id, key) ? "true" : "false");
      b.setAttribute("aria-label", h.name + " on " + label + " " + key);
      b.addEventListener("click", function () {
        if (!Week.canFix(key, Habits.dateKey(now()))) {
          render();
          message.textContent = STALE;
          return;
        }
        commit(Habits.toggleDay(state, h.id, key));
      });
      row.appendChild(b);
    });
    return row;
  }

  function actions(h) {
    var box = document.createElement("div");
    box.className = "actions";
    var rename = document.createElement("button");
    rename.type = "button";
    rename.className = "action";
    rename.textContent = "Rename";
    rename.setAttribute("aria-label", "Rename " + h.name);
    rename.addEventListener("click", function () {
      var answer = window.prompt("New name for " + h.name, h.name);
      if (answer === null) return;
      var next;
      try {
        next = Habits.renameHabit(state, h.id, answer);
      } catch (err) {
        message.textContent = err.message;
        return;
      }
      commit(next);
    });
    var del = document.createElement("button");
    del.type = "button";
    del.className = "action";
    del.textContent = "Delete";
    del.setAttribute("aria-label", "Delete " + h.name);
    del.addEventListener("click", function () {
      if (window.confirm("Are you sure you want to delete " + h.name + "?")) {
        commit(Habits.deleteHabit(state, h.id));
      }
    });
    box.appendChild(rename);
    box.appendChild(del);
    return box;
  }

  function render() {
    var date = now();
    var today = Habits.dateKey(date);
    drawnDay = today;
    heading.textContent = "Today, " + date.toLocaleDateString();
    empty.hidden = state.habits.length > 0;
    list.textContent = "";
    state.habits.forEach(function (h) {
      var li = document.createElement("li");
      var box = document.createElement("input");
      box.type = "checkbox";
      box.className = "tick";
      box.checked = Habits.isTicked(state, h.id, today);
      box.setAttribute("aria-label", "Done today: " + h.name);
      box.addEventListener("change", function () {
        var current = Habits.dateKey(now());
        if (current !== today) {
          render();
          message.textContent = STALE;
          return;
        }
        commit(Habits.toggleDay(state, h.id, current));
      });
      var text = document.createElement("div");
      var name = document.createElement("div");
      name.className = "habit-name";
      name.textContent = h.name;
      var streak = document.createElement("div");
      streak.className = "streak";
      var n = Habits.streak(state, h.id, today);
      streak.textContent = "Streak: " + n + (n === 1 ? " day" : " days");
      text.appendChild(name);
      text.appendChild(streak);
      text.appendChild(weekRow(h, today));
      text.appendChild(actions(h));
      li.appendChild(box);
      li.appendChild(text);
      list.appendChild(li);
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var next;
    try {
      next = Habits.addHabit(state, input.value);
    } catch (err) {
      message.textContent = err.message;
      return;
    }
    input.value = "";
    commit(next);
  });

  if (!loaded.ok) message.textContent = loaded.error;
  render();
  setInterval(checkDay, 60000);
  window.addEventListener("focus", checkDay);
  document.addEventListener("visibilitychange", checkDay);
})();
