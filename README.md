# TRAFFICX AI

TRAFFICX AI is a role-based smart mobility and emergency coordination prototype. It runs as a local web app with seeded demo data. Incident detection, agency alerts, dispatch, route prioritization and signal changes are simulations; no street hardware, camera feeds, hospitals, police services or dispatch providers are connected.

## Start the web app

```bash
npm install
npm run dev
```

Open the local Vite address shown in the terminal and sign in with one of the demo accounts. Every role has a separate username and password:

| Role | Username | Demo password |
| --- | --- | --- |
| System Administrator | `admin` | `Admin!26-demo` |
| Traffic Control Operator | `operator` | `Control!26-demo` |
| Traffic Police | `police` | `Police!26-demo` |
| Hospital | `hospital` | `Hospital!26-demo` |
| Emergency Dispatch | `dispatch` | `Dispatch!26-demo` |
| Technical & Cybersecurity | `security` | `Cyber!26-demo` |
| Management | `manager` | `Manager!26-demo` |

The **Management** account can reset or disable demo accounts in **Security & audit**. The temporary password is shown once in the on-screen confirmation. Demo state persists in the browser; **Reset demo** restores the seeded incidents, signals, messages, audit entries, and demo accounts.

## What works in the prototype

- Separate demo sign-in for each role, role-specific navigation, and action gating for System Administrator, Traffic Control Operator, Traffic Police, Hospital, Emergency Dispatch, Technical & Cybersecurity, and Management.
- Overview metrics, district flow chart, alert queue, intersection health and an interactive operations map.
- Incident search and status filters; human review confirmation; new operator reports.
- Simulated agency messages with per-message acknowledgements and a shared coordination inbox.
- Confirmed ambulance route simulation, green-priority visualization and cancellation.
- Signal state override previews gated to control operators and administrators.
- Local audit history, simulated system health, reduced-motion support and responsive mobile navigation.
- Animated vehicle movement and human-review detection cues on the map, N/E/S/W direction markers, map layer toggles and zoom, plus per-intersection signal phase animations.

Sensitive AI-assisted alerts are prompts for authorized human review. They should not be treated as definitive accusations or used for automated enforcement.

## Optional FastAPI starter

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --port 8000
```

The API provides in-memory demo endpoints at `/api/incidents`, `/api/messages`, `/api/signals`, `/api/corridors` and `/api/audit`, plus `/health`. Use `X-Demo-Role` to exercise role checks. This header is only a local prototype convenience, not authentication; the API resets its state on restart and must not be exposed as a production service.

## Supabase starter

`supabase/schema.sql` defines profiles, incidents, agency messages, signal state, emergency corridors, audit logs and initial row-level policies. Apply it only after reviewing the policies and deciding how trusted administrators provision role assignments. The included front end does not yet authenticate against Supabase. Its demo sign-in stores password hashes locally and is not a production authentication system. Copy `.env.example` to `.env.local` only when wiring a real deployment; keep service-role credentials on a trusted server and never put them in browser code.

## Production integrations

Real integrations require authorized agency agreements, secure identity and server-side permission checks, operational safety review, resilient communications, audit retention, privacy controls, human-confirmed fallback procedures and tested fail-safe behavior. This prototype intentionally has no live integration path.

## TrafficX AI product-help chat

The responsive TrafficX AI chat widget is available on the sign-in screen and role dashboards. It answers product and setup questions using a curated reference based on this README and the current app/API code. If the reference does not confirm an answer, the assistant is instructed to say so. Chat history stays in this browser. The mascot idles, blinks, and opens an animated laptop while preparing a reply.

The chat endpoint runs in FastAPI and calls OpenAI's Responses API from the server. The API key is read only from the server environment; it is not a Vite variable or browser value. The endpoint limits message size and request rate, accepts only user/assistant history, and requests that OpenAI not store the response. This is product support only; it cannot contact agencies or control hardware.

### Configure and run the AI chat locally

1. Install frontend dependencies once with npm install.
2. From the project root, create and activate a Python environment:
   python -m venv .venv
   source .venv/bin/activate
3. Install the FastAPI and OpenAI server dependencies with python -m pip install -r backend/requirements.txt.
4. Copy backend/.env.example to backend/.env and set OPENAI_API_KEY to your OpenAI API key. Keep backend/.env private and never prefix this key with VITE_.
5. In one terminal, start the API from the project root with python -m uvicorn backend.main:app --reload --port 8000.
6. In another terminal, start the web app with npm run dev.
7. Open the Vite URL shown in the terminal. Its development server forwards /api requests to FastAPI on port 8000.

OPENAI_MODEL in backend/.env is optional and defaults to gpt-6.2-astra. Without an API key, the chat shows a clear setup message. Public hosting needs a deployed server endpoint and server-side key; the local development proxy is not a production hosting configuration.

