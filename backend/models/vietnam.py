"""Strict, finite inputs for the supported Vietnam electrical design envelope."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class VietnamSizingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    load_kw: float = Field(gt=0, le=1000)
    phases: Literal[1, 3] = 3
    voltage_v: float = Field(default=380, ge=100, le=1000)
    power_factor: float = Field(default=0.85, ge=0.1, le=1)
    demand_factor: float = Field(default=1, gt=0, le=1)
    cable_type: Literal["PVC_CU", "XLPE_CU", "PVC_AL", "XLPE_AL"] = "XLPE_CU"
    installation_method: Literal["A1", "A2", "B1", "B2", "C", "D1", "D2", "E", "F_TREFOIL", "F_FLAT", "G_HORIZONTAL", "G_VERTICAL"] = "C"
    cable_length_m: float = Field(default=30, gt=0, le=10000)
    ambient_temp_c: float = Field(default=30, ge=10, le=80)
    num_grouped_circuits: int = Field(default=1, ge=1, le=9, strict=True)
    circuit_type: Literal["power", "lighting"] = "power"
    upstream_voltage_drop_pct: float = Field(default=0, ge=0, le=100)
    max_voltage_drop_pct: float | None = Field(default=None, gt=0, le=5)
    resistivity_ohm_mm2_m: float | None = Field(default=None, ge=0.0175, le=0.04)
    reactance_ohm_km: float = Field(default=0.08, ge=0, le=2)
    breaker_rating_a: float | None = Field(default=None, ge=1, le=630)
    breaker_i2_factor: float | None = Field(default=None, ge=1, le=3)
    fault_current_ka: float | None = Field(default=None, gt=0, le=100)
    breaking_capacity_ka: float | None = Field(default=None, gt=0, le=200)
    protection_trip_time_s: float | None = Field(default=None, gt=0, le=5)
    third_harmonic_pct: float | None = Field(default=None, ge=0, le=100)
    parallel_runs: int = Field(default=1, ge=1, le=6, strict=True)
    earthing_system: Literal["TN", "TT"] | None = None
    circuit_role: Literal["final", "distribution"] = "final"
    fault_loop_zs_ohm: float | None = Field(default=None, gt=0, le=1000)
    protection_ia_a: float | None = Field(default=None, gt=0, le=100000)
    rcd_idn_ma: float | None = Field(default=None, gt=0, le=1000)
    earth_resistance_ra_ohm: float | None = Field(default=None, gt=0, le=10000)
    pe_size_mm2: float | None = Field(default=None, gt=0, le=630)
