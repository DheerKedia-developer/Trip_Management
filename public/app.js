// public/app.js
const main = document.getElementById("main");
const nav = document.getElementById("nav");

nav.addEventListener("click", (e) => {
  if (e.target.tagName === "BUTTON") {
    const tab = e.target.dataset.tab;
    openTab(tab);
  }
});

function openTab(tab) {
  main.innerHTML = "<h2>Loading...</h2>";
  switch(tab) {
    case "users": return renderUsers();
    case "destinations": return renderDestinations();
    case "bookings": return renderBookings();
    case "payments": return renderPayments();
    case "itineraries": return renderItineraries();
    case "activities": return renderActivities();
    case "reviews": return renderReviews();
    case "partners": return renderPartners();
    case "tickets": return renderTickets();
    case "notifications": return renderNotifications();
    case "promos": return renderPromos();
    case "analytics": return renderAnalytics();
    default: main.innerHTML = "<p>No tab</p>";
  }
}

/* ---------- helper fetch utils ---------- */
async function get(path){ const r = await fetch(path); return r.ok ? r.json() : null; }
async function post(path, body){ const r = await fetch(path, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); return r.json(); }
async function put(path, body){ const r = await fetch(path, {method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); return r.json(); }
async function del(path){ const r = await fetch(path,{method:"DELETE"}); return r.json(); }

/* ---------- USERS ---------- */
async function renderUsers(){
  const users = await get("/api/users");
  main.innerHTML = `
    <section>
      <h2>Users</h2>
      <form id="userForm">
        <input name="email" placeholder="email" required>
        <input name="full_name" placeholder="Full name" required>
        <input name="phone" placeholder="Phone">
        <select name="role"><option value="user">user</option><option value="admin">admin</option></select>
        <button type="submit">Create User</button>
      </form>
      <ul id="userList"></ul>
    </section>
  `;
  const list = document.getElementById("userList");
  const form = document.getElementById("userForm");
  users.forEach(u => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${u.full_name}</strong> (${u.email}) [${u.role}] 
      <button data-id="${u.user_id}" class="edit">Edit</button>
      <button data-id="${u.user_id}" class="delete">Delete</button>`;
    list.appendChild(li);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const body = { email: f.get("email"), password: "demo123", full_name: f.get("full_name"), phone: f.get("phone"), role: f.get("role") };
    await post("/api/users", body);
    renderUsers();
  });

  list.addEventListener("click", async (e) => {
    if (e.target.classList.contains("delete")) {
      await del(`/api/users/${e.target.dataset.id}`);
      renderUsers();
    } else if (e.target.classList.contains("edit")) {
      const id = e.target.dataset.id;
      const u = await get(`/api/users/${id}`);
      const newName = prompt("Full name", u.full_name);
      const newPhone = prompt("Phone", u.phone||"");
      const newRole = prompt("Role (user/admin)", u.role);
      if (newName) { await put(`/api/users/${id}`, { full_name: newName, phone: newPhone, role: newRole }); renderUsers(); }
    }
  });
}

/* ---------- DESTINATIONS ---------- */
async function renderDestinations(){
  const items = await get("/api/destinations");
  main.innerHTML = `
    <section>
      <h2>Destinations</h2>
      <form id="destForm">
        <input name="name" placeholder="Name" required>
        <input name="country" placeholder="Country">
        <input name="description" placeholder="Short description">
        <button>Create Destination</button>
      </form>
      <ul id="destList"></ul>
    </section>`;
  const list = document.getElementById("destList");
  items.forEach(d => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${d.name}</strong> — ${d.country} <button data-id="${d.dest_id}" class="edit">Edit</button><button data-id="${d.dest_id}" class="delete">Delete</button>`;
    list.appendChild(li);
  });
  document.getElementById("destForm").addEventListener("submit", async e=>{
    e.preventDefault(); const f=new FormData(e.target);
    await post("/api/destinations",{name:f.get("name"),country:f.get("country"),description:f.get("description")});
    renderDestinations();
  });
  list.addEventListener("click", async e => {
    if (e.target.classList.contains("delete")) { await del(`/api/destinations/${e.target.dataset.id}`); renderDestinations(); }
    if (e.target.classList.contains("edit")) {
      const id=e.target.dataset.id; const d=await get(`/api/destinations`); /* quick fetch, but we have list */
      const name=prompt("Name"); const country=prompt("Country"); const desc=prompt("Desc");
      if (name) { await put(`/api/destinations/${id}`, { name, country, description: desc }); renderDestinations(); }
    }
  });
}

