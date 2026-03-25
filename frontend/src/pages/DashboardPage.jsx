import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'

const STATUS_CONFIG = {
  todo: { label: 'To Do', color: '#7c84a0', bg: 'rgba(124,132,160,0.1)' },
  in_progress: { label: 'In Progress', color: '#4f7cff', bg: 'rgba(79,124,255,0.1)' },
  done: { label: 'Done', color: '#2dd98f', bg: 'rgba(45,217,143,0.1)' },
}
const PRIORITY_CONFIG = {
  low: { label: 'Low', color: '#7c84a0' },
  medium: { label: 'Medium', color: '#f5a623' },
  high: { label: 'High', color: '#ff5a65' },
}

export default function DashboardPage() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // null | 'create' | task object
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchTasks = useCallback(async () => {
    try {
      const params = {}
      if (filterStatus) params.status = filterStatus
      if (filterPriority) params.priority = filterPriority
      const { data } = await api.get('/tasks', { params })
      setTasks(data)
    } catch {
      showToast('Failed to load tasks', 'error')
    } finally {
      setLoading(false)
    }
  }, [filterStatus, filterPriority])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const handleLogout = () => { logout(); navigate('/login') }

  const stats = {
    total: tasks.length,
    todo: tasks.filter(t => t.status === 'todo').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    done: tasks.filter(t => t.status === 'done').length,
  }

  return (
    <div style={styles.layout}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarTop}>
          <div style={styles.logoRow}>
            <div style={styles.logo}>M</div>
            <span style={styles.logoText}>Movu</span>
          </div>
          <nav style={styles.nav}>
            <div style={styles.navItem}>
              <span style={styles.navIcon}>⬛</span> Dashboard
            </div>
          </nav>
        </div>
        <div style={styles.sidebarBottom}>
          <div style={styles.userCard}>
            <div style={styles.avatar}>{user?.username?.[0]?.toUpperCase()}</div>
            <div>
              <div style={styles.userName}>{user?.username}</div>
              <div style={styles.userRole}>{isAdmin ? 'Administrator' : 'Member'}</div>
            </div>
          </div>
          <button onClick={handleLogout} style={styles.logoutBtn}>Sign out</button>
        </div>
      </aside>

      {/* Main */}
      <main style={styles.main}>
        {/* Header */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.pageTitle}>My Tasks</h1>
            <p style={styles.pageSub}>
              {isAdmin ? 'Viewing all tasks as admin' : `${stats.total} tasks in your workspace`}
            </p>
          </div>
          <button style={styles.createBtn} onClick={() => setModal('create')}>
            + New Task
          </button>
        </div>

        {/* Stats */}
        <div style={styles.statsRow}>
          {[
            { label: 'Total', value: stats.total, color: 'var(--accent)' },
            { label: 'To Do', value: stats.todo, color: '#7c84a0' },
            { label: 'In Progress', value: stats.in_progress, color: 'var(--accent)' },
            { label: 'Done', value: stats.done, color: 'var(--green)' },
          ].map(s => (
            <div key={s.label} style={styles.statCard}>
              <div style={{ ...styles.statValue, color: s.color }}>{s.value}</div>
              <div style={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={styles.filters}>
          <select style={styles.select} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <select style={styles.select} value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          {(filterStatus || filterPriority) && (
            <button style={styles.clearBtn} onClick={() => { setFilterStatus(''); setFilterPriority('') }}>
              Clear filters
            </button>
          )}
        </div>

        {/* Task List */}
        {loading ? (
          <div style={styles.empty}>Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>◻</div>
            <p style={styles.emptyTitle}>No tasks yet</p>
            <p style={styles.emptySub}>Create your first task to get started</p>
            <button style={styles.createBtn} onClick={() => setModal('create')}>+ New Task</button>
          </div>
        ) : (
          <div style={styles.taskList}>
            {tasks.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={() => setModal(task)}
                onDelete={async () => {
                  try {
                    await api.delete(`/tasks/${task.id}`)
                    showToast('Task deleted')
                    fetchTasks()
                  } catch {
                    showToast('Failed to delete task', 'error')
                  }
                }}
                onStatusChange={async (status) => {
                  try {
                    await api.patch(`/tasks/${task.id}`, { status })
                    fetchTasks()
                  } catch {
                    showToast('Failed to update status', 'error')
                  }
                }}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modal */}
      {modal && (
        <TaskModal
          task={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSave={async (payload) => {
            if (modal === 'create') {
              await api.post('/tasks', payload)
              showToast('Task created')
            } else {
              await api.patch(`/tasks/${modal.id}`, payload)
              showToast('Task updated')
            }
            setModal(null)
            fetchTasks()
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div style={{ ...styles.toast, background: toast.type === 'error' ? 'var(--red-dim)' : 'var(--green-dim)', borderColor: toast.type === 'error' ? 'rgba(255,90,101,0.3)' : 'rgba(45,217,143,0.3)', color: toast.type === 'error' ? 'var(--red)' : 'var(--green)' }}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const s = STATUS_CONFIG[task.status]
  const p = PRIORITY_CONFIG[task.priority]
  return (
    <div style={styles.taskCard} className="animate-in">
      <div style={styles.taskHeader}>
        <div style={styles.taskTitleRow}>
          <span style={{ ...styles.statusBadge, color: s.color, background: s.bg }}>{s.label}</span>
          <span style={{ ...styles.priorityDot, background: p.color }} title={p.label + ' priority'} />
        </div>
        <div style={styles.taskActions}>
          <button style={styles.actionBtn} onClick={onEdit} title="Edit">✎</button>
          <button style={{ ...styles.actionBtn, color: 'var(--red)' }} onClick={onDelete} title="Delete">✕</button>
        </div>
      </div>
      <h3 style={styles.taskTitle}>{task.title}</h3>
      {task.description && <p style={styles.taskDesc}>{task.description}</p>}
      <div style={styles.taskFooter}>
        <select
          style={styles.statusSelect}
          value={task.status}
          onChange={e => onStatusChange(e.target.value)}
        >
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <span style={styles.taskDate}>{new Date(task.created_at).toLocaleDateString()}</span>
      </div>
    </div>
  )
}

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await onSave(form)
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <div style={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={styles.modalCard} className="animate-in">
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>{task ? 'Edit Task' : 'New Task'}</h2>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.modalForm}>
          <div style={styles.field}>
            <label style={styles.label}>Title</label>
            <input
              style={styles.input}
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="What needs to be done?"
              required
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Description</label>
            <textarea
              style={{ ...styles.input, resize: 'vertical', minHeight: '80px' }}
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Optional details..."
            />
          </div>
          <div style={styles.fieldRow}>
            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Status</label>
              <select style={styles.input} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Priority</label>
              <select style={styles.input} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div style={styles.modalActions}>
            <button type="button" style={styles.cancelBtn} onClick={onClose}>Cancel</button>
            <button type="submit" style={{ ...styles.createBtn, opacity: loading ? 0.7 : 1 }} disabled={loading}>
              {loading ? 'Saving...' : task ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const styles = {
  layout: { display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg-base)' },
  sidebar: { width: '220px', flexShrink: 0, background: 'var(--bg-surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '24px 16px' },
  sidebarTop: { flex: 1 },
  logoRow: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '32px', paddingLeft: '8px' },
  logo: { width: '28px', height: '28px', borderRadius: '7px', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '11px', color: '#fff' },
  logoText: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '15px' },
  nav: { display: 'flex', flexDirection: 'column', gap: '2px' },
  navItem: { display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', borderRadius: 'var(--radius)', background: 'var(--accent-dim)', color: 'var(--accent)', fontWeight: 500, fontSize: '13px' },
  navIcon: { fontSize: '10px' },
  sidebarBottom: { display: 'flex', flexDirection: 'column', gap: '12px' },
  userCard: { display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' },
  avatar: { width: '30px', height: '30px', borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '12px', color: '#fff', flexShrink: 0 },
  userName: { fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' },
  userRole: { fontSize: '11px', color: 'var(--text-muted)' },
  logoutBtn: { padding: '8px 12px', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius)', color: 'var(--text-secondary)', fontSize: '13px', textAlign: 'center', cursor: 'pointer' },
  main: { flex: 1, overflow: 'auto', padding: '32px 40px', display: 'flex', flexDirection: 'column', gap: '24px' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' },
  pageTitle: { fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 700 },
  pageSub: { color: 'var(--text-secondary)', marginTop: '4px', fontSize: '14px' },
  createBtn: { padding: '10px 20px', background: 'var(--accent)', color: '#fff', borderRadius: 'var(--radius)', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '14px', boxShadow: '0 0 20px rgba(79,124,255,0.2)', cursor: 'pointer', border: 'none', flexShrink: 0 },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' },
  statCard: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px 24px' },
  statValue: { fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 800, lineHeight: 1 },
  statLabel: { color: 'var(--text-secondary)', fontSize: '12px', marginTop: '6px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em' },
  filters: { display: 'flex', gap: '12px', alignItems: 'center' },
  select: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '8px 12px', color: 'var(--text-primary)', fontSize: '13px', cursor: 'pointer', outline: 'none' },
  clearBtn: { padding: '8px 14px', border: '1px solid var(--border)', borderRadius: 'var(--radius)', color: 'var(--text-secondary)', fontSize: '13px', background: 'transparent', cursor: 'pointer' },
  empty: { color: 'var(--text-secondary)', textAlign: 'center', padding: '60px' },
  emptyState: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '80px 0' },
  emptyIcon: { fontSize: '40px', opacity: 0.3 },
  emptyTitle: { fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700 },
  emptySub: { color: 'var(--text-secondary)', marginBottom: '8px' },
  taskList: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' },
  taskCard: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', transition: 'border-color 0.2s', cursor: 'default' },
  taskHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  taskTitleRow: { display: 'flex', alignItems: 'center', gap: '8px' },
  statusBadge: { fontSize: '11px', fontWeight: 600, padding: '3px 8px', borderRadius: '20px', letterSpacing: '0.02em' },
  priorityDot: { width: '6px', height: '6px', borderRadius: '50%' },
  taskActions: { display: 'flex', gap: '6px' },
  actionBtn: { padding: '4px 8px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer' },
  taskTitle: { fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: 600, lineHeight: 1.4 },
  taskDesc: { color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  taskFooter: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px', paddingTop: '12px', borderTop: '1px solid var(--border)' },
  statusSelect: { background: 'transparent', border: 'none', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer', outline: 'none' },
  taskDate: { color: 'var(--text-muted)', fontSize: '11px' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' },
  modalCard: { width: '100%', maxWidth: '480px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '32px', boxShadow: '0 24px 80px rgba(0,0,0,0.6)' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' },
  modalTitle: { fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 700 },
  closeBtn: { padding: '6px 10px', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer', background: 'transparent' },
  modalForm: { display: 'flex', flexDirection: 'column', gap: '18px' },
  fieldRow: { display: 'flex', gap: '16px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.06em', textTransform: 'uppercase' },
  input: { background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '10px 14px', color: 'var(--text-primary)', fontSize: '14px', outline: 'none', width: '100%' },
  modalActions: { display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' },
  cancelBtn: { padding: '10px 20px', border: '1px solid var(--border)', borderRadius: 'var(--radius)', color: 'var(--text-secondary)', fontSize: '14px', background: 'transparent', cursor: 'pointer' },
  errorBox: { background: 'var(--red-dim)', border: '1px solid rgba(255,90,101,0.25)', color: 'var(--red)', padding: '10px 14px', borderRadius: 'var(--radius)', marginBottom: '8px', fontSize: '13px' },
  toast: { position: 'fixed', bottom: '24px', right: '24px', padding: '12px 20px', borderRadius: 'var(--radius)', border: '1px solid', fontSize: '13px', fontWeight: 500, zIndex: 200, backdropFilter: 'blur(8px)', animation: 'fadeIn 0.2s ease' },
}
