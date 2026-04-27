const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── Animals ──────────────────────────────────────────────────────────────────
export const getAnimals     = ()           => request("/animals");
export const getAnimal      = (id)         => request(`/animals/${id}`);
export const createAnimal   = (data)       => request("/animals", { method: "POST", body: JSON.stringify(data) });
export const updateAnimal   = (id, data)   => request(`/animals/${id}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteAnimal   = (id)         => request(`/animals/${id}`, { method: "DELETE" });

export const addMeasurement     = (id, data) => request(`/animals/${id}/measurements`, { method: "POST", body: JSON.stringify(data) });
export const getMeasurements    = (id, days = 30) => request(`/animals/${id}/measurements?days=${days}`);

// ─── Predictions ──────────────────────────────────────────────────────────────
export const predict        = (animalId, data) => request(`/prediction/${animalId}`, { method: "POST", body: JSON.stringify(data) });
export const getPredHistory = (animalId, days = 30) => request(`/prediction/${animalId}/history?days=${days}`);
export const getDashboard   = ()           => request("/prediction/dashboard");
