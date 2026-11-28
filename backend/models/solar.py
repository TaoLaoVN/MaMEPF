"""Pydantic models for Solar PV API endpoints."""

from pydantic import BaseModel, ConfigDict, Field


class _SolarRequest(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)


class PvSizingRequest(_SolarRequest):
    monthly_consumption_kwh: float = Field(gt=0)
    offset_pct: float = Field(gt=0, le=200)
    peak_sun_hours: float = Field(gt=0, le=8)
    performance_ratio: float = Field(gt=0, le=1)
    panel_wp: float = Field(gt=0)
    panel_area_m2: float = Field(gt=0)
    spacing_factor: float = Field(ge=1, le=4)
    available_area_m2: float = Field(ge=0)
    dc_ac_ratio: float = Field(gt=0, le=2)


class StringSizingRequest(_SolarRequest):
    module_voc_v: float = Field(gt=0)
    module_vmp_v: float = Field(gt=0)
    module_isc_a: float = Field(gt=0)
    module_imp_a: float = Field(gt=0)
    voc_temp_coeff_pct: float = Field(ge=-1, le=0)
    vmp_temp_coeff_pct: float = Field(ge=-1, le=0)
    isc_temp_coeff_pct: float = Field(ge=0, le=1)
    module_max_fuse_a: float = Field(gt=0)
    cell_temp_min_c: float = Field(ge=-50, le=60)
    cell_temp_max_c: float = Field(ge=0, le=100)
    inverter_max_dc_v: float = Field(gt=0)
    mppt_min_v: float = Field(gt=0)
    mppt_max_v: float = Field(gt=0)
    mppt_max_current_a: float = Field(gt=0)
    mppt_max_isc_a: float = Field(gt=0)
    modules_per_string: int = Field(ge=1, le=100)
    strings_per_mppt: int = Field(ge=1, le=50)


class DcCableRequest(_SolarRequest):
    current_a: float = Field(gt=0)
    voltage_v: float = Field(gt=0)
    length_m: float = Field(gt=0)
    cable_size_mm2: float = Field(gt=0)
    max_drop_pct: float = Field(gt=0, le=10)


class BatteryRequest(_SolarRequest):
    daily_backup_kwh: float = Field(gt=0)
    autonomy_days: float = Field(gt=0, le=30)
    depth_of_discharge: float = Field(gt=0, le=1)
    efficiency: float = Field(gt=0, le=1)
    battery_voltage_v: float = Field(gt=0)
    module_kwh: float = Field(gt=0)
    module_max_kw: float = Field(gt=0)
    peak_load_kw: float = Field(gt=0)


class PaybackRequest(_SolarRequest):
    system_kwp: float = Field(gt=0)
    specific_yield_kwh_kwp: float = Field(gt=0, le=2500)
    investment_million_vnd: float = Field(gt=0)
    self_consumption_pct: float = Field(ge=0, le=100)
    tariff_vnd_kwh: float = Field(ge=0)
    export_price_vnd_kwh: float = Field(ge=0)
    om_pct_per_year: float = Field(ge=0, le=20)
    degradation_pct_per_year: float = Field(ge=0, le=10)
    tariff_escalation_pct: float = Field(ge=0, le=30)
    analysis_years: int = Field(ge=1, le=40)
