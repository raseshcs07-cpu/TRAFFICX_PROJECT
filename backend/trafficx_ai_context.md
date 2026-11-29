# Verified TrafficX product reference for the support assistant

## Product and operating mode
TRAFFICX AI is a local role-based smart mobility and emergency-coordination prototype. Its city, incidents, traffic, messages, corridors, and audit activity are demo data. No live camera, road sensor, traffic signal, police service, hospital, or dispatch service is connected. AI-assisted incident alerts require human review and are not definitive accusations.

## Confirmed application features
- Separate demo sign-in and role-specific navigation for System Administrator, Traffic Control Operator, Traffic Police, Hospital, Emergency Dispatch, Technical & Cybersecurity, and Management.
- Overview metrics, incident monitoring and search, interactive city map, signal phase preview, simulated emergency corridor, and in-app agency coordination.
- Roles have different permissions for incident review, acknowledgements, simulated agency alerts, reports, signal previews, and dispatch.
- The map shows simulated roads, north/east/south/west orientation, intersections, traffic lights, cameras, vehicles, and route animations.
- Demo actions are recorded in local browser audit history. The front end persists demo data in browser localStorage.
- System Administrator and Management can manage demo accounts from Security & audit. This is not production authentication or server-side permission enforcement.

## Demo accounts documented in README
These credentials are for the local prototype only:
- System Administrator: admin / Admin!26-demo
- Traffic Control Operator: operator / Control!26-demo
- Traffic Police: police / Police!26-demo
- Hospital: hospital / Hospital!26-demo
- Emergency Dispatch: dispatch / Dispatch!26-demo
- Technical & Cybersecurity: security / Cyber!26-demo
- Management: manager / Manager!26-demo

## Local setup
Start the front end with npm install followed by npm run dev. Open the local URL shown by Vite.
The optional FastAPI demo API uses Python 3, a virtual environment, backend/requirements.txt, and uvicorn backend.main:app --reload --port 8000. Its demo operations data is in memory and resets when that process restarts.
The AI help widget requires the FastAPI server plus OPENAI_API_KEY set for that server. The key belongs in backend/.env and must never be placed in browser code or a VITE_ variable. OPENAI_MODEL is optional. The Vite development server proxies /api requests to FastAPI on port 8000.

## Existing API and integration limits
The FastAPI demo API provides /health, /api/incidents, /api/messages, /api/signals, /api/corridors, and /api/audit routes. Its X-Demo-Role header is only a local convenience and is not authentication.
supabase/schema.sql is a starter schema. The included front end does not authenticate against Supabase.
Real hardware, agency, camera, emergency-service, and signal integrations are not present. Production use would require authorized integrations, trusted authentication and server-side role enforcement, privacy controls, human confirmation, and tested fail-safe behavior.
