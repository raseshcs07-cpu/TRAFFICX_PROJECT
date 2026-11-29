import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, Ambulance, ArrowRight, ArrowUpRight, Bell, CarFront, Check,
  CheckCheck, ChevronDown, ChevronRight, CircleAlert, Clock3, Crosshair, Eye,
  FileClock, Filter, Gauge, HeartPulse, Hospital, KeyRound, LayoutDashboard, LockKeyhole,
  LogOut, MapPin, Menu, MessageSquareText, Plus, Radio,
  RefreshCw, Search, Shield, ShieldAlert, Signal, SlidersHorizontal,
  TrafficCone, TrafficCone as Traffic, TriangleAlert, Users, Wifi, X, Zap,
} from 'lucide-react'
import CityMap from './CityMap'
import TrafficXChat from './TrafficXChat'

type Role = 'System Administrator' | 'Traffic Control Operator' | 'Traffic Police' | 'Hospital' | 'Emergency Dispatch' | 'Technical & Cybersecurity' | 'Management'
type Page = 'overview' | 'incidents' | 'map' | 'signals' | 'emergency' | 'coordination' | 'security'
type IncidentStatus = 'Needs verification' | 'Verified' | 'Responding' | 'Resolved'
type Severity = 'Critical' | 'High' | 'Medium' | 'Low'
type Incident = {
  id: string; category: string; title: string; severity: Severity; location: string; source: string
  confidence: number; time: string; status: IncidentStatus; agencies: string[]; description: string
  x: number; y: number; verifiedBy?: string
}
type SignalState = { id: string; name: string; area: string; state: 'GREEN' | 'AMBER' | 'RED'; flow: number; cycle: string }
type Message = { id: string; incidentId: string; incidentTitle: string; location: string; agency: string; time: string; status: 'Awaiting acknowledgement' | 'Acknowledged'; priority: Severity; note: string }
type Audit = { id: string; action: string; detail: string; user: string; time: string; kind: 'info' | 'warn' | 'success' }
type MapPoint = { x: number; y: number }
type Corridor = { incidentId: string; from: string; to: string; eta: number; state: 'En route' | 'Cancelled'; route?: MapPoint[]; prioritySignalIds?: string[]; previousSignals?: Array<{ id: string; state: SignalState['state']; cycle: string }> }
type DemoUser = { username: string; displayName: string; role: Role; salt: string; passwordHash: string; active: boolean }

const ROLES: Role[] = ['System Administrator', 'Traffic Control Operator', 'Traffic Police', 'Hospital', 'Emergency Dispatch', 'Technical & Cybersecurity', 'Management']
const defaultUsers: DemoUser[] = [
  { username: 'admin', displayName: 'System Administrator', role: 'System Administrator', salt: 'trafficx-demo-admin', passwordHash: 'b57c0b9fec0a66285fefd9c36b7251cb2bfd8e5d870838ece99cec507eb39329', active: true },
  { username: 'operator', displayName: 'A. Mehta', role: 'Traffic Control Operator', salt: 'trafficx-demo-operator', passwordHash: 'b78b700fb0435dc3db1ea32679da03d904fb31d2af5d2f2e7d36393a5305779a', active: true },
  { username: 'police', displayName: 'Traffic Police', role: 'Traffic Police', salt: 'trafficx-demo-police', passwordHash: '1b9b8336351a2035f1a3818dd11997ffec94550153b1a60ff7590d8f76ab718d', active: true },
  { username: 'hospital', displayName: 'Hospital Desk', role: 'Hospital', salt: 'trafficx-demo-hospital', passwordHash: 'fa6e4fecf25501e2fc2781403adfa743cbd7b3b071720f270c345a934b6c3d70', active: true },
  { username: 'dispatch', displayName: 'Emergency Dispatch', role: 'Emergency Dispatch', salt: 'trafficx-demo-dispatch', passwordHash: '9e75cf79cc2557001deaae92b91d18bd44382d82d7c2c254d62f4a61df51379f', active: true },
  { username: 'security', displayName: 'Cybersecurity', role: 'Technical & Cybersecurity', salt: 'trafficx-demo-security', passwordHash: 'dada1e6c4a628aabb0a32bccfb1eb4d6dd24e91ec386e83984cc9719b1ed773b', active: true },
  { username: 'manager', displayName: 'City Manager', role: 'Management', salt: 'trafficx-demo-manager', passwordHash: '14d29819146953b498445da566f8ade01efc029e0ff0eda31b73f562436246de', active: true },
]
const initialIncidents: Incident[] = [
  { id: 'TX-2048', category: 'Road accident', title: 'Possible collision detected', severity: 'Critical', location: 'MG Road · Junction 04', source: 'CAM-04 · AI assist', confidence: 94, time: '2 min ago', status: 'Needs verification', agencies: ['Traffic Control', 'Traffic Police', 'City Hospital'], description: 'Stationary vehicles and a sudden speed reduction were detected near the eastbound crossing. Operator review is required.', x: 32, y: 40 },
  { id: 'TX-2047', category: 'Unsafe driving', title: 'Possible unsafe driving pattern', severity: 'High', location: 'Airport Link · Sector 2', source: 'CAM-12 · AI assist', confidence: 87, time: '6 min ago', status: 'Verified', agencies: ['Traffic Control', 'Traffic Police'], description: 'Repeated lane changes were flagged by the camera model. This is an unverified behavioral alert, not an identification or accusation.', x: 68, y: 18, verifiedBy: 'A. Mehta' },
  { id: 'TX-2046', category: 'Road congestion', title: 'Traffic speed below threshold', severity: 'Medium', location: 'Ring Road · Northbound', source: 'SENSOR-08 · Flow', confidence: 91, time: '11 min ago', status: 'Responding', agencies: ['Traffic Control'], description: 'Average speed fell below the configured threshold for this segment. Signal timing review is recommended.', x: 50, y: 40 },
  { id: 'TX-2045', category: 'Possible altercation', title: 'Possible street disturbance', severity: 'High', location: 'Central Market · Gate B', source: 'CAM-19 · AI assist', confidence: 78, time: '14 min ago', status: 'Needs verification', agencies: ['Traffic Control', 'Traffic Police'], description: 'Motion analysis flagged a possible disturbance. Video must be checked by an authorized operator before response.', x: 68, y: 62 },
  { id: 'TX-2044', category: 'Citizen report', title: 'Road obstruction reported', severity: 'Low', location: 'Lake View · Block C', source: 'Public report · 311', confidence: 100, time: '23 min ago', status: 'Verified', agencies: ['Traffic Control'], description: 'A citizen report describes an object partially blocking the curb lane. Details are awaiting field confirmation.', x: 14, y: 84 },
  { id: 'TX-DEMO-1', category: 'Road accident', title: 'Verified collision · corridor demo', severity: 'Critical', location: 'Central Ave & Market Street', source: 'Demo scenario · CAM-04', confidence: 100, time: 'Demo', status: 'Verified', agencies: ['Traffic Control', 'Traffic Police', 'City Hospital'], description: 'Pre-verified sample incident for demonstrating an ambulance route, signal priority, agency notifications and cancellation. No real response is requested.', x: 32, y: 40, verifiedBy: 'Demo operator' },
]
const initialSignals: SignalState[] = [
  { id: 'J-04', name: 'MG Road & 5th Ave', area: 'Central District', state: 'GREEN', flow: 82, cycle: '42s' },
  { id: 'J-08', name: 'Ring Road North', area: 'North District', state: 'AMBER', flow: 68, cycle: '18s' },
  { id: 'J-12', name: 'Airport Link & Terminal', area: 'Airport District', state: 'GREEN', flow: 91, cycle: '36s' },
  { id: 'J-19', name: 'Central Market Gate', area: 'Market District', state: 'RED', flow: 34, cycle: '28s' },
  { id: 'J-23', name: 'Lake View Blvd', area: 'West District', state: 'GREEN', flow: 76, cycle: '31s' },
]
const signalMapPoints: Record<string, MapPoint> = {
  'J-04': { x: 32, y: 40 }, 'J-08': { x: 50, y: 40 }, 'J-12': { x: 68, y: 18 },
  'J-19': { x: 68, y: 62 }, 'J-23': { x: 32, y: 84 },
}
const cityGridX = [14, 32, 50, 68, 86]
const cityGridY = [18, 40, 62, 84]
function cityRouteTo(point: MapPoint): MapPoint[] {
  const x = cityGridX.reduce((closest, value) => Math.abs(value - point.x) < Math.abs(closest - point.x) ? value : closest, cityGridX[0])
  const y = cityGridY.reduce((closest, value) => Math.abs(value - point.y) < Math.abs(closest - point.y) ? value : closest, cityGridY[0])
  const route = [{ x: 50, y: 84 }, { x, y: 84 }, { x, y }]
  return route.filter((item, index) => index === 0 || item.x !== route[index - 1].x || item.y !== route[index - 1].y)
}
function routeIncludesPoint(route: MapPoint[], point: MapPoint) {
  return route.some((start, index) => {
    const end = route[index + 1]
    if (!end) return point.x === start.x && point.y === start.y
    if (start.x === end.x) return point.x === start.x && point.y >= Math.min(start.y, end.y) && point.y <= Math.max(start.y, end.y)
    if (start.y === end.y) return point.y === start.y && point.x >= Math.min(start.x, end.x) && point.x <= Math.max(start.x, end.x)
    return false
  })
}
const initialMessages: Message[] = [
  { id: 'MSG-81', incidentId: 'TX-2047', incidentTitle: 'Possible unsafe driving pattern', location: 'Airport Link · Sector 2', agency: 'Traffic Police', time: '6 min ago', status: 'Awaiting acknowledgement', priority: 'High', note: 'Please review the flagged camera clip and advise whether field follow-up is appropriate.' },
  { id: 'MSG-79', incidentId: 'TX-2046', incidentTitle: 'Traffic speed below threshold', location: 'Ring Road · Northbound', agency: 'Traffic Control', time: '11 min ago', status: 'Acknowledged', priority: 'Medium', note: 'Flow alert acknowledged. Monitor the next signal cycle.' },
]
const initialAudit: Audit[] = [
  { id: 'AU-901', action: 'Incident detected', detail: 'TX-2048 · possible collision · CAM-04', user: 'AI assist · pending human review', time: '2 min ago', kind: 'warn' },
  { id: 'AU-900', action: 'Alert acknowledged', detail: 'TX-2047 assigned to Traffic Police', user: 'A. Mehta · Traffic Control', time: '6 min ago', kind: 'success' },
  { id: 'AU-899', action: 'Signal timing reviewed', detail: 'J-08 · Ring Road North', user: 'R. Kumar · Operator', time: '9 min ago', kind: 'info' },
]

const pageInfo: Record<Page, { label: string; icon: typeof LayoutDashboard; description: string }> = {
  overview: { label: 'Overview', icon: LayoutDashboard, description: 'City operations at a glance' },
  incidents: { label: 'Incident monitor', icon: ShieldAlert, description: 'Review AI assisted alerts and reports' },
  map: { label: 'Live map', icon: MapPin, description: 'Intersections, incidents and response routes' },
  signals: { label: 'Signal control', icon: Signal, description: 'Intersection status and operator controls' },
  emergency: { label: 'Emergency response', icon: Ambulance, description: 'Dispatch simulation and green corridors' },
  coordination: { label: 'Agency coordination', icon: MessageSquareText, description: 'In-app alerts and acknowledgements' },
  security: { label: 'Security & audit', icon: LockKeyhole, description: 'Access, event history and system health' },
}

