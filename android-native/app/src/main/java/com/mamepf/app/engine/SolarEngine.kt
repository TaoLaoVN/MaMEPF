package com.mamepf.app.engine

import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

private val DC_CABLE_SIZES = listOf(2.5, 4.0, 6.0, 10.0, 16.0, 25.0, 35.0, 50.0, 70.0, 95.0)

/** Điện trở suất đồng ở nhiệt độ làm việc, Ω·mm²/m (IEC 60364-5-52, Phụ lục G). */
private const val RHO_CU = 0.0225

/** Làm tròn nửa lên; cùng công thức với bản TypeScript và Python. */
private fun round(value: Double, digits: Int): Double {
    val f = Math.pow(10.0, digits.toDouble())
    return floor(value * f + 0.5) / f
}

private fun ceilSafe(v: Double): Int = ceil(v - 1e-9).toInt()
private fun floorSafe(v: Double): Int = floor(v + 1e-9).toInt()

private val positive = Rng(gt = 0.0)
private val nonNegative = Rng(ge = 0.0)

/**
 * Hệ điện mặt trời, bản song sinh của `frontend/src/engines/solar.ts`.
 * Công cụ tính sơ bộ: hệ số mặc định là giả thiết của công cụ, chưa đối chiếu điều khoản tiêu chuẩn.
 */
class SolarEngine {
    fun pvSizing(body: Map<String, Any?>): Map<String, Any?> {
        val b = Body(body)
        val monthly = b.float("monthly_consumption_kwh", positive)
        val offset = b.float("offset_pct", Rng(gt = 0.0, le = 200.0))
        val psh = b.float("peak_sun_hours", Rng(gt = 0.0, le = 8.0))
        val pr = b.float("performance_ratio", Rng(gt = 0.0, le = 1.0))
        val panelWp = b.float("panel_wp", positive)
        val panelArea = b.float("panel_area_m2", positive)
        val spacing = b.float("spacing_factor", Rng(ge = 1.0, le = 4.0))
        val roof = b.float("available_area_m2", nonNegative)
        val dcAc = b.float("dc_ac_ratio", Rng(gt = 0.0, le = 2.0))

        val dailyTarget = monthly * 12 / 365 * offset / 100
        val requiredKwp = dailyTarget / (psh * pr)
        val panels = max(1, ceilSafe(requiredKwp * 1000 / panelWp))
        val kwp = panels * panelWp / 1000
        val areaNeeded = panels * panelArea * spacing
        val annual = kwp * psh * pr * 365
        val areaChecked = roof > 0
        val areaOk = !areaChecked || areaNeeded <= roof + 1e-9
        val maxPanels = if (areaChecked) floorSafe(roof / (panelArea * spacing)) else null

        val warnings = mutableListOf<String>()
        if (!areaChecked) warnings += "Chưa kiểm tra diện tích mái (đang để 0)."
        if (!areaOk) warnings += "Diện tích mái không đủ: chỉ lắp được khoảng $maxPanels tấm."
        warnings += "Giờ nắng đỉnh và hiệu suất hệ thống phải lấy theo vị trí, hướng và độ nghiêng thực tế."

        return mapOf(
            "status" to "success",
            "standard" to "Ước tính theo giờ nắng đỉnh (PSH) và hiệu suất hệ thống",
            "required_kwp" to round(requiredKwp, 2),
            "num_panels" to panels,
            "installed_kwp" to round(kwp, 2),
            "inverter_kw_ac" to round(kwp / dcAc, 2),
            "roof_area_needed_m2" to round(areaNeeded, 1),
            "area_checked" to areaChecked,
            "area_ok" to areaOk,
            "max_panels_on_roof" to maxPanels,
            "daily_yield_kwh" to round(annual / 365, 1),
            "monthly_yield_kwh" to round(annual / 12, 0),
            "annual_yield_kwh" to round(annual, 0),
            "coverage_pct" to round(annual / (monthly * 12) * 100, 1),
            "warnings" to warnings,
        )
    }

