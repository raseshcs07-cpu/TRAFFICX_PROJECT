import { Ambulance, Camera, CarFront } from 'lucide-react'
import type { CSSProperties } from 'react'

type MapPoint = { x: number; y: number }
type MapSignal = { id: string; name: string; state: 'GREEN' | 'AMBER' | 'RED' }
type MapIncident = { id: string; title: string; severity: string; status: string; x: number; y: number }
type MapCorridor = { incidentId: string; state: string; route?: MapPoint[] }

const signalPoints: Record<string, MapPoint> = {
  'J-04': { x: 32, y: 40 }, 'J-08': { x: 50, y: 40 }, 'J-12': { x: 68, y: 18 },
  'J-19': { x: 68, y: 62 }, 'J-23': { x: 32, y: 84 },
}
const cameras: MapPoint[] = [{ x: 23, y: 18 }, { x: 41, y: 40 }, { x: 77, y: 62 }, { x: 50, y: 84 }]
const cityX = [14, 32, 50, 68, 86]
const cityY = [18, 40, 62, 84]
const ambulanceDemoRoute = (point: MapPoint): MapPoint[] => {
  const nearestX = cityX.reduce((best, value) => Math.abs(value - point.x) < Math.abs(best - point.x) ? value : best, cityX[0])
  const nearestY = cityY.reduce((best, value) => Math.abs(value - point.y) < Math.abs(best - point.y) ? value : best, cityY[0])
  const route = [{ x: 50, y: 84 }, { x: nearestX, y: 84 }, { x: nearestX, y: nearestY }]
  return route.filter((node, index) => index === 0 || node.x !== route[index - 1].x || node.y !== route[index - 1].y)
}

type Props = {
  incidents: MapIncident[]
  signals: MapSignal[]
  corridors: MapCorridor[]
  zoom?: number
  showIncidents?: boolean
  showSignals?: boolean
  showVehicles?: boolean
  showCameras?: boolean
  showCorridors?: boolean
  trafficFlow?: boolean
  previewCorridor?: boolean
}

const cx = (...classes: Array<string | false | undefined>) => classes.filter(Boolean).join(' ')

