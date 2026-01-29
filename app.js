// =============================
// INDIAN NAVIGATOR - APP.JS
// Full Booking System (LocalStorage)
// =============================

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;

  highlightActiveNav();

  if (page === "booking") initBooking();
  if (page === "cancellation") initCancellation();
  if (page === "baggage") initBaggage();
  if (page === "feedback") initFeedback();
});

// =============================
// NAV ACTIVE HIGHLIGHT
// =============================
function highlightActiveNav() {
  const links = document.querySelectorAll("nav .nav-link");
  links.forEach(link => {
    if (window.location.href.includes(link.getAttribute("href"))) {
      link.classList.add("active");
    }
  });
}

// =============================
// STORAGE HELPERS
// =============================
function load(key) {
  return JSON.parse(localStorage.getItem(key) || "[]");
}
function save(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}
function genRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random()*chars.length)];
  return out;
}
function v(sel) {
  const el = document.querySelector(sel);
  return el ? el.value.trim() : "";
}
function escapeHTML(str) {
  return str.replace(/[&<>]/g, t => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[t]));
}
function show(box, msg, type="ok") {
  box.textContent = msg;
  box.classList.remove("ok","error");
  box.classList.add(type);
  box.style.display = "block";
}
function clear(box) {
  box.style.display = "none";
  box.textContent = "";
}

// =============================
// BOOKING PAGE
// =============================
function initBooking() {
  const form = document.getElementById("booking-form");
  const status = document.getElementById("form-status");
  const out = document.getElementById("booking-summary");

  form.addEventListener("submit", e => {
    e.preventDefault();
    clear(status);
    out.innerHTML = "";

    const name = v("#name");
    const flight = v("#flight");
    const from = v("#from");
    const to = v("#to");
    const date = v("#date");
    const seats = parseInt(v("#seats") || "1");

    if (!name || !flight || !from || !to || !date) {
      show(status, "Please fill all required fields.", "error");
      return;
    }

    if (seats < 1) {
      show(status, "Seats must be at least 1.", "error");
      return;
    }

    const ref = genRef();
    const bookings = load("bookings");

    const newBooking = {
      ref, name, flight, from, to, date,
      seats, status: "CONFIRMED",
      createdAt: new Date().toISOString()
    };

    bookings.push(newBooking);
    save("bookings", bookings);

    show(status, "Booking saved! Your PNR is " + ref, "ok");
    out.innerHTML = bookingCard(newBooking);
    form.reset();
  });
}

function bookingCard(b) {
  return `
    <h4>e-Ticket: ${b.ref}</h4>
    <div>Passenger: <strong>${escapeHTML(b.name)}</strong></div>
    <div>Flight: ${escapeHTML(b.flight)}</div>
    <div>Route: ${escapeHTML(b.from)} → ${escapeHTML(b.to)}</div>
    <div>Date: ${b.date}</div>
    <div>Seats: ${b.seats}</div>
    <div class="muted" style="margin-top:6px">This is a local ticket.</div>
  `;
}

// =============================
// CANCELLATION PAGE
// =============================
function initCancellation() {
  const form = document.getElementById("cancellation-form");
  const status = document.getElementById("form-status");
  const out = document.getElementById("cancellation-summary");

  form.addEventListener("submit", e => {
    e.preventDefault();
    clear(status);
    out.innerHTML = "";

    const name = v("#name");
    const flight = v("#flight");
    const ref = v("#booking");
    const reason = v("#reason");

    if (!ref) {
      show(status, "Booking reference is mandatory.", "error");
      return;
    }

    let bookings = load("bookings");
    let found = bookings.find(b => b.ref === ref);

    if (!found) {
      show(status, "No booking found for " + ref, "error");
      return;
    }

    if (name && found.name.toLowerCase() !== name.toLowerCase()) {
      show(status, "Passenger name mismatch.", "error");
      return;
    }

    found.status = "CANCELLED";
    save("bookings", bookings);

    show(status, "Cancellation successful.", "ok");
    out.innerHTML = cancelCard(found, reason);
    form.reset();
  });
}

function cancelCard(b, reason) {
  return `
    <h4>Cancellation Confirmed</h4>
    <div>PNR: <strong>${b.ref}</strong></div>
    <div>Passenger: ${escapeHTML(b.name)}</div>
    <div>Flight: ${escapeHTML(b.flight)}</div>
    <div>Status: CANCELLED</div>
    ${reason ? `<div style="margin-top:6px">Reason: ${escapeHTML(reason)}</div>` : ""}
    <div class="muted" style="margin-top:8px">Refund processed.</div>
  `;
}

