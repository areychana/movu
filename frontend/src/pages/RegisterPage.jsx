import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(form.email, form.username, form.password)
      navigate('/login', { state: { registered: true } })
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(Array.isArray(detail) ? detail[0]?.msg || 'Validation error' : detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.bg} />
      <div style={styles.card} className="animate-in">
        <div style={styles.logoRow}>
          <div style={styles.logo}>M</div>
          <span style={styles.logoText}>Movu</span>
        </div>
        <h1 style={styles.heading}>Create account</h1>
        <p style={styles.sub}>Start managing your tasks today</p>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          {['email', 'username', 'password'].map((field) => (
            <div key={field} style={styles.field}>
              <label style={styles.label}>{field.charAt(0).toUpperCase() + field.slice(1)}</label>
              <input
                style={styles.input}
                type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
                placeholder={field === 'email' ? 'you@example.com' : field === 'username' ? 'john_doe' : '••••••••'}
                value={form[field]}
                onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                required
              />
            </div>
          ))}
          <button style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }} type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p style={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" style={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-base)', position: 'relative', overflow: 'hidden' },
  bg: { position: 'absolute', top: '-30%', left: '50%', transform: 'translateX(-50%)', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(79,124,255,0.08) 0%, transparent 70%)', pointerEvents: 'none' },
  card: { width: '100%', maxWidth: '420px', padding: '44px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow)', position: 'relative', zIndex: 1 },
  logoRow: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '32px' },
  logo: { width: '32px', height: '32px', borderRadius: '8px', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '12px', color: '#fff' },
  logoText: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '16px' },
  heading: { fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 700, marginBottom: '6px' },
  sub: { color: 'var(--text-secondary)', marginBottom: '28px', fontSize: '14px' },
  errorBox: { background: 'var(--red-dim)', border: '1px solid rgba(255,90,101,0.25)', color: 'var(--red)', padding: '10px 14px', borderRadius: 'var(--radius)', marginBottom: '20px', fontSize: '13px' },
  form: { display: 'flex', flexDirection: 'column', gap: '18px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', letterSpacing: '0.04em', textTransform: 'uppercase' },
  input: { background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '11px 14px', color: 'var(--text-primary)', fontSize: '14px', outline: 'none' },
  btn: { marginTop: '6px', padding: '13px', background: 'var(--accent)', color: '#fff', borderRadius: 'var(--radius)', fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '15px', boxShadow: '0 0 24px rgba(79,124,255,0.25)' },
  footer: { marginTop: '24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' },
  link: { color: 'var(--accent)', fontWeight: 500 },
}
