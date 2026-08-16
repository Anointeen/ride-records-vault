import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAutoCare } from "@/lib/autocare-store";
import { fuelTypeOptions, todayISO, transmissionOptions } from "@/lib/autocare-data";

/** Fuel type + transmission pickers, shared by Add and Edit vehicle. */
function SpecFields({
  idPrefix,
  fuelType,
  transmission,
  onFuelType,
  onTransmission,
}: {
  idPrefix: string;
  fuelType: string;
  transmission: string;
  onFuelType: (v: string) => void;
  onTransmission: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor={`${idPrefix}fuel`}>Fuel type</Label>
        <Select value={fuelType || undefined} onValueChange={onFuelType}>
          <SelectTrigger id={`${idPrefix}fuel`} className="w-full">
            <SelectValue placeholder="Not specified" />
          </SelectTrigger>
          <SelectContent>
            {fuelTypeOptions.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor={`${idPrefix}trans`}>Transmission</Label>
        <Select value={transmission || undefined} onValueChange={onTransmission}>
          <SelectTrigger id={`${idPrefix}trans`} className="w-full">
            <SelectValue placeholder="Not specified" />
          </SelectTrigger>
          <SelectContent>
            {transmissionOptions.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  submitLabel = "Save",
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  onSubmit: () => string | null;
  submitLabel?: string;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (open) setError(null);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-md sm:w-full">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const err = onSubmit();
            if (err) setError(err);
            else onOpenChange(false);
          }}
        >
          {children}
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function UpdateMileageDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { vehicle, updateMileage } = useAutoCare();
  const [value, setValue] = useState("");
  useEffect(() => {
    if (open && vehicle) setValue(String(vehicle.mileage));
  }, [open, vehicle]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Update mileage"
      description="Keeps your maintenance schedule and health score accurate."
      onSubmit={() => {
        const n = Number(value);
        if (!vehicle) return "No vehicle selected.";
        if (!Number.isFinite(n) || n <= 0) return "Enter a valid mileage.";
        if (n < vehicle.mileage) return "New mileage cannot be lower than the current reading.";
        updateMileage(vehicle.id, Math.round(n));
        toast.success("Mileage updated");
        return null;
      }}
    >
      <div>
        <Label htmlFor="mileage">Current mileage (km)</Label>
        <Input
          id="mileage"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
    </FormDialog>
  );
}

export function AddRecordDialog({
  open,
  onOpenChange,
  preset,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Pre-fills the form when the record closes a scheduled maintenance item. */
  preset?: { type?: string; maintenanceId?: string };
}) {
  const { vehicle, addRecord } = useAutoCare();
  const [type, setType] = useState("");
  const [date, setDate] = useState(todayISO());
  const [mileage, setMileage] = useState("");
  const [cost, setCost] = useState("");
  const [workshop, setWorkshop] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open && vehicle) {
      setType(preset?.type ?? "");
      setDate(todayISO());
      setMileage(String(vehicle.mileage));
      setCost("");
      setWorkshop("");
      setNote("");
    }
  }, [open, vehicle, preset?.type]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add service record"
      description="Manually added records are saved as 📝 Self-reported."
      onSubmit={() => {
        if (!vehicle) return "No vehicle selected.";
        if (!type.trim()) return "Describe the service performed.";
        const m = Number(mileage);
        if (!Number.isFinite(m) || m <= 0) return "Enter a valid mileage.";
        addRecord(
          {
            vehicleId: vehicle.id,
            type: type.trim(),
            date,
            mileage: Math.round(m),
            cost: cost ? Number(cost) : undefined,
            workshop: workshop.trim() || undefined,
            note: note.trim() || "Owner-added record",
          },
          { maintenanceId: preset?.maintenanceId },
        );
        toast.success("Service record added", {
          description: "Saved as self-reported — your schedule and score are updated.",
        });
        return null;
      }}
    >
      <div>
        <Label htmlFor="rtype">Service</Label>
        <Input
          id="rtype"
          value={type}
          onChange={(e) => setType(e.target.value)}
          placeholder="Engine oil & filter"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="rdate">Date</Label>
          <Input id="rdate" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="rmileage">Mileage (km)</Label>
          <Input
            id="rmileage"
            inputMode="numeric"
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="rcost">Cost (₦)</Label>
          <Input
            id="rcost"
            inputMode="numeric"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="rshop">Workshop</Label>
          <Input id="rshop" value={workshop} onChange={(e) => setWorkshop(e.target.value)} />
        </div>
      </div>
      <div>
        <Label htmlFor="rnote">Notes</Label>
        <Textarea id="rnote" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </FormDialog>
  );
}

