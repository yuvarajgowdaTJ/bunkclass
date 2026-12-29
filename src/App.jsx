import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowRight, BarChart3, Bell, BookOpen, CalendarDays, Calculator, Check, ChevronRight,
  Clock, Download, GraduationCap, History, LayoutDashboard, LogOut, Menu, Pencil, Plus,
  Search, Settings, ShieldCheck, Sparkles, Trash2, TrendingUp, Undo2, X, Zap,
} from 'lucide-react'
import { supabase, supabaseConfigured } from './lib/supabase'
import { attendanceStats, fmtPct, todayStr, verdict } from './lib/maths'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const COLORS = ['#7c5cff', '#2f7bff', '#22d3ee', '#f472b6', '#34d399', '#fbbf24', '#fb7185', '#a78bfa']

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.65, ease: [0.22, 1, 0.36, 1] } }),
}

function Ring({ percent, size = 92, stroke = 9, color = '#7c5cff' }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const reduce = useReducedMotion()
  return (
    <svg width={size} height={size} role="img" aria-label={`${fmtPct(percent)} attendance`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth={stroke} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        initial={{ strokeDashoffset: reduce ? c * (1 - Math.min(100, percent) / 100) : c }}
        animate={{ strokeDashoffset: c * (1 - Math.min(100, Math.max(0, percent)) / 100) }}
        transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
      />
      <text x="50%" y="54%" textAnchor="middle" fill="#fff" fontWeight="800" fontSize={size * 0.21}>{fmtPct(percent)}</text>
    </svg>
  )
}

function StatusPill({ status }) {
  const map = {
    safe: ['Safe', 'rgba(52,211,153,.16)', '#34d399'],
    warning: ['Warning', 'rgba(251,191,36,.16)', '#fbbf24'],
    critical: ['Critical', 'rgba(251,113,133,.16)', '#fb7185'],
    none: ['No data', 'rgba(255,255,255,.1)', '#c9c9de'],
  }
  const [label, bg, fg] = map[status] || map.none
  return <span className="pill" style={{ background: bg, color: fg }}>{label}</span>
}

function Logo({ onClick }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2.5 font-extrabold tracking-tight text-lg" aria-label="BunkClass home">
      <span className="grad-bg grid place-items-center w-9 h-9 rounded-xl text-white shadow-lg shadow-violet-600/40"><GraduationCap size={20} /></span>
      Bunk<span className="grad-text -ml-2.5">Class</span>
    </button>
  )
}

/* ---------------- Landing ---------------- */

function CalculatorPreview() {
  const [total, setTotal] = useState(42)
  const [attended, setAttended] = useState(34)
  const stats = attendanceStats(Math.min(attended, total), total, 75)
  return (
    <div className="glass rounded-3xl p-6 sm:p-8">
      <div className="flex items-center gap-2 font-bold text-lg"><Calculator className="text-cyan-300" /> Try the bunk calculator</div>
      <p className="text-sm text-slate-300/80 mt-1">Slide it. This is the exact maths your dashboard uses.</p>
      <div className="grid sm:grid-cols-[1fr_auto] gap-6 items-center mt-6">
        <div className="space-y-5">
          <div>
            <label htmlFor="calc-total">Total classes conducted: {total}</label>
            <input id="calc-total" type="range" min="0" max="200" value={total}
              onChange={(e) => { const v = +e.target.value; setTotal(v); if (attended > v) setAttended(v) }} />
          </div>
          <div>
            <label htmlFor="calc-att">Classes attended: {Math.min(attended, total)}</label>
            <input id="calc-att" type="range" min="0" max="200" value={attended}
              onChange={(e) => { const v = +e.target.value; setAttended(v); if (v > total) setTotal(v) }} />
          </div>
          <p className="text-slate-200 font-semibold" aria-live="polite">{verdict(stats)}</p>
        </div>
        <div className="justify-self-center text-center">
          <Ring percent={stats.percent} size={132} stroke={11} />
          <div className="mt-2"><StatusPill status={stats.status} /></div>
        </div>
      </div>
    </div>
  )
}

