"""FastAPI Solar PV Calculation Routes."""

from collections.abc import Callable
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.engines.solar import pv
from backend.models.solar import (
    BatteryRequest,
    DcCableRequest,
    PaybackRequest,
    PvSizingRequest,
    StringSizingRequest,
)

router = APIRouter(prefix="/solar", tags=["Solar PV"])


def _run(engine: Callable[[dict[str, Any]], dict[str, Any]], req: BaseModel) -> dict[str, Any]:
    try:
        return engine(req.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from e


@router.post("/pv-sizing", summary="PV system sizing from consumption and peak sun hours")
async def pv_sizing(req: PvSizingRequest) -> Any:
    return _run(pv.pv_sizing, req)


@router.post("/string-sizing", summary="PV string and inverter MPPT checks")
async def string_sizing(req: StringSizingRequest) -> Any:
    return _run(pv.string_sizing, req)


@router.post("/dc-cable", summary="PV DC cable voltage drop")
async def dc_cable(req: DcCableRequest) -> Any:
    return _run(pv.dc_cable, req)


@router.post("/battery", summary="Battery storage sizing")
async def battery(req: BatteryRequest) -> Any:
    return _run(pv.battery, req)


@router.post("/payback", summary="Simple payback of a PV system")
async def payback(req: PaybackRequest) -> Any:
    return _run(pv.payback, req)
