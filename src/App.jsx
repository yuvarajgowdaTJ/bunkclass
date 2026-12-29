import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import {
  ArrowRight, BarChart3, Bell, BookOpen, CalendarDays, Calculator, Check, ChevronRight,
  Clock, Download, GraduationCap, History, LayoutDashboard, LogOut, Menu, Pencil, Plus,
  Search, Settings, ShieldCheck, Sparkles, Trash2, TrendingUp, Undo2, X, Zap,
} from 'lucide-react'
import { supabase, supabaseConfigured } from './lib/supabase'
import { attendanceStats, fmtPct, todayStr, verdict } from './lib/maths'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const COLORS = ['#6C3BCE', '#9B5CFF', '#B388FF', '#241044', '#8B5CF6', '#C8A8FF', '#d97706', '#e11d48']
/* Legacy blue subject colours (stored data) render as violet — data itself untouched. */
const LEGACY_COLORS = { '#0369a1': '#6C3BCE', '#0284c7': '#9B5CFF', '#38bdf8': '#C8A8FF', '#2563eb': '#7C4DFF', '#0d9488': '#8B5CF6', '#0891b2': '#B388FF' }
const subjectColor = (c) => LEGACY_COLORS[(c || '').toLowerCase()] || c || '#6C3BCE'

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.65, ease: [0.22, 1, 0.36, 1] } }),
}

const EASE = [0.22, 1, 0.36, 1]
const SPRING = { type: 'spring', stiffness: 320, damping: 28, mass: 0.9 }

/* Fine-pointer (mouse/trackpad) only — touch never depends on hover. */
function useFinePointer() {
  const [fine, setFine] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setFine(mq.matches)
    update(); mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return fine
}

/* Animated counter; instant under reduced motion. */
function CountUp({ value, decimals = 0, suffix = '', duration = 1.1 }) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(reduce ? value : 0)
  const prev = useRef(reduce ? value : 0)
  useEffect(() => {
    if (reduce) { setDisplay(value); prev.current = value; return }
    const controls = animate(prev.current, value, {
      duration, ease: EASE,
      onUpdate: (v) => setDisplay(v),
      onComplete: () => { prev.current = value },
    })
    return () => { prev.current = display; controls.stop() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce, duration])
  return <>{display.toFixed(decimals)}{suffix}</>
}

/* Gentle 3D tilt + cursor spotlight. Disabled for touch / reduced motion. */
function Tilt({ children, className = '', as = 'div', max = 6, ...rest }) {
  const reduce = useReducedMotion()
  const fine = useFinePointer()
  const enabled = fine && !reduce
  const rx = useSpring(useMotionValue(0), { stiffness: 180, damping: 22, mass: 0.6 })
  const ry = useSpring(useMotionValue(0), { stiffness: 180, damping: 22, mass: 0.6 })
  const [hover, setHover] = useState(false)
  const Comp = motion[as] || motion.div
  function onMove(e) {
    if (!enabled) return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    ry.set((px - 0.5) * max * 2)
    rx.set((0.5 - py) * max * 2)
    e.currentTarget.style.setProperty('--mx', `${px * 100}%`)
    e.currentTarget.style.setProperty('--my', `${py * 100}%`)
  }
  function onLeave() { rx.set(0); ry.set(0); setHover(false) }
  return (
    <Comp {...rest} className={`spotlight ${className}`}
      style={{ rotateX: enabled ? rx : 0, rotateY: enabled ? ry : 0, transformPerspective: 900 }}
      animate={{ scale: enabled && hover ? 1.018 : 1, y: enabled && hover ? -4 : 0 }}
      transition={SPRING}
      onPointerMove={onMove} onPointerEnter={() => setHover(true)} onPointerLeave={onLeave}>
      {children}
    </Comp>
  )
}

/* Magnetic pull toward the cursor for primary CTAs (fine pointer only). */
function Magnetic({ children, strength = 0.28 }) {
  const reduce = useReducedMotion()
  const fine = useFinePointer()
  const enabled = fine && !reduce
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.5 })
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.5 })
  function onMove(e) {
    if (!enabled) return
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  function onLeave() { x.set(0); y.set(0) }
  return (
    <motion.span className="inline-flex" style={{ x: enabled ? x : 0, y: enabled ? y : 0 }}
      onPointerMove={onMove} onPointerLeave={onLeave} whileTap={reduce ? undefined : { scale: 0.96 }}>
      {children}
    </motion.span>
  )
}

/* Once-only scroll reveal. */
function Reveal({ children, className = '', delay = 0, y = 30 }) {
  const reduce = useReducedMotion()
  return (
    <motion.div className={className}
      initial={{ opacity: 0, y: reduce ? 0 : y, filter: reduce ? 'none' : 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ duration: reduce ? 0 : 0.75, delay, ease: EASE }}>
      {children}
    </motion.div>
  )
}

const PARTICLES = [
  [6, 78, 5, 11, 0], [14, 62, 3, 9, 2.2], [23, 86, 4, 12, 4.5], [34, 70, 3, 10, 1.4],
  [46, 90, 5, 13, 3.1], [57, 66, 3, 9.5, 5.6], [66, 82, 4, 11.5, 0.8], [76, 58, 3, 10.5, 2.9],
  [85, 76, 5, 12.5, 4.1], [93, 64, 3, 9, 1.9], [41, 55, 3, 10, 6.3], [71, 92, 4, 13.5, 3.8],
]
function Particles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {PARTICLES.map(([left, top, size, dur, delay], i) => (
        <span key={i} className="particle" style={{
          left: `${left}%`, top: `${top}%`, width: size, height: size,
          '--pd': `${dur}s`, '--pdelay': `${delay}s`, '--px': `${(i % 2 ? -1 : 1) * (10 + i)}px`, '--po': 0.45 + (i % 3) * 0.15,
        }} />
      ))}
    </div>
  )
}

/* Floating 3D glass shards — the reference video's signature element.
   Pure CSS transforms (GPU), hidden count on small screens, off under reduced motion. */