function Landing({ onAuth }) {
  const reduce = useReducedMotion()
  const features = [
    [Zap, 'One-tap marking', 'Present or Absent in a single tap, with Undo if your thumb slips.'],
    [Calculator, 'Exact bunk maths', 'Safe bunks and recovery streaks, correct even at the exact 75% boundary.'],
    [BarChart3, 'Subject analytics', 'See which subject to protect first, with weekly and monthly trends.'],
    [CalendarDays, 'Timetable aware', 'Today\'s classes ready to mark. Overlapping slots are caught for you.'],
    [ShieldCheck, 'Private by design', 'Your account, your subjects, your data. Nobody else sees any of it.'],
    [Sparkles, 'Stress-free tips', 'Plan your breaks smartly. No fear, no guilt — just clear numbers.'],
  ]
  const steps = [
    ['Create your account', 'Email and password. Your dashboard is private from day one.'],
    ['Add your subjects', 'Type in the attended / total counts from your college portal.'],
    ['Mark and relax', 'One tap per class. BunkClass keeps the percentage and verdict live.'],
  ]
  return (
    <div className="relative overflow-hidden">
      <div className="grid-bg absolute inset-x-0 top-0 h-[720px]" aria-hidden />
      <div className="orb w-[480px] h-[480px] bg-violet-600/35 -top-40 -left-32" aria-hidden />
      <div className="orb w-[420px] h-[420px] bg-blue-600/30 top-24 right-[-140px]" aria-hidden />
      <div className="orb w-[300px] h-[300px] bg-cyan-500/20 top-[560px] left-1/3" aria-hidden />

      <header className="relative z-10 max-w-6xl mx-auto flex items-center justify-between px-5 py-5">
        <Logo />
        <nav className="hidden md:flex gap-7 text-sm font-semibold text-slate-300">
          <a href="#features" className="hover:text-white">Features</a>
          <a href="#how" className="hover:text-white">How it works</a>
          <a href="#calculator" className="hover:text-white">Calculator</a>
        </nav>
        <div className="flex gap-2">
          <button className="btn btn-ghost !px-4" onClick={() => onAuth('login')}>Log in</button>
          <button className="btn btn-primary grad-bg !px-4" onClick={() => onAuth('register')}>Get Started</button>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-5">
        <section className="pt-12 pb-16 grid lg:grid-cols-[1.15fr_.85fr] gap-12 items-center">
          <div>
            <motion.p variants={fadeUp} initial="hidden" animate="show" className="pill glass text-cyan-200">
              <Sparkles size={14} /> Smart attendance for students
            </motion.p>
            <motion.h1 variants={fadeUp} initial="hidden" animate="show" custom={1}
              className="mt-5 text-6xl sm:text-7xl lg:text-8xl font-extrabold tracking-tight leading-[0.95]">
              BUNK<span className="grad-text">CLASS</span>
            </motion.h1>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={2} className="mt-4 text-2xl sm:text-3xl font-bold">
              Your Attendance. <span className="grad-text">Your Rules.</span>
            </motion.p>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={3} className="mt-4 text-slate-300/90 text-lg max-w-xl">
              Know exactly how many classes you can skip — and which ones you absolutely
              cannot — before you decide to stay in bed.
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={4} className="mt-8 flex flex-wrap gap-3">
              <button className="btn btn-primary grad-bg text-base" onClick={() => onAuth('register')}>
                Get Started <ArrowRight size={18} />
              </button>
              <a href="#features" className="btn btn-ghost text-base">Explore Features</a>
            </motion.div>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={5}
              className="mt-10 grid grid-cols-3 max-w-md gap-4 text-center">
              {[['75%', 'target protected'], ['1 tap', 'to mark a class'], ['0', 'guesswork needed']].map(([n, l]) => (
                <div key={l} className="glass rounded-2xl py-3 px-2">
                  <div className="font-extrabold text-xl grad-text">{n}</div>
                  <div className="text-[11px] text-slate-400 font-semibold">{l}</div>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: reduce ? 0 : 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25 }}
            className="relative">
            <div className={`glass rounded-3xl p-6 ${reduce ? '' : 'floaty'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-widest text-slate-400">EXAMPLE DASHBOARD</p>
                  <p className="font-bold text-lg mt-1">Overall attendance</p>
                </div>
                <StatusPill status="safe" />
              </div>
              <div className="flex items-center gap-5 mt-5">
                <Ring percent={82.4} size={118} stroke={10} />
                <div className="space-y-1.5 text-sm">
                  <p><b>117/142</b> classes attended</p>
                  <p className="text-emerald-300 font-semibold">14 bunks safe to take</p>
                  <p className="text-slate-400">Bunking all 14 lands exactly on 75%.</p>
                </div>
              </div>
              <div className="mt-5 space-y-2.5">
                {[['Operating Systems', 86.7, '#7c5cff'], ['Machine Learning', 80, '#2f7bff'], ['Compiler Design', 73.9, '#fbbf24']].map(([n, p, c]) => (
                  <div key={n}>
                    <div className="flex justify-between text-xs font-semibold"><span>{n}</span><span>{p}%</span></div>
                    <div className="h-2 rounded-full bg-white/10 mt-1 overflow-hidden">
                      <motion.div className="h-full rounded-full" style={{ background: c }}
                        initial={{ width: reduce ? `${p}%` : 0 }} animate={{ width: `${p}%` }} transition={{ duration: 1, delay: 0.5 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className={`glass rounded-2xl px-4 py-3 absolute -bottom-6 -left-3 sm:-left-8 flex items-center gap-3 ${reduce ? '' : 'floaty-slow'}`}>
              <span className="grid place-items-center w-9 h-9 rounded-xl bg-emerald-400/15 text-emerald-300"><Check size={18} /></span>
              <div className="text-sm"><b>Marked present</b><div className="text-slate-400 text-xs">Undo available for 9 seconds</div></div>
            </div>
          </motion.div>
        </section>

        <section id="features" className="py-14 scroll-mt-8">
          <h2 className="text-3xl sm:text-4xl font-extrabold">Everything you need to <span className="grad-text">bunk smart</span></h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
            {features.map(([Icon, title, body], i) => (
              <motion.article key={title} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} custom={i % 3}
                className="glass glass-hover rounded-3xl p-6">
                <span className="grad-bg grid place-items-center w-11 h-11 rounded-2xl text-white"><Icon size={21} /></span>
                <h3 className="font-bold text-lg mt-4">{title}</h3>
                <p className="text-slate-300/85 text-sm mt-1.5 leading-relaxed">{body}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section id="how" className="py-14 scroll-mt-8">
          <h2 className="text-3xl sm:text-4xl font-extrabold">How it <span className="grad-text">works</span></h2>
          <div className="grid md:grid-cols-3 gap-5 mt-8">
            {steps.map(([title, body], i) => (
              <motion.div key={title} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} custom={i}
                className="glass rounded-3xl p-6 relative overflow-hidden">
                <span className="text-6xl font-extrabold grad-text opacity-80">{i + 1}</span>
                <h3 className="font-bold text-lg mt-3">{title}</h3>
                <p className="text-slate-300/85 text-sm mt-1.5">{body}</p>
              </motion.div>
            ))}
          </div>
          <div className="glass rounded-3xl p-6 mt-5">
            <h3 className="font-bold flex items-center gap-2"><TrendingUp className="text-cyan-300" size={19} /> Smart bunking tips</h3>
            <ul className="mt-3 grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm text-slate-300/90 list-none p-0">
              <li>• Bunk comfortably Safe subjects first — save your cushion where it counts.</li>
              <li>• Warning subjects get one wrong move. Treat them gently.</li>
              <li>• Spread your breaks out instead of vanishing for a whole week.</li>
              <li>• Below target? Follow the recovery streak — it is shorter than you think.</li>
            </ul>
          </div>
        </section>

        <section id="calculator" className="py-14 scroll-mt-8">
          <CalculatorPreview />
        </section>

        <section className="py-14 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold">Ready to take <span className="grad-text">control?</span></h2>
          <p className="text-slate-300/85 mt-3">Create your free account and add your first subject in under a minute.</p>
          <button className="btn btn-primary grad-bg mt-6 text-base" onClick={() => onAuth('register')}>
            Get Started <ArrowRight size={18} />
          </button>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 mt-6">
        <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-400">
          <Logo />
          <p>Your Attendance. Your Rules.</p>
          <p>Built by <b className="text-slate-200">Yuvi</b> for students everywhere.</p>
        </div>
      </footer>
    </div>
  )
}

/* ---------------- Auth ---------------- */

function Auth({ mode, setMode, onBack, recovery }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError(''); setNotice('')
    if (!supabaseConfigured) { setError('Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.'); return }
    setBusy(true)
    try {
      if (recovery) {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
        setNotice('Password updated. You are signed in.')
      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { name }, emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        if (!data.session) setNotice('Account created. Check your email to verify, then log in.')
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
        if (error) throw error
        setNotice('Password reset email sent. Open the link in your inbox to set a new password.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally { setBusy(false) }
  }

  const title = recovery ? 'Set a new password' : mode === 'register' ? 'Create your account' : mode === 'forgot' ? 'Forgot password' : 'Welcome back'
  return (
    <div className="relative min-h-screen overflow-hidden grid place-items-center px-5 py-10">
      <div className="orb w-[420px] h-[420px] bg-violet-600/35 -top-32 -left-24" aria-hidden />
      <div className="orb w-[380px] h-[380px] bg-blue-600/30 bottom-[-140px] right-[-100px]" aria-hidden />
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-7 sm:p-9 w-full max-w-md relative z-10">
        <Logo onClick={onBack} />
        <h1 className="text-2xl font-extrabold mt-6">{title}</h1>
        <p className="text-sm text-slate-300/80 mt-1">
          {mode === 'register' && !recovery ? 'Your dashboard stays private — only you can see your data.' : 'Your Attendance. Your Rules.'}
        </p>
        {!recovery && mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-1 bg-white/5 border border-white/10 rounded-full p-1 mt-6" role="tablist">
            {[['login', 'Log in'], ['register', 'Create account']].map(([m, l]) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(''); setNotice('') }}
                className={`min-h-[40px] rounded-full font-bold text-sm ${mode === m ? 'grad-bg text-white' : 'text-slate-300'}`}>{l}</button>
            ))}
          </div>
        )}
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'register' && !recovery && (
            <div><label htmlFor="auth-name">Your name</label>
              <input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Yuvi" autoComplete="name" maxLength={80} required /></div>
          )}
          {!recovery && (
            <div><label htmlFor="auth-email">Email</label>
              <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" autoComplete="email" maxLength={254} required /></div>
          )}
          {mode !== 'forgot' && (
            <div><label htmlFor="auth-pass">{recovery ? 'New password' : 'Password'}</label>
              <input id="auth-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' && !recovery ? 'Your password' : 'At least 8 characters'} autoComplete={mode === 'register' || recovery ? 'new-password' : 'current-password'} minLength={mode === 'login' && !recovery ? undefined : 8} maxLength={128} required /></div>
          )}
          {error && <p role="alert" className="text-sm text-rose-300 bg-rose-400/10 border border-rose-400/30 rounded-xl px-3.5 py-2.5">{error}</p>}
          {notice && <p role="status" className="text-sm text-emerald-300 bg-emerald-400/10 border border-emerald-400/30 rounded-xl px-3.5 py-2.5">{notice}</p>}
          <button className="btn btn-primary grad-bg w-full" disabled={busy}>
            {busy ? 'Please wait…' : recovery ? 'Update password' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset email' : 'Log in'}
          </button>
        </form>
        {!recovery && (
          <div className="mt-5 text-sm text-center text-slate-400 space-y-2">
            {mode === 'login' && <button className="text-cyan-300 font-semibold" onClick={() => setMode('forgot')}>Forgot password?</button>}
            {mode === 'forgot' && <button className="text-cyan-300 font-semibold" onClick={() => setMode('login')}>Back to log in</button>}
            <div><button className="hover:text-white" onClick={onBack}>← Back to home</button></div>
          </div>
        )}
      </motion.div>
    </div>
  )
}

/* ---------------- Dashboard ---------------- */

const NAV = [
  ['dashboard', 'Dashboard', LayoutDashboard],
  ['subjects', 'My Subjects', BookOpen],
  ['attendance', 'Attendance', Check],
  ['timetable', 'Timetable', CalendarDays],
  ['calculator', 'Bunk Calculator', Calculator],
  ['history', 'History', History],
  ['settings', 'Settings', Settings],
]

function subjectStats(subject, records, target) {
  const mine = records.filter((r) => r.subject_id === subject.id)
  const attended = subject.initial_attended + mine.filter((r) => r.status === 'present').length
  const total = subject.initial_total + mine.length
  return { ...attendanceStats(attended, total, target), records: mine }
}

function MarkControls({ subject, date, records, onMark, compact }) {
  const [extra, setExtra] = useState(false)
  const todays = records.filter((r) => r.subject_id === subject.id && r.date === date)
  if (todays.length && !extra) {
    const present = todays.filter((r) => r.status === 'present').length
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="pill bg-emerald-400/15 text-emerald-300">
          <Check size={13} /> {todays.length} marked for this date ({present} present, {todays.length - present} absent)
        </span>
        <button className="text-xs font-bold text-cyan-300 min-h-[36px]" onClick={() => setExtra(true)}>Mark another class</button>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className={`btn !min-h-[40px] ${compact ? '!px-3.5 text-sm' : ''} bg-emerald-400/15 text-emerald-300 border border-emerald-400/40`}
        onClick={() => { onMark(subject, 'present', todays.length > 0); setExtra(false) }}>Present</button>
      <button className={`btn !min-h-[40px] ${compact ? '!px-3.5 text-sm' : ''} bg-rose-400/15 text-rose-300 border border-rose-400/40`}
        onClick={() => { onMark(subject, 'absent', todays.length > 0); setExtra(false) }}>Absent</button>
      {extra && <button className="text-xs font-bold text-slate-400 min-h-[36px]" onClick={() => setExtra(false)}>Cancel</button>}
    </div>
  )
}

function SubjectCard({ subject, stats, date, records, onMark, onEdit, onDelete, onCalc }) {
  const [armed, setArmed] = useState(false)
  return (
    <motion.article layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="glass glass-hover rounded-3xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold text-lg truncate">{subject.name}</h3>
          <p className="text-xs text-slate-400 font-semibold">{subject.code || 'No code'} · {stats.attended}/{stats.total} attended · {stats.missed} missed</p>
        </div>
        <Ring percent={stats.percent} size={72} stroke={7} color={subject.color || '#7c5cff'} />
      </div>
      <div className="flex items-center gap-2 mt-2"><StatusPill status={stats.status} /></div>
      <p className="text-sm text-slate-300/90 mt-2.5 min-h-[40px]">{verdict(stats)}</p>
      <div className="mt-3"><MarkControls subject={subject} date={date} records={records} onMark={onMark} compact /></div>
      <div className="flex gap-2 mt-4 pt-4 border-t border-white/10">
        <button className="btn btn-ghost !min-h-[40px] !px-3.5 text-sm" onClick={() => onEdit(subject)}><Pencil size={15} /> Edit</button>
        <button className="btn btn-ghost !min-h-[40px] !px-3.5 text-sm" onClick={() => onCalc(subject.id)}><Calculator size={15} /> Calculate</button>
        <button className={`btn !min-h-[40px] !px-3.5 text-sm ml-auto ${armed ? 'bg-rose-500 text-white' : 'btn-ghost text-rose-300'}`}
          onClick={() => (armed ? onDelete(subject) : setArmed(true))} onBlur={() => setArmed(false)}>
          <Trash2 size={15} /> {armed ? 'Tap again to delete' : 'Delete'}
        </button>
      </div>
    </motion.article>
  )
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const fn = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center px-4 bg-black/70 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass rounded-3xl p-6 w-full max-w-md max-h-[92vh] overflow-y-auto" style={{ background: '#12121f' }}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-xl">{title}</h2>
          <button className="btn btn-ghost !min-h-[40px] !px-3" onClick={onClose} aria-label="Close"><X size={17} /></button>
        </div>
        {children}
      </motion.div>
    </div>
  )
}

function Dashboard({ user, onLogout }) {
  const [view, setView] = useState('dashboard')
  const [profile, setProfile] = useState(null)
  const [subjects, setSubjects] = useState([])
  const [records, setRecords] = useState([])
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState('')
  const [markDate, setMarkDate] = useState(todayStr())
  const [subjectForm, setSubjectForm] = useState(null)
  const [slotForm, setSlotForm] = useState(null)
  const [calcId, setCalcId] = useState('')
  const [simMiss, setSimMiss] = useState(0)
  const [simAttend, setSimAttend] = useState(0)
  const [historyFilter, setHistoryFilter] = useState('all')
  const [showAllHistory, setShowAllHistory] = useState(false)
  const toastTimer = useRef(null)

  const target = Number(profile?.target_percent || 75)

  const showToast = useCallback((msg, undo) => {
    clearTimeout(toastTimer.current)
    setToast({ msg, undo })
    toastTimer.current = setTimeout(() => setToast(null), 9000)
  }, [])

  const load = useCallback(async () => {
    setLoading(true); setError('')
    const [p, s, r, t] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('subjects').select('*').order('sort_order').order('created_at'),
      supabase.from('attendance_records').select('*').order('date', { ascending: false }),
      supabase.from('timetable_entries').select('*').order('day_of_week').order('start_time'),
    ])
    const err = p.error || s.error || r.error || t.error
    if (err) setError(err.message)
    setProfile(p.data || { id: user.id, name: user.user_metadata?.name || '', college: '', semester: '', target_percent: 75 })
    setSubjects(s.data || []); setRecords(r.data || []); setSlots(t.data || [])
    setLoading(false)
  }, [user])

  useEffect(() => { load() }, [load])

  // Roll the marking date over at midnight if the app stays open.
  useEffect(() => {
    const id = setInterval(() => setMarkDate((d) => (d === todayStr() ? d : todayStr())), 60000)
    return () => clearInterval(id)
  }, [])

  const statsById = useMemo(() => {
    const map = {}
    for (const s of subjects) map[s.id] = subjectStats(s, records, target)
    return map
  }, [subjects, records, target])

  const overall = useMemo(() => {
    const A = subjects.reduce((n, s) => n + statsById[s.id].attended, 0)
    const T = subjects.reduce((n, s) => n + statsById[s.id].total, 0)
    return attendanceStats(A, T, target)
  }, [subjects, statsById, target])

  const safePool = subjects.reduce((n, s) => n + (statsById[s.id].status === 'safe' ? statsById[s.id].safeBunks : 0), 0)
  const belowTarget = subjects.filter((s) => ['warning', 'critical'].includes(statsById[s.id].status))
  const todayDow = ((new Date().getDay() + 6) % 7) + 1 // Mon=1 .. Sun=7
  const todaySlots = slots.filter((s) => s.day_of_week === todayDow)

  async function mark(subject, status, additional) {
    const existing = records.filter((r) => r.subject_id === subject.id && r.date === markDate)
    if (existing.length && !additional) { showToast('Already marked for this date — use “Mark another class” for a double period.'); return }
    const { data, error } = await supabase.from('attendance_records')
      .insert({ user_id: user.id, subject_id: subject.id, date: markDate, status }).select().single()
    if (error) { showToast(error.message); return }
    setRecords((rs) => [data, ...rs])
    showToast(`${subject.name} marked ${status}.`, async () => {
      await supabase.from('attendance_records').delete().eq('id', data.id)
      setRecords((rs) => rs.filter((r) => r.id !== data.id))
      setToast(null)
    })
  }

  async function saveSubject(e) {
    e.preventDefault()
    const f = subjectForm
    const attended = parseInt(f.initial_attended, 10) || 0
    const total = parseInt(f.initial_total, 10) || 0
    if (!f.name.trim()) return setError('Subject name is required.')
    if (attended > total) return setError('Attended cannot be more than total classes.')
    const payload = { user_id: user.id, name: f.name.trim(), code: f.code.trim(), color: f.color, initial_attended: attended, initial_total: total }
    const q = f.id
      ? supabase.from('subjects').update(payload).eq('id', f.id).select().single()
      : supabase.from('subjects').insert({ ...payload, sort_order: subjects.length }).select().single()
    const { data, error } = await q
    if (error) return setError(error.message.includes('duplicate') || error.code === '23505' ? 'That subject already exists.' : error.message)
    setSubjects((ss) => (f.id ? ss.map((s) => (s.id === f.id ? data : s)) : [...ss, data]))
    setSubjectForm(null); setError(''); showToast(f.id ? 'Subject updated.' : 'Subject added.')
  }

  async function deleteSubject(subject) {
    const { error } = await supabase.from('subjects').delete().eq('id', subject.id)
    if (error) return showToast(error.message)
    setSubjects((ss) => ss.filter((s) => s.id !== subject.id))
    setRecords((rs) => rs.filter((r) => r.subject_id !== subject.id))
    setSlots((ss) => ss.filter((s) => s.subject_id !== subject.id))
    showToast(`${subject.name} deleted.`)
  }

  async function saveSlot(e) {
    e.preventDefault()
    const f = slotForm
    if (f.end_time <= f.start_time) return setError('End time must be after start time.')
    const clash = slots.find((s) => s.id !== f.id && s.day_of_week === +f.day_of_week &&
      f.start_time < s.end_time.slice(0, 5) && s.start_time.slice(0, 5) < f.end_time)
    if (clash) {
      const name = subjects.find((s) => s.id === clash.subject_id)?.name || 'another class'
      return setError(`That overlaps ${name} (${clash.start_time.slice(0, 5)}–${clash.end_time.slice(0, 5)}) on ${DAYS[f.day_of_week - 1]}.`)
    }
    const payload = { user_id: user.id, subject_id: f.subject_id, day_of_week: +f.day_of_week, start_time: f.start_time, end_time: f.end_time, room: f.room.trim() }
    const q = f.id
      ? supabase.from('timetable_entries').update(payload).eq('id', f.id).select().single()
      : supabase.from('timetable_entries').insert(payload).select().single()
    const { data, error } = await q
    if (error) return setError(error.message)
    setSlots((ss) => (f.id ? ss.map((s) => (s.id === f.id ? data : s)) : [...ss, data])
      .sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time)))
    setSlotForm(null); setError(''); showToast(f.id ? 'Timetable slot updated.' : 'Timetable slot added.')
  }

  async function deleteSlot(slot) {
    const { error } = await supabase.from('timetable_entries').delete().eq('id', slot.id)
    if (error) return showToast(error.message)
    setSlots((ss) => ss.filter((s) => s.id !== slot.id))
    showToast('Slot deleted.')
  }

  async function saveProfile(e) {
    e.preventDefault()
    const payload = {
      id: user.id, name: profile.name || '', college: profile.college || '',
      semester: profile.semester === '' || profile.semester == null ? null : +profile.semester,
      target_percent: target,
    }
    const { error } = await supabase.from('profiles').upsert(payload)
    if (error) return setError(error.message)
    setError(''); showToast('Settings saved.')
  }

  function exportCsv() {
    const rows = historyRows.slice().reverse()
    const esc = (v) => {
      let s = String(v ?? '')
      if (/^[=+\-@]/.test(s)) s = `'${s}` // spreadsheet formula-injection guard
      return `"${s.replace(/"/g, '""')}"`
    }
    const csv = ['Date,Subject,Code,Status',
      ...rows.map((r) => [r.date, esc(subjects.find((s) => s.id === r.subject_id)?.name || 'Deleted subject'),
        esc(subjects.find((s) => s.id === r.subject_id)?.code || ''), r.status].join(','))].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'bunkclass-history.csv'; a.click()
    URL.revokeObjectURL(a.href)
    showToast(`Exported ${rows.length} ${rows.length === 1 ? 'entry' : 'entries'} as CSV.`)
  }

  const filteredSubjects = subjects.filter((s) =>
    `${s.name} ${s.code}`.toLowerCase().includes(search.trim().toLowerCase()))
  const historyRows = records.filter((r) => historyFilter === 'all' || r.subject_id === historyFilter)
  const calcSubject = subjects.find((s) => s.id === calcId) || subjects[0]
  const calcStats = calcSubject ? statsById[calcSubject.id] : null
  const simStats = calcStats
    ? attendanceStats(calcStats.attended + simAttend, calcStats.total + simAttend + simMiss, target)
    : null

  const sidebar = (
    <div className="flex flex-col h-full">
      <Logo onClick={() => setView('dashboard')} />
      <nav className="mt-8 space-y-1.5" aria-label="Dashboard">
        {NAV.map(([key, label, Icon]) => (
          <button key={key} onClick={() => { setView(key); setDrawer(false) }}
            className={`w-full flex items-center gap-3 px-4 min-h-[46px] rounded-2xl font-semibold text-sm text-left transition ${
              view === key ? 'grad-bg text-white shadow-lg shadow-violet-600/30' : 'text-slate-300 hover:bg-white/5'}`}>
            <Icon size={18} /> {label}
            {key === 'subjects' && belowTarget.length > 0 && (
              <span className="ml-auto pill bg-rose-400/20 text-rose-200">{belowTarget.length}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="mt-auto pt-6">
        <div className="glass rounded-2xl p-4">
          <p className="font-bold truncate">{profile?.name || 'Student'}</p>
          <p className="text-xs text-slate-400 truncate">{user.email}</p>
          <button className="btn btn-ghost w-full mt-3 !min-h-[42px] text-sm" onClick={onLogout}><LogOut size={16} /> Log out</button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <div className="orb w-[380px] h-[380px] bg-violet-600/25 -top-32 left-1/4 fixed" aria-hidden />
      <aside className="hidden lg:block sticky top-0 h-screen p-5 border-r border-white/10 bg-white/[.015]">{sidebar}</aside>
      {drawer && (
        <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setDrawer(false)}>
          <div className="w-[280px] h-full p-5" style={{ background: '#0d0d18' }} onClick={(e) => e.stopPropagation()}>{sidebar}</div>
        </div>
      )}

      <div className="relative z-10 min-w-0">
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#080810]/80 border-b border-white/10 px-5 py-3.5 flex items-center gap-3">
          <button className="btn btn-ghost !px-3 lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu size={19} /></button>
          <div className="min-w-0">
            <p className="font-extrabold truncate">Welcome{profile?.name ? `, ${profile.name}` : ''}</p>
            <p className="text-xs text-slate-400">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative hidden sm:block w-52">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="!pl-9 !min-h-[42px]" placeholder="Search subjects" value={search}
                onChange={(e) => { setSearch(e.target.value); setView('subjects') }} aria-label="Search subjects" />
            </div>
            <button className="btn btn-ghost !px-3 relative" aria-label="Attendance alerts"
              onClick={() => showToast(belowTarget.length
                ? `Protect first: ${belowTarget.map((s) => `${s.name} needs ${statsById[s.id].mustAttend} in a row`).join('; ')}.`
                : 'All subjects are at or above target. Relax.')}>
              <Bell size={18} />
              {belowTarget.length > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 grid place-items-center rounded-full bg-rose-500 text-[11px] font-bold">{belowTarget.length}</span>}
            </button>
          </div>
        </header>

        <main className="p-5 sm:p-7 max-w-6xl mx-auto">
          {error && <p role="alert" className="mb-5 text-sm text-rose-300 bg-rose-400/10 border border-rose-400/30 rounded-2xl px-4 py-3">{error}</p>}
          {loading ? <p className="text-slate-300 py-16 text-center font-semibold">Loading your dashboard…</p> : (
            <motion.div key={view} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              {view === 'dashboard' && (
                <DashboardHome {...{ overall, subjects, statsById, safePool, target, todaySlots, todayDow, records, markDate, mark, setView, setSubjectForm, setCalcId }} />
              )}

              {view === 'subjects' && (
                <section>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-3xl font-extrabold">My Subjects</h1>
                    <div className="ml-auto flex items-center gap-2">
                      <input type="date" className="!w-auto" value={markDate} max={todayStr()} onChange={(e) => setMarkDate(e.target.value)} aria-label="Marking date" />
                      <button className="btn btn-primary grad-bg" onClick={() => setSubjectForm({ name: '', code: '', color: COLORS[subjects.length % COLORS.length], initial_attended: 0, initial_total: 0 })}>
                        <Plus size={17} /> Add Subject
                      </button>
                    </div>
                  </div>
                  {filteredSubjects.length === 0
                    ? <Empty text={subjects.length ? 'No subjects match your search.' : 'No subjects yet. Add your first subject with its portal counts.'} />
                    : <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 mt-6">
                        {filteredSubjects.map((s) => (
                          <SubjectCard key={s.id} subject={s} stats={statsById[s.id]} date={markDate} records={records}
                            onMark={mark} onEdit={setSubjectForm} onDelete={deleteSubject}
                            onCalc={(id) => { setCalcId(id); setView('calculator') }} />
                        ))}
                      </div>}
                </section>
              )}

              {view === 'attendance' && (
                <section>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-3xl font-extrabold">Attendance</h1>
                    <input type="date" className="!w-auto ml-auto" value={markDate} max={todayStr()}
                      onChange={(e) => setMarkDate(e.target.value)} aria-label="Marking date" />
                  </div>
                  {subjects.length === 0 ? <Empty text="Add a subject first, then marking takes one tap." /> : (
                    <div className="space-y-3 mt-6">
                      {subjects.map((s) => (
                        <div key={s.id} className="glass rounded-3xl p-5 flex flex-wrap items-center gap-4">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ background: s.color }} />
                          <div className="min-w-[160px]">
                            <p className="font-bold">{s.name}</p>
                            <p className="text-xs text-slate-400">{fmtPct(statsById[s.id].percent)} · {statsById[s.id].attended}/{statsById[s.id].total}</p>
                          </div>
                          <div className="ml-auto"><MarkControls subject={s} date={markDate} records={records} onMark={mark} /></div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {view === 'timetable' && (
                <section>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-3xl font-extrabold">Timetable</h1>
                    <button className="btn btn-primary grad-bg ml-auto" disabled={!subjects.length}
                      onClick={() => setSlotForm({ subject_id: subjects[0]?.id, day_of_week: Math.min(todayDow, 6), start_time: '09:00', end_time: '10:00', room: '' })}>
                      <Plus size={17} /> Add Slot
                    </button>
                  </div>
                  {!subjects.length && <Empty text="Add a subject first, then build your weekly timetable." />}
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 mt-6">
                    {DAYS.map((day, i) => (
                      <div key={day} className={`glass rounded-3xl p-5 ${todayDow === i + 1 ? '!border-violet-400/60' : ''}`}>
                        <h2 className="font-bold flex items-center gap-2">{day}
                          {todayDow === i + 1 && <span className="pill grad-bg text-white">Today</span>}</h2>
                        <div className="space-y-2.5 mt-4">
                          {slots.filter((s) => s.day_of_week === i + 1).length === 0 && <p className="text-sm text-slate-500">No classes.</p>}
                          {slots.filter((s) => s.day_of_week === i + 1).map((slot) => {
                            const subj = subjects.find((s) => s.id === slot.subject_id)
                            return (
                              <div key={slot.id} className="bg-white/5 border border-white/10 rounded-2xl px-3.5 py-3">
                                <p className="font-semibold text-sm">{subj?.name || 'Deleted subject'}</p>
                                <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                                  <Clock size={12} /> {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}{slot.room ? ` · ${slot.room}` : ''}
                                </p>
                                <div className="flex gap-3 mt-2">
                                  <button className="text-xs font-bold text-cyan-300 min-h-[32px]" onClick={() => setSlotForm({ ...slot, start_time: slot.start_time.slice(0, 5), end_time: slot.end_time.slice(0, 5) })}>Edit</button>
                                  <button className="text-xs font-bold text-rose-300 min-h-[32px]" onClick={() => deleteSlot(slot)}>Delete</button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {view === 'calculator' && (
                <section>
                  <h1 className="text-3xl font-extrabold">Bunk Calculator</h1>
                  {!calcSubject ? <Empty text="Add a subject first — then simulate missing or attending upcoming classes." /> : (
                    <div className="glass rounded-3xl p-6 sm:p-8 mt-6">
                      <label htmlFor="calc-subject">Subject</label>
                      <select id="calc-subject" value={calcSubject.id} onChange={(e) => { setCalcId(e.target.value); setSimMiss(0); setSimAttend(0) }}>
                        {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} — {fmtPct(statsById[s.id].percent)}</option>)}
                      </select>
                      <div className="grid sm:grid-cols-3 gap-4 mt-6 text-center">
                        <div className="bg-white/5 rounded-2xl p-4"><p className="text-2xl font-extrabold grad-text">{fmtPct(calcStats.percent)}</p><p className="text-xs text-slate-400 font-semibold">Current attendance</p></div>
                        <div className="bg-white/5 rounded-2xl p-4"><p className="text-2xl font-extrabold text-emerald-300">{calcStats.safeBunks}</p><p className="text-xs text-slate-400 font-semibold">Maximum safe bunks</p></div>
                        <div className="bg-white/5 rounded-2xl p-4"><p className="text-2xl font-extrabold text-amber-300">{calcStats.mustAttend}</p><p className="text-xs text-slate-400 font-semibold">Classes needed for {target}%</p></div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-6 mt-7">
                        <div><label htmlFor="sim-miss">Simulate missing: {simMiss} classes</label>
                          <input id="sim-miss" type="range" min="0" max="30" value={simMiss} onChange={(e) => setSimMiss(+e.target.value)} /></div>
                        <div><label htmlFor="sim-att">Simulate attending: {simAttend} classes</label>
                          <input id="sim-att" type="range" min="0" max="30" value={simAttend} onChange={(e) => setSimAttend(+e.target.value)} /></div>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 mt-6 bg-white/5 border border-white/10 rounded-2xl p-5" aria-live="polite">
                        <Ring percent={simStats.percent} size={84} stroke={8} />
                        <div>
                          <StatusPill status={simStats.status} />
                          <p className="font-semibold mt-2">{verdict(simStats)}</p>
                          <p className="text-xs text-slate-400 mt-1">Simulation only — your real data does not change.</p>
                        </div>
                        <button className="btn btn-ghost ml-auto" onClick={() => { setSimMiss(0); setSimAttend(0) }}>Reset</button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {view === 'history' && (
                <section>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-3xl font-extrabold">Attendance History</h1>
                    <div className="ml-auto flex gap-2">
                      <select className="!w-auto" value={historyFilter} onChange={(e) => setHistoryFilter(e.target.value)} aria-label="Filter by subject">
                        <option value="all">All subjects</option>
                        {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <button className="btn btn-ghost" onClick={exportCsv} disabled={!historyRows.length}><Download size={16} /> Export CSV</button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-400 mt-3">
                    {historyRows.filter((r) => r.status === 'present').length} present · {historyRows.filter((r) => r.status === 'absent').length} absent · {historyRows.length} total marks
                  </p>
                  {historyRows.length === 0 ? <Empty text="No marks yet. Mark a class Present or Absent and it will appear here." /> : (
                    <>
                      <div className="space-y-2.5 mt-5">
                        {(showAllHistory ? historyRows : historyRows.slice(0, 50)).map((r) => (
                          <div key={r.id} className="glass rounded-2xl px-5 py-3.5 flex items-center gap-4">
                            <span className={`pill ${r.status === 'present' ? 'bg-emerald-400/15 text-emerald-300' : 'bg-rose-400/15 text-rose-300'}`}>{r.status}</span>
                            <div>
                              <p className="font-semibold text-sm">{subjects.find((s) => s.id === r.subject_id)?.name || 'Deleted subject'}</p>
                              <p className="text-xs text-slate-400">{r.date}</p>
                            </div>
                            <button className="btn btn-ghost !min-h-[40px] !px-3 ml-auto text-rose-300" aria-label="Delete this mark"
                              onClick={async () => {
                                const { error } = await supabase.from('attendance_records').delete().eq('id', r.id)
                                if (!error) { setRecords((rs) => rs.filter((x) => x.id !== r.id)); showToast('Mark deleted.') }
                              }}><Trash2 size={15} /></button>
                          </div>
                        ))}
                      </div>
                      {historyRows.length > 50 && (
                        <button className="btn btn-ghost mt-5" onClick={() => setShowAllHistory((v) => !v)}>
                          {showAllHistory ? 'Show less' : `Show more (${historyRows.length - 50} older entries)`}
                        </button>
                      )}
                    </>
                  )}
                </section>
              )}

              {view === 'settings' && profile && (
                <section className="max-w-xl">
                  <h1 className="text-3xl font-extrabold">Settings</h1>
                  <form onSubmit={saveProfile} className="glass rounded-3xl p-6 mt-6 space-y-4">
                    <div><label htmlFor="set-name">Name</label>
                      <input id="set-name" value={profile.name || ''} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
                    <div><label htmlFor="set-college">College</label>
                      <input id="set-college" value={profile.college || ''} onChange={(e) => setProfile({ ...profile, college: e.target.value })} /></div>
                    <div><label htmlFor="set-sem">Semester</label>
                      <input id="set-sem" type="number" min="1" max="12" value={profile.semester ?? ''}
                        onChange={(e) => setProfile({ ...profile, semester: e.target.value })} /></div>
                    <div>
                      <label htmlFor="set-target">Attendance target: {target}%</label>
                      <input id="set-target" type="range" min="50" max="95" value={target}
                        onChange={(e) => setProfile({ ...profile, target_percent: +e.target.value })} />
                      <p className="text-xs text-slate-400 mt-1">Safe is at or above target. Warning is within 5 points below. Critical is under that.</p>
                    </div>
                    <p className="text-sm text-slate-400">Signed in as <b className="text-slate-200">{user.email}</b></p>
                    <button className="btn btn-primary grad-bg w-full">Save settings</button>
                  </form>
                </section>
              )}
            </motion.div>
          )}
        </main>
      </div>

      {subjectForm && (
        <Modal title={subjectForm.id ? 'Edit subject' : 'Add subject'} onClose={() => setSubjectForm(null)}>
          <form onSubmit={saveSubject} className="space-y-4 mt-5">
            <div><label htmlFor="sub-name">Subject name</label>
              <input id="sub-name" value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} placeholder="e.g. Operating Systems" required /></div>
            <div><label htmlFor="sub-code">Subject code (optional)</label>
              <input id="sub-code" value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} placeholder="e.g. 24CS3504" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label htmlFor="sub-att">Attended so far</label>
                <input id="sub-att" type="number" min="0" value={subjectForm.initial_attended}
                  onChange={(e) => setSubjectForm({ ...subjectForm, initial_attended: e.target.value })} /></div>
              <div><label htmlFor="sub-total">Total conducted</label>
                <input id="sub-total" type="number" min="0" value={subjectForm.initial_total}
                  onChange={(e) => setSubjectForm({ ...subjectForm, initial_total: e.target.value })} /></div>
            </div>
            <div>
              <label>Colour</label>
              <div className="flex gap-2 flex-wrap">
                {COLORS.map((c) => (
                  <button type="button" key={c} aria-label={`Colour ${c}`} onClick={() => setSubjectForm({ ...subjectForm, color: c })}
                    className={`w-10 h-10 rounded-full border-2 ${subjectForm.color === c ? 'border-white scale-110' : 'border-transparent'}`} style={{ background: c }} />
                ))}
              </div>
            </div>
            <button className="btn btn-primary grad-bg w-full">{subjectForm.id ? 'Save changes' : 'Add subject'}</button>
          </form>
        </Modal>
      )}

      {slotForm && (
        <Modal title={slotForm.id ? 'Edit timetable slot' : 'Add timetable slot'} onClose={() => setSlotForm(null)}>
          <form onSubmit={saveSlot} className="space-y-4 mt-5">
            <div><label htmlFor="slot-subject">Subject</label>
              <select id="slot-subject" value={slotForm.subject_id} onChange={(e) => setSlotForm({ ...slotForm, subject_id: e.target.value })}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select></div>
            <div><label htmlFor="slot-day">Day</label>
              <select id="slot-day" value={slotForm.day_of_week} onChange={(e) => setSlotForm({ ...slotForm, day_of_week: +e.target.value })}>
                {DAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
              </select></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label htmlFor="slot-start">Start</label>
                <input id="slot-start" type="time" value={slotForm.start_time} onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })} required /></div>
              <div><label htmlFor="slot-end">End</label>
                <input id="slot-end" type="time" value={slotForm.end_time} onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })} required /></div>
            </div>
            <div><label htmlFor="slot-room">Room (optional)</label>
              <input id="slot-room" value={slotForm.room} onChange={(e) => setSlotForm({ ...slotForm, room: e.target.value })} placeholder="e.g. A437" /></div>
            <button className="btn btn-primary grad-bg w-full">{slotForm.id ? 'Save changes' : 'Add slot'}</button>
          </form>
        </Modal>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] glass rounded-full pl-5 pr-2 py-2 flex items-center gap-3 max-w-[92vw]"
          style={{ background: '#16162a' }} role="status">
          <span className="text-sm font-semibold truncate">{toast.msg}</span>
          {toast.undo && <button className="btn grad-bg text-white !min-h-[38px] !px-4 text-sm shrink-0" onClick={toast.undo}><Undo2 size={15} /> Undo</button>}
          <button className="btn btn-ghost !min-h-[38px] !px-3 shrink-0" onClick={() => setToast(null)} aria-label="Dismiss"><X size={15} /></button>
        </div>
      )}
    </div>
  )
}

function Empty({ text }) {
  return <div className="glass rounded-3xl p-10 text-center text-slate-300 mt-6">{text}</div>
}

function DashboardHome({ overall, subjects, statsById, safePool, target, todaySlots, todayDow, records, markDate, mark, setView, setSubjectForm, setCalcId }) {
  const cards = [
    ['Overall attendance', fmtPct(overall.percent), `${overall.attended}/${overall.total} classes`],
    ['Classes conducted', overall.total, 'across all subjects'],
    ['Attended', overall.attended, 'keep it going'],
    ['Missed', overall.missed, 'every one counted'],
    ['Bunks in safe subjects', safePool, `only in subjects above ${target}%`],
  ]
  const weekly = useMemo(() => {
    const weeks = []
    for (let w = 7; w >= 0; w--) {
      const end = new Date(); end.setDate(end.getDate() - w * 7)
      const start = new Date(end); start.setDate(start.getDate() - 6)
      const inWeek = records.filter((r) => { const d = new Date(r.date); return d >= start && d <= end })
      weeks.push({
        label: start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
        percent: inWeek.length ? (inWeek.filter((r) => r.status === 'present').length / inWeek.length) * 100 : null,
      })
    }
    return weeks
  }, [records])
  const points = weekly.map((w, i) => w.percent == null ? null : `${(i / 7) * 100},${100 - w.percent}`).filter(Boolean).join(' ')

  return (
    <section>
      <h1 className="text-3xl font-extrabold">Dashboard</h1>
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4 mt-6">
        {cards.map(([label, value, sub], i) => (
          <motion.div key={label} variants={fadeUp} initial="hidden" animate="show" custom={i} className="glass glass-hover rounded-3xl p-5">
            <p className="text-xs font-bold text-slate-400">{label}</p>
            <p className="text-3xl font-extrabold mt-1.5 grad-text">{value}</p>
            <p className="text-xs text-slate-400 mt-1">{sub}</p>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2.5 mt-6">
        <button className="btn btn-primary grad-bg" onClick={() => setView('attendance')}><Check size={16} /> Mark Attendance</button>
        <button className="btn btn-ghost" onClick={() => setSubjectForm({ name: '', code: '', color: COLORS[subjects.length % COLORS.length], initial_attended: 0, initial_total: 0 })}><Plus size={16} /> Add Subject</button>
        <button className="btn btn-ghost" onClick={() => setView('calculator')}><Calculator size={16} /> Calculate Bunks</button>
        <button className="btn btn-ghost" onClick={() => setView('timetable')}><CalendarDays size={16} /> View Timetable</button>
      </div>

      <div className="grid lg:grid-cols-2 gap-5 mt-6">
        <div className="glass rounded-3xl p-6">
          <h2 className="font-bold text-lg">Today's classes</h2>
          {todayDow > 6
            ? <p className="text-slate-400 text-sm mt-3">Sunday — no classes. Rest well.</p>
            : todaySlots.length === 0
              ? <p className="text-slate-400 text-sm mt-3">No timetable slots for today. Add them in Timetable and marking gets even faster.</p>
              : <div className="space-y-3 mt-4">
                  {todaySlots.map((slot) => {
                    const subj = subjects.find((s) => s.id === slot.subject_id)
                    if (!subj) return null
                    return (
                      <div key={slot.id} className="bg-white/5 border border-white/10 rounded-2xl p-4">
                        <p className="font-semibold">{subj.name}</p>
                        <p className="text-xs text-slate-400 mb-3">{slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}{slot.room ? ` · ${slot.room}` : ''}</p>
                        <MarkControls subject={subj} date={markDate} records={records} onMark={mark} compact />
                      </div>
                    )
                  })}
                </div>}
        </div>

        <div className="glass rounded-3xl p-6">
          <h2 className="font-bold text-lg">Subject-wise attendance</h2>
          {subjects.length === 0
            ? <p className="text-slate-400 text-sm mt-3">Add subjects to see analytics here.</p>
            : <div className="space-y-3.5 mt-4">
                {[...subjects].sort((a, b) => statsById[b.id].percent - statsById[a.id].percent).map((s) => (
                  <button key={s.id} className="w-full text-left" onClick={() => { setCalcId(s.id); setView('calculator') }}>
                    <span className="flex justify-between text-sm font-semibold"><span>{s.name}</span><span>{fmtPct(statsById[s.id].percent)}</span></span>
                    <span className="relative block h-2.5 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${statsById[s.id].percent}%`, background: s.color }} />
                      <span className="absolute inset-y-0 w-0.5 bg-white/70" style={{ left: `${target}%` }} aria-hidden />
                    </span>
                  </button>
                ))}
                <p className="text-xs text-slate-500">White line marks your {target}% target. Tap a subject to open its calculator.</p>
              </div>}
        </div>

        <div className="glass rounded-3xl p-6 lg:col-span-2">
          <h2 className="font-bold text-lg">Weekly trend <span className="text-slate-400 text-sm font-semibold">(last 8 weeks, dated marks only)</span></h2>
          {points
            ? <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-36 mt-4" role="img" aria-label="Weekly attendance trend chart">
                <line x1="0" x2="100" y1={100 - target} y2={100 - target} stroke="rgba(255,255,255,.35)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                <polyline points={points} fill="none" stroke="#22d3ee" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
            : <p className="text-slate-400 text-sm mt-3">Mark classes on real dates and your trend line will grow here. Portal starting counts have no dates, so they are not plotted.</p>}
          <div className="flex justify-between text-[11px] text-slate-500 mt-1">
            <span>{weekly[0].label}</span><span>{weekly[7].label}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- App shell ---------------- */

export default function App() {
  const [user, setUser] = useState(null)
  const [authMode, setAuthMode] = useState(null) // null | login | register | forgot
  const [recovery, setRecovery] = useState(false)
  const [ready, setReady] = useState(!supabaseConfigured)

  useEffect(() => {
    if (!supabaseConfigured) return
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user || null); setReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (session?.user && event !== 'PASSWORD_RECOVERY') { setAuthMode(null); setRecovery(false) }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  if (!ready) {
    return <div className="min-h-screen grid place-items-center"><p className="font-bold grad-text text-xl">BunkClass</p></div>
  }
  if (recovery && user) return <Auth mode="login" setMode={setAuthMode} recovery onBack={() => setRecovery(false)} />
  if (user) {
    return <Dashboard user={user} onLogout={async () => { await supabase.auth.signOut(); setUser(null); setAuthMode(null) }} />
  }
  if (authMode) return <Auth mode={authMode} setMode={setAuthMode} onBack={() => setAuthMode(null)} />
  return <Landing onAuth={setAuthMode} />
}
