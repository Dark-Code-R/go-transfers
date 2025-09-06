import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { getDriverProfile, upsertDriverProfile } from "../services/driverProfilesService";
import Swal from "sweetalert2";

const REQUIRED = (v) => (v !== undefined && v !== null && String(v).trim() !== "");

export default function DriverSetup({ onDone }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);

  const [form, setForm] = useState({
    fullName: "", phone: "", plate: "",
    vehicle: { brand:"", model:"", color:"", year:"", type:"Standard", capacity:3 }
  });

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDriverProfile(user.uid);
        if (snap.exists()) {
          const d = snap.data();
          setForm({
            fullName: d.fullName || user.displayName || "",
            phone:    d.phone || "",
            plate:    d.plate || "",
            vehicle: {
              brand: d.vehicle?.brand || "",
              model: d.vehicle?.model || "",
              color: d.vehicle?.color || "",
              year:  d.vehicle?.year  || "",
              type:  d.vehicle?.type  || "Standard",
              capacity: Number(d.vehicle?.capacity ?? 3),
            }
          });
        } else {
          setForm((f) => ({ ...f, fullName: user.displayName || "" }));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const update = (path, val) => {
    setForm((f) => {
      if (path.startsWith("vehicle.")) {
        const k = path.split(".")[1];
        return { ...f, vehicle: { ...f.vehicle, [k]: val } };
      }
      return { ...f, [path]: val };
    });
  };

  async function handleSave(e){
    e?.preventDefault?.();
    // Validación rápida
    const v = form.vehicle;
    const ok = REQUIRED(form.fullName) && REQUIRED(form.phone) && REQUIRED(form.plate)
      && REQUIRED(v.brand) && REQUIRED(v.model) && REQUIRED(v.color)
      && REQUIRED(v.year)  && REQUIRED(v.type)  && Number(v.capacity) > 0;
    if (!ok) {
      Swal.fire("Faltan datos", "Completa todos los campos requeridos.", "info");
      return;
    }
    try {
      setSaving(true);
      await upsertDriverProfile(user.uid, {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        plate: form.plate.trim(),
        driverStatus: "online",
        vehicle: {
          brand: v.brand.trim(),
          model: v.model.trim(),
          color: v.color.trim(),
          year:  String(v.year).trim(),
          type:  v.type.trim(),
          capacity: Number(v.capacity),
        },
      });
      Swal.fire({toast:true, icon:"success", title:"Perfil guardado", timer:1200, position:"top-end", showConfirmButton:false});
      onDone?.();
    } catch (e) {
      console.error(e);
      Swal.fire("Error", "No se pudo guardar el perfil.", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <section className="card" style={{padding:16}}>Cargando…</section>;

  return (
    <section className="card" style={{maxWidth:760}}>
      <h2>Completa tu perfil de conductor</h2>
      <form className="grid2" onSubmit={handleSave}>
        <input  placeholder="Nombre completo" value={form.fullName} onChange={e=>update("fullName", e.target.value)} required />
        <input  placeholder="Teléfono (WhatsApp)" value={form.phone} onChange={e=>update("phone", e.target.value)} required />
        <input  placeholder="Placa" value={form.plate} onChange={e=>update("plate", e.target.value)} required />

        <input  placeholder="Marca (ej. Toyota)" value={form.vehicle.brand} onChange={e=>update("vehicle.brand", e.target.value)} required />
        <input  placeholder="Modelo (ej. Corolla)" value={form.vehicle.model} onChange={e=>update("vehicle.model", e.target.value)} required />
        <input  placeholder="Color" value={form.vehicle.color} onChange={e=>update("vehicle.color", e.target.value)} required />
        <input  placeholder="Año" value={form.vehicle.year} onChange={e=>update("vehicle.year", e.target.value)} required />
        <select value={form.vehicle.type} onChange={e=>update("vehicle.type", e.target.value)}>
          <option value="Standard">Standard</option>
          <option value="Van">Van</option>
          <option value="VIP">VIP</option>
        </select>
        <input type="number" min="1" placeholder="Capacidad" value={form.vehicle.capacity}
               onChange={e=>update("vehicle.capacity", e.target.value)} required />

        <button className="btn btn--primary" type="submit" disabled={saving}>
          {saving ? "Guardando…" : "Guardar"}
        </button>
      </form>
    </section>
  );
}