    fun stringSizing(body: Map<String, Any?>): Map<String, Any?> {
        val b = Body(body)
        val voc = b.float("module_voc_v", positive)
        val vmp = b.float("module_vmp_v", positive)
        val isc = b.float("module_isc_a", positive)
        val imp = b.float("module_imp_a", positive)
        val kVoc = b.float("voc_temp_coeff_pct", Rng(ge = -1.0, le = 0.0))
        val kVmp = b.float("vmp_temp_coeff_pct", Rng(ge = -1.0, le = 0.0))
        val kIsc = b.float("isc_temp_coeff_pct", Rng(ge = 0.0, le = 1.0))
        val maxFuse = b.float("module_max_fuse_a", positive)
        val tMin = b.float("cell_temp_min_c", Rng(ge = -50.0, le = 60.0))
        val tMax = b.float("cell_temp_max_c", Rng(ge = 0.0, le = 100.0))
        val maxDc = b.float("inverter_max_dc_v", positive)
        val mpptMin = b.float("mppt_min_v", positive)
        val mpptMax = b.float("mppt_max_v", positive)
        val mpptCurrent = b.float("mppt_max_current_a", positive)
        val mpptIsc = b.float("mppt_max_isc_a", positive)
        val modules = b.int("modules_per_string", Rng(ge = 1.0, le = 100.0))
        val strings = b.int("strings_per_mppt", Rng(ge = 1.0, le = 50.0))

        if (!(tMin < tMax)) throw CalcError("cell_temp_min_c: Nhiệt độ thấp nhất phải nhỏ hơn nhiệt độ cao nhất")
        if (!(mpptMin < mpptMax)) throw CalcError("mppt_min_v: Điện áp MPPT nhỏ nhất phải nhỏ hơn điện áp lớn nhất")
        if (!(vmp < voc)) throw CalcError("module_vmp_v: Vmp phải nhỏ hơn Voc")
        if (!(imp <= isc)) throw CalcError("module_imp_a: Imp không được lớn hơn Isc")

        val vocColdModule = voc * (1 + kVoc / 100 * (tMin - 25))
        val vmpHotModule = vmp * (1 + kVmp / 100 * (tMax - 25))
        val vmpColdModule = vmp * (1 + kVmp / 100 * (tMin - 25))
        val iscHot = isc * (1 + kIsc / 100 * (tMax - 25))
        if (!(vocColdModule > 0 && vmpHotModule > 0 && vmpColdModule > 0)) {
            throw CalcError("vmp_temp_coeff_pct: Hệ số nhiệt cho điện áp không hợp lệ ở dải nhiệt độ này")
        }

        val vocCold = vocColdModule * modules
        val vmpHot = vmpHotModule * modules
        val vmpCold = vmpColdModule * modules
        val operatingCurrent = imp * strings
        val shortCircuitCurrent = iscHot * strings

        val vocOk = vocCold <= maxDc + 1e-9
        val mpptLowOk = vmpHot >= mpptMin - 1e-9
        val mpptHighOk = vmpCold <= mpptMax + 1e-9
        val currentOk = operatingCurrent <= mpptCurrent + 1e-9
        val iscOk = shortCircuitCurrent <= mpptIsc + 1e-9

        val minModules = max(1, ceilSafe(mpptMin / vmpHotModule))
        val maxModules = floorSafe(min(maxDc / vocColdModule, mpptMax / vmpColdModule))
        val maxStrings = floorSafe(min(mpptCurrent / imp, mpptIsc / iscHot))

        val fuseRequired = strings >= 3
        val fuseMin = 1.5 * isc
        val fuseMax = min(2.4 * isc, maxFuse)

        val warnings = mutableListOf<String>()
        if (!vocOk) warnings += "Voc ở nhiệt độ thấp nhất vượt điện áp DC tối đa: có thể làm hỏng inverter. Giảm số tấm trong chuỗi."
        if (!mpptLowOk) warnings += "Vmp lúc pin nóng thấp hơn dải MPPT. Tăng số tấm trong chuỗi."
        if (!mpptHighOk) warnings += "Vmp lúc pin lạnh cao hơn dải MPPT. Giảm số tấm trong chuỗi."
        if (!currentOk) warnings += "Dòng làm việc vượt dòng tối đa của MPPT: inverter sẽ cắt giảm công suất. Giảm số chuỗi."
        if (!iscOk) warnings += "Dòng ngắn mạch vượt giới hạn của MPPT. Giảm số chuỗi."
        if (minModules > maxModules) warnings += "Không có số tấm mỗi chuỗi nào phù hợp với inverter này."
        if (fuseRequired && fuseMin > fuseMax) warnings += "Không có cỡ cầu chì chuỗi thỏa đồng thời 1,5·Isc và giới hạn cầu chì của tấm pin."
        warnings += "Đối chiếu thông số với datasheet tấm pin và inverter; chưa xét tấm hai mặt (bifacial)."

        return mapOf(
            "status" to "success",
            "standard" to "Tham khảo IEC 62548",
            "voc_cold_v" to round(vocCold, 1),
            "vmp_hot_v" to round(vmpHot, 1),
            "vmp_cold_v" to round(vmpCold, 1),
            "operating_current_a" to round(operatingCurrent, 2),
            "short_circuit_current_a" to round(shortCircuitCurrent, 2),
            "voc_ok" to vocOk,
            "mppt_low_ok" to mpptLowOk,
            "mppt_high_ok" to mpptHighOk,
            "current_ok" to currentOk,
            "isc_ok" to iscOk,
            "compliant" to (vocOk && mpptLowOk && mpptHighOk && currentOk && iscOk),
            "min_modules_per_string" to minModules,
            "max_modules_per_string" to maxModules,
            "max_strings_per_mppt" to maxStrings,
            "fuse_required" to fuseRequired,
            "fuse_min_a" to round(fuseMin, 1),
            "fuse_max_a" to round(fuseMax, 1),
            "warnings" to warnings,
        )
    }

