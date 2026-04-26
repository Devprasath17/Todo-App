function Todo({ todo, onToggle, onDelete }) {
  return (
    <article className={`todo-item ${todo.completed ? "todo-done" : ""}`}>
      <button
        className={`check-btn ${todo.completed ? "checked" : ""}`}
        onClick={() => onToggle(todo)}
        aria-label={`Mark ${todo.title} as ${
          todo.completed ? "not completed" : "completed"
        }`}
      >
        {todo.completed ? "✓" : " "}
      </button>
      <div>
        <p className={todo.completed ? "done" : ""}>{todo.title}</p>
        <small className="todo-tag">{todo.completed ? "Completed" : "Work"}</small>
      </div>
      <button className="delete-btn" onClick={() => onDelete(todo.id)}>
        ✕
      </button>
    </article>
  );
}

export default Todo;