const navByRole: Record<Role, Page[]> = {
  'System Administrator': ['overview', 'incidents', 'map', 'signals', 'emergency', 'coordination', 'security'],
  'Traffic Control Operator': ['overview', 'incidents', 'map', 'signals', 'emergency', 'coordination'],
  'Traffic Police': ['overview', 'incidents', 'map', 'emergency', 'coordination'],
  Hospital: ['overview', 'incidents', 'map', 'emergency', 'coordination'],
  'Emergency Dispatch': ['overview', 'incidents', 'map', 'emergency', 'coordination'],
  'Technical & Cybersecurity': ['overview', 'map', 'security'],
  Management: ['overview', 'incidents', 'map', 'coordination', 'security'],
}
const can = (role: Role, action: 'review' | 'dispatch' | 'signals' | 'send' | 'audit' | 'create' | 'acknowledge') => ({
  review: ['System Administrator', 'Traffic Control Operator', 'Traffic Police'].includes(role),
  dispatch: ['System Administrator', 'Traffic Control Operator', 'Emergency Dispatch'].includes(role),
  signals: ['System Administrator', 'Traffic Control Operator'].includes(role),
  send: ['System Administrator', 'Traffic Control Operator', 'Emergency Dispatch'].includes(role),
  audit: ['System Administrator', 'Technical & Cybersecurity'].includes(role),
  create: ['System Administrator', 'Traffic Control Operator', 'Traffic Police', 'Emergency Dispatch'].includes(role),
  acknowledge: ['System Administrator', 'Traffic Control Operator', 'Traffic Police', 'Hospital', 'Emergency Dispatch'].includes(role),
})[action]

const cx = (...items: Array<string | false | undefined>) => items.filter(Boolean).join(' ')
const readStore = <T,>(key: string, fallback: T): T => {
  try { const value = localStorage.getItem(`trafficx:${key}`); return value ? JSON.parse(value) as T : fallback } catch { return fallback }
}
function loadIncidents() {
  const stored = readStore<Incident[]>('incidents', initialIncidents)
  const refreshed = stored.map((item) => {
    const seed = initialIncidents.find((entry) => entry.id === item.id)
    return seed ? { ...item, x: seed.x, y: seed.y } : item
  })
  return [...refreshed, ...initialIncidents.filter((seed) => !refreshed.some((item) => item.id === seed.id))]
}
const fmtTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
async function hashDemoPassword(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const digest = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 120_000 }, key, 256)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
function randomHex(length = 16) {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export default function App() {
  const [role, setRole] = useState<Role>(() => readStore('role', 'Traffic Control Operator'))
  const [isAuthenticated, setIsAuthenticated] = useState(() => readStore('authenticated', false))
  const [currentUser, setCurrentUser] = useState(() => readStore('currentUser', ''))
  const [users, setUsers] = useState<DemoUser[]>(() => readStore('users', defaultUsers))
  const [page, setPage] = useState<Page>('overview')
  const [incidents, setIncidents] = useState<Incident[]>(loadIncidents)
  const [signals, setSignals] = useState<SignalState[]>(() => readStore('signals', initialSignals))
  const [messages, setMessages] = useState<Message[]>(() => readStore('messages', initialMessages))
  const [audit, setAudit] = useState<Audit[]>(() => readStore('audit', initialAudit))
  const [corridors, setCorridors] = useState<Corridor[]>(() => readStore('corridors', []))
  const [selectedId, setSelectedId] = useState('TX-2048')
  const [filter, setFilter] = useState('All alerts')
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState<'dispatch' | 'override' | 'report' | 'review' | 'resolve' | null>(null)
  const [modalIncident, setModalIncident] = useState('TX-2048')
  const [toast, setToast] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [reportTitle, setReportTitle] = useState('')
  const [reportLocation, setReportLocation] = useState('')
  const [reportCategory, setReportCategory] = useState('Citizen report')
  const [now, setNow] = useState(() => new Date())

  useEffect(() => { localStorage.setItem('trafficx:role', JSON.stringify(role)) }, [role])
  useEffect(() => { localStorage.setItem('trafficx:authenticated', JSON.stringify(isAuthenticated)) }, [isAuthenticated])
  useEffect(() => { localStorage.setItem('trafficx:currentUser', JSON.stringify(currentUser)) }, [currentUser])
  useEffect(() => { localStorage.setItem('trafficx:users', JSON.stringify(users)) }, [users])
  useEffect(() => { localStorage.setItem('trafficx:incidents', JSON.stringify(incidents)) }, [incidents])
  useEffect(() => { localStorage.setItem('trafficx:signals', JSON.stringify(signals)) }, [signals])
  useEffect(() => { localStorage.setItem('trafficx:messages', JSON.stringify(messages)) }, [messages])
  useEffect(() => { localStorage.setItem('trafficx:audit', JSON.stringify(audit)) }, [audit])
  useEffect(() => { localStorage.setItem('trafficx:corridors', JSON.stringify(corridors)) }, [corridors])
  useEffect(() => { if (!toast) return; const timeout = window.setTimeout(() => setToast(''), 3200); return () => window.clearTimeout(timeout) }, [toast])
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 30_000); return () => window.clearInterval(timer) }, [])

  const scopedIncidents = useMemo(() => {
    if (role === 'Hospital') return incidents.filter((item) => item.agencies.includes('City Hospital'))
    if (role === 'Traffic Police') return incidents.filter((item) => item.agencies.includes('Traffic Police'))
    return incidents
  }, [incidents, role])
  const scopedMessages = useMemo(() => {
    if (role === 'Hospital') return messages.filter((item) => item.agency === 'City Hospital')
    if (role === 'Traffic Police') return messages.filter((item) => item.agency === 'Traffic Police')
    return messages
  }, [messages, role])
  const scopedCorridors = role === 'Hospital' || role === 'Traffic Police'
    ? corridors.filter((item) => scopedIncidents.some((incident) => incident.id === item.incidentId))
    : corridors
  const active = scopedIncidents.find((item) => item.id === selectedId) ?? scopedIncidents[0] ?? incidents[0]
  const pendingCount = scopedIncidents.filter((item) => item.status === 'Needs verification').length
  const unreadCount = scopedMessages.filter((item) => item.status === 'Awaiting acknowledgement').length
  const activeCorridors = scopedCorridors.filter((item) => item.state === 'En route')
  const dispatchAvailable = can(role, 'dispatch') && activeCorridors.length === 0
  const navItems = navByRole[role]
  const filteredIncidents = useMemo(() => scopedIncidents.filter((item) => {
    const matchesFilter = filter === 'All alerts' || item.status === filter
    const matchesQuery = `${item.id} ${item.title} ${item.category} ${item.location}`.toLowerCase().includes(query.toLowerCase())
    return matchesFilter && matchesQuery
  }), [scopedIncidents, filter, query])

  function log(action: string, detail: string, kind: Audit['kind'] = 'info') {
    setAudit((items) => [{ id: `AU-${Date.now()}`, action, detail, user: role, time: fmtTime(), kind }, ...items])
  }
  function notify(text: string) { setToast(text) }
  function selectPage(next: Page) { setPage(next); setMobileNav(false) }
  function verifyIncident(id: string) {
    const incident = incidents.find((item) => item.id === id)
    if (!incident || !can(role, 'review')) return
    setIncidents((items) => items.map((item) => item.id === id ? { ...item, status: 'Verified', verifiedBy: role === 'Traffic Control Operator' ? 'A. Mehta' : role } : item))
    log('Human review completed', `${id} · marked verified by ${role}`, 'success')
    notify(`${id} marked as verified. Choose an agency to notify.`)
    setModal(null)
  }
  function sendToAgencies(incident: Incident) {
    if (!can(role, 'send') || incident.status === 'Needs verification') return
    const fresh = incident.agencies.map((agency, idx) => ({
      id: `MSG-${Date.now()}-${idx}`, incidentId: incident.id, incidentTitle: incident.title, location: incident.location,
      agency, time: 'just now', status: 'Awaiting acknowledgement' as const, priority: incident.severity,
      note: `Review requested for ${incident.id}. Confirm receipt and record next steps in the in-app workflow.`,
    }))
    setMessages((items) => [...fresh, ...items])
    log('Agency alert sent', `${incident.id} · ${incident.agencies.join(', ')}`, 'warn')
    notify(`Simulated alerts sent to ${incident.agencies.length} agencies.`)
    setPage('coordination')
  }
  function acknowledgeMessage(id: string) {
    if (!can(role, 'acknowledge')) return
    const item = messages.find((message) => message.id === id)
    if (!item) return
    setMessages((items) => items.map((message) => message.id === id ? { ...message, status: 'Acknowledged' } : message))
    log('Agency acknowledgement', `${item.agency} acknowledged ${item.incidentId}`, 'success')
    notify(`${item.agency} acknowledgement recorded.`)
  }
  function startDispatch(incident: Incident) {
    if (!can(role, 'dispatch') || incident.status !== 'Verified') return
    if (corridors.some((item) => item.state === 'En route')) {
      notify('A demo corridor is already active. Cancel it before starting another route.')
      setModal(null)
      return
    }
    const route = cityRouteTo(incident)
    const prioritySignalIds = Object.entries(signalMapPoints)
      .filter(([, point]) => routeIncludesPoint(route, point))
      .map(([id]) => id)
    const previousSignals = signals.map(({ id, state, cycle }) => ({ id, state, cycle }))
    const alreadyNotified = new Set(messages.filter((message) => message.incidentId === incident.id).map((message) => message.agency))
    const dispatchMessages = incident.agencies.filter((agency) => !alreadyNotified.has(agency)).map((agency, index) => ({
      id: `MSG-${Date.now()}-${index}`, incidentId: incident.id, incidentTitle: incident.title, location: incident.location,
      agency, time: 'just now', status: 'Awaiting acknowledgement' as const, priority: incident.severity,
      note: `Simulated ambulance corridor started for ${incident.id}. Acknowledge receipt and coordinate the assigned response in this workspace.`,
    }))
    if (dispatchMessages.length) setMessages((items) => [...dispatchMessages, ...items])
    setIncidents((items) => items.map((item) => item.id === incident.id ? { ...item, status: 'Responding' } : item))
    setCorridors((items) => [{ incidentId: incident.id, from: 'Central Dispatch', to: incident.location, eta: 4, state: 'En route', route, prioritySignalIds, previousSignals }, ...items.filter((item) => item.incidentId !== incident.id)])
    setSignals((items) => items.map((item) => prioritySignalIds.includes(item.id) ? { ...item, state: 'GREEN', cycle: 'Priority' } : item))
    log('Ambulance corridor simulated', `${incident.id} · ${route.length - 1} road segments · ${prioritySignalIds.join(', ') || 'no configured signals'} prioritized · ${dispatchMessages.length} agency alerts queued`, 'warn')
    notify(`Demo ambulance dispatched. Route active; ${dispatchMessages.length} agency alert${dispatchMessages.length === 1 ? '' : 's'} queued.`)
    setModal(null)
    setPage('emergency')
  }
  function cancelCorridor(incidentId: string) {
    const corridor = corridors.find((item) => item.incidentId === incidentId && item.state === 'En route')
    const anotherRouteActive = corridors.some((item) => item.incidentId !== incidentId && item.state === 'En route')
    setCorridors((items) => items.map((item) => item.incidentId === incidentId ? { ...item, state: 'Cancelled' } : item))
    setIncidents((items) => items.map((item) => item.id === incidentId && item.status === 'Responding' ? { ...item, status: 'Verified' } : item))
    if (corridor?.previousSignals && !anotherRouteActive) {
      setSignals((items) => items.map((signal) => {
        const previous = corridor.previousSignals?.find((item) => item.id === signal.id)
        return previous && corridor?.prioritySignalIds?.includes(signal.id) ? { ...signal, state: previous.state, cycle: previous.cycle } : signal
      }))
    }
    log('Corridor cancelled', `${incidentId} · simulated route ended`, 'info')
    notify('Simulated corridor cancelled. Signal states are operator controlled.')
  }
  function resolveIncident(id: string) {
    const activeCorridor = corridors.find((item) => item.incidentId === id && item.state === 'En route')
    if (activeCorridor) cancelCorridor(id)
    setIncidents((items) => items.map((item) => item.id === id ? { ...item, status: 'Resolved' } : item))
    log('Incident resolved', `${id} · closure recorded by ${role}`, 'success')
    notify(`${id} marked resolved in the demo record.`)
    setModal(null)
  }
  function overrideSignal(signal: SignalState) {
    if (!can(role, 'signals')) return
    const next = signal.state === 'GREEN' ? 'AMBER' : signal.state === 'AMBER' ? 'RED' : 'GREEN'
    setSignals((items) => items.map((item) => item.id === signal.id ? { ...item, state: next, cycle: 'Manual' } : item))
    log('Manual signal override preview', `${signal.id} · ${signal.state} → ${next}`, 'warn')
    notify(`${signal.id} changed to ${next} in simulation.`)
    setModal(null)
  }
  function createReport() {
    if (!can(role, 'create') || !reportTitle.trim() || !reportLocation.trim()) return
    const id = `TX-${2050 + incidents.length}`
    const reportRoute = cityRouteTo({ x: 41, y: 53 })
    const incident: Incident = { id, category: reportCategory, title: reportTitle.trim(), severity: reportCategory === 'Road accident' ? 'High' : 'Medium', location: reportLocation.trim(), source: 'Operator report', confidence: 100, time: 'just now', status: 'Needs verification', agencies: reportCategory === 'Road accident' ? ['Traffic Control', 'Traffic Police', 'City Hospital'] : ['Traffic Control', 'Traffic Police'], description: 'Manually entered report. Validate the details and appropriate response before dispatch.', ...reportRoute[reportRoute.length - 1] }
    setIncidents((items) => [incident, ...items]); setSelectedId(id); setReportTitle(''); setReportLocation(''); setModal(null)
    log('Incident report created', `${id} · ${incident.title}`, 'info')
    notify(`${id} added to the human review queue.`)
  }
  async function rotateUserPassword(username: string) {
    const account = users.find((user) => user.username === username)
    if (!account || !['System Administrator', 'Management'].includes(role)) return
    const temporaryPassword = `TX-${randomHex(5)}!`
    const salt = randomHex(16)
    const passwordHash = await hashDemoPassword(temporaryPassword, salt)
    setUsers((items) => items.map((user) => user.username === username ? { ...user, salt, passwordHash } : user))
    log('Demo password reset', `Temporary password issued for ${username}`, 'warn')
    notify(`${username} temporary password: ${temporaryPassword}`)
  }
  function toggleUserAccount(username: string) {
    if (!['System Administrator', 'Management'].includes(role) || username === currentUser) return
    const account = users.find((user) => user.username === username)
    if (!account) return
    setUsers((items) => items.map((user) => user.username === username ? { ...user, active: !user.active } : user))
    log(account.active ? 'Demo account disabled' : 'Demo account enabled', username, account.active ? 'warn' : 'success')
    notify(`${username} demo account ${account.active ? 'disabled' : 'enabled'}.`)
  }
  function signIn(account: DemoUser) {
    setRole(account.role)
    setCurrentUser(account.username)
    setIsAuthenticated(true)
    setPage('overview')
  }
  function signOut() {
    setIsAuthenticated(false)
    setCurrentUser('')
    setPage('overview')
  }

  const currentTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const currentDate = now.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'
  const roleSubtitle: Record<Role, string> = {
    'System Administrator': 'Full system oversight', 'Traffic Control Operator': 'City traffic operations', 'Traffic Police': 'Field response workspace',
    Hospital: 'Emergency intake coordination', 'Emergency Dispatch': 'Dispatch coordination desk', 'Technical & Cybersecurity': 'Platform health & security', Management: 'City performance overview',
  }

  if (!isAuthenticated) return <><LoginPage users={users} onLogin={signIn}/><TrafficXChat/></>

  return (
    <>
    <div className="app-shell">
      <aside className={cx('sidebar', mobileNav && 'sidebar-open')}>
        <div className="brand"><div className="brand-mark"><Traffic size={21} strokeWidth={2.25} /></div><div><div className="brand-name">TRAFFIC<span>X</span></div><div className="brand-caption">CITY OPERATIONS</div></div><button className="icon-btn close-nav" aria-label="Close menu" onClick={() => setMobileNav(false)}><X size={18} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="city-switch"><div className="city-dot" /><div className="city-copy"><strong>Metro City</strong><span>Operations center</span></div><ChevronDown size={15} /></div>
        <div className="sidebar-section-label">COMMAND</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map((key) => { const Icon = pageInfo[key].icon; return <button key={key} onClick={() => selectPage(key)} className={cx('nav-item', page === key && 'active')}><Icon size={17} /><span>{pageInfo[key].label}</span>{key === 'incidents' && pendingCount > 0 && <span className="nav-count">{pendingCount}</span>}{key === 'coordination' && unreadCount > 0 && <span className="nav-count muted-count">{unreadCount}</span>}</button> })}
        </nav>
        <div className="sidebar-bottom">
          <div className="connection-card"><div className="connection-head"><span className="live-dot" /> Demo systems online</div><span>Simulation mode · no hardware linked</span><div className="connection-meter"><i /></div><div className="connection-foot"><span>Local prototype</span><Wifi size={14} /></div></div>
          <div className="user-mini"><div className="avatar">{role === 'Hospital' ? 'H' : role === 'Management' ? 'M' : 'AM'}</div><div className="user-copy"><strong>{users.find((user) => user.username === currentUser)?.displayName ?? role}</strong><span>{roleSubtitle[role]}</span></div></div>
        </div>
      </aside>
      {mobileNav && <button className="scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar"><div className="topbar-left"><button className="icon-btn mobile-menu" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu size={19} /></button><div className="breadcrumb">Operations <ChevronRight size={14} /> <strong>{pageInfo[page].label}</strong></div></div><div className="topbar-right"><div className="top-live"><span className="pulse-dot" /> LIVE SIMULATION</div><div className="top-divider"/><span className="clock"><Clock3 size={15} /> {currentTime}</span>{navItems.includes('coordination') && <button className="icon-btn notification-btn" aria-label="Open notifications" onClick={() => selectPage('coordination')}><Bell size={18} />{unreadCount > 0 && <i />}</button>}<div className="top-divider"/><div className="session-user"><span>{currentUser}</span><button className="icon-btn" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={15}/></button></div></div></header>

        <div className="content-wrap">
          <div className="page-heading"><div><div className="eyebrow">{currentDate} <span>·</span> METRO CITY</div><h1>{page === 'overview' ? `${greeting}, ${role === 'Traffic Control Operator' ? 'A. Mehta' : role.split(' ')[0]}` : pageInfo[page].label}<span className="title-period">.</span></h1><p>{page === 'overview' ? roleSubtitle[role] + ' · all operational data shown is simulated' : pageInfo[page].description + ' · simulated workspace'}</p></div><div className="heading-actions">{role === 'System Administrator' && <button className="btn-secondary" onClick={() => { setIncidents(initialIncidents); setSignals(initialSignals); setMessages(initialMessages); setAudit(initialAudit); setCorridors([]); setUsers(defaultUsers); notify('Demo data and accounts restored.') }}><RefreshCw size={15} /> Reset demo</button>}{can(role, 'create') && <button className="btn-primary" onClick={() => setModal('report')}><Plus size={16} /> New report</button>}</div></div>
          <div className="demo-ribbon"><div className="ribbon-icon"><Shield size={15} /></div><span><strong>Simulation environment</strong> · Alerts, agency messages, dispatch and signal changes stay in this prototype. No real camera, emergency service or traffic signal is connected.</span><button onClick={() => selectPage('security')}>System details <ArrowRight size={13} /></button></div>
          {page === 'overview' && <OverviewPage role={role} incidents={scopedIncidents} signals={signals} corridors={activeCorridors} messages={scopedMessages} audit={audit} users={users} canDispatch={dispatchAvailable} onSelect={(id) => { setSelectedId(id); setPage('incidents') }} onNavigate={selectPage} onAcknowledge={acknowledgeMessage} onDispatch={(id) => { setModalIncident(id); setModal('dispatch') }} onCancel={cancelCorridor} />}
          {page === 'incidents' && <IncidentsPage incidents={filteredIncidents} allCount={scopedIncidents.length} pendingCount={pendingCount} selected={active} selectedId={selectedId} setSelectedId={setSelectedId} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} canReview={can(role, 'review')} canDispatch={dispatchAvailable} canSend={can(role, 'send')} notified={scopedMessages.some((message) => message.incidentId === active.id)} onReview={(id) => { setModalIncident(id); setModal('review') }} onResolve={(id) => { setModalIncident(id); setModal('resolve') }} onSend={sendToAgencies} onDispatch={(id) => { setModalIncident(id); setModal('dispatch') }} onMap={() => selectPage('map')} />}
          {page === 'map' && <MapPage incidents={scopedIncidents} signals={signals} corridors={activeCorridors} onSelectIncident={(id) => { setSelectedId(id); setPage('incidents') }} />}
          {page === 'signals' && <SignalsPage signals={signals} canControl={can(role, 'signals')} onOverride={(item) => { setModalIncident(item.id); setModal('override') }} />}
          {page === 'emergency' && <EmergencyPage incidents={scopedIncidents} corridors={scopedCorridors} canDispatch={dispatchAvailable} onDispatch={(id) => { setModalIncident(id); setModal('dispatch') }} onCancel={cancelCorridor} />}
          {page === 'coordination' && <CoordinationPage messages={scopedMessages} canAcknowledge={can(role, 'acknowledge')} onAcknowledge={acknowledgeMessage} />}
          {page === 'security' && <SecurityPage audit={audit} role={role} users={users} currentUser={currentUser} canManageUsers={['System Administrator', 'Management'].includes(role)} onResetPassword={rotateUserPassword} onToggleUser={toggleUserAccount} />}
          <footer className="page-footer"><span><Shield size={13} /> TRAFFICX AI <b>·</b> Prototype v0.1</span><span>For demonstration only <b>·</b> Integrations require authorization</span></footer>
        </div>
      </main>

      {modal && <Modal type={modal} incident={incidents.find((item) => item.id === modalIncident) ?? active} signal={signals.find((item) => item.id === modalIncident)} reportTitle={reportTitle} setReportTitle={setReportTitle} reportLocation={reportLocation} setReportLocation={setReportLocation} reportCategory={reportCategory} setReportCategory={setReportCategory} onClose={() => setModal(null)} onConfirm={() => modal === 'dispatch' ? startDispatch(incidents.find((item) => item.id === modalIncident) ?? active) : modal === 'override' ? overrideSignal(signals.find((item) => item.id === modalIncident) ?? signals[0]) : modal === 'report' ? createReport() : modal === 'resolve' ? resolveIncident(modalIncident) : verifyIncident(modalIncident)} />}
      {toast && <div className="toast"><Check size={16} />{toast}</div>}
    </div>
    <TrafficXChat />
    </>
  )
}

