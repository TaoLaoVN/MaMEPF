import { CalcError } from "./errors.ts";
import {
  cableSizing,
  generatorSizing,
  lighting,
  maximumDemand,
  motorStarting,
  panelSchedule,
  pfCorrection,
  shortCircuit,
  upsSizing,
  voltageDrop,
} from "./electrical.ts";
import { firePump, fireTank, sprinkler, standpipe } from "./fire.ts";
import { coolingLoad, ductSizing, heatingLoad, ventilation } from "./mechanical.ts";
import {
  drainageSizing,
  hotWaterSystem,
  pipeSizing,
  plumbingTankSizing,
  pumpSizing,
  rainwaterHarvesting,
} from "./plumbing.ts";
import { battery, dcCable, payback, pvSizing, stringSizing } from "./solar.ts";
import { vietnamCableSizing, vietnamStandards } from "./vietnam.ts";

type Body = Record<string, unknown>;
type Handler = (body: Body) => unknown;

const POST: Record<string, Handler> = {
  "/api/electrical/cable-sizing": cableSizing,
  "/api/electrical/voltage-drop": voltageDrop,
  "/api/electrical/motor-starting": motorStarting,
  "/api/electrical/maximum-demand": maximumDemand,
  "/api/electrical/short-circuit": shortCircuit,
  "/api/electrical/lighting": lighting,
  "/api/electrical/pf-correction": pfCorrection,
  "/api/electrical/generator-sizing": generatorSizing,
  "/api/electrical/ups-sizing": upsSizing,
  "/api/electrical/panel-schedule": panelSchedule,
  "/api/vietnam/cable-sizing": vietnamCableSizing,
  "/api/mechanical/cooling-load": coolingLoad,
  "/api/mechanical/duct-sizing": ductSizing,
  "/api/mechanical/heating-load": heatingLoad,
  "/api/mechanical/ventilation": ventilation,
  "/api/plumbing/pipe-sizing": pipeSizing,
  "/api/plumbing/drainage-sizing": drainageSizing,
  "/api/plumbing/pump-sizing": pumpSizing,
  "/api/plumbing/hot-water-system": hotWaterSystem,
  "/api/plumbing/rainwater-harvesting": rainwaterHarvesting,
  "/api/plumbing/plumbing-tank-sizing": plumbingTankSizing,
  "/api/fire/sprinkler": sprinkler,
  "/api/fire/fire-pump": firePump,
  "/api/fire/fire-tank": fireTank,
  "/api/fire/standpipe": standpipe,
  "/api/solar/pv-sizing": pvSizing,
  "/api/solar/string-sizing": stringSizing,
  "/api/solar/dc-cable": dcCable,
  "/api/solar/battery": battery,
  "/api/solar/payback": payback,
};

export function dispatchLocal(method: "GET" | "POST", path: string, body?: unknown): unknown {
  if (method === "GET" && path === "/api/vietnam/standards") return vietnamStandards();
  const handler = method === "POST" ? POST[path] : undefined;
  if (!handler) throw new CalcError(`Không có công cụ ngoại tuyến cho ${path}`, 404);
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    throw new CalcError("Yêu cầu không hợp lệ", 422);
  }
  return handler(body as Body);
}
