const express = require("express");
const cors = require("cors");
require("dotenv").config();
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Initialize SQLite database
const dbPath = path.join(__dirname, "todos.db");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("Error opening database:", err);
  } else {
    console.log("Connected to SQLite database");
    // Create todos table if it doesn't exist
    db.run(
      `CREATE TABLE IF NOT EXISTS todos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      (err) => {
        if (err) {
          console.error("Error creating table:", err);
        } else {
          console.log("Todos table ready");
        }
      }
    );
  }
});

// Promisify database operations
function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// GET /api/todos
app.get("/api/todos", async (_req, res) => {
  console.log("GET /api/todos called");
  try {
    const todos = await dbAll(
      "SELECT * FROM todos ORDER BY created_at DESC"
    );
    console.log("Fetched todos:", todos);
    return res.json(todos || []);
  } catch (error) {
    console.error("GET /api/todos failed:", error.message, error);
    return res.status(500).json({ message: "Failed to fetch todos." });
  }
});

// POST /api/todos
app.post("/api/todos", async (req, res) => {
  try {
    const { title } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const result = await dbRun("INSERT INTO todos (title) VALUES (?)", [
      String(title).trim(),
    ]);
    const todo = await dbGet("SELECT * FROM todos WHERE id = ?", [result.id]);
    return res.json(todo);
  } catch (error) {
    console.error("POST /api/todos failed:", error);
    return res.status(500).json({ message: "Failed to create todo." });
  }
});

// PUT /api/todos/:id
app.put("/api/todos/:id", async (req, res) => {
  try {
    const { completed } = req.body || {};
    const { id } = req.params;

    await dbRun("UPDATE todos SET completed = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [
      completed ? 1 : 0,
      id,
    ]);
    const todo = await dbGet("SELECT * FROM todos WHERE id = ?", [id]);
    return res.json(todo);
  } catch (error) {
    console.error("PUT /api/todos/:id failed:", error);
    return res.status(500).json({ message: "Failed to update todo." });
  }
});

// DELETE /api/todos/:id
app.delete("/api/todos/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await dbRun("DELETE FROM todos WHERE id = ?", [id]);
    return res.json({ message: "Todo deleted" });
  } catch (error) {
    console.error("DELETE /api/todos/:id failed:", error);
    return res.status(500).json({ message: "Failed to delete todo." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
