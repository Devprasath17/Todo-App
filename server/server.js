const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const hasSupabaseConfig =
  Boolean(process.env.SUPABASE_URL) &&
  Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY);
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

if (!hasSupabaseConfig) {
  console.warn(
    "Missing SUPABASE_URL and key. Add SUPABASE_SERVICE_ROLE_KEY (preferred) or SUPABASE_KEY in server/.env."
  );
}

const supabase = hasSupabaseConfig
  ? createClient(process.env.SUPABASE_URL, supabaseKey)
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
  if (!assertSupabaseConfigured(res)) return;

  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ message: "Title is required" });
  }

  const { data, error } = await supabase
    .from("todos")
    .insert([{ title: title.trim(), completed: false }])
    .select();

  if (error) return handleSupabaseError(res, error);
  return res.json(data[0]);
});

app.get("/api/todos", async (_req, res) => {
  if (!assertSupabaseConfigured(res)) return;

  const { data, error } = await supabase
    .from("todos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return handleSupabaseError(res, error);
  return res.json(data);
});

app.put("/api/todos/:id", async (req, res) => {
  if (!assertSupabaseConfigured(res)) return;

  const { completed } = req.body;

  const { data, error } = await supabase
    .from("todos")
    .update({ completed })
    .eq("id", req.params.id)
    .select();

  if (error) return handleSupabaseError(res, error);
  return res.json(data[0]);
});

app.delete("/api/todos/:id", async (req, res) => {
  if (!assertSupabaseConfigured(res)) return;

  const { error } = await supabase.from("todos").delete().eq("id", req.params.id);

  if (error) return handleSupabaseError(res, error);
  return res.json({ message: "Todo deleted" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
