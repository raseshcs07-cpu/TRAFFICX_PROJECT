"""TRAFFICX AI prototype API.

All state is in memory and resets when this process restarts. It does not
connect to cameras, hospitals, police, dispatch services, or signal hardware.
"""
from datetime import datetime, timezone
from enum import Enum
from typing import Literal
from uuid import uuid4

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.trafficx_chat import router as trafficx_chat_router


class Role(str, Enum):
    ADMIN = "System Administrator"
    CONTROL = "Traffic Control Operator"
    POLICE = "Traffic Police"
    HOSPITAL = "Hospital"
    DISPATCH = "Emergency Dispatch"
    SECURITY = "Technical & Cybersecurity"
    MANAGEMENT = "Management"


app = FastAPI(title="TRAFFICX AI Demo API", version="0.1.0", description="Local, simulated operations API. No external systems are connected.")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Content-Type", "X-Demo-Role"],
)
app.include_router(trafficx_chat_router)

now = lambda: datetime.now(timezone.utc).isoformat()
incidents: dict[str, dict] = {
    "TX-2048": {"id": "TX-2048", "category": "Road accident", "title": "Possible collision detected", "severity": "Critical", "location": "MG Road · Junction 04", "status": "Needs verification", "agencies": ["Traffic Control", "Traffic Police", "City Hospital"], "created_at": now()},
    "TX-2047": {"id": "TX-2047", "category": "Unsafe driving", "title": "Possible unsafe driving pattern", "severity": "High", "location": "Airport Link · Sector 2", "status": "Verified", "agencies": ["Traffic Control", "Traffic Police"], "created_at": now()},
}
messages: dict[str, dict] = {}
signals: dict[str, dict] = {
    "J-04": {"id": "J-04", "name": "MG Road & 5th Ave", "state": "GREEN", "flow": 82},
    "J-08": {"id": "J-08", "name": "Ring Road North", "state": "AMBER", "flow": 68},
}
audit: list[dict] = []
corridors: dict[str, dict] = {}


class ReportIn(BaseModel):
    title: str = Field(min_length=3, max_length=140)
    category: str = Field(max_length=50)
    location: str = Field(min_length=3, max_length=160)
    severity: Literal["Critical", "High", "Medium", "Low"] = "Medium"


class OverrideIn(BaseModel):
    state: Literal["GREEN", "AMBER", "RED"]


def actor_role(raw_role: str | None) -> Role:
    try:
        return Role(raw_role or Role.CONTROL.value)
    except ValueError as exc:
        raise HTTPException(status_code=403, detail="Unknown demo role") from exc


def require(role: Role, allowed: set[Role]) -> None:
    if role not in allowed:
        raise HTTPException(status_code=403, detail="This role cannot perform that action")


def record(role: Role, action: str, detail: str) -> None:
    audit.insert(0, {"id": f"AU-{uuid4().hex[:8]}", "action": action, "detail": detail, "actor": role.value, "created_at": now()})