function OverviewPage({ role, incidents, signals, corridors, messages, audit, users, canDispatch, onSelect, onNavigate, onAcknowledge, onDispatch, onCancel }: { role: Role; incidents: Incident[]; signals: SignalState[]; corridors: Corridor[]; messages: Message[]; audit: Audit[]; users: DemoUser[]; canDispatch: boolean; onSelect: (id: string) => void; onNavigate: (page: Page) => void; onAcknowledge: (id: string) => void; onDispatch: (id: string) => void; onCancel: (id: string) => void }) {
  type ChartRange = 'Last 60 min' | 'Last 4 hours' | 'Last 24 hours'
  const [chartRange, setChartRange] = useState<ChartRange>('Last 60 min')
  const chartSeries: Record<ChartRange, { average: string; change: string; ticks: string[]; path: string; dotY: number }> = {
    'Last 60 min': { average: '42.8', change: '+6.4%', ticks: ['17:00', '17:15', '17:30', '17:45', '18:00'], path: 'M0 130 C32 126 38 112 68 116 S105 140 140 123 S180 109 210 111 S255 135 286 104 S327 105 354 91 S398 107 420 89 S460 63 490 80 S530 99 560 68 S603 68 625 51 S670 61 700 32', dotY: 32 },
    'Last 4 hours': { average: '39.6', change: '+3.1%', ticks: ['14:00', '15:00', '16:00', '17:00', '18:00'], path: 'M0 112 C30 102 47 124 75 118 S120 89 149 100 S188 130 219 111 S265 82 296 96 S337 112 365 93 S408 120 438 102 S479 73 509 84 S550 112 581 73 S626 79 650 61 S680 54 700 42', dotY: 42 },
    'Last 24 hours': { average: '40.1', change: '+1.8%', ticks: ['00:00', '06:00', '12:00', '16:00', 'Now'], path: 'M0 146 C30 132 52 119 80 128 S121 145 151 118 S195 86 221 101 S260 122 292 110 S329 73 359 89 S399 109 429 83 S468 67 499 79 S534 101 565 74 S601 92 631 55 S670 72 700 48', dotY: 48 },
  }
  const series = chartSeries[chartRange]
  const areaPath = `${series.path} L700 180 L0 180 Z`
  const open = incidents.filter((item) => item.status !== 'Resolved').length
  const activeAlerts = incidents.filter((item) => item.status === 'Needs verification').slice(0, 4)
  if (role !== 'Traffic Control Operator') return <RoleDashboard role={role} incidents={incidents} signals={signals} corridors={corridors} messages={messages} audit={audit} users={users} canDispatch={canDispatch} onSelect={onSelect} onNavigate={onNavigate} onAcknowledge={onAcknowledge} onDispatch={onDispatch} onCancel={onCancel}/>
  return <>
    <div className="metrics-grid">
      <MetricCard label="Active incidents" value={String(open).padStart(2, '0')} delta={`${incidents.filter((item) => item.status === 'Needs verification').length} need review`} icon={ShieldAlert} tone="red" trend="up" foot="Across all districts" />
      <MetricCard label="Network flow" value="76%" delta="+4.2% vs last hour" icon={Gauge} tone="blue" trend="up" foot="Average corridor speed" />
      <MetricCard label="Emergency vehicles" value={String(corridors.length).padStart(2, '0')} delta={corridors.length ? 'Corridor active' : 'Ready for dispatch'} icon={Ambulance} tone="green" trend="flat" foot="Demo fleet status" />
      <MetricCard label="Signals online" value={`${signals.length}/${signals.length}`} delta="All intersections" icon={Signal} tone="violet" trend="flat" foot="Simulation only" />
    </div>
    <div className="overview-grid">
      <section className="panel traffic-panel"><div className="panel-head"><div><div className="panel-title">Network flow <span className="tiny-live"><i /> LIVE SIMULATION</span></div><div className="panel-subtitle">Citywide average speed · km/h</div></div><select className="select-chip" aria-label="Traffic chart time range" value={chartRange} onChange={(event) => setChartRange(event.target.value as ChartRange)}><option>Last 60 min</option><option>Last 4 hours</option><option>Last 24 hours</option></select></div><div className="chart-summary"><strong>{series.average}</strong><span>km/h</span><span className="chart-change"><ArrowUpRight size={13} /> {series.change}</span></div><div className="line-chart-wrap"><div className="chart-y-labels"><span>60</span><span>45</span><span>30</span><span>15</span><span>0</span></div><svg className="line-chart" viewBox="0 0 700 185" preserveAspectRatio="none" role="img" aria-label={`Simulated city network flow for ${chartRange}`}><defs><linearGradient id="flowFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4b88fa" stopOpacity=".25"/><stop offset="100%" stopColor="#4b88fa" stopOpacity="0"/></linearGradient></defs><path d="M0 131H700M0 94H700M0 57H700M0 20H700" className="chart-grid"/><path d={areaPath} fill="url(#flowFill)"/><path d={series.path} className="chart-line"/><circle cx="700" cy={series.dotY} r="4.5" className="chart-dot"/></svg></div><div className="chart-x-labels">{series.ticks.map((tick) => <span key={tick}>{tick}</span>)}</div><div className="chart-legend"><span><i className="legend-blue"/>Network average</span><span><i className="legend-dashed"/>Peak flow baseline</span></div></section>
      <section className="panel district-panel"><div className="panel-head"><div><div className="panel-title">District status</div><div className="panel-subtitle">Flow index across city sectors</div></div></div><div className="district-list">{[['Central', 88, 'Normal'], ['Airport', 76, 'Normal'], ['North', 54, 'Slow'], ['Market', 39, 'Congested'], ['West', 82, 'Normal']].map(([name, value, state]) => <div className="district-row" key={String(name)}><div className="district-top"><span>{name} District</span><span className={cx('district-status', String(state).toLowerCase())}>{state}</span></div><div className="progress-track"><i style={{ width: `${value}%` }} className={cx(Number(value) < 45 ? 'progress-red' : Number(value) < 65 ? 'progress-amber' : '')}/></div></div>)}</div><button className="panel-link" onClick={() => onNavigate('map')}>Explore network map <ArrowRight size={14}/></button></section>
      <section className="panel incident-panel"><div className="panel-head"><div><div className="panel-title">Priority alerts <span className="count-pill">{activeAlerts.length}</span></div><div className="panel-subtitle">AI assisted · human verification required</div></div><button className="text-button" onClick={() => onNavigate('incidents')}>View all <ArrowRight size={14}/></button></div><div className="alert-list">{activeAlerts.length ? activeAlerts.map((item) => <button className="alert-row" key={item.id} onClick={() => onSelect(item.id)}><div className={cx('alert-severity', item.severity.toLowerCase())}><CircleAlert size={16}/></div><div className="alert-copy"><div className="alert-title">{item.title}</div><div className="alert-meta"><span>{item.id}</span><i/> {item.location}</div></div><div className="alert-right"><SeverityBadge severity={item.severity}/><span>{item.time}</span></div><ChevronRight className="alert-chevron" size={15}/></button>) : <EmptyState icon={CheckCheck} title="All clear" detail="No alerts are waiting for human review."/>}</div></section>
      <section className="panel response-panel"><div className="panel-head"><div><div className="panel-title">Response snapshot</div><div className="panel-subtitle">Agency coordination queue</div></div></div><div className="response-stats"><div className="response-stat"><div className="rs-icon blue"><Radio size={16}/></div><div><strong>{messages.length.toString().padStart(2, '0')}</strong><span>Alerts sent</span></div></div><div className="response-stat"><div className="rs-icon amber"><Clock3 size={16}/></div><div><strong>{messages.filter((item) => item.status === 'Awaiting acknowledgement').length.toString().padStart(2, '0')}</strong><span>Awaiting ack</span></div></div><div className="response-stat"><div className="rs-icon green"><CheckCheck size={16}/></div><div><strong>{messages.filter((item) => item.status === 'Acknowledged').length.toString().padStart(2, '0')}</strong><span>Acknowledged</span></div></div></div><button className="panel-link" onClick={() => onNavigate('coordination')}>Open coordination inbox <ArrowRight size={14}/></button></section>
    </div>
    <div className="overview-bottom-grid"><section className="panel map-preview"><div className="panel-head"><div><div className="panel-title">City operations map</div><div className="panel-subtitle">Intersections, active alerts and response routes</div></div><button className="text-button" onClick={() => onNavigate('map')}>Full map <ArrowRight size={14}/></button></div><CityMap incidents={incidents} signals={signals} corridors={corridors} showCameras/></section><section className="panel activity-panel"><div className="panel-head"><div><div className="panel-title">Intersection health</div><div className="panel-subtitle">Signal controller simulation</div></div><button className="text-button" onClick={() => onNavigate('signals')}>Manage <ArrowRight size={14}/></button></div><div className="intersection-list">{signals.slice(0, 4).map((item) => <div className="intersection-row" key={item.id}><div className={cx('signal-lamp', item.state.toLowerCase())}/><div className="intersection-copy"><strong>{item.name}</strong><span>{item.id} · {item.area}</span></div><div className="intersection-flow"><span>{item.flow}%</span><small>flow</small></div><div className={cx('signal-state', item.state.toLowerCase())}>{item.state}</div></div>)}</div></section></div>
  </>
}

