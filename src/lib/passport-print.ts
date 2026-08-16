import {
  formatDate,
  km,
  orDash,
  todayISO,
  vehicleLabel,
  type ServiceRecord,
  type Vehicle,
} from "@/lib/autocare-data";
import type { VehicleHealth } from "@/lib/autocare-store";

interface PrintInput {
  vehicle: Vehicle;
  health: VehicleHealth;
  verified: ServiceRecord[];
  selfReported: ServiceRecord[];
  publicView?: boolean;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Opens a clean, print-optimised rendering of the passport so the user can
 * save it as a PDF with the browser's native "Save as PDF" destination.
 */
export function printPassport({ vehicle, health, verified, selfReported, publicView }: PrintInput) {
  const rows = (items: ServiceRecord[], badge: string) =>
    items.length
      ? items
          .map(
            (r) => `<tr>
              <td>${esc(formatDate(r.date))}</td>
              <td>${esc(r.type)}</td>
              <td>${esc(km(r.mileage))}</td>
              <td>${esc(r.workshop ?? "—")}</td>
              <td><span class="badge">${badge}</span></td>
            </tr>`,
          )
          .join("")
      : `<tr><td colspan="5" class="muted">None recorded</td></tr>`;

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>AutoCare Passport — ${esc(vehicle.plate)}</title>
<style>
  @page { margin: 18mm; }
  * { box-sizing: border-box; }
  body { font: 12px/1.5 ui-sans-serif, system-ui, sans-serif; color: #0f172a; margin: 0; }
  h1 { font-size: 20px; margin: 0 0 2px; }
  h2 { font-size: 13px; margin: 22px 0 8px; text-transform: uppercase; letter-spacing: .06em; color: #475569; }
  .sub { color: #64748b; margin: 0 0 18px; }
  .score { font-size: 34px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  th { color: #64748b; font-weight: 600; font-size: 11px; text-transform: uppercase; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; }
  .grid div { display: flex; justify-content: space-between; border-bottom: 1px solid #f1f5f9; padding: 4px 0; }
  .muted { color: #64748b; }
  .badge { border: 1px solid #cbd5e1; border-radius: 999px; padding: 1px 8px; font-size: 10px; }
  footer { margin-top: 26px; color: #64748b; font-size: 10px; }
</style></head>
<body>
  <h1>AutoCare — Digital Vehicle Passport</h1>
  <p class="sub">${esc(vehicleLabel(vehicle))} ${esc(vehicle.trim)} · ${esc(vehicle.plate)} · generated ${esc(formatDate(todayISO()))}${publicView ? " · shared read-only copy" : ""}</p>

  <h2>Vehicle</h2>
  <div class="grid">
    <div><span class="muted">VIN</span><span>${esc(vehicle.vin)}</span></div>
    <div><span class="muted">Registration</span><span>${esc(vehicle.plate)}</span></div>
    <div><span class="muted">Mileage</span><span>${esc(km(vehicle.mileage))}</span></div>
    <div><span class="muted">Fuel</span><span>${esc(orDash(vehicle.fuelType))}</span></div>
    <div><span class="muted">Transmission</span><span>${esc(orDash(vehicle.transmission))}</span></div>
    <div><span class="muted">Owned since</span><span>${esc(formatDate(vehicle.ownedSince))}</span></div>
  </div>

  <h2>Vehicle health</h2>
  <p class="score">${health.score}<span class="muted" style="font-size:14px">/100</span></p>
  <table><tbody>
    ${health.rows
      .map(
        (r) =>
          `<tr><td>${esc(r.label)}</td><td>${r.score}/${r.max}</td><td class="muted">${esc(r.detail)}</td></tr>`,
      )
      .join("")}
  </tbody></table>

  <h2>Verified service records (${verified.length})</h2>
  <table>
    <thead><tr><th>Date</th><th>Service</th><th>Mileage</th><th>Workshop</th><th>Status</th></tr></thead>
    <tbody>${rows(verified, "Verified")}</tbody>
  </table>

  <h2>Self-reported records (${selfReported.length})</h2>
  <table>
    <thead><tr><th>Date</th><th>Service</th><th>Mileage</th><th>Workshop</th><th>Status</th></tr></thead>
    <tbody>${rows(selfReported, "Self-reported")}</tbody>
  </table>

  <footer>
    Verified records were confirmed through AutoCare by the workshop that carried out the work.
    Self-reported records were entered by the owner. Health scores are estimates based on recorded
    data, not a professional diagnosis.
  </footer>
  <script>window.onload = () => { window.focus(); window.print(); };</script>
</body></html>`;

  const w = window.open("", "_blank", "width=900,height=1000");
  if (!w) return false;
  w.document.write(html);
  w.document.close();
  return true;
}
