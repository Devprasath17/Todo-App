const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const supabaseUrl = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const anonKey = process.env.SUPABASE_KEY?.trim();
const hasSupabaseConfig =
  Boolean(supabaseUrl) && Boolean(serviceRoleKey || anonKey);
const supabaseKey = serviceRoleKey || anonKey;

if (!hasSupabaseConfig) {
  console.warn(
    "Missing SUPABASE_URL and key. Add SUPABASE_SERVICE_ROLE_KEY (preferred) or SUPABASE_KEY in server/.env."
  );
}

const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl, supabaseKey)
  : null;

function assertSupabaseConfigured(res) {
  if (supabase) return true;
  res.status(500).json({
    message:
      "Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_KEY) in server/.env.",
  });
  return false;
}

function handleSupabaseError(res, error) {
  if (!error) return false;

  const message = error.message || "Supabase request failed.";
  if (message.toLowerCase().includes("row-level security")) {
    return res.status(403).json({
      message:
        "RLS blocked this action. Use SUPABASE_SERVICE_ROLE_KEY in backend or add RLS policies for todos table.",
    });
  }

  return res.status(400).json({ message });
}

app.post("/api/todos", async (req, res) => {
  try {
    if (!assertSupabaseConfigured(res)) return;

    const { title } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const { data, error } = await supabase
      .from("todos")
      .insert([{ title: String(title).trim(), completed: false }])
      .select();

    if (error) return handleSupabaseError(res, error);
    return res.json(data?.[0] || null);
  } catch (error) {
    console.error("POST /api/todos failed:", error);
    return res.status(500).json({ message: "Failed to create todo." });
  }
});

app.get("/api/todos", async (_req, res) => {
  try {
    if (!assertSupabaseConfigured(res)) return;

    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) return handleSupabaseError(res, error);
    return res.json(data);
  } catch (error) {
    console.error("GET /api/todos failed:", error);
    return res.status(500).json({ message: "Failed to fetch todos." });
  }
});

app.put("/api/todos/:id", async (req, res) => {
  try {
    if (!assertSupabaseConfigured(res)) return;

    const { completed } = req.body || {};
    const { data, error } = await supabase
      .from("todos")
      .update({ completed: Boolean(completed) })
      .eq("id", req.params.id)
      .select();

    if (error) return handleSupabaseError(res, error);
    return res.json(data?.[0] || null);
  } catch (error) {
    console.error("PUT /api/todos/:id failed:", error);
    return res.status(500).json({ message: "Failed to update todo." });
  }
});

app.delete("/api/todos/:id", async (req, res) => {
  try {
    if (!assertSupabaseConfigured(res)) return;

    const { error } = await supabase
      .from("todos")
      .delete()
      .eq("id", req.params.id);

    if (error) return handleSupabaseError(res, error);
    return res.json({ message: "Todo deleted" });
  } catch (error) {
    console.error("DELETE /api/todos/:id failed:", error);
    return res.status(500).json({ message: "Failed to delete todo." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