def get_incident(incident_id: str) -> dict:
    incident = incidents.get(incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident


@app.get("/health")
def health():
    return {"status": "ok", "mode": "simulation", "integrations": "disabled"}


@app.get("/api/incidents")
def list_incidents():
    return list(incidents.values())


@app.post("/api/incidents", status_code=201)
def create_incident(payload: ReportIn, x_demo_role: str | None = Header(default=None)):
    role = actor_role(x_demo_role)
    require(role, {Role.ADMIN, Role.CONTROL, Role.DISPATCH})
    incident_id = f"TX-{2050 + len(incidents)}"
    incident = {"id": incident_id, **payload.model_dump(), "status": "Needs verification", "agencies": ["Traffic Control", "Traffic Police"], "created_at": now()}
    incidents[incident_id] = incident
    record(role, "Incident report created", incident_id)
    return incident


@app.post("/api/incidents/{incident_id}/verify")
def verify_incident(incident_id: str, x_demo_role: str | None = Header(default=None)):
    role = actor_role(x_demo_role)
    require(role, {Role.ADMIN, Role.CONTROL, Role.POLICE, Role.DISPATCH})
    incident = get_incident(incident_id)
    incident.update(status="Verified", verified_by=role.value, verified_at=now())
    record(role, "Human review completed", f"{incident_id} marked verified")
    return incident


@app.post("/api/incidents/{incident_id}/alerts")
def send_agency_alerts(incident_id: str, x_demo_role: str | None = Header(default=None)):
    role = actor_role(x_demo_role)
    require(role, {Role.ADMIN, Role.CONTROL, Role.DISPATCH})
    incident = get_incident(incident_id)
    if incident["status"] == "Needs verification":
        raise HTTPException(status_code=409, detail="Human verification is required before sending alerts")
    created = []
    for agency in incident["agencies"]:
        message = {"id": f"MSG-{uuid4().hex[:8]}", "incident_id": incident_id, "agency": agency, "status": "Awaiting acknowledgement", "created_at": now()}
        messages[message["id"]] = message
        created.append(message)
    record(role, "Agency alert sent", f"{incident_id} · {len(created)} simulated notifications")
    return {"simulation": True, "messages": created}


@app.post("/api/messages/{message_id}/acknowledge")
def acknowledge(message_id: str, x_demo_role: str | None = Header(default=None)):
    role = actor_role(x_demo_role)
    message = messages.get(message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    message.update(status="Acknowledged", acknowledged_by=role.value, acknowledged_at=now())
    record(role, "Agency acknowledgement", f"{message['agency']} acknowledged {message['incident_id']}")
    return message


@app.post("/api/incidents/{incident_id}/dispatch")
def dispatch(incident_id: str, x_demo_role: str | None = Header(default=None)):
    role = actor_role(x_demo_role)
    require(role, {Role.ADMIN, Role.CONTROL, Role.DISPATCH})
    incident = get_incident(incident_id)
    if incident["status"] == "Needs verification":
        raise HTTPException(status_code=409, detail="Human verification is required before dispatch")
    incident["status"] = "Responding"
    corridor = {"id": f"COR-{uuid4().hex[:7]}", "incident_id": incident_id, "destination": incident["location"], "eta_minutes": 4, "status": "En route", "simulation": True}
    corridors[corridor["id"]] = corridor
    record(role, "Ambulance corridor simulated", f"{incident_id} · {incident['location']}")
    return corridor


@app.post("/api/corridors/{corridor_id}/cancel")
def cancel_corridor(corridor_id: str, x_demo_role: str | None = Header(default=None)):
    role = actor_role(x_demo_role)
    require(role, {Role.ADMIN, Role.CONTROL, Role.DISPATCH})
    corridor = corridors.get(corridor_id)
    if not corridor:
        raise HTTPException(status_code=404, detail="Corridor not found")
    corridor["status"] = "Cancelled"
    record(role, "Corridor cancelled", corridor_id)
    return corridor


@app.get("/api/signals")
def list_signals():
    return list(signals.values())


@app.patch("/api/signals/{signal_id}")
def override_signal(signal_id: str, payload: OverrideIn, x_demo_role: str | None = Header(default=None)):
    role = actor_role(x_demo_role)
    require(role, {Role.ADMIN, Role.CONTROL})
    signal = signals.get(signal_id)
    if not signal:
        raise HTTPException(status_code=404, detail="Signal not found")
    previous = signal["state"]
    signal["state"] = payload.state
    record(role, "Manual signal override preview", f"{signal_id} · {previous} → {payload.state}")
    return {**signal, "simulation": True}


@app.get("/api/messages")
def list_messages():
    return list(messages.values())


@app.get("/api/audit")
def list_audit(x_demo_role: str | None = Header(default=None)):
    role = actor_role(x_demo_role)
    require(role, {Role.ADMIN, Role.SECURITY})
    return audit[:100]


@app.get("/api/corridors")
def list_corridors():
    return list(corridors.values())