function RoleDashboard({ role, incidents, signals, corridors, messages, audit, users, canDispatch, onSelect, onNavigate, onAcknowledge, onDispatch, onCancel }: { role: Role; incidents: Incident[]; signals: SignalState[]; corridors: Corridor[]; messages: Message[]; audit: Audit[]; users: DemoUser[]; canDispatch: boolean; onSelect: (id: string) => void; onNavigate: (page: Page) => void; onAcknowledge: (id: string) => void; onDispatch: (id: string) => void; onCancel: (id: string) => void }) {
  const unresolved = incidents.filter((item) => item.status !== 'Resolved')
  const waitingMessages = messages.filter((item) => item.status === 'Awaiting acknowledgement')
  const activeCorridor = corridors.find((item) => item.state === 'En route')
  const averageFlow = signals.length ? Math.round(signals.reduce((sum, item) => sum + item.flow, 0) / signals.length) : 0

  if (role === 'Traffic Police') return <>
    <div className="role-intro police-intro"><div><span>TRAFFIC POLICE DESK</span><h2>Field response queue</h2><p>Review assigned alerts, record receipt and open the incident record for human verification.</p></div><button className="btn-secondary" onClick={() => onNavigate('coordination')}><Radio size={14}/> Police inbox</button></div>
    <div className="metrics-grid compact-metrics"><MetricCard label="Assigned incidents" value={String(unresolved.length).padStart(2, '0')} delta={`${incidents.filter((item) => item.status === 'Needs verification').length} need review`} icon={ShieldAlert} tone="violet" trend="flat" foot="Police-linked cases"/><MetricCard label="Unacknowledged alerts" value={String(waitingMessages.length).padStart(2, '0')} delta="Police inbox" icon={Radio} tone="amber" trend="flat" foot="Confirm receipt in inbox"/><MetricCard label="Verified cases" value={String(incidents.filter((item) => item.status !== 'Needs verification' && item.status !== 'Resolved').length).padStart(2, '0')} delta="Ready for follow-up" icon={CheckCheck} tone="green" trend="flat" foot="Human-reviewed records"/></div>
    <div className="role-dashboard-grid"><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Assigned incident cases</div><div className="panel-subtitle">AI flags are leads for review, not accusations</div></div><button className="text-button" onClick={() => onNavigate('incidents')}>Open case list <ArrowRight size={14}/></button></div>{unresolved.length ? <div className="role-work-list">{unresolved.map((item) => <div className="role-work-row" key={item.id}><div className={cx('incident-type-icon', item.severity.toLowerCase())}><Shield size={16}/></div><div className="role-work-copy"><strong>{item.title}</strong><span><MapPin size={12}/>{item.location}</span><small>{item.id} · {item.status}</small></div><SeverityBadge severity={item.severity}/><button className="role-action" onClick={() => onSelect(item.id)}>{item.status === 'Needs verification' ? 'Review case' : 'Open case'}</button></div>)}</div> : <EmptyState icon={CheckCheck} title="No open police cases" detail="Police-linked incident alerts will appear here."/>}</section><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Police response messages</div><div className="panel-subtitle">Acknowledge agency requests in this demo inbox</div></div><span className="count-pill">{messages.length}</span></div>{messages.length ? <div className="role-work-list">{messages.slice(0, 5).map((item) => <div className="role-message-row" key={item.id}><div><strong>{item.incidentTitle}</strong><span>{item.location} · {item.priority}</span><small>{item.status}</small></div>{item.status === 'Awaiting acknowledgement' && <button className="role-action" onClick={() => onAcknowledge(item.id)}>Acknowledge</button>}</div>)}</div> : <EmptyState icon={Radio} title="No police messages" detail="Agency notifications will be listed here."/>}</section></div>
  </>

  if (role === 'Hospital') return <>
    <div className="role-intro hospital-intro"><div><span>HOSPITAL INTAKE DESK</span><h2>Incoming emergency cases</h2><p>See hospital-routed incident notifications and ambulance corridor status. No patient records are stored in this demo.</p></div><button className="btn-secondary" onClick={() => onNavigate('coordination')}><HeartPulse size={14}/> Hospital inbox</button></div>
    <div className="metrics-grid compact-metrics"><MetricCard label="Hospital-linked cases" value={String(unresolved.length).padStart(2, '0')} delta="Incident notifications" icon={Hospital} tone="green" trend="flat" foot="Assigned to City Hospital"/><MetricCard label="Ambulances en route" value={String(corridors.filter((item) => item.state === 'En route').length).padStart(2, '0')} delta={activeCorridor ? `${activeCorridor.eta} min demo ETA` : 'No active arrival'} icon={Ambulance} tone="blue" trend="flat" foot="Route preview only"/><MetricCard label="Awaiting hospital receipt" value={String(waitingMessages.length).padStart(2, '0')} delta="Confirm in the intake queue" icon={Clock3} tone="amber" trend="flat" foot="In-app acknowledgements"/></div>
    <section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Emergency intake queue</div><div className="panel-subtitle">Incident and route status for hospital coordination</div></div><button className="text-button" onClick={() => onNavigate('emergency')}>View route status <ArrowRight size={14}/></button></div>{unresolved.length ? <div className="role-work-list">{unresolved.map((item) => { const message = messages.find((entry) => entry.incidentId === item.id); const route = corridors.find((entry) => entry.incidentId === item.id && entry.state === 'En route'); return <div className="role-work-row" key={item.id}><div className={cx('incident-type-icon', item.severity.toLowerCase())}><HeartPulse size={16}/></div><div className="role-work-copy"><strong>{item.title}</strong><span><MapPin size={12}/>{item.location}</span><small>{item.id} · {route ? `Ambulance en route · ${route.eta} min demo ETA` : message ? 'Hospital alert received' : 'No active ambulance dispatch'}</small></div><SeverityBadge severity={item.severity}/>{message?.status === 'Awaiting acknowledgement' ? <button className="role-action" onClick={() => onAcknowledge(message.id)}>Confirm receipt</button> : <button className="role-action secondary" onClick={() => onSelect(item.id)}>Open record</button>}</div>})}</div> : <EmptyState icon={CheckCheck} title="No incoming cases" detail="Hospital-routed alerts will appear here."/>}</section>
  </>

  if (role === 'Emergency Dispatch') {
    const ready = incidents.filter((item) => item.status === 'Verified' && item.severity !== 'Low')
    return <>
      <div className="role-intro dispatch-intro"><div><span>EMERGENCY DISPATCH CONSOLE</span><h2>Verified response requests</h2><p>Dispatch only human-verified incidents. Corridor creation and agency alerts are simulated.</p></div><button className="btn-secondary" onClick={() => onNavigate('emergency')}><Ambulance size={14}/> Full dispatch view</button></div>
      <div className="metrics-grid compact-metrics"><MetricCard label="Ready to dispatch" value={String(ready.length).padStart(2, '0')} delta="Verified · non-low priority" icon={CircleAlert} tone="red" trend="flat" foot="Requires dispatch confirmation"/><MetricCard label="Active corridor" value={activeCorridor ? '01' : '00'} delta={activeCorridor ? `${activeCorridor.eta} min demo ETA` : 'No vehicle assigned'} icon={Ambulance} tone="blue" trend="flat" foot="Single-route fail-safe"/><MetricCard label="Agency responses pending" value={String(waitingMessages.length).padStart(2, '0')} delta="Awaiting acknowledgement" icon={Radio} tone="amber" trend="flat" foot="In-app queue"/></div>
      <div className="role-dashboard-grid"><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Dispatch-ready queue</div><div className="panel-subtitle">Confirm each simulated dispatch before route activation</div></div><span className="count-pill">{ready.length}</span></div>{ready.length ? <div className="role-work-list">{ready.map((item) => <div className="role-work-row" key={item.id}><div className="incident-type-icon critical"><Ambulance size={16}/></div><div className="role-work-copy"><strong>{item.title}</strong><span><MapPin size={12}/>{item.location}</span><small>{item.id} · verified by {item.verifiedBy ?? 'authorized operator'}</small></div><SeverityBadge severity={item.severity}/><button className="btn-emergency small-btn" disabled={!canDispatch} onClick={() => onDispatch(item.id)}><Ambulance size={14}/>{activeCorridor ? 'Route active' : 'Dispatch'}</button></div>)}</div> : <EmptyState icon={CheckCheck} title="No dispatch-ready incidents" detail="A verified incident will appear here when coordinated response is needed."/>}</section><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Active route control</div><div className="panel-subtitle">Review corridor before clearing the dispatch slot</div></div></div>{activeCorridor ? <div className="role-route-card"><div><strong>AMB-01 · {activeCorridor.incidentId}</strong><span>{activeCorridor.from} → {activeCorridor.to}</span><small>{activeCorridor.eta} min simulated ETA · signal priority preview</small></div><button className="role-action danger-action" onClick={() => onCancel(activeCorridor.incidentId)}>Cancel route</button></div> : <EmptyState icon={Ambulance} title="No active route" detail="The dispatch slot is available for a verified request."/>}<button className="panel-link" onClick={() => onNavigate('coordination')}>Open agency acknowledgements <ArrowRight size={14}/></button></section></div>
    </>
  }

  if (role === 'Technical & Cybersecurity') return <>
    <div className="role-intro security-intro"><div><span>TECHNICAL & CYBERSECURITY</span><h2>Platform health and audit</h2><p>Check local prototype status and review recent actions. External systems remain disconnected.</p></div><button className="btn-secondary" onClick={() => onNavigate('security')}><LockKeyhole size={14}/> Security details</button></div>
    <div className="metrics-grid compact-metrics"><MetricCard label="Audit records" value={String(audit.length).padStart(2, '0')} delta="Recent local actions" icon={FileClock} tone="blue" trend="flat" foot="Prototype audit trail"/><MetricCard label="Pending acknowledgements" value={String(waitingMessages.length).padStart(2, '0')} delta="In-app agency messages" icon={Radio} tone="amber" trend="flat" foot="No external delivery"/><MetricCard label="Traffic controllers" value={`${signals.length}/${signals.length}`} delta="Demo model available" icon={Signal} tone="green" trend="flat" foot="No hardware connected"/></div>
    <div className="role-dashboard-grid"><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Component connection status</div><div className="panel-subtitle">What is active in this prototype environment</div></div></div><div className="role-health-list"><div><span><i className="health-check"/>Web workspace</span><strong>Available</strong></div><div><span><i className="health-check"/>Local demo data</span><strong>Available in this browser</strong></div><div><span><i className="health-disabled"/>Camera and AI feeds</span><strong>Not connected</strong></div><div><span><i className="health-disabled"/>Street signal hardware</span><strong>Not connected</strong></div><div><span><i className="health-disabled"/>External dispatch and agency links</span><strong>Simulation only</strong></div></div><button className="panel-link" onClick={() => onNavigate('security')}>Open security and audit <ArrowRight size={14}/></button></section><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Recent audit activity</div><div className="panel-subtitle">Latest actions recorded in this browser</div></div></div>{audit.length ? <div className="role-audit-list">{audit.slice(0, 5).map((item) => <div key={item.id}><span className={cx('audit-dot', item.kind)}><i/></span><span><strong>{item.action}</strong><small>{item.detail}</small></span><time>{item.time}</time></div>)}</div> : <EmptyState icon={FileClock} title="No audit entries" detail="Recorded prototype actions will appear here."/>}</section></div>
  </>

  if (role === 'Management') {
    const districts = Array.from(new Set(signals.map((item) => item.area))).map((area) => { const areaSignals = signals.filter((item) => item.area === area); return { area, flow: Math.round(areaSignals.reduce((sum, item) => sum + item.flow, 0) / areaSignals.length) } })
    return <>
      <div className="role-intro management-intro"><div><span>CITY MANAGEMENT</span><h2>City performance summary</h2><p>Operational indicators are generated from the demo incident, signal and agency queues.</p></div><div className="role-intro-actions"><button className="btn-secondary" onClick={() => onNavigate('map')}><MapPin size={14}/> City map</button><button className="btn-secondary" onClick={() => onNavigate('security')}><Users size={14}/> Account access</button></div></div>
      <div className="metrics-grid compact-metrics"><MetricCard label="Open incidents" value={String(unresolved.length).padStart(2, '0')} delta={`${incidents.filter((item) => item.status === 'Needs verification').length} awaiting review`} icon={ShieldAlert} tone="red" trend="flat" foot="Across assigned agencies"/><MetricCard label="Average signal flow" value={`${averageFlow}%`} delta="Configured junctions" icon={Gauge} tone="blue" trend="flat" foot="Demo flow index"/><MetricCard label="Agency replies pending" value={String(waitingMessages.length).padStart(2, '0')} delta="Awaiting acknowledgement" icon={MessageSquareText} tone="amber" trend="flat" foot="In-app coordination"/><MetricCard label="Active response routes" value={String(corridors.length).padStart(2, '0')} delta="Simulated corridors" icon={Ambulance} tone="green" trend="flat" foot="No field fleet connected"/></div>
      <div className="role-dashboard-grid"><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">District traffic index</div><div className="panel-subtitle">Average of configured demo intersections</div></div></div><div className="district-list role-district-list">{districts.map(({ area, flow }) => <div className="district-row" key={area}><div className="district-top"><span>{area}</span><span className={cx('district-status', flow < 45 ? 'congested' : flow < 65 ? 'slow' : 'normal')}>{flow < 45 ? 'Congested' : flow < 65 ? 'Slow' : 'Normal'}</span></div><div className="progress-track"><i style={{ width: `${flow}%` }} className={cx(flow < 45 && 'progress-red', flow >= 45 && flow < 65 && 'progress-amber')}/></div></div>)}</div><button className="panel-link" onClick={() => onNavigate('map')}>Inspect city network <ArrowRight size={14}/></button></section><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Coordination follow-up</div><div className="panel-subtitle">Messages awaiting a partner acknowledgement</div></div><span className="count-pill">{waitingMessages.length}</span></div>{waitingMessages.length ? <div className="role-work-list">{waitingMessages.slice(0, 5).map((item) => <div className="role-message-row" key={item.id}><div><strong>{item.agency} · {item.incidentId}</strong><span>{item.incidentTitle}</span><small>{item.location}</small></div><button className="role-action secondary" onClick={() => onNavigate('coordination')}>View inbox</button></div>)}</div> : <EmptyState icon={CheckCheck} title="All agency messages acknowledged" detail="New coordination requests will appear here."/>}</section></div>
    </>
  }

  if (role === 'System Administrator') return <>
    <div className="role-intro admin-intro"><div><span>SYSTEM ADMINISTRATOR</span><h2>Operations and access control</h2><p>Monitor the workspace and manage demo accounts from the security console.</p></div><button className="btn-secondary" onClick={() => onNavigate('security')}><Users size={14}/> Manage users and audit</button></div>
    <div className="metrics-grid compact-metrics"><MetricCard label="Open incident records" value={String(unresolved.length).padStart(2, '0')} delta={`${incidents.filter((item) => item.status === 'Needs verification').length} need review`} icon={ShieldAlert} tone="red" trend="flat" foot="All demo agencies"/><MetricCard label="Active corridors" value={String(corridors.length).padStart(2, '0')} delta="Simulated response routes" icon={Ambulance} tone="green" trend="flat" foot="Fail-safe cancellation on"/><MetricCard label="Role accounts" value={String(users.length).padStart(2, '0')} delta={`${users.filter((item) => item.active).length} active`} icon={Users} tone="blue" trend="flat" foot="Local demo accounts"/><MetricCard label="Audit actions" value={String(audit.length).padStart(2, '0')} delta="Latest recorded event" icon={FileClock} tone="violet" trend="flat" foot="Browser-local history"/></div>
    <div className="role-dashboard-grid"><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Administrator shortcuts</div><div className="panel-subtitle">Open controls relevant to workspace oversight</div></div></div><div className="admin-shortcuts"><button onClick={() => onNavigate('security')}><Users size={17}/><span><strong>Accounts & passwords</strong><small>Enable, disable or reset demo users</small></span><ArrowRight size={14}/></button><button onClick={() => onNavigate('signals')}><Signal size={17}/><span><strong>Signal controls</strong><small>Review simulation phases and overrides</small></span><ArrowRight size={14}/></button><button onClick={() => onNavigate('coordination')}><Radio size={17}/><span><strong>Agency coordination</strong><small>Track alerts and acknowledgements</small></span><ArrowRight size={14}/></button></div></section><section className="panel role-work-panel"><div className="panel-head"><div><div className="panel-title">Latest audit entries</div><div className="panel-subtitle">Recent system actions</div></div></div>{audit.slice(0, 5).map((item) => <div className="role-audit-compact" key={item.id}><strong>{item.action}</strong><span>{item.detail}</span></div>)}<button className="panel-link" onClick={() => onNavigate('security')}>View complete audit history <ArrowRight size={14}/></button></section></div>
  </>

  return <div className="empty-state"><div><Activity size={19}/></div><strong>Role dashboard unavailable</strong><span>Sign out and choose an assigned account.</span></div>
}

