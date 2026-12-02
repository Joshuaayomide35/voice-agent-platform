"use strict";
// Sample student portal (see student-portal.js). Renders the student's pages
// and plugs in Nicky with the student's own actions.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var data = null, picked = null, note = null;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var api = function (path, body) {
    return fetch("/student-portal/api/" + path, body === undefined ? { credentials: "same-origin" } : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error || "Error"); e.status = r.status; throw e; } return j; }); });
  };
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var d = function (s) { return new Date(s + "T12:00:00Z"); };
  var nice = function (s) { var x = d(s); return DAYS[x.getUTCDay()] + " " + MONTHS[x.getUTCMonth()] + " " + x.getUTCDate(); };
  var money = function (n) { return "$" + Number(n).toFixed(2); };
  var pageId = function () { var h = location.hash.replace("#", ""); return ["home", "lessons", "book", "payments"].indexOf(h) >= 0 ? h : "home"; };

  function load() {
    return api("me").then(function (j) {
      data = j;
      $("login").classList.add("hidden"); $("portal").classList.remove("hidden");
      $("schoolName2").textContent = j.school; $("whoName").textContent = j.student.first + " " + j.student.last;
      document.title = "Student Portal | " + j.school;
      render(); startNicky();
    });
  }

  function render() {
    var p = pageId(), s = data.student;
    [].forEach.call(document.querySelectorAll("nav.tabs a"), function (a) { a.classList.toggle("on", a.dataset.page === p); if (a.dataset.page === p) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    var msg = note ? '<div class="msg' + (note.bad ? " bad" : "") + '">' + esc(note.text) + "</div>" : "";
    note = null;
    var up = data.upcoming, pct = Math.min(100, Math.round((data.hoursDone / s.hoursTotal) * 100));
    var lessonRows = function (list, actions) {
      if (!list.length) return '<p class="sub">Nothing here yet.</p>';
      return "<table><thead><tr><th>Date</th><th>Time</th><th>Lesson</th><th>Instructor</th><th>Status</th>" + (actions ? "<th></th>" : "") + "</tr></thead><tbody>" +
        list.map(function (l) {
          return "<tr><td>" + esc(nice(l.date)) + " (" + esc(l.date) + ')</td><td class="num">' + esc(l.time) + "</td><td>" + esc(l.type) + "</td><td>" + esc(l.instructor) + '</td><td><span class="tag ' + (l.status === "Cancelled" ? "no" : "ok") + '">' + esc(l.status) + "</span></td>" +
            (actions ? '<td><button class="btn ghost small" data-cancel="' + esc(l.id) + '">Cancel</button></td>' : "") + "</tr>";
        }).join("") + "</tbody></table>";
    };
    var html = "";
    if (p === "home") {
      html = "<h2>Hi " + esc(s.first) + "</h2><p class=\"sub\">" + esc(s.program) + "</p>" +
        '<div class="ask"><p><b>Need something?</b> Tap Nicky in the corner and just ask: "When is my next lesson?", "Book me a lesson Saturday morning" or "What do I bring to the road test?"</p></div>' +
        '<div class="grid">' +
        '<div class="card stat"><span>Driving hours</span><b>' + data.hoursDone + " of " + s.hoursTotal + '</b><div class="progress" aria-hidden="true"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="card stat"><span>Upcoming lessons</span><b>' + up.length + "</b></div>" +
        '<div class="card stat"><span>Balance due</span><b>' + money(s.balance) + "</b></div>" +
        '<div class="card stat"><span>Instructor</span><b style="font-size:18px">' + esc(s.instructor) + "</b></div></div>" +
        '<div class="grid"><div class="card"><h3>Next lesson</h3>' + (up[0]
          ? '<div class="next"><div class="date"><small>' + MONTHS[d(up[0].date).getUTCMonth()] + "</small><b>" + d(up[0].date).getUTCDate() + "</b></div><div><b>" + esc(up[0].type) + "</b><br>" + esc(nice(up[0].date)) + " at " + esc(up[0].time) + " with " + esc(up[0].instructor) + "</div></div>"
          : '<p class="sub">No lesson booked. <a href="#book">Book one</a></p>') + "</div>" +
        '<div class="card"><h3>My course</h3><ul class="list"><li>' + esc(s.program) + "</li><li>" + esc(s.permit) + "</li><li>Road test: " + esc(s.roadTest) + "</li></ul></div></div>";
    } else if (p === "lessons") {
      html = '<h2>My lessons</h2><p class="sub">' + data.hoursDone + " of " + s.hoursTotal + " hours done.</p>" + msg +
        '<div class="card" style="margin-bottom:18px"><h3>Upcoming</h3>' + lessonRows(up, true) + '</div><div class="card"><h3>Past and cancelled</h3>' + lessonRows(data.past, false) + "</div>";
    } else if (p === "book") {
      var byDay = {};
      data.slots.forEach(function (x) { (byDay[x.date] = byDay[x.date] || []).push(x.time); });
      html = '<h2>Book a lesson</h2><p class="sub">Pick a free time with ' + esc(s.instructor) + ". Lessons run Monday to Saturday.</p>" + msg +
        '<div class="card"><div class="row"><div><label for="ltype">Lesson type</label><select id="ltype">' + data.types.map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("") + "</select></div></div>" +
        '<h3 style="margin-top:18px">Free times</h3><div class="days">' +
        Object.keys(byDay).map(function (k) {
          return '<div class="day"><p>' + esc(nice(k)) + ' <small>' + esc(k) + '</small></p><div class="slots">' + byDay[k].map(function (t) {
            var on = picked && picked.date === k && picked.time === t;
            return '<button type="button" class="slot' + (on ? " on" : "") + '" data-date="' + k + '" data-time="' + t + '" aria-pressed="' + on + '">' + t + "</button>";
          }).join("") + "</div></div>";
        }).join("") +
        '</div><p style="margin-top:18px"><button id="bookBtn" class="btn" type="button"' + (picked ? "" : " disabled") + ">" + (picked ? "Book " + esc(nice(picked.date)) + " at " + esc(picked.time) : "Pick a time") + "</button></p></div>";
    } else {
      html = '<h2>Payments</h2><p class="sub">' + esc(s.program) + "</p>" +
        '<div class="grid"><div class="card stat"><span>Course price</span><b>' + money(s.price) + '</b></div><div class="card stat"><span>Paid</span><b>' + money(s.paid) + '</b></div><div class="card stat"><span>Balance due</span><b>' + money(s.balance) + "</b></div></div>" +
        '<div class="card"><h3>Payment history</h3><table><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Note</th></tr></thead><tbody>' +
        data.payments.map(function (x) { return "<tr><td>" + esc(nice(x.date)) + '</td><td class="num">' + money(x.amount) + "</td><td>" + esc(x.method) + "</td><td>" + esc(x.note) + "</td></tr>"; }).join("") +
        "</tbody></table><p class=\"sub\" style=\"margin:14px 0 0\">Late cancellations (under 24 hours) add a $50 fee.</p></div>";
    }
    $("main").innerHTML = html;
  }

  function refresh(text, bad) { return api("me").then(function (j) { data = j; note = text ? { text: text, bad: bad } : null; render(); if (text) window.scrollTo({ top: 0, behavior: "smooth" }); }); }

  // Buttons on the page.
  document.addEventListener("click", function (e) {
    var t = e.target.closest("button,a");
    if (!t) return;
    if (t.dataset.date) { picked = { date: t.dataset.date, time: t.dataset.time }; render(); return; }
    if (t.id === "bookBtn" && picked) {
      api("book", { date: picked.date, time: picked.time, lesson_type: $("ltype").value }).then(function (r) { picked = null; refresh(r.ok ? r.message : r.error, !r.ok); });
      return;
    }
    if (t.dataset.cancel) { api("cancel", { lesson_id: t.dataset.cancel }).then(function (r) { refresh(r.ok ? r.message : r.error, !r.ok); }); return; }
    if (t.id === "logout") { api("logout", {}).then(function () { location.hash = ""; location.reload(); }); return; }
    if (t.id === "reset") { api("reset", {}).then(function () { refresh("Sample lessons put back."); }); }
  });
  window.addEventListener("hashchange", function () { if (data) render(); });

  // Nicky for students.
  var nickyOn = false;
  function startNicky() {
    if (nickyOn) return;
    nickyOn = true;
    // An action from Nicky: run it, then show the change on the page.
    var act = function (route) { return function (v) { return api(route, v).then(function (r) { refresh(r.ok ? r.message : r.error, !r.ok); return r; }); }; };
    window.NickyConfig = {
      getToken: function () { return fetch("/student-portal/api/token", { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw new Error("token " + r.status); return r.text(); }); },
      pages: data.pages,
      currentPageId: pageId,
      navigate: function (id) { location.hash = id; },
      scanRoot: "main",
      accent: "#167248",
      welcome: "Hi " + data.student.first + "! Ask me about your lessons, book or move a lesson, or ask anything about your course.",
      suggestions: ["When is my next lesson?", "Book a lesson this Saturday", "How many hours do I have left?", "What do I bring to the road test?"],
      includeTableRows: true,   // Nicky reads this student's own lessons and payments
      actions: [{
        name: "book_lesson", label: "Book a lesson",
        description: "Books a new driving lesson for this student with their instructor. Free times are on the Book a lesson page (09:00, 11:00, 14:00 or 16:00, Monday to Saturday).",
        fields: [{ name: "date", label: "Date (YYYY-MM-DD)", required: true }, { name: "time", label: "Start time", required: true, options: ["09:00", "11:00", "14:00", "16:00"] },
          { name: "lesson_type", label: "Lesson type", required: true, options: data.types }],
        run: act("book"),
      }, {
        name: "reschedule_lesson", label: "Move a lesson",
        description: "Moves one of the student's upcoming lessons to a new free date and time.",
        fields: [{ name: "date", label: "Current lesson date (YYYY-MM-DD)", required: true }, { name: "time", label: "Current lesson time" },
          { name: "new_date", label: "New date (YYYY-MM-DD)", required: true }, { name: "new_time", label: "New start time", required: true, options: ["09:00", "11:00", "14:00", "16:00"] }],
        run: act("reschedule"),
      }, {
        name: "cancel_lesson", label: "Cancel a lesson",
        description: "Cancels one of the student's upcoming lessons. Under 24 hours before the lesson, a $50 late cancellation fee is added: say so first.",
        fields: [{ name: "date", label: "Lesson date (YYYY-MM-DD)", required: true }, { name: "time", label: "Lesson time" }],
        run: act("cancel"),
      }],
    };
    var sc = document.createElement("script");
    sc.src = "/embed.js"; sc.async = true;
    document.body.appendChild(sc);
  }

  // Login.
  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    $("loginErr").textContent = "";
    api("login", { student: $("student").value, password: $("password").value }).then(load).catch(function (er) { $("loginErr").textContent = er.message; });
  });
  load().catch(function () {
    $("login").classList.remove("hidden");
    api("school").then(function (j) { $("schoolName").textContent = j.school; document.title = "Student Portal | " + j.school; }).catch(function () {});
  });
})();