// =============================
// BAGGAGE PAGE
// =============================
function initBaggage() {
  const form = document.getElementById("baggage-form");
  const status = document.getElementById("form-status");
  const out = document.getElementById("baggage-summary");

  form.addEventListener("submit", e => {
    e.preventDefault();
    clear(status);
    out.innerHTML = "";

    const name = v("#name");
    const flight = v("#flight");
    const token = v("#baggage");
    const contact = v("#contact");
    const email = v("#email");
    const issue = v("#issue");

    if (!token) {
      show(status, "Baggage token is required.", "error");
      return;
    }

    let passengersRef = prompt("Enter booking reference (or leave blank):");
    let booking = null;

    if (passengersRef) {
      booking = load("bookings").find(b => b.ref === passengersRef);
    }

    const claims = load("baggage");
    const claim = {
      id: "BG" + genRef(),
      name, flight, token,
      contact, email, issue,
      bookingRef: booking ? booking.ref : null,
      status: "OPEN",
      createdAt: new Date().toISOString()
    };

    claims.push(claim);
    save("baggage", claims);

    show(status, "Claim filed: " + claim.id, "ok");
    out.innerHTML = baggageCard(claim, booking);
    form.reset();
  });
}

function baggageCard(c, b) {
  return `
    <h4>Baggage Claim ${c.id}</h4>
    <div>Passenger: ${escapeHTML(c.name)}</div>
    <div>Flight: ${escapeHTML(c.flight)}</div>
    <div>Baggage Token: <strong>${escapeHTML(c.token)}</strong></div>
    <div>Status: ${c.status}</div>
    ${c.issue ? "<div style='margin-top:6px'>Issue: " + escapeHTML(c.issue) + "</div>" : ""}
    ${b ? `<div style='margin-top:6px'>Linked Booking: ${b.ref} (${b.from} → ${b.to})</div>` : ""}
    <div class="muted" style="margin-top:8px">We will contact you soon.</div>
  `;
}

// =============================
// FEEDBACK PAGE
// =============================
function initFeedback() {
  const form = document.getElementById("feedback-form");
  const status = document.getElementById("form-status");
  const out = document.getElementById("feedback-summary");
  const stats = document.getElementById("feedback-stats");

  updateStats(stats);

  form.addEventListener("submit", e => {
    e.preventDefault();
    clear(status);
    out.innerHTML = "";

    const name = v("#name");
    const email = v("#email");
    const rating = v("#rating");
    const message = v("#message");
    const sub = document.getElementById("subscribe").checked;

    if (!name || !email || !rating || !message) {
      show(status, "All fields are required.", "error");
      return;
    }

    const fb = {
      id: "FB" + genRef(),
      name, email,
      rating: parseInt(rating[0]),
      message,
      subscribed: sub,
      createdAt: new Date().toISOString()
    };

    const arr = load("feedback");
    arr.push(fb);
    save("feedback", arr);

    show(status, "Feedback recorded!", "ok");
    out.innerHTML = feedbackCard(fb);
    updateStats(stats);
    form.reset();
  });
}

function feedbackCard(f) {
  return `
    <h4>Feedback Received</h4>
    <div><strong>${escapeHTML(f.name)}</strong> — Rating: ${f.rating}/5</div>
    <div style="margin-top:6px">${escapeHTML(f.message)}</div>
    <div class="muted" style="margin-top:8px">${f.subscribed ? "Subscribed to updates" : "Not subscribed"}</div>
  `;
}

function updateStats(box) {
  const arr = load("feedback");

  if (!arr.length) {
    box.innerHTML = `<h4>Feedback Stats</h4><div class="muted">No feedback yet.</div>`;
    return;
  }

  const avg = (arr.reduce((a,c)=>a+c.rating,0)/arr.length).toFixed(1);

  box.innerHTML = `
    <h4>Feedback Stats</h4>
    <div>Average Rating: <strong>${avg}/5</strong></div>
    <div>Total Reviews: ${arr.length}</div>
    <div class="muted" style="margin-top:6px">Stored locally in your browser.</div>
  `;
}