    fun dcCable(body: Map<String, Any?>): Map<String, Any?> {
        val b = Body(body)
        val current = b.float("current_a", positive)
        val voltage = b.float("voltage_v", positive)
        val length = b.float("length_m", positive)
        val size = b.float("cable_size_mm2", positive)
        val limit = b.float("max_drop_pct", Rng(gt = 0.0, le = 10.0))

        val drop = 2 * length * current * RHO_CU / size
        val dropPct = drop / voltage * 100
        val minSize = 2 * length * current * RHO_CU / (voltage * limit / 100)
        val recommended = DC_CABLE_SIZES.firstOrNull { it >= minSize - 1e-9 }

        val warnings = mutableListOf<String>()
        if (recommended == null) warnings += "Vượt dải tiết diện của công cụ: chia nhỏ mạch hoặc nâng điện áp chuỗi."
        warnings += "Chỉ kiểm tra sụt áp. Chưa kiểm tra khả năng tải dòng của cáp PV theo nhiệt độ và cách lắp đặt."

        return mapOf(
            "status" to "success",
            "standard" to "Sụt áp DC, ρ đồng = 0,0225 Ω·mm²/m",
            "voltage_drop_v" to round(drop, 2),
            "voltage_drop_pct" to round(dropPct, 2),
            "voltage_drop_limit_pct" to limit,
            "compliant" to (dropPct <= limit + 1e-9),
            "power_loss_w" to round(drop * current, 1),
            "min_size_calc_mm2" to round(minSize, 2),
            "recommended_size_mm2" to recommended,
            "warnings" to warnings,
        )
    }