const SHARDS = [
  [7, 14, 14, 7, 0], [16, 66, 9, 9, 1.6], [27, 24, 7, 8, 3.1], [44, 10, 10, 10, 0.8],
  [58, 74, 8, 8.5, 2.4], [69, 18, 13, 7.5, 4.2], [81, 58, 9, 9.5, 1.1], [90, 26, 15, 8, 2.9],
  [36, 84, 8, 10.5, 5.0], [95, 80, 8, 9, 3.7],
]
function Shards({ className = '' }) {
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`} aria-hidden>
      {SHARDS.map(([left, top, size, dur, delay], i) => (
        <span key={i} className={`shard ${i > 5 ? 'hidden sm:block' : ''}`} style={{
          left: `${left}%`, top: `${top}%`, width: size, height: size * 1.55,
          '--sd': `${dur}s`, '--sdelay': `${delay}s`, '--sr': `${(i % 2 ? -1 : 1) * (10 + i * 2)}deg`,
        }} />
      ))}
    </div>
  )
}

/* Flowing 3D liquid ribbon: layered gradient strokes with a travelling sheen.
   SVG + CSS only — no WebGL, no extra dependency. */
function LiquidRibbon({ className = '' }) {
  const reduce = useReducedMotion()
  const uid = useId().replace(/:/g, '')
  const path = 'M -60 300 C 180 120, 320 420, 560 250 S 940 60, 1180 210 S 1420 380, 1560 240'
  return (
    <div className={`ribbon-wrap ${className}`} aria-hidden>
      <svg viewBox="0 0 1500 520" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <defs>
          <linearGradient id={`rb-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#C8A8FF" stopOpacity="0" />
            <stop offset=".22" stopColor="#C8A8FF" />
            <stop offset=".52" stopColor="#9B5CFF" />
            <stop offset=".8" stopColor="#6C3BCE" />
            <stop offset="1" stopColor="#6C3BCE" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`rs-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset=".5" stopColor="#FFFFFF" stopOpacity=".95" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.g
          animate={reduce ? undefined : { y: [0, -16, 0], rotate: [0, -1.1, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '750px 260px' }}>
          <path d={path} fill="none" stroke={`url(#rb-${uid})`} strokeWidth="74" strokeLinecap="round" opacity=".30" className="ribbon-blur" />
          <path d={path} fill="none" stroke={`url(#rb-${uid})`} strokeWidth="40" strokeLinecap="round" opacity=".62" />
          <path d={path} fill="none" stroke={`url(#rs-${uid})`} strokeWidth="9" strokeLinecap="round" opacity=".8"
            strokeDasharray="340 1160" className={reduce ? '' : 'ribbon-sheen'} transform="translate(0 -13)" />
          <path d={path} fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity=".55" transform="translate(0 -19)" />
        </motion.g>
      </svg>
    </div>
  )
}