/* ---------- BOOKINGS ---------- */
async function renderBookings(){
  const bookings = await get("/api/bookings");
  const users = await get("/api/users");
  const dests = await get("/api/destinations");
  main.innerHTML = `
    <section>
      <h2>Bookings</h2>
      <form id="bookingForm">
        <select name="user_id">${users.map(u=>`<option value="${u.user_id}">${u.full_name}</option>`).join("")}</select>
        <select name="dest_id">${dests.map(d=>`<option value="${d.dest_id}">${d.name}</option>`).join("")}</select>
        <input name="booking_type" placeholder="type (hotel/flight)" required>
        <input name="provider" placeholder="provider">
        <input name="start_date" type="date">
        <input name="end_date" type="date">
        <button>Create Booking</button>
      </form>
      <ul id="bookingList"></ul>
    </section>`;
  const list = document.getElementById("bookingList");
  bookings.forEach(b => {
    const li = document.createElement("li");
    li.innerHTML = `${b.booking_type} @ ${b.provider} for ${b.user_name || b.user_id} -> ${b.dest_name || b.dest_id} [${b.status}]
      <button data-id="${b.booking_id}" class="delete">Delete</button>
      <button data-id="${b.booking_id}" class="edit">Edit</button>`;
    list.appendChild(li);
  });

  document.getElementById("bookingForm").addEventListener("submit", async e=>{
    e.preventDefault(); const f=new FormData(e.target);
    await post("/api/bookings",{
      user_id:f.get("user_id"), dest_id:f.get("dest_id"), booking_type:f.get("booking_type"),
      provider:f.get("provider"), start_date:f.get("start_date")||null, end_date:f.get("end_date")||null
    });
    renderBookings();
  });

  list.addEventListener("click", async e=>{
    if (e.target.classList.contains("delete")) { await del(`/api/bookings/${e.target.dataset.id}`); renderBookings(); }
    if (e.target.classList.contains("edit")) {
      const id=e.target.dataset.id;
      const provider = prompt("Provider"); const status = prompt("Status (confirmed/pending/cancelled)");
      if (provider) { await put(`/api/bookings/${id}`, { provider, status, start_date:null, end_date:null }); renderBookings(); }
    }
  });
}

/* ---------- PAYMENTS ---------- */
async function renderPayments(){
  const payments = await get("/api/payments");
  const bookings = await get("/api/bookings");
  main.innerHTML = `
    <section>
      <h2>Payments</h2>
      <form id="paymentForm">
        <select name="booking_id">${bookings.map(b=>`<option value="${b.booking_id}">${b.booking_type} - ${b.provider}</option>`).join("")}</select>
        <input name="amount" placeholder="amount" required>
        <input name="method" placeholder="method (card/upi)">
        <button>Create Payment</button>
      </form>
      <ul id="paymentList"></ul>
    </section>`;
  const list = document.getElementById("paymentList");
  payments.forEach(p => {
    const li = document.createElement("li");
    li.innerHTML = `${p.amount} via ${p.method} for booking ${p.booking_id} [${p.status}] <button data-id="${p.payment_id}" class="delete">Delete</button>`;
    list.appendChild(li);
  });
  document.getElementById("paymentForm").addEventListener("submit", async e=>{
    e.preventDefault(); const f=new FormData(e.target);
    await post("/api/payments",{ booking_id:f.get("booking_id"), amount: parseFloat(f.get("amount")), method:f.get("method") });
    renderPayments();
  });
  list.addEventListener("click", async e=>{ if (e.target.classList.contains("delete")) { await del(`/api/payments/${e.target.dataset.id}`); renderPayments(); } });
}