function MetricCard({ label, value, delta, icon: Icon, tone, trend, foot }: { label: string; value: string; delta: string; icon: typeof Gauge; tone: string; trend: 'up' | 'flat'; foot: string }) {
  return <section className="metric-card"><div className="metric-top"><span>{label}</span><div className={cx('metric-icon', tone)}><Icon size={18}/></div></div><div className="metric-value">{value}</div><div className="metric-delta">{trend === 'up' ? <ArrowUpRight size={13}/> : <Activity size={13}/>}<span>{delta}</span></div><div className="metric-foot">{foot}</div><div className={cx('metric-spark', `spark-${tone}`)}><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/></div></section>
}

function SeverityBadge({ severity }: { severity: Severity }) { return <span className={cx('severity-badge', severity.toLowerCase())}><i/>{severity}</span> }

function IncidentsPage({ incidents, allCount, pendingCount, selected, selectedId, setSelectedId, filter, setFilter, query, setQuery, canReview, canDispatch, canSend, notified, onReview, onResolve, onSend, onDispatch, onMap }: { incidents: Incident[]; allCount: number; pendingCount: number; selected: Incident; selectedId: string; setSelectedId: (id: string) => void; filter: string; setFilter: (value: string) => void; query: string; setQuery: (value: string) => void; canReview: boolean; canDispatch: boolean; canSend: boolean; notified: boolean; onReview: (id: string) => void; onResolve: (id: string) => void; onSend: (incident: Incident) => void; onDispatch: (id: string) => void; onMap: () => void }) {
  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])
  return <div className="incident-layout"><section className="panel incident-browser"><div className="browser-header"><div><div className="panel-title">Incident queue <span className="count-pill">{allCount}</span></div><div className="panel-subtitle">Every alert needs authorized human review</div></div></div><div className="browser-tools"><div className="search-box"><Search size={15}/><input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search incidents..."/><kbd>⌘ K</kbd></div><div className="filter-button"><Filter size={14}/><select aria-label="Filter incidents" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All alerts</option><option>Needs verification</option><option>Verified</option><option>Responding</option><option>Resolved</option></select><ChevronDown size={12}/></div></div><div className="queue-summary"><span><i className="queue-dot red"/>{pendingCount} require review</span><span><i className="queue-dot blue"/>{allCount} total events</span></div><div className="incident-rows">{incidents.length ? incidents.map((item) => <button key={item.id} className={cx('incident-row', item.id === selectedId && 'selected')} onClick={() => setSelectedId(item.id)}><div className={cx('incident-type-icon', item.severity.toLowerCase())}>{item.category === 'Road congestion' ? <Traffic size={17}/> : item.category === 'Citizen report' ? <Eye size={17}/> : item.category === 'Unsafe driving' ? <Gauge size={17}/> : <TriangleAlert size={17}/>}</div><div className="incident-row-main"><div className="incident-row-title">{item.title}</div><div className="incident-row-place"><MapPin size={12}/>{item.location}</div><div className="incident-row-bottom"><span>{item.id}</span><i/> <span>{item.time}</span></div></div><div className="incident-row-side"><SeverityBadge severity={item.severity}/><StatusBadge status={item.status}/></div><ChevronRight className="incident-row-chevron" size={15}/></button>) : <EmptyState icon={Search} title="No matching incidents" detail="Change your search or queue filter."/>}</div><div className="queue-footer"><span>Showing {incidents.length} of {allCount} incidents</span><span>Updated just now <RefreshCw size={12}/></span></div></section>
    <section className="panel incident-detail"><div className="detail-top"><div className="detail-breadcrumb"><span>INCIDENT</span><ChevronRight size={13}/><strong>{selected.id}</strong></div></div><div className="detail-title-row"><div><div className="detail-category">{selected.category.toUpperCase()}</div><h2>{selected.title}</h2></div><SeverityBadge severity={selected.severity}/></div><div className="detail-location"><MapPin size={15}/>{selected.location}<button onClick={onMap}>View on map <ArrowRight size={13}/></button></div><div className="detail-meta-grid"><div><span>DETECTION SOURCE</span><strong><Radio size={14}/>{selected.source}</strong></div><div><span>AI CONFIDENCE</span><strong>{selected.confidence}% <em>· indicative only</em></strong></div><div><span>FIRST SEEN</span><strong><Clock3 size={14}/>{selected.time}</strong></div></div><div className="confidence-note"><ShieldAlert size={16}/><span>Automated detection is a prompt for review. Confirm the event using authorized evidence before taking action.</span></div><div className="detail-section-title">Event details</div><p className="detail-description">{selected.description}</p><div className="detail-section-title agency-heading">Suggested agencies <span>Based on incident category</span></div><div className="agency-chips">{selected.agencies.map((agency) => <span key={agency}>{agency === 'City Hospital' ? <Hospital size={14}/> : agency === 'Traffic Police' ? <Shield size={14}/> : <Traffic size={14}/>} {agency}</span>)}</div><div className="detail-status"><div className="status-timeline"><div className={cx('timeline-step', 'done')}><i><Check size={11}/></i><span>Detected</span></div><div className={cx('timeline-line', selected.status !== 'Needs verification' && 'complete')}/><div className={cx('timeline-step', selected.status !== 'Needs verification' && 'done')}><i>{selected.status !== 'Needs verification' ? <Check size={11}/> : '2'}</i><span>Human review</span></div><div className={cx('timeline-line', selected.status === 'Responding' && 'complete')}/><div className={cx('timeline-step', selected.status === 'Responding' && 'done')}><i>{selected.status === 'Responding' ? <Check size={11}/> : '3'}</i><span>Response</span></div></div></div><div className="detail-actions">{selected.status === 'Needs verification' && canReview && <button className="btn-primary" onClick={() => onReview(selected.id)}><Eye size={15}/> Review & verify</button>}{selected.status === 'Verified' && canSend && !notified && <button className="btn-secondary" onClick={() => onSend(selected)}><Radio size={15}/> Notify agencies</button>}{notified && selected.status !== 'Needs verification' && <span className="permission-note"><CheckCheck size={13}/> Agency alerts sent</span>}{selected.status === 'Verified' && canDispatch && selected.severity !== 'Low' && <button className="btn-emergency" onClick={() => onDispatch(selected.id)}><Ambulance size={15}/> Dispatch response</button>}{selected.status === 'Responding' && canReview && <button className="btn-secondary" onClick={() => onResolve(selected.id)}><CheckCheck size={15}/> Resolve incident</button>}{selected.status === 'Needs verification' && !canReview && <span className="permission-note"><LockKeyhole size={13}/> Review permission required</span>}{selected.status === 'Verified' && canReview && <button className="btn-secondary" onClick={() => onResolve(selected.id)}><CheckCheck size={15}/> Mark resolved</button>}</div></section></div>
}
function StatusBadge({ status }: { status: IncidentStatus }) { return <span className={cx('status-badge', status === 'Needs verification' ? 'pending' : status.toLowerCase())}><i/>{status}</span> }