function Ring({ percent, size = 92, stroke = 9, color = '#6C3BCE' }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? percent : 0)
  const prevPct = useRef(reduce ? percent : 0)
  useEffect(() => {
    if (reduce) { setShown(percent); prevPct.current = percent; return }
    const controls = animate(prevPct.current, percent, {
      duration: 0.9, ease: EASE, onUpdate: setShown,
      onComplete: () => { prevPct.current = percent },
    })
    return () => { prevPct.current = shown; controls.stop() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [percent, reduce])
  return (
    <svg width={size} height={size} role="img" aria-label={`${fmtPct(percent)} attendance`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(108,59,206,.15)" strokeWidth={stroke} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        initial={{ strokeDashoffset: reduce ? c * (1 - Math.min(100, percent) / 100) : c }}
        animate={{ strokeDashoffset: c * (1 - Math.min(100, Math.max(0, percent)) / 100) }}
        transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
      />
      <text x="50%" y="54%" textAnchor="middle" fill="#241044" fontWeight="800" fontSize={size * 0.21}>{fmtPct(shown)}</text>
    </svg>
  )
}

function StatusPill({ status }) {
  const map = {
    safe: ['Safe', 'rgba(5,150,105,.12)', '#047857'],
    warning: ['Warning', 'rgba(217,119,6,.13)', '#b45309'],
    critical: ['Critical', 'rgba(225,29,72,.11)', '#be123c'],
    none: ['No data', 'rgba(108,59,206,.10)', '#5C4A80'],
  }
  const [label, bg, fg] = map[status] || map.none
  return (
    <motion.span key={status} className="pill" style={{ background: bg, color: fg }}
      initial={{ scale: 0.82, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING}>
      {label}
    </motion.span>
  )
}

function Logo({ onClick, light = false }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2.5 font-extrabold tracking-tight text-lg ${light ? 'text-white' : ''}`} aria-label="BunkClass home">
      <span className="logo-mark grad-bg grid place-items-center w-9 h-9 rounded-xl text-white shadow-lg shadow-[#9B5CFF]/35"><GraduationCap size={20} /></span>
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
      <div className="flex items-center gap-2 font-bold text-lg"><Calculator className="text-[#6C3BCE]" /> Try the bunk calculator</div>
      <p className="text-sm text-[#5C4A80] mt-1">Slide it. This is the exact maths your dashboard uses.</p>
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
          <div className="min-h-[28px]" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p key={verdict(stats)} className="text-[#241044] font-semibold"
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EASE }}>
                {verdict(stats)}
              </motion.p>
            </AnimatePresence>
          </div>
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
  const { scrollY } = useScroll()
  const orbY1 = useTransform(scrollY, [0, 900], [0, reduce ? 0 : 130])
  const orbY2 = useTransform(scrollY, [0, 900], [0, reduce ? 0 : -90])
  const orbY3 = useTransform(scrollY, [0, 1200], [0, reduce ? 0 : 70])
  const heroY = useTransform(scrollY, [0, 700], [0, reduce ? 0 : 46])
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
  const { scrollYProgress } = useScroll()
  return (
    <div className="relative overflow-hidden">
      <motion.div className="fixed top-0 left-0 right-0 h-[3px] z-50 origin-left grad-bg" style={{ scaleX: reduce ? 0 : scrollYProgress }} aria-hidden />
      <div className="liquid liquid-a" aria-hidden />
      <div className="liquid liquid-b" aria-hidden />
      <div className="liquid liquid-c" aria-hidden />
      <div className="grid-bg absolute inset-x-0 top-0 h-[720px]" aria-hidden />
      <motion.div style={{ y: orbY1 }} className="absolute -top-40 -left-32" aria-hidden>
        <div className={`orb w-[480px] h-[480px] bg-[#9B5CFF]/30 ${reduce ? '' : 'orb-drift'}`} />
      </motion.div>
      <motion.div style={{ y: orbY2 }} className="absolute top-24 right-[-140px]" aria-hidden>
        <div className={`orb w-[420px] h-[420px] bg-[#6C3BCE]/25 ${reduce ? '' : 'orb-drift-rev'}`} />
      </motion.div>
      <motion.div style={{ y: orbY3 }} className="absolute top-[560px] left-1/3" aria-hidden>
        <div className={`orb w-[300px] h-[300px] bg-[#C8A8FF]/45 ${reduce ? '' : 'orb-drift'}`} />
      </motion.div>
      <Particles />
      <Shards className="h-[820px]" />
      <LiquidRibbon className="top-6 -right-40 w-[115%] max-w-none h-[560px] opacity-90" />

      <motion.header initial={{ opacity: 0, y: reduce ? 0 : -18 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: EASE }}
        className="relative z-10 max-w-6xl mx-auto flex items-center justify-between px-5 py-5">
        <Logo />
        <nav className="hidden md:flex gap-7 text-sm font-semibold text-[#5C4A80]">
          <a href="#features" className="nav-link hover:text-[#6C3BCE]">Features</a>
          <a href="#how" className="nav-link hover:text-[#6C3BCE]">How it works</a>
          <a href="#calculator" className="nav-link hover:text-[#6C3BCE]">Calculator</a>
        </nav>
        <div className="flex gap-2">
          <button className="btn btn-ghost !px-4" onClick={() => onAuth('login')}>Log in</button>
          <Magnetic><button className="btn btn-primary grad-bg !px-4" onClick={() => onAuth('register')}>Get Started</button></Magnetic>
        </div>
      </motion.header>

      <main className="relative z-10 max-w-6xl mx-auto px-5">
        <motion.section style={{ y: heroY }} className="pt-14 pb-20 grid lg:grid-cols-[1.15fr_.85fr] gap-12 items-center">
          <div>
            <motion.p variants={fadeUp} initial="hidden" animate="show" className="pill glass text-[#6C3BCE]">
              <Sparkles size={14} /> Smart attendance for students
            </motion.p>
            <h1 aria-label="BUNKCLASS"
              className="mt-5 whitespace-nowrap text-[11.5vw] sm:text-7xl lg:text-8xl font-extrabold tracking-[-0.035em] leading-[0.92]">
              <span aria-hidden>
                {'BUNK'.split('').map((ch, i) => (
                  <motion.span key={i} className="inline-block"
                    initial={{ opacity: 0, y: reduce ? 0 : 44, rotateX: reduce ? 0 : 55, filter: reduce ? 'none' : 'blur(8px)' }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
                    transition={{ delay: 0.12 + i * 0.055, duration: 0.75, ease: EASE }}>{ch}</motion.span>
                ))}
                {'CLASS'.split('').map((ch, i) => (
                  <motion.span key={i} className="grad-text inline-block"
                    initial={{ opacity: 0, y: reduce ? 0 : 44, rotateX: reduce ? 0 : 55, filter: reduce ? 'none' : 'blur(8px)' }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
                    transition={{ delay: 0.12 + (i + 4) * 0.055, duration: 0.75, ease: EASE }}>{ch}</motion.span>
                ))}
              </span>
            </h1>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={2} className="mt-4 text-2xl sm:text-3xl font-bold">
              Your Attendance. <span className="grad-text">Your Rules.</span>
            </motion.p>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={3} className="mt-4 text-[#5C4A80] text-lg max-w-xl">
              Know exactly how many classes you can skip — and which ones you absolutely
              cannot — before you decide to stay in bed.
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={4} className="mt-8 flex flex-wrap gap-3">
              <Magnetic>
                <button className="btn btn-primary grad-bg text-base" onClick={() => onAuth('register')}>
                  Get Started <ArrowRight size={18} />
                </button>
              </Magnetic>
              <a href="#features" className="btn btn-ghost text-base">Explore Features</a>
            </motion.div>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={5}
              className="mt-10 grid grid-cols-3 max-w-md gap-4 text-center">
              {[[75, '%', 'target protected'], [1, ' tap', 'to mark a class'], [0, '', 'guesswork needed']].map(([n, suffix, l]) => (
                <div key={l} className="glass rounded-2xl py-3 px-2">
                  <div className="font-extrabold text-xl grad-text"><CountUp value={n} suffix={suffix} duration={1.3} /></div>
                  <div className="text-[11px] text-[#8A76AD] font-semibold">{l}</div>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: reduce ? 0 : 48, rotate: reduce ? 0 : 2.5, scale: reduce ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} transition={{ duration: 0.95, delay: 0.3, ease: EASE }}
            className="relative">
            <Tilt max={5} className={`glass rounded-3xl p-6 ${reduce ? '' : 'floaty'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#8A76AD]">EXAMPLE DASHBOARD</p>
                  <p className="font-bold text-lg mt-1">Overall attendance</p>
                </div>
                <StatusPill status="safe" />
              </div>
              <div className="flex items-center gap-5 mt-5">
                <Ring percent={82.4} size={118} stroke={10} />
                <div className="space-y-1.5 text-sm">
                  <p><b><CountUp value={117} duration={1.4} />/142</b> classes attended</p>
                  <p className="text-emerald-600 font-semibold"><CountUp value={14} duration={1.4} /> bunks safe to take</p>
                  <p className="text-[#8A76AD]">Bunking all 14 lands exactly on 75%.</p>
                </div>
              </div>
              <div className="mt-5 space-y-2.5">
                {[['Operating Systems', 86.7, '#6C3BCE'], ['Machine Learning', 80, '#9B5CFF'], ['Compiler Design', 73.9, '#d97706']].map(([n, p, c], i) => (
                  <div key={n}>
                    <div className="flex justify-between text-xs font-semibold"><span>{n}</span><span>{p}%</span></div>
                    <div className="h-2 rounded-full bg-[#E4D8F7]/80 mt-1 overflow-hidden">
                      <motion.div className="h-full rounded-full" style={{ background: c }}
                        initial={{ width: reduce ? `${p}%` : 0 }} animate={{ width: `${p}%` }} transition={{ duration: 1.05, delay: 0.65 + i * 0.16, ease: EASE }} />
                    </div>
                  </div>
                ))}
              </div>
            </Tilt>
            <motion.div initial={{ opacity: 0, scale: reduce ? 1 : 0.8 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 240, damping: 18, delay: 1.25 }}
              className="absolute -top-5 -right-2 sm:-right-5 hidden sm:block" aria-hidden>
              <div className={`glass rounded-full px-4 py-2 text-xs font-bold text-[#241044] ${reduce ? '' : 'floaty'}`}>75% protected</div>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: reduce ? 0 : 26, scale: reduce ? 1 : 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 19, delay: 1.05 }}
              className="absolute -bottom-6 -left-3 sm:-left-8">
              <div className={`glass rounded-2xl px-4 py-3 flex items-center gap-3 ${reduce ? '' : 'floaty-slow'}`}>
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-emerald-400/15 text-emerald-600"><Check size={18} /></span>
                <div className="text-sm"><b>Marked present</b><div className="text-[#8A76AD] text-xs">Undo available for 9 seconds</div></div>
              </div>
            </motion.div>
          </motion.div>
        </motion.section>

        <section id="features" className="py-14 scroll-mt-8">
          <Reveal><h2 className="text-3xl sm:text-4xl font-extrabold">Everything you need to <span className="grad-text">bunk smart</span></h2></Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
            {features.map(([Icon, title, body], i) => (
              <motion.div key={title} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} custom={i % 3}>
              <Tilt as="article" className="glass glass-hover rounded-3xl p-6 h-full">
                <motion.span className="grad-bg grid place-items-center w-11 h-11 rounded-2xl text-white"
                  initial={{ scale: reduce ? 1 : 0.6, rotate: reduce ? 0 : -14 }} whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true }} transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.15 + (i % 3) * 0.09 }}>
                  <Icon size={21} />
                </motion.span>
                <h3 className="font-bold text-lg mt-4">{title}</h3>
                <p className="text-[#5C4A80] text-sm mt-1.5 leading-relaxed">{body}</p>
              </Tilt>
              </motion.div>
            ))}
          </div>
        </section>

        <section id="how" className="py-14 scroll-mt-8">
          <Reveal><h2 className="text-3xl sm:text-4xl font-extrabold">How it <span className="grad-text">works</span></h2></Reveal>
          <div className="grid md:grid-cols-3 gap-5 mt-8">
            {steps.map(([title, body], i) => (
              <motion.div key={title} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} custom={i}>
              <Tilt max={4} className="glass glass-hover rounded-3xl p-6 relative overflow-hidden h-full">
                <motion.span className="text-6xl font-extrabold grad-text opacity-80 inline-block"
                  initial={{ scale: reduce ? 1 : 0.5, y: reduce ? 0 : 16 }} whileInView={{ scale: 1, y: 0 }}
                  viewport={{ once: true }} transition={{ type: 'spring', stiffness: 260, damping: 15, delay: 0.12 + i * 0.1 }}>
                  {i + 1}
                </motion.span>
                <h3 className="font-bold text-lg mt-3">{title}</h3>
                <p className="text-[#5C4A80] text-sm mt-1.5">{body}</p>
              </Tilt>
              </motion.div>
            ))}
          </div>
          <Reveal delay={0.1} className="mt-5">
          <div className="glass rounded-3xl p-6">
            <h3 className="font-bold flex items-center gap-2"><TrendingUp className="text-[#6C3BCE]" size={19} /> Smart bunking tips</h3>
            <ul className="mt-3 grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm text-[#5C4A80] list-none p-0">
              <li>• Bunk comfortably Safe subjects first — save your cushion where it counts.</li>
              <li>• Warning subjects get one wrong move. Treat them gently.</li>
              <li>• Spread your breaks out instead of vanishing for a whole week.</li>
              <li>• Below target? Follow the recovery streak — it is shorter than you think.</li>
            </ul>
          </div>
          </Reveal>
        </section>

        <section id="calculator" className="py-14 scroll-mt-8">
          <Reveal><CalculatorPreview /></Reveal>
        </section>

        <section className="py-14">
          <Reveal>
          <div className="deep-panel relative overflow-hidden rounded-[2rem] px-6 py-14 text-center">
            <Shards />
            <div className="relative z-10">
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">Ready to take <span className="grad-text-light">control?</span></h2>
            <p className="text-[#C8A8FF] mt-3">Create your free account and add your first subject in under a minute.</p>
            <div className="mt-6">
              <Magnetic>
                <button className="btn btn-primary grad-bg text-base" onClick={() => onAuth('register')}>
                  Get Started <ArrowRight size={18} />
                </button>
              </Magnetic>
            </div>
            </div>
          </div>
          </Reveal>
        </section>
      </main>

      <footer className="relative z-10 deep-panel mt-6">
        <div className="max-w-6xl mx-auto px-5 py-10 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-[#B8A9CC]">
          <Logo light />
          <p>Your Attendance. Your Rules.</p>
          <p>Built by <b className="text-white">Yuvi</b> for students everywhere.</p>
        </div>
      </footer>
    </div>
  )
}

/* ---------------- Auth ---------------- */

function Auth({ mode, setMode, onBack, recovery }) {
  const reduce = useReducedMotion()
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
      <div className={`orb w-[420px] h-[420px] bg-[#9B5CFF]/30 -top-32 -left-24 ${reduce ? '' : 'orb-drift'}`} aria-hidden />
      <div className={`orb w-[380px] h-[380px] bg-[#6C3BCE]/25 bottom-[-140px] right-[-100px] ${reduce ? '' : 'orb-drift-rev'}`} aria-hidden />
      <Particles />
      <Shards />
      <LiquidRibbon className="-top-24 -right-56 w-[130%] h-[440px] opacity-70" />
      <motion.div initial={{ opacity: 0, y: reduce ? 0 : 34, scale: reduce ? 1 : 0.96, filter: reduce ? 'none' : 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        transition={{ type: 'spring', stiffness: 210, damping: 24 }}
        className="glass rounded-3xl p-7 sm:p-9 w-full max-w-md relative z-10">
        <Logo onClick={onBack} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.h1 key={title} className="text-2xl font-extrabold mt-6"
            initial={{ opacity: 0, y: reduce ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -10 }}
            transition={{ duration: 0.3, ease: EASE }}>{title}</motion.h1>
        </AnimatePresence>
        <p className="text-sm text-[#5C4A80] mt-1">
          {mode === 'register' && !recovery ? 'Your dashboard stays private — only you can see your data.' : 'Your Attendance. Your Rules.'}
        </p>
        {!recovery && mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-1 bg-[#F1E8FF]/80 border border-[#6C3BCE]/15 rounded-full p-1 mt-6" role="tablist">
            {[['login', 'Log in'], ['register', 'Create account']].map(([m, l]) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(''); setNotice('') }}
                className={`relative min-h-[40px] rounded-full font-bold text-sm transition-colors ${mode === m ? 'text-white' : 'text-[#5C4A80] hover:text-[#6C3BCE]'}`}>
                {mode === m && (
                  <motion.span layoutId="auth-tab" className="grad-bg absolute inset-0 rounded-full shadow-lg shadow-[#9B5CFF]/30"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                )}
                <span className="relative z-10">{l}</span>
              </button>
            ))}
          </div>
        )}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <AnimatePresence initial={false}>
            {mode === 'register' && !recovery && (
              <motion.div key="auth-name-field" className="overflow-hidden"
                initial={{ opacity: 0, height: 0, y: reduce ? 0 : -8 }} animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: reduce ? 0 : -8 }} transition={{ duration: 0.38, ease: EASE }}>
                <label htmlFor="auth-name">Your name</label>
                <input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Yuvi" autoComplete="name" maxLength={80} required />
              </motion.div>
            )}
          </AnimatePresence>
          {!recovery && (
            <div><label htmlFor="auth-email">Email</label>
              <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" autoComplete="email" maxLength={254} required /></div>
          )}
          {mode !== 'forgot' && (
            <div><label htmlFor="auth-pass">{recovery ? 'New password' : 'Password'}</label>
              <input id="auth-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' && !recovery ? 'Your password' : 'At least 8 characters'} autoComplete={mode === 'register' || recovery ? 'new-password' : 'current-password'} minLength={mode === 'login' && !recovery ? undefined : 8} maxLength={128} required /></div>
          )}
          <AnimatePresence initial={false}>
            {error && (
              <motion.p key="auth-error" role="alert" className="text-sm text-rose-600 bg-rose-400/10 border border-rose-400/30 rounded-xl px-3.5 py-2.5 overflow-hidden"
                initial={{ opacity: 0, height: 0, scale: 0.98 }} animate={{ opacity: 1, height: 'auto', scale: 1 }}
                exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.32, ease: EASE }}>{error}</motion.p>
            )}
            {notice && (
              <motion.p key="auth-notice" role="status" className="text-sm text-emerald-600 bg-emerald-400/10 border border-emerald-400/30 rounded-xl px-3.5 py-2.5 overflow-hidden"
                initial={{ opacity: 0, height: 0, scale: 0.98 }} animate={{ opacity: 1, height: 'auto', scale: 1 }}
                exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.32, ease: EASE }}>{notice}</motion.p>
            )}
          </AnimatePresence>
          <motion.button whileTap={reduce ? undefined : { scale: 0.97 }} className="btn btn-primary grad-bg w-full" disabled={busy}>
            {busy ? 'Please wait…' : recovery ? 'Update password' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset email' : 'Log in'}
          </motion.button>
        </form>
        {!recovery && (
          <div className="mt-5 text-sm text-center text-[#8A76AD] space-y-2">
            {mode === 'login' && <button className="text-[#6C3BCE] font-semibold" onClick={() => setMode('forgot')}>Forgot password?</button>}
            {mode === 'forgot' && <button className="text-[#6C3BCE] font-semibold" onClick={() => setMode('login')}>Back to log in</button>}
            <div><button className="hover:text-[#6C3BCE]" onClick={onBack}>← Back to home</button></div>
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
        <span className="pill bg-emerald-400/15 text-emerald-600">
          <Check size={13} /> {todays.length} marked for this date ({present} present, {todays.length - present} absent)
        </span>
        <button className="text-xs font-bold text-[#6C3BCE] min-h-[36px]" onClick={() => setExtra(true)}>Mark another class</button>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className={`btn !min-h-[40px] ${compact ? '!px-3.5 text-sm' : ''} bg-emerald-400/15 text-emerald-600 border border-emerald-400/40`}
        onClick={() => { onMark(subject, 'present', todays.length > 0); setExtra(false) }}>Present</button>
      <button className={`btn !min-h-[40px] ${compact ? '!px-3.5 text-sm' : ''} bg-rose-400/15 text-rose-600 border border-rose-400/40`}
        onClick={() => { onMark(subject, 'absent', todays.length > 0); setExtra(false) }}>Absent</button>
      {extra && <button className="text-xs font-bold text-[#8A76AD] min-h-[36px]" onClick={() => setExtra(false)}>Cancel</button>}
    </div>
  )
}

function SubjectCard({ subject, stats, date, records, onMark, onEdit, onDelete, onCalc, index = 0 }) {
  const [armed, setArmed] = useState(false)
  return (
    <motion.div layout initial={{ opacity: 0, y: 26, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.25 } }}
      transition={{ delay: Math.min(index, 8) * 0.06, duration: 0.55, ease: EASE }}>
    <Tilt as="article" max={4} className="glass glass-hover rounded-3xl p-5 h-full">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold text-lg truncate">{subject.name}</h3>
          <p className="text-xs text-[#8A76AD] font-semibold">{subject.code || 'No code'} · {stats.attended}/{stats.total} attended · {stats.missed} missed</p>
        </div>
        <Ring percent={stats.percent} size={72} stroke={7} color={subjectColor(subject.color)} />
      </div>
      <div className="flex items-center gap-2 mt-2"><StatusPill status={stats.status} /></div>
      <p className="text-sm text-[#5C4A80] mt-2.5 min-h-[40px]">{verdict(stats)}</p>
      <div className="mt-3"><MarkControls subject={subject} date={date} records={records} onMark={onMark} compact /></div>
      <div className="flex gap-2 mt-4 pt-4 border-t border-[#6C3BCE]/15">
        <button className="btn btn-ghost !min-h-[40px] !px-3.5 text-sm" onClick={() => onEdit(subject)}><Pencil size={15} /> Edit</button>
        <button className="btn btn-ghost !min-h-[40px] !px-3.5 text-sm" onClick={() => onCalc(subject.id)}><Calculator size={15} /> Calculate</button>
        <button className={`btn !min-h-[40px] !px-3.5 text-sm ml-auto ${armed ? 'bg-rose-500 text-white' : 'btn-ghost text-rose-600'}`}
          onClick={() => (armed ? onDelete(subject) : setArmed(true))} onBlur={() => setArmed(false)}>
          <Trash2 size={15} /> {armed ? 'Tap again to delete' : 'Delete'}
        </button>
      </div>
    </Tilt>
    </motion.div>
  )
}

