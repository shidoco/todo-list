import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/useAuth.js';
import { apiUrl } from '../utils/api.js';

function RecycleBinPage() {
  const { token } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');

  const requestTrash = useCallback(async () => {
    const response = await fetch(apiUrl('/api/tasks?trashOnly=true&limit=100'), {
      headers: { 'X-CSRF-TOKEN': token },
      credentials: 'include',
    });

    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`Could not load recycle bin (${response.status}).`);
    const data = await response.json();
    return data.tasks || [];
  }, [token]);

  useEffect(() => {
    let active = true;
    async function loadTrash() {
      try {
        const trashedTasks = await requestTrash();
        if (active) setTasks(trashedTasks);
      } catch (requestError) {
        if (active) setError(requestError.message || 'Could not load recycle bin.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadTrash();
    return () => { active = false; };
  }, [requestTrash]);

  async function runTrashAction(actionKey, url, method, failureMessage) {
    setBusyAction(actionKey);
    setError('');
    try {
      const response = await fetch(apiUrl(url), {
        method,
        headers: { 'X-CSRF-TOKEN': token },
        credentials: 'include',
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || failureMessage);
      }
      setTasks(await requestTrash());
    } catch (requestError) {
      setError(requestError.message || failureMessage);
    } finally {
      setBusyAction('');
    }
  }

  function permanentlyDeleteTask(task) {
    if (window.confirm(`Permanently delete "${task.title}"? This cannot be undone.`)) {
      runTrashAction(`delete-${task.id}`, `/api/tasks/${task.id}/permanent`, 'DELETE', 'Could not permanently delete task.');
    }
  }

  function emptyTrash() {
    if (window.confirm('Permanently delete every item in the recycle bin? This cannot be undone.')) {
      runTrashAction('empty', '/api/tasks/emptytrash', 'DELETE', 'Could not empty recycle bin.');
    }
  }

  return (
    <main className="page-container">
      <section className="surface-card space-y-6 p-5 sm:p-9">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="page-title">Recycle bin</h1>
            <p className="mt-2 text-sm text-[#62555c]">Restore to-dos or permanently remove them.</p>
          </div>
          <button
            className="danger-button"
            type="button"
            onClick={emptyTrash}
            disabled={!tasks.length || Boolean(busyAction)}
          >
            Empty recycle bin
          </button>
        </header>

        {error && <div className="status-message" role="alert">{error}</div>}

        {isLoading ? (
          <p className="py-8 text-center text-sm text-[#62555c]" role="status">Loading recycle bin...</p>
        ) : tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#ead9e0] px-6 py-10 text-center font-bold text-[#62555c]">
            Recycle bin is empty.
          </p>
        ) : (
          <ul className="space-y-3" aria-label="Trashed tasks">
            {tasks.map((task) => (
              <li key={task.id} className="flex flex-col gap-3 rounded-xl border border-[#efe5e9] bg-white p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-bold text-[#44363d]">{task.title}</p>
                  <p className="mt-1 text-sm text-[#82757c]">
                    {task.isCompleted ? 'Completed' : 'Active'} · {task.priority} priority
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="secondary-button"
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => runTrashAction(`restore-${task.id}`, `/api/tasks/${task.id}/restore`, 'PATCH', 'Could not restore task.')}
                  >
                    Restore
                  </button>
                  <button
                    className="danger-button"
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => permanentlyDeleteTask(task)}
                  >
                    Delete permanently
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {!isLoading && tasks.length > 0 && (
          <p className="text-sm text-[#82757c]" aria-live="polite">{tasks.length} item{tasks.length === 1 ? '' : 's'}</p>
        )}
      </section>
    </main>
  );
}

export default RecycleBinPage;