export function AddFuelDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { vehicle, addFuel, addExpense, updateMileage } = useAutoCare();
  const [date, setDate] = useState(todayISO());
  const [mileage, setMileage] = useState("");
  const [litres, setLitres] = useState("");
  const [price, setPrice] = useState("");
  const [station, setStation] = useState("");

  useEffect(() => {
    if (open && vehicle) {
      setDate(todayISO());
      setMileage(String(vehicle.mileage));
      setLitres("");
      setPrice("");
      setStation("");
    }
  }, [open, vehicle]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log fuel"
      onSubmit={() => {
        if (!vehicle) return "No vehicle selected.";
        const l = Number(litres);
        const p = Number(price);
        const m = Number(mileage);
        if (!Number.isFinite(l) || l <= 0) return "Enter the litres filled.";
        if (!Number.isFinite(p) || p <= 0) return "Enter the price per litre.";
        if (!Number.isFinite(m) || m <= 0) return "Enter a valid mileage.";
        addFuel({
          vehicleId: vehicle.id,
          date,
          mileage: Math.round(m),
          litres: l,
          pricePerLitre: p,
          station: station.trim() || "Unnamed station",
        });
        addExpense({
          vehicleId: vehicle.id,
          date,
          category: "Fuel",
          amount: Math.round(l * p),
          note: `${l} L @ ₦${p}`,
        });
        if (Math.round(m) > vehicle.mileage) updateMileage(vehicle.id, Math.round(m));
        toast.success("Fuel entry saved");
        return null;
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="fdate">Date</Label>
          <Input id="fdate" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="fmileage">Mileage (km)</Label>
          <Input
            id="fmileage"
            inputMode="numeric"
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="flitres">Litres</Label>
          <Input
            id="flitres"
            inputMode="decimal"
            value={litres}
            onChange={(e) => setLitres(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="fprice">Price / litre (₦)</Label>
          <Input
            id="fprice"
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="fstation">Station</Label>
        <Input id="fstation" value={station} onChange={(e) => setStation(e.target.value)} />
      </div>
    </FormDialog>
  );
}

export function AddExpenseDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { vehicle, addExpense } = useAutoCare();
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState("Maintenance");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setDate(todayISO());
      setCategory("Maintenance");
      setAmount("");
      setNote("");
    }
  }, [open]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add expense"
      onSubmit={() => {
        if (!vehicle) return "No vehicle selected.";
        const a = Number(amount);
        if (!Number.isFinite(a) || a <= 0) return "Enter a valid amount.";
        addExpense({
          vehicleId: vehicle.id,
          date,
          category: category.trim() || "Other",
          amount: Math.round(a),
          note: note.trim() || category,
        });
        toast.success("Expense saved");
        return null;
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="edate">Date</Label>
          <Input id="edate" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="ecat">Category</Label>
          <Input id="ecat" value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>
      </div>
      <div>
        <Label htmlFor="eamount">Amount (₦)</Label>
        <Input
          id="eamount"
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="enote">Note</Label>
        <Input id="enote" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </FormDialog>
  );
}

export function AddDocumentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { vehicle, addDocument } = useAutoCare();
  const [name, setName] = useState("");
  const [expires, setExpires] = useState("");

  useEffect(() => {
    if (open) {
      setName("");
      setExpires("");
    }
  }, [open]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add document"
      description="Track expiry dates for registration, insurance and inspections."
      onSubmit={() => {
        if (!vehicle) return "No vehicle selected.";
        if (!name.trim()) return "Give the document a name.";
        if (!expires) return "Select an expiry date.";
        addDocument({ vehicleId: vehicle.id, name: name.trim(), expires });
        toast.success("Document added");
        return null;
      }}
    >
      <div>
        <Label htmlFor="dname">Document name</Label>
        <Input
          id="dname"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Insurance — Leadway"
        />
      </div>
      <div>
        <Label htmlFor="dexp">Expires</Label>
        <Input id="dexp" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
      </div>
    </FormDialog>
  );
}

