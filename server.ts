import express from "express";
import { createServer as createViteServer } from "vite";
import { Server } from "socket.io";
import http from "http";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("healthcare.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS hospitals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    location TEXT,
    total_beds INTEGER,
    available_beds INTEGER,
    total_icu INTEGER,
    available_icu INTEGER,
    latitude REAL,
    longitude REAL
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hospital_id INTEGER,
    name TEXT,
    specialty TEXT,
    status TEXT, -- 'available', 'busy', 'on-call'
    current_load INTEGER,
    FOREIGN KEY(hospital_id) REFERENCES hospitals(id)
  );

  CREATE TABLE IF NOT EXISTS queues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hospital_id INTEGER,
    patient_name TEXT,
    symptoms TEXT,
    severity_score INTEGER,
    status TEXT, -- 'waiting', 'consulting', 'completed', 'emergency'
    department TEXT,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(hospital_id) REFERENCES hospitals(id)
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hospital_id INTEGER,
    item_name TEXT,
    quantity INTEGER,
    threshold INTEGER,
    FOREIGN KEY(hospital_id) REFERENCES hospitals(id)
  );
`);

// Seed initial data if empty
const hospitalCount = db.prepare("SELECT COUNT(*) as count FROM hospitals").get() as { count: number };
if (hospitalCount.count === 0) {
  const insertHospital = db.prepare("INSERT INTO hospitals (name, location, total_beds, available_beds, total_icu, available_icu, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  insertHospital.run("AIIMS New Delhi", "Ansari Nagar", 2500, 120, 300, 15, 28.5672, 77.2100);
  insertHospital.run("Safdarjung Hospital", "New Delhi", 2900, 45, 150, 2, 28.5665, 77.2065);
  insertHospital.run("RML Hospital", "New Delhi", 1500, 80, 100, 8, 28.6245, 77.2025);

  const insertDoctor = db.prepare("INSERT INTO doctors (hospital_id, name, specialty, status, current_load) VALUES (?, ?, ?, ?, ?)");
  insertDoctor.run(1, "Dr. Sharma", "Cardiology", "available", 2);
  insertDoctor.run(1, "Dr. Gupta", "Neurology", "busy", 5);
  insertDoctor.run(2, "Dr. Verma", "Emergency", "available", 0);
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: "*",
    },
  });

  app.use(express.json());

  // API Routes
  app.get("/api/hospitals", (req, res) => {
    const hospitals = db.prepare("SELECT * FROM hospitals").all();
    res.json(hospitals);
  });

  app.get("/api/queue/:hospitalId", (req, res) => {
    const queue = db.prepare("SELECT * FROM queues WHERE hospital_id = ? AND status != 'completed' ORDER BY severity_score DESC, joined_at ASC").all(req.params.hospitalId);
    res.json(queue);
  });

  app.post("/api/queue/join", (req, res) => {
    const { hospital_id, patient_name, symptoms, severity_score, department } = req.body;
    const result = db.prepare("INSERT INTO queues (hospital_id, patient_name, symptoms, severity_score, status, department) VALUES (?, ?, ?, ?, 'waiting', ?)").run(hospital_id, patient_name, symptoms, severity_score, department);
    
    const newPatient = db.prepare("SELECT * FROM queues WHERE id = ?").get(result.lastInsertRowid);
    io.emit("queue_update", { hospital_id, newPatient });
    res.json(newPatient);
  });

  app.post("/api/emergency", (req, res) => {
    const { hospital_id, patient_name, symptoms } = req.body;
    // Emergency logic: High severity, auto-allocation
    const result = db.prepare("INSERT INTO queues (hospital_id, patient_name, symptoms, severity_score, status, department) VALUES (?, ?, ?, 10, 'emergency', 'ER')").run(hospital_id, patient_name, symptoms);
    
    // Update hospital beds
    db.prepare("UPDATE hospitals SET available_beds = available_beds - 1 WHERE id = ? AND available_beds > 0").run(hospital_id);
    
    const emergencyPatient = db.prepare("SELECT * FROM queues WHERE id = ?").get(result.lastInsertRowid);
    io.emit("emergency_alert", { hospital_id, emergencyPatient });
    res.json({ success: true, patient: emergencyPatient });
  });

  app.get("/api/stats", (req, res) => {
    const stats = {
      total_patients: db.prepare("SELECT COUNT(*) as count FROM queues").get(),
      emergency_cases: db.prepare("SELECT COUNT(*) as count FROM queues WHERE status = 'emergency'").get(),
      bed_occupancy: db.prepare("SELECT SUM(total_beds - available_beds) * 100.0 / SUM(total_beds) as rate FROM hospitals").get(),
    };
    res.json(stats);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  const PORT = 3000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // WebSocket logic
  io.on("connection", (socket) => {
    console.log("Client connected");
    socket.on("disconnect", () => console.log("Client disconnected"));
  });
}

startServer();