/* ---------- ITINERARIES ---------- */
async function renderItineraries(){
  const items = await get("/api/itineraries");
  const users = await get("/api/users");
  main.innerHTML = `
    <section>
      <h2>Itineraries</h2>
      <form id="itForm">
        <select name="user_id">${users.map(u=>`<option value="${u.user_id}">${u.full_name}</option>`).join("")}</select>
        <input name="title" placeholder="Title">
        <input name="start_date" type="date">
        <input name="end_date" type="date">
        <label><input type="checkbox" name="offline_available"> Offline</label>
        <button>Create</button>
      </form>
      <ul id="itList"></ul>
    </section>`;
  const list=document.getElementById("itList");
  items.forEach(it => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${it.title}</strong> (${it.start_date} → ${it.end_date}) <button data-id="${it.itinerary_id}" class="delete">Delete</button>`;
    list.appendChild(li);
  });
  document.getElementById("itForm").addEventListener("submit", async e=>{
    e.preventDefault(); const f=new FormData(e.target);
    await post("/api/itineraries",{ user_id:f.get("user_id"), title:f.get("title"), start_date:f.get("start_date")||null, end_date:f.get("end_date")||null, offline_available: f.get("offline_available")?true:false });
    renderItineraries();
  });
  list.addEventListener("click", async e=>{ if (e.target.classList.contains("delete")) { await del(`/api/itineraries/${e.target.dataset.id}`); renderItineraries(); } });
}

/* ---------- ACTIVITIES ---------- */
async function renderActivities(){
  const activities = await get("/api/activities");
  const its = await get("/api/itineraries");
  main.innerHTML = `
    <section><h2>Activities</h2>
      <form id="actForm">
        <select name="itinerary_id">${its.map(i=>`<option value="${i.itinerary_id}">${i.title}</option>`).join("")}</select>
        <input name="activity_date" type="date">
        <input name="title" placeholder="Title">
        <input name="location" placeholder="Location">
        <button>Create Activity</button>
      </form>
      <ul id="actList"></ul>
    </section>`;
  const list=document.getElementById("actList");
  activities.forEach(a => {
    const li=document.createElement("li");
    li.innerHTML = `${a.activity_date} - ${a.title} @ ${a.location} <button data-id="${a.activity_id}" class="delete">Delete</button>`;
    list.appendChild(li);
  });
  document.getElementById("actForm").addEventListener("submit", async e=>{
    e.preventDefault(); const f=new FormData(e.target);
    await post("/api/activities",{ itinerary_id:f.get("itinerary_id"), activity_date:f.get("activity_date"), title:f.get("title"), location:f.get("location")});
    renderActivities();
  });
  list.addEventListener("click", async e=>{ if (e.target.classList.contains("delete")) { await del(`/api/activities/${e.target.dataset.id}`); renderActivities(); } });
}

/* ---------- REVIEWS ---------- */
async function renderReviews(){
  const reviews = await get("/api/reviews");
  const users = await get("/api/users");
  const dests = await get("/api/destinations");
  main.innerHTML = `
    <section>
      <h2>Reviews</h2>
      <form id="revForm">
        <select name="user_id">${users.map(u=>`<option value="${u.user_id}">${u.full_name}</option>`).join("")}</select>
        <select name="dest_id">${dests.map(d=>`<option value="${d.dest_id}">${d.name}</option>`).join("")}</select>
        <input name="rating" type="number" min="1" max="5" placeholder="rating" required>
        <input name="comment" placeholder="comment">
        <button>Create Review</button>
      </form>
      <ul id="revList"></ul>
    </section>`;
  const list=document.getElementById("revList");
  reviews.forEach(r=> list.appendChild(Object.assign(document.createElement("li"),{innerHTML:`${r.rating} ★ — ${r.comment} by ${r.user_name||r.user_id} <button data-id="${r.review_id}" class="delete">Delete</button>`})));
  document.getElementById("revForm").addEventListener("submit", async e=>{ e.preventDefault(); const f=new FormData(e.target); await post("/api/reviews",{ user_id:f.get("user_id"), dest_id:f.get("dest_id"), rating:parseInt(f.get("rating")), comment:f.get("comment")}); renderReviews(); });
  list.addEventListener("click", async e=>{ if (e.target.classList.contains("delete")) { await del(`/api/reviews/${e.target.dataset.id}`); renderReviews(); } });
}

/* ---------- PARTNERS ---------- */
async function renderPartners(){
  const partners = await get("/api/partners");
  main.innerHTML = `
    <section>
      <h2>Travel Partners</h2>
      <form id="partnerForm">
        <input name="name" placeholder="Name" required>
        <input name="partner_type" placeholder="Type (airline/hotel/agency)" required>
        <input name="contact_email" placeholder="Email">
        <input name="contact_number" placeholder="Phone">
        <button>Create Partner</button>
      </form>
      <ul id="partnerList"></ul>
    </section>`;
  const list=document.getElementById("partnerList");
  partners.forEach(p=> list.appendChild(Object.assign(document.createElement("li"),{innerHTML:`${p.name} (${p.partner_type}) — ${p.contact_email||''} <button data-id="${p.partner_id}" class="delete">Delete</button>`})));
  document.getElementById("partnerForm").addEventListener("submit", async e=>{ e.preventDefault(); const f=new FormData(e.target); await post("/api/partners",{ name:f.get("name"), partner_type:f.get("partner_type"), contact_email:f.get("contact_email"), contact_number:f.get("contact_number")}); renderPartners(); });
  list.addEventListener("click", async e=>{ if (e.target.classList.contains("delete")) { await del(`/api/partners/${e.target.dataset.id}`); renderPartners(); } });
}

/* ---------- SUPPORT TICKETS ---------- */
async function renderTickets(){
  const tickets = await get("/api/tickets");
  const users = await get("/api/users");
  main.innerHTML = `
    <section>
      <h2>Support Tickets</h2>
      <form id="ticketForm">
        <select name="user_id">${users.map(u=>`<option value="${u.user_id}">${u.full_name}</option>`).join("")}</select>
        <input name="subject" placeholder="Subject" required>
        <input name="message" placeholder="Message" required>
        <button>Create Ticket</button>
      </form>
      <ul id="ticketList"></ul>
    </section>`;
  const list=document.getElementById("ticketList");
  tickets.forEach(t => list.appendChild(Object.assign(document.createElement("li"),{innerHTML:`[${t.status}] ${t.subject} — ${t.full_name} <button data-id="${t.ticket_id}" class="resolve">Resolve</button> <button data-id="${t.ticket_id}" class="delete">Delete</button>`})));
  document.getElementById("ticketForm").addEventListener("submit", async e=>{ e.preventDefault(); const f=new FormData(e.target); await post("/api/tickets",{ user_id:f.get("user_id"), subject:f.get("subject"), message:f.get("message") }); renderTickets(); });
  list.addEventListener("click", async e=>{ if (e.target.classList.contains("resolve")) { await put(`/api/tickets/${e.target.dataset.id}`, { status:"resolved", resolved_at: new Date().toISOString() }); renderTickets(); } if (e.target.classList.contains("delete")) { await del(`/api/tickets/${e.target.dataset.id}`); renderTickets(); } });
}

/* ---------- NOTIFICATIONS ---------- */
async function renderNotifications(){
  const notes = await get("/api/notifications");
  const users = await get("/api/users");
  main.innerHTML = `
    <section>
      <h2>Notifications</h2>
      <form id="noteForm">
        <select name="user_id">${users.map(u=>`<option value="${u.user_id}">${u.full_name}</option>`).join("")}</select>
        <input name="title" placeholder="Title" required>
        <input name="message" placeholder="Message" required>
        <button>Create</button>
      </form>
      <ul id="noteList"></ul>
    </section>`;
  const list=document.getElementById("noteList");
  notes.forEach(n => list.appendChild(Object.assign(document.createElement("li"),{innerHTML:`${n.title} — ${n.message} [read:${n.is_read}] <button data-id="${n.notification_id}" class="mark">Mark read</button> <button data-id="${n.notification_id}" class="delete">Delete</button>`})));
  document.getElementById("noteForm").addEventListener("submit", async e=>{ e.preventDefault(); const f=new FormData(e.target); await post("/api/notifications",{ user_id:f.get("user_id"), title:f.get("title"), message:f.get("message")}); renderNotifications(); });
  list.addEventListener("click", async e=>{ if (e.target.classList.contains("mark")) { await put(`/api/notifications/${e.target.dataset.id}`, { is_read:true }); renderNotifications(); } if (e.target.classList.contains("delete")) { await del(`/api/notifications/${e.target.dataset.id}`); renderNotifications(); } });
}

/* ---------- PROMO CODES ---------- */
async function renderPromos(){
  const promos = await get("/api/promos");
  main.innerHTML = `
    <section>
      <h2>Promo Codes</h2>
      <form id="promoForm">
        <input name="code" placeholder="Code (unique)" required>
        <input name="description" placeholder="Description">
        <input name="discount_percent" type="number" min="1" max="100" placeholder="discount">
        <input name="valid_from" type="date">
        <input name="valid_until" type="date">
        <button>Create Promo</button>
      </form>
      <ul id="promoList"></ul>
    </section>`;
  const list=document.getElementById("promoList");
  promos.forEach(p=> list.appendChild(Object.assign(document.createElement("li"),{innerHTML:`${p.code} — ${p.discount_percent}% (${p.valid_from} → ${p.valid_until}) <button data-id="${p.promo_id}" class="delete">Delete</button>`})));
  document.getElementById("promoForm").addEventListener("submit", async e=>{ e.preventDefault(); const f=new FormData(e.target); await post("/api/promos",{ code:f.get("code"), description:f.get("description"), discount_percent:parseInt(f.get("discount_percent")), valid_from:f.get("valid_from")||null, valid_until:f.get("valid_until")||null }); renderPromos(); });
  list.addEventListener("click", async e=>{ if (e.target.classList.contains("delete")) { await del(`/api/promos/${e.target.dataset.id}`); renderPromos(); } });
}

/* ---------- ANALYTICS ---------- */
async function renderAnalytics(){
  const rows = await get("/api/analytics");
  main.innerHTML = `<section><h2>Analytics</h2><pre>${JSON.stringify(rows, null, 2)}</pre></section>`;
}

/* ------- Start on Users tab ------- */
openTab("users");
