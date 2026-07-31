import { useState } from "react";
import { Plus } from "lucide-react";
import { useAutoCare } from "@/lib/autocare-store";
import { AddVehicleDialog } from "@/components/autocare/QuickForms";
import { vehicleLabel } from "@/lib/autocare-data";
import { cn } from "@/lib/utils";

/**
 * Global vehicle switcher. Selecting a vehicle changes the whole app context
 * (health, maintenance, records, fuel, expenses, documents, notifications).
 */
export function VehicleSelector({ showNickname = false }: { showNickname?: boolean }) {
  const { vehicles, selectedVehicleId, selectVehicle } = useAutoCare();
  const [addOpen, setAddOpen] = useState(false);

  if (vehicles.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Select vehicle"
      className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
    >
      {vehicles.map((v) => (
        <button
          key={v.id}
          onClick={() => selectVehicle(v.id)}
          aria-pressed={v.id === selectedVehicleId}
          className={cn(
            "min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            v.id === selectedVehicleId
              ? "border-primary bg-primary/15 text-primary"
              : "border-border bg-surface text-muted-foreground hover:text-foreground",
          )}
        >
          {showNickname ? v.nickname : vehicleLabel(v)}
        </button>
      ))}
      <button
        type="button"
        onClick={() => setAddOpen(true)}
        className="grid size-11 shrink-0 place-items-center rounded-full border border-dashed border-border text-muted-foreground hover:text-foreground"
        aria-label="Add vehicle"
      >
        <Plus className="size-4" />
      </button>
      <AddVehicleDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
