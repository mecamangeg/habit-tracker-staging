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

  function commit(next) {
    state = next;
    var r = HabitStorage.save(store, state);
    message.textContent = r.ok ? "" : r.error;
    render();
  }

  function render() {
    var date = now();
    var today = Habits.dateKey(date);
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
        commit(Habits.toggleDay(state, h.id, Habits.dateKey(now())));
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
      message.textContent = "Please type a name first.";
      return;
    }
    input.value = "";
    commit(next);
  });

  if (!loaded.ok) message.textContent = loaded.error;
  render();
})();