function MapPage({ incidents, signals, corridors, onSelectIncident }: { incidents: Incident[]; signals: SignalState[]; corridors: Corridor[]; onSelectIncident: (id: string) => void }) {
  const [mapLayer, setMapLayer] = useState('Operations')
  const [zoom, setZoom] = useState(1)
  const [layers, setLayers] = useState({ incidents: true, signals: true, corridors: true, cameras: true, vehicles: true })
  const layerRows: Array<{ key: keyof typeof layers; label: string; meta: string; tone: string }> = [
    { key: 'incidents', label: 'Active incidents', meta: `${incidents.filter((item) => item.status !== 'Resolved').length} events`, tone: 'red-layer' },
    { key: 'signals', label: 'Signalized intersections', meta: `${signals.length} online`, tone: 'green-layer' },
    { key: 'corridors', label: 'Emergency corridors', meta: `${corridors.filter((item) => item.state === 'En route').length} active`, tone: 'blue-layer' },
    { key: 'vehicles', label: 'Vehicle movement', meta: '7 simulated', tone: 'cyan-layer' },
    { key: 'cameras', label: 'Camera zones', meta: '4 simulated', tone: 'purple-layer' },
  ]
  return <div className="map-page-grid"><section className="panel full-map-panel"><div className="panel-head"><div><div className="panel-title">Metro City · full street network</div><div className="panel-subtitle"><span className="live-dot small"/> 5 signalized junctions · 4 road cameras · {incidents.filter((item) => item.status !== 'Resolved').length} open events</div></div><div className="map-controls"><select value={mapLayer} onChange={(e) => setMapLayer(e.target.value)}><option>Operations</option><option>Traffic flow</option><option>Emergency response</option></select><button className="icon-btn compact" aria-label="Reset map zoom" onClick={() => setZoom(1)}><Crosshair size={17}/></button></div></div><div className="large-map"><CityMap incidents={incidents} signals={signals} corridors={corridors} showIncidents={layers.incidents} showSignals={layers.signals} showCorridors={layers.corridors} showVehicles={layers.vehicles} showCameras={layers.cameras} trafficFlow={mapLayer === 'Traffic flow'} previewCorridor={mapLayer === 'Emergency response'} zoom={zoom}/><div className="map-zoom"><button aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.5, Math.round((value + .1) * 10) / 10))}>+</button><button aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(.8, Math.round((value - .1) * 10) / 10))}>−</button></div><div className="map-layer-card"><strong>{mapLayer} layer · {Math.round(zoom * 100)}%</strong><span>Metro City, full demo network</span><span><i className="live-dot small"/> {corridors.some((item) => item.state === 'En route') ? 'Ambulance route shown' : mapLayer === 'Emergency response' ? 'Sample route preview' : 'Simulation view'}</span></div></div></section><section className="panel map-side-panel"><div className="panel-head"><div><div className="panel-title">Map layers</div><div className="panel-subtitle">Choose what to inspect</div></div></div><div className="layer-list">{layerRows.map((layer) => <label className="layer-row" key={layer.key}><div className={cx('layer-color', layer.tone)}/><div><strong>{layer.label}</strong><span>{layer.meta}</span></div><input type="checkbox" checked={layers[layer.key]} aria-label={`Toggle ${layer.label}`} onChange={(event) => setLayers((value) => ({ ...value, [layer.key]: event.target.checked }))}/></label>)}</div><div className="map-side-divider"/><div className="panel-title side-list-title">Nearby incidents</div><div className="nearby-list">{incidents.filter((item) => item.status !== 'Resolved').slice(0, 4).map((item) => <button key={item.id} onClick={() => onSelectIncident(item.id)}><div className={cx('nearby-marker', item.severity.toLowerCase())}><CircleAlert size={14}/></div><span><strong>{item.title}</strong><small>{item.location}</small></span><ChevronRight size={14}/></button>)}</div><div className="map-scale"><span>0</span><i/><span>City grid</span></div></section></div>
}

