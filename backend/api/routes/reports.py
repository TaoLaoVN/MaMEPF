"""
MaMEPF Reports Route
======================
Generates structured engineering calculation reports in JSON format,
suitable for rendering as PDF, Excel, or HTML documents.

For PDF export, use /api/reports/pdf-data to get formatted data.
"""

from datetime import datetime
from typing import Any, List, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from slowapi import Limiter
from slowapi.util import get_remote_address

router = APIRouter(prefix="/reports", tags=["Engineering Reports"])

limiter = Limiter(key_func=get_remote_address)

_VI_MONTHS = ["", "tháng 1", "tháng 2", "tháng 3", "tháng 4", "tháng 5", "tháng 6",
              "tháng 7", "tháng 8", "tháng 9", "tháng 10", "tháng 11", "tháng 12"]


def _vi_date(d: datetime) -> str:
    return f"ngày {d.day:02d} {_VI_MONTHS[d.month]} năm {d.year}"


# ─── Request models ───────────────────────────────────────────────────────────

class ReportMetadata(BaseModel):
    project_name: str = ""
    project_number: str = ""
    client: str = ""
    location: str = ""
    prepared_by: str = ""
    checked_by: str = ""
    approved_by: str = ""
    revision: str = "P1"
    date: Optional[str] = None
    discipline: str = "MEP"
    region: str = "gcc"
    report_title: str = "Báo cáo tính toán kỹ thuật"


class CalculationEntry(BaseModel):
    section: str = ""
    reference: str = ""
    description: str = ""
    result_summary: dict = {}   # Key-value pairs from any calculation endpoint
    standard: str = ""
    compliant: bool = True
    notes: str = ""


class CalculationReportRequest(BaseModel):
    metadata: ReportMetadata
    calculations: List[CalculationEntry] = []
    include_appendix: bool = True


REGIONAL_STANDARDS_HEADER = {
    "gcc": {
        "authority": "Hội đồng Hợp tác Vùng Vịnh — UAE / Ả Rập Xê Út / Qatar / Kuwait",
        "primary_standard": "BS 7671:2018+A2:2022 / IEC 60364",
        "energy_code": "Quy chuẩn công trình xanh DEWA / Xếp hạng Estidama Pearl",
    },
    "europe": {
        "authority": "Vương quốc Anh & châu Âu",
        "primary_standard": "BS 7671:2018+A2:2022 / EN 60204",
        "energy_code": "Building Regulations Part L / EN ISO 52016",
    },
    "india": {
        "authority": "Ấn Độ — Cục Tiêu chuẩn Ấn Độ (BIS)",
        "primary_standard": "IS 732:2019 / IS 3961 / NBC 2016",
        "energy_code": "ECBC 2017 / Xếp hạng BEE Star",
    },
    "australia": {
        "authority": "Úc / New Zealand",
        "primary_standard": "AS/NZS 3000:2018 / AS/NZS 3008.1.1:2017",
        "energy_code": "NCC 2022 Section J / NatHERS",
    },
    "vietnam": {
        "authority": "Việt Nam — Bộ Xây dựng / Bộ Khoa học và Công nghệ",
        "primary_standard": "TCVN 7447-5-52:2010 / TCVN 7447-4-43:2010 / TCXD (QCVN 06:2022/BXD — PCCC)",
        "energy_code": "QCVN 09:2017/BXD (công trình sử dụng năng lượng hiệu quả)",
    },
}

DISCLAIMER = (
    "Báo cáo tính toán này được lập bằng MaMEPF — bộ công cụ tính toán kỹ thuật MEP mã nguồn mở. "
    "Toàn bộ phép tính dựa trên các tiêu chuẩn khu vực được nêu trong báo cáo. "
    "Kỹ sư chịu trách nhiệm chính phải kiểm chứng mọi dữ liệu đầu vào, giả định và kết quả "
    "theo điều kiện cụ thể của dự án và các tiêu chuẩn áp dụng. Báo cáo này không phải "
    "là sự thay thế cho nhận định nghề của kỹ sư chuyên môn."
)