    fun battery(body: Map<String, Any?>): Map<String, Any?> {
        val b = Body(body)
        val daily = b.float("daily_backup_kwh", positive)
        val days = b.float("autonomy_days", Rng(gt = 0.0, le = 30.0))
        val dod = b.float("depth_of_discharge", Rng(gt = 0.0, le = 1.0))
        val eff = b.float("efficiency", Rng(gt = 0.0, le = 1.0))
        val voltage = b.float("battery_voltage_v", positive)
        val moduleKwh = b.float("module_kwh", positive)
        val moduleKw = b.float("module_max_kw", positive)
        val peak = b.float("peak_load_kw", positive)

        val required = daily * days / (dod * eff)
        val byEnergy = max(1, ceilSafe(required / moduleKwh))
        val byPower = max(1, ceilSafe(peak / moduleKw))
        val modules = max(byEnergy, byPower)
        val installed = modules * moduleKwh

        val warnings = mutableListOf<String>()
        if (byPower > byEnergy) warnings += "Số bộ pin do công suất đỉnh quyết định, không phải do dung lượng."
        warnings += "Kiểm tra dòng sạc/xả, số bộ ghép song song tối đa và khả năng tương thích inverter theo nhà sản xuất."

        return mapOf(
            "status" to "success",
            "standard" to "Cân bằng năng lượng và công suất",
            "required_capacity_kwh" to round(required, 2),
            "modules_by_energy" to byEnergy,
            "modules_by_power" to byPower,
            "num_modules" to modules,
            "installed_capacity_kwh" to round(installed, 2),
            "usable_energy_kwh" to round(installed * dod * eff, 2),
            "capacity_ah" to round(installed * 1000 / voltage, 0),
            "peak_discharge_current_a" to round(peak * 1000 / (voltage * eff), 1),
            "warnings" to warnings,
        )
    }

    fun payback(body: Map<String, Any?>): Map<String, Any?> {
        val b = Body(body)
        val kwp = b.float("system_kwp", positive)
        val specificYield = b.float("specific_yield_kwh_kwp", Rng(gt = 0.0, le = 2500.0))
        val investment = b.float("investment_million_vnd", positive)
        val selfUse = b.float("self_consumption_pct", Rng(ge = 0.0, le = 100.0))
        val tariff = b.float("tariff_vnd_kwh", nonNegative)
        val exportPrice = b.float("export_price_vnd_kwh", nonNegative)
        val om = b.float("om_pct_per_year", Rng(ge = 0.0, le = 20.0))
        val degradation = b.float("degradation_pct_per_year", Rng(ge = 0.0, le = 10.0))
        val escalation = b.float("tariff_escalation_pct", Rng(ge = 0.0, le = 30.0))
        val years = b.int("analysis_years", Rng(ge = 1.0, le = 40.0))

        val omCost = investment * om / 100
        val share = selfUse / 100
        var output = kwp * specificYield
        var price = tariff
        var cumulative = -investment
        var paybackYears: Double? = null
        var totalYield = 0.0
        var firstSaving = 0.0
        for (year in 1..years) {
            // Triệu đồng mỗi năm.
            val income = output * (share * price + (1 - share) * exportPrice) / 1e6
            val net = income - omCost
            if (year == 1) firstSaving = net
            if (paybackYears == null && net > 0 && cumulative + net >= 0) paybackYears = year - 1 - cumulative / net
            cumulative += net
            totalYield += output
            output *= 1 - degradation / 100
            price *= 1 + escalation / 100
        }

        val warnings = mutableListOf<String>()
        if (paybackYears == null) warnings += "Chưa hoàn vốn trong thời gian phân tích."
        warnings += "Giá điện, giá bán điện dư và suất đầu tư do bạn nhập; kiểm tra quy định hiện hành."
        warnings += "Chưa tính chiết khấu dòng tiền, lãi vay, thuế và chi phí thay inverter hoặc pin."

        return mapOf(
            "status" to "success",
            "standard" to "Hoàn vốn giản đơn, không chiết khấu",
            "first_year_yield_kwh" to round(kwp * specificYield, 0),
            "total_yield_kwh" to round(totalYield, 0),
            "first_year_net_million_vnd" to round(firstSaving, 2),
            "total_net_profit_million_vnd" to round(cumulative, 2),
            "payback_reached" to (paybackYears != null),
            "payback_years" to paybackYears?.let { round(it, 1) },
            "analysis_years" to years,
            "warnings" to warnings,
        )
    }
}