export default function CityMap({ incidents, signals, corridors, zoom = 1, showIncidents = true, showSignals = true, showVehicles = true, showCameras = false, showCorridors = true, trafficFlow = false, previewCorridor = false }: Props) {
  const horizontalRoads = [115, 256, 397, 538]
  const verticalRoads = [140, 320, 500, 680, 860]
  const columns = [0, ...verticalRoads, 1000]
  const rows = [0, ...horizontalRoads, 640]
  const roadPath = [...horizontalRoads.map((y) => `M0 ${y}H1000`), ...verticalRoads.map((x) => `M${x} 0V640`)].join(' ')
  const svgRoute = (points: MapPoint[]) => points.map((point, index) => `${index ? 'L' : 'M'}${point.x * 10} ${point.y * 6.4}`).join(' ')
  const activeRoutes = showCorridors ? corridors.filter((item) => item.state === 'En route').map((item) => {
    const destination = incidents.find((incident) => incident.id === item.incidentId)
    return { id: item.incidentId, points: item.route?.length ? item.route : ambulanceDemoRoute({ x: destination?.x ?? 32, y: destination?.y ?? 40 }) }
  }) : []
  const routes = [...activeRoutes, ...(previewCorridor && activeRoutes.length === 0 ? [{ id: 'sample-route', points: ambulanceDemoRoute({ x: 32, y: 40 }) }] : [])]
  const mapScale = (zoom * 100).toFixed(0)
  return <div className="city-map" style={{ '--map-zoom': zoom } as CSSProperties}>
    <div className="city-map-viewport">
      <div className="city-map-scene">
        <svg className="city-map-art" viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true">
          <defs><pattern id="city-blocks" width="56" height="44" patternUnits="userSpaceOnUse"><rect width="56" height="44" fill="#142130"/><rect x="7" y="7" width="17" height="13" rx="2" fill="#1c2c3b"/><rect x="32" y="8" width="17" height="11" rx="2" fill="#192939"/><rect x="10" y="27" width="14" height="10" rx="2" fill="#1b2b39"/><rect x="33" y="26" width="17" height="12" rx="2" fill="#20303d"/></pattern></defs>
          <rect width="1000" height="640" fill="#0d1825"/>
          {rows.slice(0, -1).flatMap((y, row) => columns.slice(0, -1).map((x, col) => <rect key={`${row}-${col}`} x={x + 24} y={y + 20} width={columns[col + 1] - x - 48} height={rows[row + 1] - y - 40} rx="8" fill="url(#city-blocks)" stroke="#253342" strokeWidth="1"/>))}
          <path d={roadPath} fill="none" stroke="#263442" strokeWidth="50" strokeLinejoin="round"/>
          <path d={roadPath} fill="none" stroke="#394859" strokeWidth="39" strokeLinejoin="round"/>
          <path d={roadPath} fill="none" stroke="#9aa7b2" strokeOpacity=".45" strokeWidth="1.6" strokeDasharray="13 15"/>
          {signals.map((signal) => { const point = signalPoints[signal.id]; return point ? <g key={`zebra-${signal.id}`} stroke="#d7dee4" strokeOpacity=".48" strokeWidth="3" strokeDasharray="3 4"><path d={`M${point.x * 10 - 30} ${point.y * 6.4 - 27}V${point.y * 6.4 + 27}`}/></g> : null })}
          {showCameras && cameras.map((point, index) => <path key={`camera-view-${index}`} d={`M${point.x * 10} ${point.y * 6.4} l${index % 2 ? -40 : 40} 28 l${index % 2 ? 80 : -80} 0 Z`} fill="#a98cf1" fillOpacity=".08" stroke="#a98cf1" strokeOpacity=".25" strokeDasharray="4 5"/>)}
          {trafficFlow && <path className="city-flow-line" d="M0 256H1000 M0 397H1000 M320 640V0"/>}
          {routes.map((route) => <g key={route.id}><path id={`route-${route.id}`} className={cx('city-route-path', route.id === 'sample-route' && 'preview')} d={svgRoute(route.points)}/><g className="moving-ambulance"><rect x="-13" y="-8" width="26" height="16" rx="4"/><path d="M0 -5v10M-5 0h10"/><animateMotion dur="11s" repeatCount="indefinite" rotate="auto"><mpath href={`#route-${route.id}`}/></animateMotion></g></g>)}
        </svg>
        <div className="city-street-name street-central">CENTRAL AVENUE</div><div className="city-street-name street-ring">RING ROAD</div><div className="city-street-name street-east">EAST AVENUE</div>
        <div className="city-district north">NORTH DISTRICT</div><div className="city-district central">CENTRAL DISTRICT</div><div className="city-district market">MARKET QUARTER</div><div className="city-district west">LAKE VIEW</div><div className="city-district east">AIRPORT LINK</div>
        {showVehicles && <><div className="city-vehicle eastbound vehicle-a" title="Car traveling east on Central Avenue"><CarFront size={14}/></div><div className="city-vehicle westbound vehicle-b" title="Car traveling west on Ring Road"><CarFront size={14}/></div><div className="city-vehicle westbound vehicle-c detected" title="Simulated camera alert · human review required"><CarFront size={14}/><b>AI</b></div><div className="city-vehicle northbound vehicle-d" title="Car traveling north on 3rd Street"><CarFront size={14}/></div><div className="city-vehicle southbound vehicle-e" title="Car traveling south on East Avenue"><CarFront size={14}/></div><div className="city-vehicle eastbound vehicle-f" title="Car traveling east on Market Road"><CarFront size={14}/></div><div className="city-vehicle northbound vehicle-g" title="Car traveling north on West Road"><CarFront size={14}/></div></>}
        {showCameras && cameras.map((point, index) => <div className="city-camera" key={`camera-${index}`} style={{ left: `${point.x}%`, top: `${point.y}%` }} title={`CAM-${String(index + 4).padStart(2, '0')} · roadside camera`}><Camera size={13}/></div>)}
        {showSignals && signals.map((signal) => { const point = signalPoints[signal.id]; return point ? <div key={signal.id} className={`city-signal ${signal.state.toLowerCase()}`} style={{ left: `${point.x}%`, top: `${point.y}%` }} title={`${signal.id} · ${signal.name} · ${signal.state}`} role="img" aria-label={`${signal.id} traffic light at ${signal.name}, ${signal.state}`}><span className="signal-head"><i/><i/><i/></span><span className="signal-stem"/><small>{signal.id}</small></div> : null })}
        {showIncidents && incidents.filter((item) => item.status !== 'Resolved').map((item) => <div key={item.id} className={`map-incident-dot ${item.severity.toLowerCase()}`} style={{ left: `${item.x}%`, top: `${item.y}%` }} title={`${item.id} · ${item.title}`}><i/></div>)}
      </div>
    </div>
    <div className="city-map-legend">{showIncidents && <span><i className="legend-incident"/>Incidents</span>}{showSignals && <span><i className="legend-junction"/>Signals</span>}{showCameras && <span><i className="legend-camera"/>Road cameras</span>}{showVehicles && <span><i className="legend-car"/>Vehicles</span>}{routes.length > 0 && <span><i className="legend-route"/>{activeRoutes.length ? 'Active corridor' : 'Route preview'}</span>}</div>
    <div className="city-map-compass" aria-label="North is up"><b>N</b><span>W</span><i>↑</i><span>E</span><b>S</b></div>
    {routes.length > 0 && <div className="city-route-caption"><Ambulance size={13}/>{activeRoutes.length ? 'AMBULANCE CORRIDOR' : 'SAMPLE ROUTE PREVIEW'} · DISPATCH → CENTRAL AVE</div>}
    <div className="city-map-scale"><span>0</span><i/><span>{mapScale}%</span></div>
  </div>
}
