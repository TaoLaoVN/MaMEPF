"""Vietnam scope is separate to avoid applying it silently to other MEP modules."""

from fastapi import APIRouter, HTTPException

from backend.adapters.vietnam.electrical_adapter import VietnamElectricalAdapter
from backend.engines.electrical.vietnam_sizing import calculate_vietnam_sizing
from backend.models.vietnam import VietnamSizingRequest

router = APIRouter(prefix="/vietnam", tags=["MaElectric — Điện Việt Nam"])


@router.get("/standards")
def standards():
    return VietnamElectricalAdapter().catalog()


@router.post("/cable-sizing")
def cable_sizing(request: VietnamSizingRequest):
    try:
        return calculate_vietnam_sizing(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