function SignalsPage({ signals, canControl, onOverride }: { signals: SignalState[]; canControl: boolean; onOverride: (signal: SignalState) => void }) {
  return <><div className="metrics-grid compact-metrics"><MetricCard label="Online intersections" value={`${signals.length}/${signals.length}`} delta="All controllers responding" icon={Signal} tone="green" trend="flat" foot="Simulation network"/><MetricCard label="Average flow" value={`${Math.round(signals.reduce((acc, item) => acc + item.flow, 0) / signals.length)}%`} delta="Across configured junctions" icon={Gauge} tone="blue" trend="up" foot="Flow index"/><MetricCard label="Manual overrides" value={String(signals.filter((item) => item.cycle === 'Manual').length).padStart(2, '0')} delta="Current session" icon={SlidersHorizontal} tone="amber" trend="flat" foot="Operator action log"/><MetricCard label="Priority corridors" value="Demo" delta="Human confirmation required" icon={Zap} tone="violet" trend="flat" foot="No hardware linked"/></div><section className="panel signal-table-panel"><div className="panel-head"><div><div className="panel-title">Intersection controllers</div><div className="panel-subtitle">Signal state is a visual simulation. Controls do not connect to street hardware.</div></div><span className="permission-chip"><LockKeyhole size={13}/> {canControl ? 'Operator control enabled' : 'Read only for this role'}</span></div><div className="signal-table"><div className="signal-table-head"><span>INTERSECTION</span><span>AREA</span><span>FLOW INDEX</span><span>STATE</span><span>TIME IN PHASE</span><span>ACTION</span></div>{signals.map((item) => <div className="signal-table-row" key={item.id}><div className="junction-cell"><div className={cx('junction-icon', item.state.toLowerCase())}><TrafficCone size={17}/></div><span><strong>{item.name}</strong><small>{item.id}</small></span></div><span className="area-cell">{item.area}</span><div className="flow-cell"><div className="progress-track"><i style={{width: `${item.flow}%`}} className={item.flow < 45 ? 'progress-red' : item.flow < 65 ? 'progress-amber' : ''}/></div><small>{item.flow}%</small></div><div className={cx('signal-state', item.state.toLowerCase())}><i/>{item.state}</div><span className="phase-cell">{item.cycle}</span><button className={cx('small-action', !canControl && 'disabled')} disabled={!canControl} onClick={() => onOverride(item)}><SlidersHorizontal size={13}/> Override</button></div>)}</div><div className="movement-heading"><div><div className="panel-title">Signal phase animation</div><div className="panel-subtitle">Moving cars follow the simulated right-of-way phase.</div></div><span className="movement-note"><CarFront size={13}/> N · E · S · W</span></div><div className="movement-grid">{signals.slice(0, 3).map((item) => <JunctionAnimation key={item.id} signal={item}/>)}</div><div className="signal-table-foot"><span><i className="live-dot small"/>Simulated controller sync · just now</span><span><Shield size={13}/>Signal actions are logged and require an authorized operator.</span></div></section></>
}

function JunctionAnimation({ signal }: { signal: SignalState }) {
  const eastWestMode = signal.state === 'GREEN' ? 'moving' : signal.state === 'AMBER' ? 'caution' : 'waiting'
  const northSouthMode = signal.state === 'RED' ? 'moving' : 'waiting'
  const phaseLabel = signal.state === 'GREEN' ? 'E–W flowing' : signal.state === 'RED' ? 'N–S flowing' : 'E–W caution'
  return <article className={cx('movement-card', signal.state.toLowerCase())}><div className="movement-card-head"><span><strong>{signal.id}</strong><small>{signal.name}</small></span><b className={cx('signal-state', signal.state.toLowerCase())}><i/>{signal.state}</b></div><div className={cx('junction-animation', signal.state.toLowerCase())}><div className="junction-road horizontal"/><div className="junction-road vertical"/><div className="junction-center"/><span className="direction-tag dir-n">N</span><span className="direction-tag dir-e">E</span><span className="direction-tag dir-s">S</span><span className="direction-tag dir-w">W</span><span className={cx('junction-car horizontal-car', eastWestMode)}><CarFront size={14}/></span><span className={cx('junction-car vertical-car', northSouthMode)}><CarFront size={14}/></span><div className="mini-signal"><i className={signal.state === 'RED' ? 'lit-red' : ''}/><i className={signal.state === 'AMBER' ? 'lit-amber' : ''}/><i className={signal.state === 'GREEN' ? 'lit-green' : ''}/></div></div><div className="movement-card-foot"><span>{phaseLabel}</span><span>{signal.flow}% flow index</span></div></article>
}

function EmergencyPage({ incidents, corridors, canDispatch, onDispatch, onCancel }: { incidents: Incident[]; corridors: Corridor[]; canDispatch: boolean; onDispatch: (id: string) => void; onCancel: (id: string) => void }) {
  const eligible = incidents.filter((item) => item.status === 'Verified' && item.severity !== 'Low')
  return <><div className="emergency-banner"><div className="emergency-banner-icon"><Ambulance size={22}/></div><div><strong>Emergency response simulator</strong><span>Review incident verification before dispatch. Corridor and signal priority are simulated, with cancellation available at any time.</span></div><button className="btn-emergency corridor-demo-button" disabled={!canDispatch} onClick={() => onDispatch('TX-DEMO-1')}><Ambulance size={14}/> Run corridor example</button><span className="sim-chip"><i/> SIMULATED</span></div><div className="emergency-grid"><section className="panel dispatch-panel"><div className="panel-head"><div><div className="panel-title">Dispatch-ready incidents</div><div className="panel-subtitle">Verified incidents requiring coordinated response</div></div><span className="count-pill">{eligible.length}</span></div><div className="dispatch-incident-list">{eligible.length ? eligible.map((item) => <div className="dispatch-incident" key={item.id}><div className={cx('incident-type-icon', item.severity.toLowerCase())}><CircleAlert size={17}/></div><div className="dispatch-incident-main"><strong>{item.title}</strong><span><MapPin size={12}/>{item.location}</span><small>{item.id} · verified · {item.verifiedBy ?? 'Operator'}</small></div><SeverityBadge severity={item.severity}/><button className={cx('btn-emergency small-btn', !canDispatch && 'disabled')} disabled={!canDispatch} onClick={() => onDispatch(item.id)}><Ambulance size={14}/> Dispatch</button></div>) : <EmptyState icon={CheckCheck} title="No verified incidents" detail="Verify an incident before creating a response simulation."/>}</div></section><section className="panel corridor-panel"><div className="panel-head"><div><div className="panel-title">Active corridors</div><div className="panel-subtitle">Demo fleet and priority routes</div></div><span className="live-pill"><i/> {corridors.filter((item) => item.state === 'En route').length} ACTIVE</span></div>{corridors.length ? <div className="corridor-list">{corridors.map((item) => <div className="corridor-card" key={item.incidentId}><div className="corridor-top"><div className="ambulance-chip"><Ambulance size={16}/><strong>AMB-01</strong></div><span className={cx('corridor-state', item.state === 'En route' ? 'en-route' : 'cancelled')}><i/>{item.state}</span></div><div className="corridor-path"><div className="path-node"><i className="origin-node"/><span>{item.from}</span></div><div className="path-line"><i/><i/><i/></div><div className="path-node destination"><MapPin size={15}/><span>{item.to}</span></div></div><div className="corridor-bottom"><span><Clock3 size={13}/>ETA <strong>{item.state === 'En route' ? `${item.eta} min` : '—'}</strong></span><span><Signal size={13}/>Green priority preview</span>{item.state === 'En route' && <button onClick={() => onCancel(item.incidentId)}>Cancel route</button>}</div></div>)}</div> : <div className="corridor-empty"><div className="empty-icon"><Ambulance size={22}/></div><strong>No active corridors</strong><span>Dispatch a verified incident to preview a coordinated route.</span></div>}<div className="corridor-note"><Shield size={14}/>Route estimates and signal priority are illustrative. No ambulance or controller is contacted.</div></section></div><section className="panel dispatch-steps"><div className="dispatch-step-heading"><div className="panel-title">Response workflow</div><span>Human in the loop</span></div><div className="workflow-steps"><div className="workflow-step done"><i>1</i><span><strong>Detect</strong><small>AI assisted alert</small></span></div><ArrowRight size={15}/><div className="workflow-step done"><i>2</i><span><strong>Verify</strong><small>Authorized operator</small></span></div><ArrowRight size={15}/><div className="workflow-step current"><i>3</i><span><strong>Coordinate</strong><small>Notify agencies</small></span></div><ArrowRight size={15}/><div className="workflow-step"><i>4</i><span><strong>Dispatch</strong><small>Simulated response</small></span></div><ArrowRight size={15}/><div className="workflow-step"><i>5</i><span><strong>Resolve</strong><small>Record outcome</small></span></div></div></section></>
}

function CoordinationPage({ messages, canAcknowledge, onAcknowledge }: { messages: Message[]; canAcknowledge: boolean; onAcknowledge: (id: string) => void }) {
  const [agencyFilter, setAgencyFilter] = useState('All agencies')
  const agencies = ['All agencies', 'Traffic Control', 'Traffic Police', 'City Hospital']
  const visible = agencyFilter === 'All agencies' ? messages : messages.filter((item) => item.agency === agencyFilter)
  const awaiting = messages.filter((item) => item.status === 'Awaiting acknowledgement').length
  return <>
    <div className="coordination-summary">
      <div className="coord-summary-card"><div className="rs-icon blue"><Radio size={17}/></div><span><small>MESSAGES SENT</small><strong>{messages.length.toString().padStart(2, '0')}</strong></span></div>
      <div className="coord-summary-card"><div className="rs-icon amber"><Clock3 size={17}/></div><span><small>AWAITING ACK</small><strong>{awaiting.toString().padStart(2, '0')}</strong></span></div>
      <div className="coord-summary-card"><div className="rs-icon green"><CheckCheck size={17}/></div><span><small>ACKNOWLEDGED</small><strong>{(messages.length - awaiting).toString().padStart(2, '0')}</strong></span></div>
      <div className="coord-summary-note"><Shield size={17}/><span>Messages stay in this demo workspace. They are not delivered to real agencies.</span></div>
    </div>
    <section className="panel coordination-panel">
      <div className="panel-head"><div><div className="panel-title">Agency inbox</div><div className="panel-subtitle">Cross-agency incident notifications and acknowledgements</div></div></div>
      <div className="agency-tabs" role="group" aria-label="Filter agency messages">{agencies.map((agency) => <button type="button" key={agency} className={cx('agency-tab', agencyFilter === agency && 'active')} aria-pressed={agencyFilter === agency} onClick={() => setAgencyFilter(agency)}>{agency} <i>{agency === 'All agencies' ? messages.length : messages.filter((item) => item.agency === agency).length}</i></button>)}</div>
      <div className="message-list">{visible.length ? visible.map((item) => <div className="message-row" key={item.id}>
        <div className={cx('agency-avatar', item.agency === 'City Hospital' ? 'hospital-av' : item.agency === 'Traffic Police' ? 'police-av' : 'traffic-av')}>{item.agency === 'City Hospital' ? <HeartPulse size={17}/> : item.agency === 'Traffic Police' ? <Shield size={17}/> : <Traffic size={17}/>}</div>
        <div className="message-main"><div className="message-top"><strong>{item.agency}</strong><span className="message-id">{item.id}</span><SeverityBadge severity={item.priority}/><span className="message-time">{item.time}</span></div><div className="message-incident">{item.incidentTitle} <span>· {item.incidentId}</span></div><div className="message-location"><MapPin size={12}/>{item.location}</div><p>{item.note}</p><div className="message-bottom"><span className={cx('ack-status', item.status === 'Acknowledged' && 'acknowledged')}><i/>{item.status}</span>{canAcknowledge && item.status === 'Awaiting acknowledgement' && <button className="ack-button" onClick={() => onAcknowledge(item.id)}><Check size={13}/> Record acknowledgement</button>}</div></div>
      </div>) : <EmptyState icon={MessageSquareText} title="Inbox is empty" detail="No messages match this agency filter."/>}</div>
      <div className="coord-footer"><span><Radio size={13}/> In-app signaling · simulation only</span><span>Every status change is recorded in the audit history.</span></div>
    </section>
  </>
}

