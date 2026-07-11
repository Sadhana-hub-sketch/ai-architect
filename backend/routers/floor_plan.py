import os
import json
 
import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
 
import crud
import schemas
from database import get_db
 
 
router = APIRouter(
    prefix="/floor-plans",
    tags=["2D Floor Plans"],
)
 
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
 
SYSTEM_PROMPT = (
    "You are an architectural planning assistant. Given a plain-language "
    "description of a living or working space, respond with ONLY a JSON "
    "object (no markdown fences, no commentary) with exactly these keys: "
    '"plan_title" (short string), "room_count" (integer), '
    '"total_area" (string, e.g. "1800 sq.ft"), '
    '"design_notes" (string, 3-5 sentences covering rooms, zoning, '
    'circulation, ventilation), "ai_summary" (string, 2-3 sentence '
    "high-level planning summary)."
)
 
 
class FloorPlanGenerateRequest(BaseModel):
    description: str
 
 
@router.post("/generate")
async def generate_floor_plan(payload: FloorPlanGenerateRequest):
    if not GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY is not configured")
 
    if not payload.description or not payload.description.strip():
        raise HTTPException(status_code=400, detail="description is required")
 
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            response = await client.post(
                GROQ_API_URL,
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "llama-3.3-70b-versatile",
                    "messages": [
                        {"role": "system", "content": SYSTEM_PROMPT},
                        {"role": "user", "content": payload.description},
                    ],
                    "temperature": 0.7,
                    "response_format": {"type": "json_object"},
                },
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=502, detail=f"Could not reach Groq API: {exc}"
            )
 
    if response.status_code != 200:
        raise HTTPException(
            status_code=502,
            detail=f"Groq API returned {response.status_code}: {response.text}",
        )
 
    data = response.json()
 
    try:
        content = data["choices"][0]["message"]["content"]
        generated = json.loads(content)
    except (KeyError, IndexError, json.JSONDecodeError):
        raise HTTPException(
            status_code=502, detail="Groq returned an unexpected response format"
        )
 
    return generated
 
 
@router.get("/")
def read_floor_plans(db: Session = Depends(get_db)):
    floor_plans = crud.get_floor_plans(db)
 
    return {
        "total": len(floor_plans),
        "floor_plans": floor_plans,
    }
 
 
@router.get("/{floor_plan_id}", response_model=schemas.FloorPlanResponse)
def read_floor_plan_by_id(
    floor_plan_id: int,
    db: Session = Depends(get_db),
):
    floor_plan = crud.get_floor_plan_by_id(db, floor_plan_id)
 
    if not floor_plan:
        raise HTTPException(
            status_code=404,
            detail="Floor plan not found",
        )
 
    return floor_plan
 
 
@router.post("/", response_model=schemas.FloorPlanResponse)
def create_new_floor_plan(
    floor_plan_data: schemas.FloorPlanCreate,
    db: Session = Depends(get_db),
):
    return crud.create_floor_plan(db, floor_plan_data)
 
 
@router.put("/{floor_plan_id}", response_model=schemas.FloorPlanResponse)
def update_existing_floor_plan(
    floor_plan_id: int,
    floor_plan_data: schemas.FloorPlanUpdate,
    db: Session = Depends(get_db),
):
    floor_plan = crud.update_floor_plan(
        db,
        floor_plan_id,
        floor_plan_data,
    )
 
    if not floor_plan:
        raise HTTPException(
            status_code=404,
            detail="Floor plan not found",
        )
 
    return floor_plan
 
 
@router.delete("/{floor_plan_id}")
def delete_existing_floor_plan(
    floor_plan_id: int,
    db: Session = Depends(get_db),
):
    floor_plan = crud.delete_floor_plan(db, floor_plan_id)
 
    if not floor_plan:
        raise HTTPException(
            status_code=404,
            detail="Floor plan not found",
        )
 
    return {
        "message": "Floor plan deleted successfully",
    }
 