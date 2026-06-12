import { useEffect, useRef, useState } from "react";
import API from "./services/api";
import Todo from "./components/Todo";

function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const taskInputRef = useRef(null);

  const fetchTodos = async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await API.get("/todos");
      setTodos(res.data);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to load todos from backend."
      );
      console.error("Failed to fetch todos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  const addTodo = async () => {
    if (!title.trim()) return;
    setErrorMessage("");
    try {
      await API.post("/todos", { title: title.trim() });
      setTitle("");
      fetchTodos();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to create todo right now."
      );
      console.error("Failed to add todo:", error);
    }
  };

  const deleteTodo = async (id) => {
    setErrorMessage("");
    try {
      await API.delete(`/todos/${id}`);
      fetchTodos();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to delete todo right now."
      );
      console.error("Failed to delete todo:", error);
    }
  };

  const toggleTodo = async (todo) => {
    setErrorMessage("");
    try {
      await API.put(`/todos/${todo.id}`, { completed: !todo.completed });
      fetchTodos();
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to update todo right now."
      );
      console.error("Failed to update todo:", error);
    }
  };

  const handleFabClick = () => {
    if (!title.trim()) {
      taskInputRef.current?.focus();
      setErrorMessage("Type a task first, then tap + to add it.");
      return;
    }

    addTodo();
  };

  const completedCount = todos.filter((todo) => todo.completed).length;
  const pendingCount = todos.length - completedCount;
  const completionPercent = todos.length
    ? Math.round((completedCount / todos.length) * 100)
    : 0;

  const filteredTodos = todos.filter((todo) => {
    if (activeFilter === "completed") return todo.completed;
    if (activeFilter === "pending") return !todo.completed;
    return true;
  });

  return (
    <main className="app">
      <section className="todo-shell">
        <header className="topbar">
          <p className="brand">TaskCommand</p>
        </header>

        <section className="hero">
          <h1>Task Dashboard</h1>
          <p>
            Plan your day better with <strong>{pendingCount}</strong> pending
            tasks.
          </p>
        </section>

        <section className="add-card">
          <input
            ref={taskInputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a task to your card"
            onKeyDown={(e) => e.key === "Enter" && addTodo()}
          />
          <button onClick={addTodo}>Capture</button>
        </section>

        <div className="filters">
          <button
            className={activeFilter === "all" ? "active" : ""}
            onClick={() => setActiveFilter("all")}
          >
            All Tasks
          </button>
          <button
            className={activeFilter === "pending" ? "active" : ""}
            onClick={() => setActiveFilter("pending")}
          >
            Pending
          </button>
          <button
            className={activeFilter === "completed" ? "active" : ""}
            onClick={() => setActiveFilter("completed")}
          >
            Completed
          </button>
        </div>

        {errorMessage && <p className="error-text">{errorMessage}</p>}

        {loading ? (
          <p className="muted">Syncing tasks...</p>
        ) : filteredTodos.length ? (
          <div className="todo-list animated">
            {filteredTodos.map((todo) => (
              <Todo
                key={todo.id}
                todo={todo}
                onToggle={toggleTodo}
                onDelete={deleteTodo}
              />
            ))}
          </div>
        ) : (
          <p className="muted">No tasks in this section.</p>
        )}

        <section className="insights">
          <div className="focus-card">
            <h3>Focus</h3>
            <p>Weekly Completion</p>
            <div className="bars">
              <span style={{ height: "28%" }} />
              <span style={{ height: "45%" }} />
              <span style={{ height: "22%" }} />
              <span style={{ height: "60%" }} />
              <span style={{ height: `${Math.max(completionPercent, 12)}%` }} />
              <span style={{ height: "10%" }} />
            </div>
          </div>
          <div className="score-card">
            <h3>{completionPercent}%</h3>
            <p>Efficiency Score</p>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </section>

        <button className="fab" onClick={handleFabClick} aria-label="Add todo">
          +
        </button>
      </section>
    </main>
  );
}

export default App;
