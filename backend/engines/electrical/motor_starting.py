"""
Motor Starting Analysis Engine
Calculates starting current, running current, starting voltage drop,
and verifies against limits (typically <= 10-15% during starting).
Supports DOL, Star-Delta, Soft Starter, and VFD methods.
"""

from dataclasses import dataclass
from typing import Optional
import math

from ..adapters_factory import get_electrical_adapter


STARTING_METHODS = {
    "dol": {
        "name": "Khởi động trực tiếp (DOL)",
        "starting_current_factor": 6.0,
        "starting_power_factor": 0.35,
    },
    "star_delta": {
        "name": "Khởi động Sao - Tam giác (Y-Δ)",
        "starting_current_factor": 2.2,
        "starting_power_factor": 0.35,
    },
    "soft_starter": {
        "name": "Khởi động mềm (Soft Starter)",
        "starting_current_factor": 3.0,
        "starting_power_factor": 0.45,
    },
    "vfd": {
        "name": "Biến tần (VFD / Inverter)",
        "starting_current_factor": 1.1,
        "starting_power_factor": 0.85,
    },
}


@dataclass
class MotorStartingInput:
    region: str = "vietnam"
    sub_region: str = ""
    motor_kw: float = 30.0
    voltage_v: float = 380.0
    phases: int = 3
    power_factor: float = 0.85
    efficiency: float = 0.90
    starting_method: str = "dol"  # dol, star_delta, soft_starter, vfd
    cable_type: str = "XLPE_CU"
    conductor_size_mm2: float = 25.0
    cable_length_m: float = 50.0
    max_starting_vd_pct: float = 10.0  # Limit 10-15%
    max_running_vd_pct: float = 5.0     # Limit 3-5%


@dataclass
class MotorStartingResult:
    motor_kw: float = 0.0
    rated_current_a: float = 0.0
    starting_current_a: float = 0.0
    starting_method_name: str = ""
    starting_power_factor: float = 0.0
    cable_size_mm2: float = 0.0
    cable_length_m: float = 0.0
    running_vd_v: float = 0.0
    running_vd_pct: float = 0.0
    starting_vd_v: float = 0.0
    starting_vd_pct: float = 0.0
    starting_compliant: bool = True
    running_compliant: bool = True
    recommended_size_mm2: Optional[float] = None
    recommended_starting_vd_pct: Optional[float] = None
    standard_reference: str = ""


def calculate_motor_starting(inp: MotorStartingInput) -> MotorStartingResult:
    adapter = get_electrical_adapter(inp.region, inp.sub_region)
    method_info = STARTING_METHODS.get(inp.starting_method.lower(), STARTING_METHODS["dol"])

    # 1. Full load rated current (In)
    # P = sqrt(3) * V * I * cosphi * eta (3-phase)
    # P = V * I * cosphi * eta (1-phase)
    if inp.phases == 3:
        i_rated = (inp.motor_kw * 1000.0) / (math.sqrt(3) * inp.voltage_v * inp.power_factor * inp.efficiency)
    else:
        i_rated = (inp.motor_kw * 1000.0) / (inp.voltage_v * inp.power_factor * inp.efficiency)

    # 2. Starting current (Istart)
    k_start = method_info["starting_current_factor"]
    cos_phi_start = method_info["starting_power_factor"]
    i_start = i_rated * k_start

    # 3. Voltage drop
    # mV/(A.m) from adapter
    mv_am = adapter.get_voltage_drop_mv_am(inp.cable_type, inp.conductor_size_mm2, inp.phases)

    # Running voltage drop
    vd_run_v = (i_rated * inp.cable_length_m * mv_am) / 1000.0
    vd_run_pct = (vd_run_v / inp.voltage_v) * 100.0

    # Starting voltage drop (adjusted for lower cosphi during start if using R/X approximation)
    # Since adapter gives mV/A/m at rated cosphi, starting vd can be approximated directly with Istart
    vd_start_v = (i_start * inp.cable_length_m * mv_am) / 1000.0
    vd_start_pct = (vd_start_v / inp.voltage_v) * 100.0

    starting_compliant = vd_start_pct <= inp.max_starting_vd_pct
    running_compliant = vd_run_pct <= inp.max_running_vd_pct

    res = MotorStartingResult(
        motor_kw=inp.motor_kw,
        rated_current_a=round(i_rated, 2),
        starting_current_a=round(i_start, 2),
        starting_method_name=method_info["name"],
        starting_power_factor=cos_phi_start,
        cable_size_mm2=inp.conductor_size_mm2,
        cable_length_m=inp.cable_length_m,
        running_vd_v=round(vd_run_v, 2),
        running_vd_pct=round(vd_run_pct, 2),
        starting_vd_v=round(vd_start_v, 2),
        starting_vd_pct=round(vd_start_pct, 2),
        starting_compliant=starting_compliant,
        running_compliant=running_compliant,
        standard_reference=f"TCVN 7447 / IEC 60364 & TCVN 6627 (Động cơ điện quay)",
    )

    # Upsize recommendation if non-compliant
    if not starting_compliant or not running_compliant:
        sizes = adapter.get_standard_cable_sizes()
        for s in [x for x in sizes if x > inp.conductor_size_mm2]:
            mv_s = adapter.get_voltage_drop_mv_am(inp.cable_type, s, inp.phases)
            new_run_pct = ((i_rated * inp.cable_length_m * mv_s) / 1000.0 / inp.voltage_v) * 100.0
            new_start_pct = ((i_start * inp.cable_length_m * mv_s) / 1000.0 / inp.voltage_v) * 100.0
            if new_run_pct <= inp.max_running_vd_pct and new_start_pct <= inp.max_starting_vd_pct:
                res.recommended_size_mm2 = s
                res.recommended_starting_vd_pct = round(new_start_pct, 2)
                break

    return res