function Modal({ title, onClose, children }) {
  const reduce = useReducedMotion()
  useEffect(() => {
    const fn = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [onClose])
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center px-4 bg-[#130B24]/45 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <motion.div initial={{ opacity: 0, scale: reduce ? 1 : 0.92, y: reduce ? 0 : 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: reduce ? 1 : 0.95, y: reduce ? 0 : 18, transition: { duration: 0.22, ease: EASE } }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        className="glass rounded-3xl p-6 w-full max-w-md max-h-[92vh] overflow-y-auto" style={{ background: 'rgba(251,248,255,.95)' }}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-xl">{title}</h2>
          <button className="btn btn-ghost !min-h-[40px] !px-3" onClick={onClose} aria-label="Close"><X size={17} /></button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  )
}


function Sidebar({ view, setView, setDrawer, belowTarget, profile, user, onLogout }) {
  const uid = useId()
  const reduce = useReducedMotion()
  return (
    <div className="flex flex-col h-full">
      <Logo light onClick={() => { setView('dashboard'); setDrawer(false) }} />
      <nav className="mt-8 space-y-1.5" aria-label="Dashboard">
        {NAV.map(([key, label, Icon], i) => (
          <motion.button key={key} onClick={() => { setView(key); setDrawer(false) }}
            initial={{ opacity: 0, x: reduce ? 0 : -16 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 + i * 0.045, duration: 0.45, ease: EASE }}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            className={`relative w-full flex items-center gap-3 px-4 min-h-[46px] rounded-2xl font-semibold text-sm text-left transition-colors ${
              view === key ? 'text-white' : 'text-[#5C4A80] hover:bg-[#F1E8FF]/80 hover:text-[#6C3BCE]'}`}>
            {view === key && (
              <motion.span layoutId={`${uid}-nav-active`}
                className="grad-bg absolute inset-0 rounded-2xl shadow-lg shadow-[#9B5CFF]/30"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
            )}
            <span className="relative z-10 flex items-center gap-3">
              <Icon size={18} /> {label}
            </span>
            {key === 'subjects' && belowTarget.length > 0 && (
              <span className="relative z-10 ml-auto pill bg-rose-400/20 text-rose-700">{belowTarget.length}</span>
            )}
          </motion.button>
        ))}
      </nav>
      <div className="mt-auto pt-6">
        <div className="rounded-2xl p-4 bg-white/10 border border-white/15 backdrop-blur-md">
          <p className="font-bold truncate text-white">{profile?.name || 'Student'}</p>
          <p className="text-xs text-[#B8A9CC] truncate">{user.email}</p>
          <button className="btn w-full mt-3 !min-h-[42px] text-sm bg-white/10 text-white border border-white/20 hover:bg-white/20" onClick={onLogout}><LogOut size={16} /> Log out</button>
        </div>
      </div>
    </div>
  )
}

function Dashboard({ user, onLogout }) {
  const reduce = useReducedMotion()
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

  const sidebar = <Sidebar {...{ view, setView, setDrawer, belowTarget, profile, user, onLogout }} />

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <div className="orb w-[380px] h-[380px] bg-[#C8A8FF]/40 -top-32 left-1/4 fixed" aria-hidden />
      <aside className="hidden lg:block sticky top-0 h-screen p-5 border-r border-[#6C3BCE]/15 sidebar-deep">{sidebar}</aside>
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-40 bg-[#130B24]/45 lg:hidden" onClick={() => setDrawer(false)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <motion.div className="w-[280px] h-full p-5 sidebar-deep" onClick={(e) => e.stopPropagation()}
              initial={{ x: reduce ? 0 : -300 }} animate={{ x: 0 }} exit={{ x: reduce ? 0 : -300 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}>
              {sidebar}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 min-w-0">
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#FBF8FF]/80 border-b border-[#6C3BCE]/15 px-5 py-3.5 flex items-center gap-3">
          <button className="btn btn-ghost !px-3 lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu size={19} /></button>
          <div className="min-w-0">
            <p className="font-extrabold truncate">Welcome{profile?.name ? `, ${profile.name}` : ''}</p>
            <p className="text-xs text-[#8A76AD]">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative hidden sm:block w-52">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A76AD]" />
              <input className="!pl-9 !min-h-[42px]" placeholder="Search subjects" value={search}
                onChange={(e) => { setSearch(e.target.value); setView('subjects') }} aria-label="Search subjects" />
            </div>
            <button className="btn btn-ghost !px-3 relative" aria-label="Attendance alerts"
              onClick={() => showToast(belowTarget.length
                ? `Protect first: ${belowTarget.map((s) => `${s.name} needs ${statsById[s.id].mustAttend} in a row`).join('; ')}.`
                : 'All subjects are at or above target. Relax.')}>
              <Bell size={18} />
              <AnimatePresence>
                {belowTarget.length > 0 && (
                  <motion.span key={belowTarget.length} className="absolute -top-1 -right-1 w-5 h-5 grid place-items-center rounded-full bg-rose-500 text-[11px] font-bold"
                    initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={SPRING}>
                    {belowTarget.length}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </header>

        <main className="p-5 sm:p-7 max-w-6xl mx-auto">
          {error && <p role="alert" className="mb-5 text-sm text-rose-600 bg-rose-400/10 border border-rose-400/30 rounded-2xl px-4 py-3">{error}</p>}
          {loading ? (
            <div className="py-10" role="status" aria-label="Loading your dashboard">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">{[0,1,2,3,4].map((i) => <div key={i} className="skeleton h-28 rounded-3xl" />)}</div>
              <div className="skeleton h-64 rounded-3xl mt-5" />
              <p className="text-[#6B5B8C] text-center font-semibold mt-6">Loading your dashboard…</p>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
            <motion.div key={view}
              initial={{ opacity: 0, y: reduce ? 0 : 22, filter: reduce ? 'none' : 'blur(5px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: reduce ? 0 : -14, filter: reduce ? 'none' : 'blur(4px)', transition: { duration: 0.2, ease: EASE } }}
              transition={{ duration: 0.45, ease: EASE }}>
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
                        <AnimatePresence>
                        {filteredSubjects.map((s, i) => (
                          <SubjectCard key={s.id} index={i} subject={s} stats={statsById[s.id]} date={markDate} records={records}
                            onMark={mark} onEdit={setSubjectForm} onDelete={deleteSubject}
                            onCalc={(id) => { setCalcId(id); setView('calculator') }} />
                        ))}
                        </AnimatePresence>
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
                      {subjects.map((s, i) => (
                        <motion.div key={s.id} initial={{ opacity: 0, y: reduce ? 0 : 18 }} animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(i, 8) * 0.055, duration: 0.5, ease: EASE }}
                          className="glass glass-hover rounded-3xl p-5 flex flex-wrap items-center gap-4">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ background: subjectColor(s.color) }} />
                          <div className="min-w-[160px]">
                            <p className="font-bold">{s.name}</p>
                            <p className="text-xs text-[#8A76AD]">{fmtPct(statsById[s.id].percent)} · {statsById[s.id].attended}/{statsById[s.id].total}</p>
                          </div>
                          <div className="ml-auto"><MarkControls subject={s} date={markDate} records={records} onMark={mark} /></div>
                        </motion.div>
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
                      <motion.div key={day} initial={{ opacity: 0, y: reduce ? 0 : 22 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06, duration: 0.55, ease: EASE }}
                        className={`glass glass-hover rounded-3xl p-5 ${todayDow === i + 1 ? '!border-violet-400/60' : ''}`}>
                        <h2 className="font-bold flex items-center gap-2">{day}
                          {todayDow === i + 1 && <span className="pill grad-bg text-white">Today</span>}</h2>
                        <div className="space-y-2.5 mt-4">
                          {slots.filter((s) => s.day_of_week === i + 1).length === 0 && <p className="text-sm text-[#6B5B8C]">No classes.</p>}
                          {slots.filter((s) => s.day_of_week === i + 1).map((slot) => {
                            const subj = subjects.find((s) => s.id === slot.subject_id)
                            return (
                              <div key={slot.id} className="bg-[#F1E8FF]/80 border border-[#6C3BCE]/15 rounded-2xl px-3.5 py-3">
                                <p className="font-semibold text-sm">{subj?.name || 'Deleted subject'}</p>
                                <p className="text-xs text-[#8A76AD] flex items-center gap-1 mt-0.5">
                                  <Clock size={12} /> {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}{slot.room ? ` · ${slot.room}` : ''}
                                </p>
                                <div className="flex gap-3 mt-2">
                                  <button className="text-xs font-bold text-[#6C3BCE] min-h-[32px]" onClick={() => setSlotForm({ ...slot, start_time: slot.start_time.slice(0, 5), end_time: slot.end_time.slice(0, 5) })}>Edit</button>
                                  <button className="text-xs font-bold text-rose-600 min-h-[32px]" onClick={() => deleteSlot(slot)}>Delete</button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </motion.div>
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
                        <div className="bg-[#F1E8FF]/80 rounded-2xl p-4"><p className="text-2xl font-extrabold grad-text"><CountUp value={calcStats.percent} decimals={Number.isInteger(calcStats.percent) ? 0 : 1} suffix="%" duration={0.7} /></p><p className="text-xs text-[#8A76AD] font-semibold">Current attendance</p></div>
                        <div className="bg-[#F1E8FF]/80 rounded-2xl p-4"><p className="text-2xl font-extrabold text-emerald-600"><CountUp value={calcStats.safeBunks} duration={0.7} /></p><p className="text-xs text-[#8A76AD] font-semibold">Maximum safe bunks</p></div>
                        <div className="bg-[#F1E8FF]/80 rounded-2xl p-4"><p className="text-2xl font-extrabold text-amber-600"><CountUp value={calcStats.mustAttend} duration={0.7} /></p><p className="text-xs text-[#8A76AD] font-semibold">Classes needed for {target}%</p></div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-6 mt-7">
                        <div><label htmlFor="sim-miss">Simulate missing: {simMiss} classes</label>
                          <input id="sim-miss" type="range" min="0" max="30" value={simMiss} onChange={(e) => setSimMiss(+e.target.value)} /></div>
                        <div><label htmlFor="sim-att">Simulate attending: {simAttend} classes</label>
                          <input id="sim-att" type="range" min="0" max="30" value={simAttend} onChange={(e) => setSimAttend(+e.target.value)} /></div>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 mt-6 bg-[#F1E8FF]/80 border border-[#6C3BCE]/15 rounded-2xl p-5" aria-live="polite">
                        <Ring percent={simStats.percent} size={84} stroke={8} />
                        <div>
                          <StatusPill status={simStats.status} />
                          <p className="font-semibold mt-2">{verdict(simStats)}</p>
                          <p className="text-xs text-[#8A76AD] mt-1">Simulation only — your real data does not change.</p>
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
                  <p className="text-sm text-[#8A76AD] mt-3">
                    {historyRows.filter((r) => r.status === 'present').length} present · {historyRows.filter((r) => r.status === 'absent').length} absent · {historyRows.length} total marks
                  </p>
                  {historyRows.length === 0 ? <Empty text="No marks yet. Mark a class Present or Absent and it will appear here." /> : (
                    <>
                      <div className="space-y-2.5 mt-5">
                        <AnimatePresence initial={false}>
                        {(showAllHistory ? historyRows : historyRows.slice(0, 50)).map((r, i) => (
                          <motion.div key={r.id} layout initial={{ opacity: 0, y: reduce ? 0 : 14 }} animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: reduce ? 0 : 40, transition: { duration: 0.25 } }}
                            transition={{ delay: Math.min(i, 10) * 0.035, duration: 0.45, ease: EASE }}
                            className="glass rounded-2xl px-5 py-3.5 flex items-center gap-4">
                            <span className={`pill ${r.status === 'present' ? 'bg-emerald-400/15 text-emerald-600' : 'bg-rose-400/15 text-rose-600'}`}>{r.status}</span>
                            <div>
                              <p className="font-semibold text-sm">{subjects.find((s) => s.id === r.subject_id)?.name || 'Deleted subject'}</p>
                              <p className="text-xs text-[#8A76AD]">{r.date}</p>
                            </div>
                            <button className="btn btn-ghost !min-h-[40px] !px-3 ml-auto text-rose-600" aria-label="Delete this mark"
                              onClick={async () => {
                                const { error } = await supabase.from('attendance_records').delete().eq('id', r.id)
                                if (!error) { setRecords((rs) => rs.filter((x) => x.id !== r.id)); showToast('Mark deleted.') }
                              }}><Trash2 size={15} /></button>
                          </motion.div>
                        ))}
                        </AnimatePresence>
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
                      <p className="text-xs text-[#8A76AD] mt-1">Safe is at or above target. Warning is within 5 points below. Critical is under that.</p>
                    </div>
                    <p className="text-sm text-[#8A76AD]">Signed in as <b className="text-[#241044]">{user.email}</b></p>
                    <button className="btn btn-primary grad-bg w-full">Save settings</button>
                  </form>
                </section>
              )}
            </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      <AnimatePresence>
      {subjectForm && (
        <Modal key="subject-modal" title={subjectForm.id ? 'Edit subject' : 'Add subject'} onClose={() => setSubjectForm(null)}>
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
                    className={`w-10 h-10 rounded-full border-2 ${subjectForm.color === c ? 'border-[#241044] scale-110' : 'border-transparent'}`} style={{ background: c }} />
                ))}
              </div>
            </div>
            <button className="btn btn-primary grad-bg w-full">{subjectForm.id ? 'Save changes' : 'Add subject'}</button>
          </form>
        </Modal>
      )}
      </AnimatePresence>

      <AnimatePresence>
      {slotForm && (
        <Modal key="slot-modal" title={slotForm.id ? 'Edit timetable slot' : 'Add timetable slot'} onClose={() => setSlotForm(null)}>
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
      </AnimatePresence>

      <AnimatePresence>
      {toast && (
        <motion.div className="fixed bottom-5 left-1/2 z-[60] glass rounded-full pl-5 pr-2 py-2 flex items-center gap-3 max-w-[92vw]"
          style={{ background: '#241044', color: '#fff', x: '-50%' }} role="status"
          initial={{ opacity: 0, y: reduce ? 0 : 46, scale: reduce ? 1 : 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: reduce ? 0 : 30, scale: reduce ? 1 : 0.95, transition: { duration: 0.24, ease: EASE } }}
          transition={{ type: 'spring', stiffness: 380, damping: 27 }}>
          <span className="text-sm font-semibold truncate">{toast.msg}</span>
          {toast.undo && <button className="btn grad-bg text-white !min-h-[38px] !px-4 text-sm shrink-0" onClick={toast.undo}><Undo2 size={15} /> Undo</button>}
          <button className="btn btn-ghost !min-h-[38px] !px-3 shrink-0" onClick={() => setToast(null)} aria-label="Dismiss"><X size={15} /></button>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  )
}

function Empty({ text }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}
      className="glass rounded-3xl p-10 text-center text-[#5C4A80] mt-6">
      <span className="mx-auto mb-4 grid place-items-center w-12 h-12 rounded-2xl bg-[#EDE3FF] text-[#6C3BCE]"><BookOpen size={22} /></span>
      {text}
    </motion.div>
  )
}

function DashboardHome({ overall, subjects, statsById, safePool, target, todaySlots, todayDow, records, markDate, mark, setView, setSubjectForm, setCalcId }) {
  const reduce = useReducedMotion()
  const cards = [
    ['Overall attendance', overall.percent, Number.isInteger(overall.percent) ? 0 : 1, '%', `${overall.attended}/${overall.total} classes`],
    ['Classes conducted', overall.total, 0, '', 'across all subjects'],
    ['Attended', overall.attended, 0, '', 'keep it going'],
    ['Missed', overall.missed, 0, '', 'every one counted'],
    ['Bunks in safe subjects', safePool, 0, '', `only in subjects above ${target}%`],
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
  const trendPath = points ? `M ${points.split(' ').join(' L ')}` : ''

  return (
    <section>
      <h1 className="text-3xl font-extrabold">Dashboard</h1>
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-4 mt-6">
        {cards.map(([label, value, decimals, suffix, sub], i) => (
          <motion.div key={label} variants={fadeUp} initial="hidden" animate="show" custom={i}>
            <Tilt max={5} className="glass glass-hover rounded-3xl p-5 h-full">
              <p className="text-xs font-bold text-[#8A76AD]">{label}</p>
              <p className="text-3xl font-extrabold mt-1.5 grad-text">
                <CountUp value={value} decimals={decimals} suffix={suffix} duration={1.15} />
              </p>
              <p className="text-xs text-[#8A76AD] mt-1">{sub}</p>
            </Tilt>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2.5 mt-6">
        <Magnetic><button className="btn btn-primary grad-bg" onClick={() => setView('attendance')}><Check size={16} /> Mark Attendance</button></Magnetic>
        <button className="btn btn-ghost" onClick={() => setSubjectForm({ name: '', code: '', color: COLORS[subjects.length % COLORS.length], initial_attended: 0, initial_total: 0 })}><Plus size={16} /> Add Subject</button>
        <button className="btn btn-ghost" onClick={() => setView('calculator')}><Calculator size={16} /> Calculate Bunks</button>
        <button className="btn btn-ghost" onClick={() => setView('timetable')}><CalendarDays size={16} /> View Timetable</button>
      </div>

      <div className="grid lg:grid-cols-2 gap-5 mt-6">
        <motion.div initial={{ opacity: 0, y: reduce ? 0 : 26 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.6, ease: EASE }} className="glass rounded-3xl p-6">
          <h2 className="font-bold text-lg">Today's classes</h2>
          {todayDow > 6
            ? <p className="text-[#8A76AD] text-sm mt-3">Sunday — no classes. Rest well.</p>
            : todaySlots.length === 0
              ? <p className="text-[#8A76AD] text-sm mt-3">No timetable slots for today. Add them in Timetable and marking gets even faster.</p>
              : <div className="space-y-3 mt-4">
                  {todaySlots.map((slot) => {
                    const subj = subjects.find((s) => s.id === slot.subject_id)
                    if (!subj) return null
                    return (
                      <div key={slot.id} className="bg-[#F1E8FF]/80 border border-[#6C3BCE]/15 rounded-2xl p-4">
                        <p className="font-semibold">{subj.name}</p>
                        <p className="text-xs text-[#8A76AD] mb-3">{slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}{slot.room ? ` · ${slot.room}` : ''}</p>
                        <MarkControls subject={subj} date={markDate} records={records} onMark={mark} compact />
                      </div>
                    )
                  })}
                </div>}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: reduce ? 0 : 26 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.6, ease: EASE }} className="glass rounded-3xl p-6">
          <h2 className="font-bold text-lg">Subject-wise attendance</h2>
          {subjects.length === 0
            ? <p className="text-[#8A76AD] text-sm mt-3">Add subjects to see analytics here.</p>
            : <div className="space-y-3.5 mt-4">
                {[...subjects].sort((a, b) => statsById[b.id].percent - statsById[a.id].percent).map((s, i) => (
                  <button key={s.id} className="w-full text-left group" onClick={() => { setCalcId(s.id); setView('calculator') }}>
                    <span className="flex justify-between text-sm font-semibold"><span className="group-hover:text-[#6C3BCE] transition-colors">{s.name}</span><span>{fmtPct(statsById[s.id].percent)}</span></span>
                    <span className="relative block h-2.5 rounded-full bg-[#E4D8F7]/80 mt-1.5 overflow-hidden">
                      <motion.span className="absolute inset-y-0 left-0 rounded-full"
                        style={{ background: subjectColor(s.color) }}
                        initial={{ width: reduce ? `${statsById[s.id].percent}%` : 0 }}
                        animate={{ width: `${statsById[s.id].percent}%` }}
                        transition={{ duration: 1, delay: 0.35 + i * 0.09, ease: EASE }} />
                      <span className="absolute inset-y-0 w-0.5 bg-[#241044]/50" style={{ left: `${target}%` }} aria-hidden />
                    </span>
                  </button>
                ))}
                <p className="text-xs text-[#6B5B8C]">Dark line marks your {target}% target. Tap a subject to open its calculator.</p>
              </div>}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: reduce ? 0 : 26 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38, duration: 0.6, ease: EASE }} className="glass rounded-3xl p-6 lg:col-span-2">
          <h2 className="font-bold text-lg">Weekly trend <span className="text-[#8A76AD] text-sm font-semibold">(last 8 weeks, dated marks only)</span></h2>
          {points
            ? <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-36 mt-4" role="img" aria-label="Weekly attendance trend chart">
                <line x1="0" x2="100" y1={100 - target} y2={100 - target} stroke="rgba(108,59,206,.4)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                <motion.path d={trendPath} fill="none" stroke="#6C3BCE" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"
                  initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: reduce ? 0 : 1.5, delay: 0.45, ease: EASE }} />
              </svg>
            : <p className="text-[#8A76AD] text-sm mt-3">Mark classes on real dates and your trend line will grow here. Portal starting counts have no dates, so they are not plotted.</p>}
          <div className="flex justify-between text-[11px] text-[#6B5B8C] mt-1">
            <span>{weekly[0].label}</span><span>{weekly[7].label}</span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ---------------- App shell ---------------- */

export default function App() {
  const reduce = useReducedMotion()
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
    return (
      <div className="min-h-screen grid place-items-center">
        <p className={`font-extrabold grad-text text-2xl tracking-tight ${reduce ? '' : 'logo-pulse'}`}>BUNKCLASS</p>
      </div>
    )
  }
  const screen = recovery && user ? 'recovery' : user ? 'dashboard' : authMode ? 'auth' : 'landing'
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={screen}
        initial={{ opacity: 0, scale: reduce ? 1 : 0.992, filter: reduce ? 'none' : 'blur(6px)' }}
        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, scale: reduce ? 1 : 0.992, filter: reduce ? 'none' : 'blur(6px)', transition: { duration: 0.22, ease: EASE } }}
        transition={{ duration: 0.45, ease: EASE }}>
        {screen === 'recovery' && <Auth mode="login" setMode={setAuthMode} recovery onBack={() => setRecovery(false)} />}
        {screen === 'dashboard' && (
          <Dashboard user={user} onLogout={async () => { await supabase.auth.signOut(); setUser(null); setAuthMode(null) }} />
        )}
        {screen === 'auth' && <Auth mode={authMode} setMode={setAuthMode} onBack={() => setAuthMode(null)} />}
        {screen === 'landing' && <Landing onAuth={setAuthMode} />}
      </motion.div>
    </AnimatePresence>
  )
}