@router.post("/calculation-report", summary="Generate Calculation Report Data")
@limiter.limit("10/minute")
async def calculation_report(request: Request, req: CalculationReportRequest) -> Any:
    """
    Compile all calculation entries into a structured report payload.
    The response can be rendered as PDF, Excel, or HTML.
    """
    try:
        now = req.metadata.date or _vi_date(datetime.now())
        region_info = REGIONAL_STANDARDS_HEADER.get(req.metadata.region, REGIONAL_STANDARDS_HEADER["gcc"])

        # Summary statistics
        total = len(req.calculations)
        passed = sum(1 for c in req.calculations if c.compliant)
        failed = total - passed

        # Group by section
        sections = {}
        for calc in req.calculations:
            sec = calc.section or "Chung"
            if sec not in sections:
                sections[sec] = []
            sections[sec].append({
                "reference": calc.reference,
                "description": calc.description,
                "standard": calc.standard,
                "compliant": calc.compliant,
                "result_summary": calc.result_summary,
                "notes": calc.notes,
            })

        appendix = None
        if req.include_appendix:
            appendix = {
                "standards_references": region_info,
                "calculation_methodology": {
                    "cable_sizing": "IEC 60364-5-52 / BS 7671 Phụ lục 4 — chọn dòng định mức có áp dụng hệ số hiệu chỉnh nhiệt độ môi trường và bó cáp",
                    "voltage_drop": "BS 7671 Phụ lục 12 / IEC 60364-5-52 — phương pháp mV/A/m",
                    "short_circuit": "IEC 60909-0:2016 — phương pháp tổng trở thành phần đối xứng",
                    "lighting": "CIE 97:2005 Phương pháp thông lượng — độ rọi duy trì Em với hệ số sử dụng UF và hệ số tổn thất ánh sáng LLF",
                    "cooling_load": "ASHRAE Handbook Fundamentals — Phương pháp cân bằng nhiệt gồm bức xạ mặt trời, dẫn nhiệt và tải trong nhà",
                    "duct_sizing": "ASHRAE HVAC Systems and Equipment — Phương pháp ma sát đơn vị",
                    "pipe_sizing": "BS EN 806-3 — phương pháp xác suất theo đơn vị xả (Loading Unit)",
                    "sprinkler": "BS EN 12845 / NFPA 13 — tính thủy lực theo phương pháp vùng thiết kế",
                    "generator": "ISO 8528-1 — hệ số giảm định mức theo độ cao và nhiệt độ môi trường",
                    "ups": "IEC 62040-1/3 — thời gian tự vận hành của ắc quy theo phương trình Peukert",
                    "pf_correction": "IEC 60831-1 — công suất phản kháng cảm Q_c = P(tan φ₁ − tan φ₂)",
                },
                "software": {
                    "name": "MaMEPF",
                    "version": "0.4.0",
                    "license": "MIT",
                },
                "disclaimer": DISCLAIMER,
            }

        return {
            "status": "success",
            "report": {
                "metadata": {
                    "project_name": req.metadata.project_name,
                    "project_number": req.metadata.project_number,
                    "client": req.metadata.client,
                    "location": req.metadata.location,
                    "prepared_by": req.metadata.prepared_by,
                    "checked_by": req.metadata.checked_by,
                    "approved_by": req.metadata.approved_by,
                    "revision": req.metadata.revision,
                    "date": now,
                    "discipline": req.metadata.discipline,
                    "region": req.metadata.region,
                    "report_title": req.metadata.report_title,
                },
                "region_info": region_info,
                "summary": {
                    "total_calculations": total,
                    "calculations_passed": passed,
                    "calculations_failed": failed,
                    "overall_compliant": failed == 0,
                },
                "sections": sections,
                "appendix": appendix,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/templates", summary="List Report Templates (GET)")
async def list_templates() -> Any:
    """Return available report templates."""
    return {
        "templates": [
            {
                "id": "electrical_full",
                "name": "Báo cáo tính toán điện đầy đủ",
                "sections": ["Tính chọn tiết diện cáp", "Sụt áp", "Nhu cầu điện tối đa", "Ngắn mạch",
                             "Chiếu sáng", "Bù công suất phản kháng", "Chọn máy phát",
                             "Chọn UPS", "Bảng tủ phân phối"],
                "standards": ["BS 7671", "IEC 60364", "IS 732", "AS/NZS 3000"],
            },
            {
                "id": "mechanical_full",
                "name": "Báo cáo tính toán HVAC/Cơ khí đầy đủ",
                "sections": ["Tải lạnh", "Chọn tiết diện ống gió", "Thông gió"],
                "standards": ["ASHRAE 62.1", "CIBSE Guide A", "NBC 2016 Part 8", "AS 1668.2"],
            },
            {
                "id": "plumbing_fire",
                "name": "Báo cáo nước & PCCC",
                "sections": ["Chọn tiết diện ống nước", "Hệ thống Sprinkler", "Máy bơm PCCC"],
                "standards": ["BS EN 806", "BS EN 12845", "NFPA 13", "AS 3500", "AS 2118"],
            },
            {
                "id": "mep_summary",
                "name": "Tổng hợp thiết kế MEP (tất cả các ngành)",
                "sections": ["Tổng hợp điện", "Tổng hợp HVAC", "Tổng hợp nước",
                             "Tổng hợp PCCC", "Tổng hợp dự toán"],
                "standards": ["Tổng hợp theo khu vực — xem phần phụ lục"],
            },
        ],
        "output_formats": ["json", "pdf", "excel", "html"],
        "note": "Dùng POST /api/reports/calculation-report để tạo báo cáo với dữ liệu tính toán của bạn.",
    }


@router.get("/standards-data", summary="Embedded Standards Data Reference (GET)")
async def standards_data() -> Any:
    """Return key engineering data tables embedded in MaMEPF."""
    return {
        "cable_standards": {
            "gcc_europe": {
                "standard": "BS 7671:2018+A2:2022",
                "table": "4D5A (XLPE Cu) / 4D2A (PVC Cu)",
                "correction_factors": "Table 4B1 (temp) / Table 4C1 (grouping)",
                "reference_temp_air": "30°C (XLPE), 30°C (PVC)",
                "reference_temp_ground": "20°C",
            },
            "india": {
                "standard": "IS 3961:2011 Part 2 / IS 7098:2011 Part 1",
                "cable_type": "FRLS XLPE mandatory per NBC 2016 Part 4 Cl. 4.2",
                "reference_temp_air": "30°C",
            },
            "australia": {
                "standard": "AS/NZS 3008.1.1:2017",
                "cable_type": "X-90 XLPE preferred (90°C)",
                "reference_temp_air": "25°C",
                "earthing": "MEN (TN-CS)",
            },
        },
        "voltage_drop_limits": {
            "gcc_dewa": {"lighting": "3%", "power": "4%"},
            "gcc_addc": {"lighting": "3%", "power": "5%"},
            "gcc_kahramaa": {"lighting": "3%", "power": "5%"},
            "gcc_sec": {"lighting": "2.5%", "power": "4%"},
            "europe": {"lighting": "3%", "power": "5%"},
            "india": {"lighting": "2.5%", "power": "5%"},
            "australia": {"total": "5%"},
            "standard_ref": "BS 7671 Appendix 12 / IS 732 Sec 6 / AS/NZS 3000 Cl. 3.6",
        },
        "sprinkler_design_densities": {
            "LH": {"density_mm_min": 2.25, "design_area_m2": 84, "standard": "BS EN 12845 Table 3"},
            "OH1": {"density_mm_min": 5.0, "design_area_m2": 72, "standard": "BS EN 12845 Table 3"},
            "OH2": {"density_mm_min": 5.0, "design_area_m2": 144, "standard": "BS EN 12845 Table 3"},
            "EH1": {"density_mm_min": 7.5, "design_area_m2": 260, "standard": "BS EN 12845 Table 3"},
            "EH2": {"density_mm_min": 12.5, "design_area_m2": 260, "standard": "BS EN 12845 Table 3"},
        },
        "transformer_standard_ratings_kva": [
            25, 50, 100, 160, 200, 250, 315, 400, 500, 630, 800,
            1000, 1250, 1600, 2000, 2500, 3150, 4000
        ],
    }