export function AddVehicleDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { addVehicle } = useAutoCare();
  const [form, setForm] = useState({
    nickname: "",
    make: "",
    model: "",
    year: "",
    trim: "",
    plate: "",
    vin: "",
    mileage: "",
    fuelType: "",
    transmission: "",
  });

  useEffect(() => {
    if (open)
      setForm({
        nickname: "",
        make: "",
        model: "",
        year: "",
        trim: "",
        plate: "",
        vin: "",
        mileage: "",
        fuelType: "",
        transmission: "",
      });
  }, [open]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add vehicle"
      description="Start tracking maintenance, service history and vehicle health."
      submitLabel="Add vehicle"
      onSubmit={() => {
        if (!form.make.trim() || !form.model.trim()) return "Make and model are required.";
        const year = Number(form.year);
        if (!Number.isFinite(year) || year < 1950 || year > 2030) return "Enter a valid year.";
        const mileage = Number(form.mileage);
        if (!Number.isFinite(mileage) || mileage < 0) return "Enter a valid mileage.";
        addVehicle({
          nickname: form.nickname.trim() || `${form.make} ${form.model}`,
          make: form.make.trim(),
          model: form.model.trim(),
          year,
          trim: form.trim.trim() || "—",
          transmission: form.transmission,
          fuelType: form.fuelType,
          mileage: Math.round(mileage),
          plate: form.plate.trim() || "—",
          vin: form.vin.trim() || "—",
          photo: "generic",
          ownedSince: todayISO(),
        });
        toast.success("Vehicle added");
        return null;
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="vmake">Make</Label>
          <Input id="vmake" value={form.make} onChange={set("make")} placeholder="Toyota" />
        </div>
        <div>
          <Label htmlFor="vmodel">Model</Label>
          <Input id="vmodel" value={form.model} onChange={set("model")} placeholder="Corolla" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="vyear">Year</Label>
          <Input
            id="vyear"
            inputMode="numeric"
            value={form.year}
            onChange={set("year")}
            placeholder="2020"
          />
        </div>
        <div>
          <Label htmlFor="vmileage">Mileage (km)</Label>
          <Input id="vmileage" inputMode="numeric" value={form.mileage} onChange={set("mileage")} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="vplate">Plate</Label>
          <Input id="vplate" value={form.plate} onChange={set("plate")} />
        </div>
        <div>
          <Label htmlFor="vnick">Nickname</Label>
          <Input id="vnick" value={form.nickname} onChange={set("nickname")} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="vtrim">Trim</Label>
          <Input id="vtrim" value={form.trim} onChange={set("trim")} />
        </div>
        <div>
          <Label htmlFor="vvin">VIN</Label>
          <Input id="vvin" value={form.vin} onChange={set("vin")} />
        </div>
      </div>
      <SpecFields
        idPrefix="v"
        fuelType={form.fuelType}
        transmission={form.transmission}
        onFuelType={(v) => setForm((f) => ({ ...f, fuelType: v }))}
        onTransmission={(v) => setForm((f) => ({ ...f, transmission: v }))}
      />
    </FormDialog>
  );
}

export function EditVehicleDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { vehicle, updateVehicle } = useAutoCare();
  const [form, setForm] = useState({
    nickname: "",
    make: "",
    model: "",
    year: "",
    trim: "",
    plate: "",
    vin: "",
    mileage: "",
    fuelType: "",
    transmission: "",
  });

  // Reload the currently selected vehicle each time the dialog opens.
  useEffect(() => {
    if (open && vehicle)
      setForm({
        nickname: vehicle.nickname,
        make: vehicle.make,
        model: vehicle.model,
        year: String(vehicle.year),
        trim: vehicle.trim,
        plate: vehicle.plate,
        vin: vehicle.vin,
        mileage: String(vehicle.mileage),
        fuelType: vehicle.fuelType === "—" ? "" : vehicle.fuelType,
        transmission: vehicle.transmission === "—" ? "" : vehicle.transmission,
      });
  }, [open, vehicle]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit vehicle"
      description="Update the details saved for this vehicle."
      submitLabel="Save changes"
      onSubmit={() => {
        if (!vehicle) return "No vehicle selected.";
        if (!form.make.trim() || !form.model.trim()) return "Make and model are required.";
        const year = Number(form.year);
        if (!Number.isFinite(year) || year < 1950 || year > 2030) return "Enter a valid year.";
        const mileage = Number(form.mileage);
        if (!Number.isFinite(mileage) || mileage < 0) return "Enter a valid mileage.";
        updateVehicle(vehicle.id, {
          nickname: form.nickname.trim() || `${form.make} ${form.model}`,
          make: form.make.trim(),
          model: form.model.trim(),
          year,
          trim: form.trim.trim() || "—",
          plate: form.plate.trim() || "—",
          vin: form.vin.trim() || "—",
          mileage: Math.round(mileage),
          fuelType: form.fuelType,
          transmission: form.transmission,
        });
        toast.success("Vehicle updated");
        return null;
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="evmake">Make</Label>
          <Input id="evmake" value={form.make} onChange={set("make")} />
        </div>
        <div>
          <Label htmlFor="evmodel">Model</Label>
          <Input id="evmodel" value={form.model} onChange={set("model")} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="evyear">Year</Label>
          <Input id="evyear" inputMode="numeric" value={form.year} onChange={set("year")} />
        </div>
        <div>
          <Label htmlFor="evmileage">Mileage (km)</Label>
          <Input
            id="evmileage"
            inputMode="numeric"
            value={form.mileage}
            onChange={set("mileage")}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="evplate">Plate</Label>
          <Input id="evplate" value={form.plate} onChange={set("plate")} />
        </div>
        <div>
          <Label htmlFor="evnick">Nickname</Label>
          <Input id="evnick" value={form.nickname} onChange={set("nickname")} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="evtrim">Trim</Label>
          <Input id="evtrim" value={form.trim} onChange={set("trim")} />
        </div>
        <div>
          <Label htmlFor="evvin">VIN</Label>
          <Input id="evvin" value={form.vin} onChange={set("vin")} />
        </div>
      </div>
      <SpecFields
        idPrefix="ev"
        fuelType={form.fuelType}
        transmission={form.transmission}
        onFuelType={(v) => setForm((f) => ({ ...f, fuelType: v }))}
        onTransmission={(v) => setForm((f) => ({ ...f, transmission: v }))}
      />
    </FormDialog>
  );
}

export function DeleteVehicleDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { vehicle, deleteVehicle } = useAutoCare();
  const [confirmText, setConfirmText] = useState("");

  useEffect(() => {
    if (open) setConfirmText("");
  }, [open]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete vehicle"
      description={
        vehicle
          ? `This permanently removes ${vehicle.nickname} along with its maintenance, service history, fuel, expenses and documents.`
          : undefined
      }
      submitLabel="Delete vehicle"
      onSubmit={() => {
        if (!vehicle) return "No vehicle selected.";
        if (confirmText.trim().toUpperCase() !== "DELETE") return "Type DELETE to confirm.";
        deleteVehicle(vehicle.id);
        toast.success("Vehicle deleted");
        return null;
      }}
    >
      <div>
        <Label htmlFor="delconfirm">Type DELETE to confirm</Label>
        <Input
          id="delconfirm"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
          autoComplete="off"
        />
      </div>
    </FormDialog>
  );
}
