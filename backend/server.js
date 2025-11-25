// backend/server.js
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(morgan("dev"));
app.use(express.static(path.join(__dirname, "../public")));

const sendErr = (res, err) => {
  console.error(err);
  return res.status(500).json({ error: "Server error", details: err.message });
};

app.get("/api/users", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM users ORDER BY created_at DESC");
    res.json(rows);
  } catch (err) { sendErr(res, err); }
});

app.get("/api/users/:id", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE user_id=$1", [req.params.id]);
    res.json(rows[0] || null);
  } catch (err) { sendErr(res, err); }
});

app.post("/api/users", async (req, res) => {
  try {
    const { email, password, full_name, phone, role } = req.body;
    const q = `INSERT INTO users(email,password,full_name,phone,role) VALUES($1,$2,$3,$4,$5) RETURNING *`;
    const { rows } = await pool.query(q, [email,password,full_name,phone,role||"user"]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/users/:id", async (req, res) => {
  try {
    const { full_name, phone, role } = req.body;
    const q = `UPDATE users SET full_name=$1, phone=$2, role=$3 WHERE user_id=$4 RETURNING *`;
    const { rows } = await pool.query(q, [full_name, phone, role, req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/users/:id", async (req,res) => {
  try {
    await pool.query("DELETE FROM users WHERE user_id=$1", [req.params.id]);
    res.json({ message: "deleted" });
  } catch (err) { sendErr(res, err); }
});

app.get("/api/destinations", async (req,res) => {
  try { const { rows } = await pool.query("SELECT * FROM destinations ORDER BY name"); res.json(rows); }
  catch (err) { sendErr(res, err); }
});

app.post("/api/destinations", async (req,res) => {
  try {
    const { name,country,description } = req.body;
    const { rows } = await pool.query(
      "INSERT INTO destinations(name,country,description) VALUES($1,$2,$3) RETURNING *",
      [name,country,description]
    );
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/destinations/:id", async (req,res) => {
  try {
    const { name,country,description } = req.body;
    const { rows } = await pool.query(
      "UPDATE destinations SET name=$1,country=$2,description=$3 WHERE dest_id=$4 RETURNING *",
      [name,country,description,req.params.id]
    );
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/destinations/:id", async (req,res) => {
  try {
    await pool.query("DELETE FROM destinations WHERE dest_id=$1", [req.params.id]);
    res.json({ message: "deleted" });
  } catch (err) { sendErr(res, err); }
});

app.get("/api/bookings", async (req,res) => {
  try {
    const { rows } = await pool.query(
      `SELECT b.*, u.full_name AS user_name, d.name AS dest_name
       FROM bookings b
       LEFT JOIN users u ON b.user_id=u.user_id
       LEFT JOIN destinations d ON b.dest_id=d.dest_id
       ORDER BY b.created_at DESC`
    );
    res.json(rows);
  } catch (err) { sendErr(res, err); }
});

app.post("/api/bookings", async (req,res) => {
  try {
    const { user_id, dest_id, booking_type, provider, start_date, end_date, status } = req.body;
    const q = `INSERT INTO bookings(user_id,dest_id,booking_type,provider,start_date,end_date,status)
               VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`;
    const { rows } = await pool.query(q, [user_id,dest_id,booking_type,provider,start_date,end_date,status||"confirmed"]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/bookings/:id", async (req,res) => {
  try {
    const { provider, start_date, end_date, status } = req.body;
    const q = `UPDATE bookings SET provider=$1, start_date=$2, end_date=$3, status=$4 WHERE booking_id=$5 RETURNING *`;
    const { rows } = await pool.query(q, [provider,start_date,end_date,status,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/bookings/:id", async (req,res) => {
  try { await pool.query("DELETE FROM bookings WHERE booking_id=$1", [req.params.id]); res.json({ message: "deleted" }); }
  catch (err) { sendErr(res, err); }
});


app.get("/api/payments", async (req,res) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.*, b.provider, b.booking_type, b.user_id FROM payments p LEFT JOIN bookings b ON p.booking_id=b.booking_id ORDER BY p.paid_at DESC`
    );
    res.json(rows);
  } catch (err) { sendErr(res, err); }
});

app.post("/api/payments", async (req,res) => {
  try {
    const { booking_id, amount, method, status } = req.body;
    const { rows } = await pool.query(
      "INSERT INTO payments(booking_id,amount,method,status) VALUES($1,$2,$3,$4) RETURNING *",
      [booking_id,amount,method,status||"success"]
    );
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/payments/:id", async (req,res) => {
  try {
    const { status } = req.body;
    const { rows } = await pool.query("UPDATE payments SET status=$1 WHERE payment_id=$2 RETURNING *",[status,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/payments/:id", async (req,res) => {
  try { await pool.query("DELETE FROM payments WHERE payment_id=$1", [req.params.id]); res.json({ message: "deleted" }); }
  catch (err) { sendErr(res, err); }
});

app.get("/api/reviews", async (req,res) => {
  try {
    const { rows } = await pool.query(`SELECT r.*, u.full_name AS user_name, d.name AS dest_name FROM reviews r
      LEFT JOIN users u ON r.user_id=u.user_id LEFT JOIN destinations d ON r.dest_id=d.dest_id ORDER BY r.created_at DESC`);
    res.json(rows);
  } catch (err) { sendErr(res, err); }
});

app.post("/api/reviews", async (req,res) => {
  try {
    const { user_id, dest_id, rating, comment } = req.body;
    const { rows } = await pool.query("INSERT INTO reviews(user_id,dest_id,rating,comment) VALUES($1,$2,$3,$4) RETURNING *",[user_id,dest_id,rating,comment]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/reviews/:id", async (req,res) => {
  try {
    const { rating, comment } = req.body;
    const { rows } = await pool.query("UPDATE reviews SET rating=$1, comment=$2 WHERE review_id=$3 RETURNING *",[rating,comment,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/reviews/:id", async (req,res) => {
  try { await pool.query("DELETE FROM reviews WHERE review_id=$1",[req.params.id]); res.json({ message:"deleted" }); }
  catch (err) { sendErr(res, err); }
});


app.get("/api/itineraries", async (req,res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM itineraries ORDER BY created_at DESC");
    res.json(rows);
  } catch (err) { sendErr(res, err); }
});

app.post("/api/itineraries", async (req,res) => {
  try {
    const { user_id, title, start_date, end_date, offline_available } = req.body;
    const q = `INSERT INTO itineraries(user_id,title,start_date,end_date,offline_available) VALUES($1,$2,$3,$4,$5) RETURNING *`;
    const { rows } = await pool.query(q, [user_id,title,start_date,end_date,offline_available||false]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/itineraries/:id", async (req,res) => {
  try {
    const { title, start_date, end_date, offline_available } = req.body;
    const { rows } = await pool.query("UPDATE itineraries SET title=$1,start_date=$2,end_date=$3,offline_available=$4 WHERE itinerary_id=$5 RETURNING *",[title,start_date,end_date,offline_available,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/itineraries/:id", async (req,res) => {
  try { await pool.query("DELETE FROM itineraries WHERE itinerary_id=$1",[req.params.id]); res.json({ message:"deleted" }); }
  catch (err) { sendErr(res, err); }
});

app.get("/api/activities", async (req,res) => {
  try { const { rows } = await pool.query("SELECT * FROM itinerary_activities ORDER BY activity_date"); res.json(rows); }
  catch (err) { sendErr(res, err); }
});

app.post("/api/activities", async (req,res) => {
  try {
    const { itinerary_id, activity_date, title, notes, location } = req.body;
    const { rows } = await pool.query("INSERT INTO itinerary_activities(itinerary_id,activity_date,title,notes,location) VALUES($1,$2,$3,$4,$5) RETURNING *",[itinerary_id,activity_date,title,notes,location]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/activities/:id", async (req,res) => {
  try {
    const { activity_date, title, notes, location } = req.body;
    const { rows } = await pool.query("UPDATE itinerary_activities SET activity_date=$1,title=$2,notes=$3,location=$4 WHERE activity_id=$5 RETURNING *",[activity_date,title,notes,location,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/activities/:id", async (req,res) => {
  try { await pool.query("DELETE FROM itinerary_activities WHERE activity_id=$1",[req.params.id]); res.json({ message:"deleted" }); }
  catch (err) { sendErr(res, err); }
});

app.get("/api/tickets", async (req,res) => {
  try { const { rows } = await pool.query("SELECT t.*, u.full_name FROM support_tickets t JOIN users u ON t.user_id=u.user_id ORDER BY t.created_at DESC"); res.json(rows); }
  catch (err) { sendErr(res, err); }
});

app.post("/api/tickets", async (req,res) => {
  try {
    const { user_id, subject, message, status, priority } = req.body;
    const { rows } = await pool.query("INSERT INTO support_tickets(user_id,subject,message,status,priority) VALUES($1,$2,$3,$4,$5) RETURNING *",[user_id,subject,message,status||"open",priority||"medium"]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/tickets/:id", async (req,res) => {
  try {
    const { status, resolved_at } = req.body;
    const { rows } = await pool.query("UPDATE support_tickets SET status=$1, resolved_at=$2 WHERE ticket_id=$3 RETURNING *",[status,resolved_at,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/tickets/:id", async (req,res) => {
  try { await pool.query("DELETE FROM support_tickets WHERE ticket_id=$1",[req.params.id]); res.json({ message:"deleted" }); }
  catch (err) { sendErr(res, err); }
});


app.get("/api/partners", async (req,res) => {
  try { const { rows } = await pool.query("SELECT * FROM travel_partners ORDER BY joined_at DESC"); res.json(rows); }
  catch (err) { sendErr(res, err); }
});

app.post("/api/partners", async (req,res) => {
  try {
    const { name, partner_type, contact_email, contact_number, rating, active } = req.body;
    const { rows } = await pool.query("INSERT INTO travel_partners(name,partner_type,contact_email,contact_number,rating,active) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",[name,partner_type,contact_email,contact_number,rating||null, active!==undefined?active:true]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/partners/:id", async (req,res) => {
  try {
    const { contact_email, contact_number, rating, active } = req.body;
    const { rows } = await pool.query("UPDATE travel_partners SET contact_email=$1,contact_number=$2,rating=$3,active=$4 WHERE partner_id=$5 RETURNING *",[contact_email,contact_number,rating,active,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/partners/:id", async (req,res) => {
  try { await pool.query("DELETE FROM travel_partners WHERE partner_id=$1",[req.params.id]); res.json({ message:"deleted" }); }
  catch (err) { sendErr(res, err); }
});

app.get("/api/notifications", async (req,res) => {
  try { const { rows } = await pool.query("SELECT n.*, u.full_name FROM notifications n JOIN users u ON n.user_id=u.user_id ORDER BY n.created_at DESC"); res.json(rows); }
  catch (err) { sendErr(res, err); }
});

app.post("/api/notifications", async (req,res) => {
  try {
    const { user_id, title, message } = req.body;
    const { rows } = await pool.query("INSERT INTO notifications(user_id,title,message) VALUES($1,$2,$3) RETURNING *",[user_id,title,message]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/notifications/:id", async (req,res) => {
  try {
    const { is_read } = req.body;
    const { rows } = await pool.query("UPDATE notifications SET is_read=$1 WHERE notification_id=$2 RETURNING *",[is_read,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/notifications/:id", async (req,res) => {
  try { await pool.query("DELETE FROM notifications WHERE notification_id=$1",[req.params.id]); res.json({ message:"deleted" }); }
  catch (err) { sendErr(res, err); }
});

app.get("/api/promos", async (req,res) => {
  try { const { rows } = await pool.query("SELECT * FROM promo_codes ORDER BY created_at DESC"); res.json(rows); }
  catch (err) { sendErr(res, err); }
});

app.post("/api/promos", async (req,res) => {
  try {
    const { code, description, discount_percent, valid_from, valid_until, active } = req.body;
    const q = `INSERT INTO promo_codes(code,description,discount_percent,valid_from,valid_until,active) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`;
    const { rows } = await pool.query(q, [code,description,discount_percent,valid_from,valid_until, active!==undefined?active:true]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.put("/api/promos/:id", async (req,res) => {
  try {
    const { description, discount_percent, valid_from, valid_until, active } = req.body;
    const q = `UPDATE promo_codes SET description=$1, discount_percent=$2, valid_from=$3, valid_until=$4, active=$5 WHERE promo_id=$6 RETURNING *`;
    const { rows } = await pool.query(q, [description,discount_percent,valid_from,valid_until,active,req.params.id]);
    res.json(rows[0]);
  } catch (err) { sendErr(res, err); }
});

app.delete("/api/promos/:id", async (req,res) => {
  try { await pool.query("DELETE FROM promo_codes WHERE promo_id=$1",[req.params.id]); res.json({ message:"deleted" }); }
  catch (err) { sendErr(res, err); }
});


app.get("/api/analytics", async (req,res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM admin_analytics ORDER BY report_date DESC LIMIT 20");
    res.json(rows);
  } catch (err) { sendErr(res, err); }
});


app.get("/", (req,res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
