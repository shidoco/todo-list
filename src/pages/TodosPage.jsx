import { useCallback, useEffect, useReducer } from 'react';
import { useSearchParams } from 'react-router';
import TodoForm from '../features/Todos/TodoForm.jsx';
import TodoList from '../features/Todos/TodoList/TodoList.jsx';
import FilterInput from '../shared/FilterInput.jsx';
import SortBy from '../shared/SortBy.jsx';
import StatusFilter from '../shared/StatusFilter.jsx';
import { useAuth } from '../contexts/useAuth.js';
import { todoReducer, initialTodoState, TODO_ACTIONS } from '../reducers/todoReducer.js';
import useDebounce from '../utils/useDebounce.js';
import { apiUrl } from '../utils/api.js';

function TodosPage() {
  const { token } = useAuth();
  const [searchParams] = useSearchParams();
  const [state, dispatch] = useReducer(todoReducer, initialTodoState);
  const statusFilter = searchParams.get('status') || 'all';
  const {
    todoList,
    error,
    filterError,
    isTodoListLoading,
    sortBy,
    sortDirection,
    filterTerm,
    dataVersion,
  } = state;
  const debouncedFilterTerm = useDebounce(filterTerm, 300);
  const debouncedLoading = useDebounce(isTodoListLoading, 500);

  const fetchTodos = useCallback(async () => {
    dispatch({ type: TODO_ACTIONS.FETCH_START });
    try {
      const params = new URLSearchParams({ sortBy, sortDirection, limit: 100 });
      if (debouncedFilterTerm) params.set('find', debouncedFilterTerm);
      const response = await fetch(apiUrl(`/api/tasks?${params}`), {
        headers: { 'X-CSRF-TOKEN': token },
        credentials: 'include',
      });

      if (response.status === 200 || response.status === 404) {
        const data = response.status === 404 ? { tasks: [] } : await response.json();
        dispatch({ type: TODO_ACTIONS.FETCH_SUCCESS, payload: data.tasks });
      } else if (response.status === 401) {
        dispatch({
          type: TODO_ACTIONS.FETCH_ERROR,
          payload: { message: 'Error fetching todos: Unauthorized.' },
        });
      } else {
        throw new Error(`Failed to fetch todos: ${response.status}`);
      }
    } catch (requestError) {
      dispatch({
        type: TODO_ACTIONS.FETCH_ERROR,
        payload: { message: `Error fetching todos: ${requestError.message}` },
      });
    }
  }, [token, sortBy, sortDirection, debouncedFilterTerm]);

  const invalidateCache = useCallback(() => {
    fetchTodos();
  }, [fetchTodos]);

  useEffect(() => {
    if (token) fetchTodos();
  }, [token, fetchTodos]);

  async function addTodo(todoTitle) {
    const newTodo = { id: Date.now(), title: todoTitle, isCompleted: false };
    dispatch({ type: TODO_ACTIONS.ADD_TODO_START, payload: newTodo });
    try {
      const response = await fetch(apiUrl('/api/tasks'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': token,
        },
        credentials: 'include',
        body: JSON.stringify({ title: todoTitle, isCompleted: false }),
      });
      if (response.status === 200 || response.status === 201) {
        const serverTodo = await response.json();
        dispatch({
          type: TODO_ACTIONS.ADD_TODO_SUCCESS,
          payload: { id: newTodo.id, serverTodo },
        });
        invalidateCache();
      } else {
        throw new Error('Failed to add todo.');
      }
    } catch {
      dispatch({ type: TODO_ACTIONS.ADD_TODO_ERROR, payload: newTodo.id });
    }
  }

  async function completeTodo(id) {
    const originalTodo = todoList.find((todo) => todo.id === id);
    dispatch({ type: TODO_ACTIONS.COMPLETE_TODO_START, payload: id });
    try {
      const response = await fetch(apiUrl(`/api/tasks/${id}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': token,
        },
        credentials: 'include',
        body: JSON.stringify({ isCompleted: true }),
      });
      if (response.status === 200) {
        const serverTodo = await response.json();
        dispatch({
          type: TODO_ACTIONS.COMPLETE_TODO_SUCCESS,
          payload: { id: serverTodo.id, serverTodo },
        });
        invalidateCache();
      } else {
        throw new Error('Failed to complete todo.');
      }
    } catch {
      dispatch({
        type: TODO_ACTIONS.COMPLETE_TODO_ERROR,
        payload: { id, og: originalTodo },
      });
    }
  }

  async function updateTodo(editedTodo) {
    const originalTodo = todoList.find((todo) => todo.id === editedTodo.id);
    dispatch({
      type: TODO_ACTIONS.UPDATE_TODO_START,
      payload: { id: editedTodo.id, editedTodo },
    });
    try {
      const response = await fetch(apiUrl(`/api/tasks/${editedTodo.id}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': token,
        },
        credentials: 'include',
        body: JSON.stringify({
          title: editedTodo.title,
          isCompleted: editedTodo.isCompleted,
        }),
      });
      if (response.status === 200) {
        const serverTodo = await response.json();
        dispatch({
          type: TODO_ACTIONS.UPDATE_TODO_SUCCESS,
          payload: { id: serverTodo.id, serverTodo },
        });
        invalidateCache();
      } else {
        throw new Error('Failed to update todo.');
      }
    } catch {
      dispatch({
        type: TODO_ACTIONS.UPDATE_TODO_ERROR,
        payload: { id: editedTodo.id, originalTodo },
      });
    }
  }

  async function deleteTodo(id) {
    const originalTodo = todoList.find((todo) => todo.id === id);
    dispatch({ type: TODO_ACTIONS.DELETE_TODO_START, payload: { id } });
    try {
      const response = await fetch(apiUrl(`/api/tasks/${id}/trash`), {
        method: 'PATCH',
        headers: { 'X-CSRF-TOKEN': token },
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to move todo to recycle bin.');
      dispatch({ type: TODO_ACTIONS.DELETE_TODO_SUCCESS });
      invalidateCache();
    } catch {
      dispatch({ type: TODO_ACTIONS.DELETE_TODO_ERROR, payload: originalTodo });
    }
  }

  return (
    <main className="page-container">
      <section className="surface-card space-y-7 p-5 sm:p-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="page-title">My To-Dos</h1></div>
          <div className="rounded-xl bg-[#f9edf2] px-4 py-3 text-center">
            <p className="text-2xl font-extrabold leading-none text-[#bd527c]">{todoList.length}</p>
            <p className="mt-1 text-xs font-extrabold uppercase tracking-wide text-[#82757c]">Tasks</p>
          </div>
        </div>

        {error && (
          <div className="status-message">
            <div>{error}</div>
            <button className="secondary-button mt-3 text-sm" onClick={() => dispatch({ type: TODO_ACTIONS.CLEAR_ERROR })}>Clear Error</button>
          </div>
        )}

        {filterError && (
          <div className="status-message">
            <p>{filterError}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="primary-button text-sm" onClick={() => dispatch({ type: TODO_ACTIONS.CLEAR_FILTER_ERROR })}>Clear Filter Error</button>
              <button className="secondary-button text-sm" onClick={() => dispatch({ type: TODO_ACTIONS.RESET_FILTERS })}>Reset Filters</button>
            </div>
          </div>
        )}

        {debouncedLoading && (
          <div className="rounded-xl bg-[#f9edf2] px-4 py-3 text-sm font-bold text-[#765b68]" role="status">
            Loading to-dos...
          </div>
        )}

        <div className="grid gap-4 rounded-2xl border border-[#efe5e9] bg-[#fcf8fa] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <SortBy
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSortByChange={(newSort) => dispatch({
              type: TODO_ACTIONS.SET_SORT,
              payload: { sortBy: newSort, sortDirection },
            })}
            onSortDirectionChange={(newDirection) => dispatch({
              type: TODO_ACTIONS.SET_SORT,
              payload: { sortBy, sortDirection: newDirection },
            })}
          />
          <StatusFilter />
          <FilterInput filterTerm={filterTerm} onFilterChange={(newTerm) => dispatch({ type: TODO_ACTIONS.SET_FILTER, payload: newTerm })} />
        </div>

        <div className="border-t border-[#f0e7eb] pt-6">
          <TodoForm onAddTodo={addTodo} />
        </div>
        <TodoList
          todoList={todoList}
          onCompleteTodo={completeTodo}
          onUpdateTodo={updateTodo}
          onDeleteTodo={deleteTodo}
          dataVersion={dataVersion}
          statusFilter={statusFilter}
        />
      </section>
    </main>
  );
}

export default TodosPage;