function SecurityPage({ audit, role, users, currentUser, canManageUsers, onResetPassword, onToggleUser }: { audit: Audit[]; role: Role; users: DemoUser[]; currentUser: string; canManageUsers: boolean; onResetPassword: (username: string) => void; onToggleUser: (username: string) => void }) {
  const canViewAudit = role === 'System Administrator' || role === 'Technical & Cybersecurity'
  return <><div className="security-banner"><div className="security-emblem"><Shield size={20}/></div><div><strong>Account access · demo workspace</strong><span>Each role signs in with a separate demo account. Password controls are stored locally for this prototype.</span></div><span className="posture-badge"><i/> DEMO SAFE</span></div>
    {canManageUsers && <section className="panel user-management"><div className="panel-head"><div><div className="panel-title">User & password management</div><div className="panel-subtitle">Reset a demo password or disable an account. Temporary passwords appear once after reset.</div></div><KeyRound size={17} className="subtle-icon"/></div><div className="user-table">{users.map((user) => <div className="managed-user-row" key={user.username}><div className="avatar access-avatar">{user.displayName.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div className="managed-user-copy"><strong>{user.displayName}</strong><span>@{user.username} · {user.role}</span></div><span className={cx('user-status', user.active ? 'enabled' : 'disabled-user')}>{user.active ? 'Active' : 'Disabled'}</span><button className="password-reset-button" onClick={() => onResetPassword(user.username)}><KeyRound size={13}/> Reset password</button><button className="account-toggle" disabled={user.username === currentUser} onClick={() => onToggleUser(user.username)}>{user.username === currentUser ? 'You' : user.active ? 'Disable' : 'Enable'}</button></div>)}</div><div className="security-tip"><LockKeyhole size={15}/><span>These are demo accounts only. Production password changes must use the trusted authentication service, never browser storage.</span></div></section>}
    <div className="security-grid"><section className="panel security-controls"><div className="panel-head"><div><div className="panel-title">Role access</div><div className="panel-subtitle">Current signed-in role · {role}</div></div><LockKeyhole size={17} className="subtle-icon"/></div><div className="access-list">{ROLES.map((item, index) => <div className="access-row" key={item}><div className="avatar access-avatar">{item === 'Hospital' ? 'H' : item === 'Management' ? 'M' : item.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div><strong>{item}</strong><small>{index === 0 ? 'Full configuration · all actions' : index === 1 ? 'Review · dispatch · signal control' : index === 2 ? 'Assigned response review' : index === 3 ? 'Hospital coordination · assigned alerts' : index === 4 ? 'Dispatch · agency coordination' : index === 5 ? 'Audit · system health' : 'Read only overview · account management'}</small></div><span className={cx('access-state', item === role && 'current-access')}>{item === role ? 'Current' : 'Restricted'}</span></div>)}</div><div className="security-tip"><ShieldAlert size={15}/><span>Demo authentication illustrates distinct accounts only. It is not production sign-in or server-side access enforcement.</span></div></section><section className="panel system-health"><div className="panel-head"><div><div className="panel-title">System health</div><div className="panel-subtitle">Prototype component status</div></div><span className="healthy-pill"><i/> HEALTHY</span></div><div className="health-row"><span><i className="health-check"/>Web interface</span><b>Operational</b></div><div className="health-row"><span><i className="health-check"/>Demo data store</span><b>Local browser</b></div><div className="health-row"><span><i className="health-disabled"/>AI camera feeds</span><b>Not connected</b></div><div className="health-row"><span><i className="health-disabled"/>Emergency dispatch</span><b>Simulation only</b></div><div className="health-row"><span><i className="health-disabled"/>Traffic signal hardware</span><b>Not connected</b></div><div className="health-row"><span><i className="health-disabled"/>Agency messaging</span><b>In-app simulation</b></div></section></div>
    {canViewAudit && <section className="panel audit-panel"><div className="panel-head"><div><div className="panel-title">Audit history</div><div className="panel-subtitle">Recent prototype actions · {audit.length} records</div></div><span className="audit-filter"><FileClock size={14}/> Latest first</span></div><div className="audit-list">{audit.slice(0, 12).map((item) => <div className="audit-row" key={item.id}><div className={cx('audit-dot', item.kind)}><i/></div><div className="audit-copy"><strong>{item.action}</strong><span>{item.detail}</span></div><div className="audit-actor"><strong>{item.user}</strong><span>{item.time}</span></div><span className="audit-record-id">{item.id}</span></div>)}</div></section>}</>
}

function Modal({ type, incident, signal, reportTitle, setReportTitle, reportLocation, setReportLocation, reportCategory, setReportCategory, onClose, onConfirm }: { type: 'dispatch' | 'override' | 'report' | 'review' | 'resolve'; incident: Incident; signal?: SignalState; reportTitle: string; setReportTitle: (value: string) => void; reportLocation: string; setReportLocation: (value: string) => void; reportCategory: string; setReportCategory: (value: string) => void; onClose: () => void; onConfirm: () => void }) {
  const isReport = type === 'report'
  const heading = type === 'dispatch' ? 'Simulate emergency dispatch' : type === 'override' ? 'Confirm signal override' : type === 'review' ? 'Verify incident details' : type === 'resolve' ? 'Resolve incident' : 'Create incident report'
  const body = type === 'dispatch' ? `Create a demo ambulance route for ${incident.id} at ${incident.location}? The route preview and signal priority will be simulated.` : type === 'override' ? `Change ${signal?.id ?? 'this intersection'} from ${signal?.state ?? 'current state'} to the next signal phase? This only changes the demo display.` : type === 'review' ? `Mark ${incident.id} as human reviewed and verified? This records your role in the local audit history.` : type === 'resolve' ? `Close ${incident.id} as resolved? Any active demo corridor will be cancelled and its previous signal display restored.` : 'Add a report to the review queue. New reports always start as unverified.'
  const confirmLabel = type === 'dispatch' ? 'Confirm simulation' : type === 'override' ? 'Apply demo override' : type === 'review' ? 'Verify incident' : type === 'resolve' ? 'Resolve incident' : 'Add to review queue'
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-head"><div className={cx('modal-icon', type === 'dispatch' ? 'red' : type === 'report' ? 'blue' : type === 'resolve' ? 'blue' : 'amber')}>{type === 'dispatch' ? <Ambulance size={19}/> : type === 'override' ? <Signal size={19}/> : type === 'review' ? <Shield size={19}/> : type === 'resolve' ? <CheckCheck size={19}/> : <Plus size={19}/>}</div><button className="icon-btn compact" aria-label="Close dialog" onClick={onClose}><X size={18}/></button></div><h2 id="modal-title">{heading}</h2><p className="modal-description">{body}</p>{isReport ? <div className="report-form"><label>Report type<select value={reportCategory} onChange={(e) => setReportCategory(e.target.value)}><option>Citizen report</option><option>Road accident</option><option>Road congestion</option><option>Unsafe driving</option><option>Possible altercation</option></select></label><label>Short description<input autoFocus value={reportTitle} onChange={(e) => setReportTitle(e.target.value)} placeholder="What was reported?"/></label><label>Location<input value={reportLocation} onChange={(e) => setReportLocation(e.target.value)} placeholder="Street, junction or nearby landmark"/></label></div> : <div className="confirmation-detail"><div><span>EVENT</span><strong>{type === 'override' ? `${signal?.name} (${signal?.id})` : `${incident.id} · ${incident.category}`}</strong></div><div><span>WORKSPACE</span><strong>Demo simulation</strong></div></div>}<div className="modal-foot"><button className="btn-secondary" onClick={onClose}>Cancel</button><button className={cx('btn-primary', type === 'dispatch' && 'danger-primary')} disabled={isReport && (!reportTitle.trim() || !reportLocation.trim())} onClick={onConfirm}>{type === 'dispatch' && <Ambulance size={15}/>} {confirmLabel}</button></div><div className="modal-safety"><Shield size={13}/>Sensitive actions require an explicit confirmation and create a demo audit record.</div></div></div>
}

const demoPasswordByUsername: Record<string, string> = {
  admin: 'Admin!26-demo', operator: 'Control!26-demo', police: 'Police!26-demo',
  hospital: 'Hospital!26-demo', dispatch: 'Dispatch!26-demo', security: 'Cyber!26-demo', manager: 'Manager!26-demo',
}

function LoginPage({ users, onLogin }: { users: DemoUser[]; onLogin: (user: DemoUser) => void }) {
  const [username, setUsername] = useState('operator')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const user = users.find((item) => item.username.toLowerCase() === username.trim().toLowerCase())
    if (!user || !user.active || await hashDemoPassword(password, user.salt) !== user.passwordHash) {
      setError(user && !user.active ? 'This demo account is disabled. Contact the manager.' : 'Username or password is incorrect.')
      setBusy(false)
      return
    }
    setBusy(false)
    onLogin(user)
  }
  return <div className="login-shell"><div className="login-glow glow-one"/><div className="login-glow glow-two"/><header className="login-brand"><div className="brand-mark"><Traffic size={21}/></div><div><div className="brand-name">TRAFFIC<span>X</span></div><div className="brand-caption">CITY OPERATIONS</div></div><span className="login-env"><i/> DEMO ENVIRONMENT</span></header><main className="login-layout"><section className="login-intro"><span className="login-kicker"><Activity size={14}/> URBAN MOBILITY · RESPONSE · COORDINATION</span><h1>One city.<br/><em>Clearer response.</em></h1><p>A shared operations workspace for traffic teams, emergency dispatch and city services.</p><div className="login-feature-map"><svg viewBox="0 0 500 220" preserveAspectRatio="none"><path d="M0 47 C130 60 170 17 280 48 S405 69 500 35M0 127 C130 111 210 147 320 123 S420 112 500 144M80 0 C106 70 82 138 110 220M260 0 C237 75 285 137 255 220M407 0 C428 83 393 160 430 220"/><path d="M0 47 C130 60 170 17 280 48 S405 69 500 35M0 127 C130 111 210 147 320 123 S420 112 500 144" className="login-dashes"/></svg><span className="login-road-label">METRO CITY · DEMO NETWORK</span><span className="login-dot dot-red"/><span className="login-dot dot-green"/><span className="login-car"><CarFront size={15}/></span><span className="login-ai-ring"/><div className="login-directions"><b>N</b><span>W</span><i>↑</i><span>E</span><b>S</b></div></div><div className="login-features"><span><Shield size={14}/> Human reviewed alerts</span><span><Ambulance size={14}/> Simulated emergency routes</span><span><Signal size={14}/> Signal phase preview</span></div></section><section className="login-card"><div className="login-card-heading"><span>SECURE ACCESS</span><h2>Sign in to your workspace</h2><p>Use the account assigned to your role.</p></div><form onSubmit={submit}><label>Username<div className="login-input"><Users size={15}/><input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Your username" required/></div></label><label>Password<div className="login-input"><KeyRound size={15}/><input autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" required/></div></label>{error && <div className="login-error"><CircleAlert size={14}/>{error}</div>}<button className="login-submit" disabled={busy}>{busy ? 'Checking account…' : 'Sign in'}<ArrowRight size={15}/></button></form><details className="demo-accounts"><summary>Show demo account credentials</summary><div className="demo-account-list">{users.filter((user) => user.active).map((user) => <div key={user.username}><span><strong>{user.role}</strong><small>{user.username} · {user.salt.startsWith('trafficx-demo-') ? demoPasswordByUsername[user.username] : 'Temporary password provided by manager'}</small></span><button type="button" onClick={() => { setUsername(user.username); setPassword(user.salt.startsWith('trafficx-demo-') ? demoPasswordByUsername[user.username] : '') }}>Use</button></div>)}</div></details><div className="login-note"><LockKeyhole size={13}/><span>Prototype sign-in runs in this browser. Do not use real passwords here.</span></div></section></main><footer className="login-footer"><span>TRAFFICX AI <b>·</b> Prototype v0.1</span><span>Simulated data only · no live services connected</span></footer></div>
}

function EmptyState({ icon: Icon, title, detail }: { icon: typeof Search; title: string; detail: string }) { return <div className="empty-state"><div><Icon size={19}/></div><strong>{title}</strong><span>{detail}</span></div> }
