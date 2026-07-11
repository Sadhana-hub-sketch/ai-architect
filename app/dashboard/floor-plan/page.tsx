"use client";

import { useMemo, useState } from "react";

type FloorType = "Ground Floor" | "First Floor" | "Second Floor";
type DesignStyle =
  | "Luxury Contemporary"
  | "Modern Minimal"
  | "Traditional"
  | "Smart Compact";
type KitchenType = "Open Kitchen" | "Closed Kitchen" | "Modular Kitchen";
type ParkingType = "No Parking" | "1 Car Parking" | "2 Car Parking";
type OutdoorSpace =
  | "Balcony"
  | "Garden Space"
  | "Terrace"
  | "Courtyard"
  | "None";

type FormData = {
  projectName: string;
  plotSize: string;
  floorType: FloorType;
  designStyle: DesignStyle;
  bedrooms: string;
  bathrooms: string;
  kitchenType: KitchenType;
  parking: ParkingType;
  outdoorSpace: OutdoorSpace;
  requirements: string;
};

type GeneratedRoom = {
  name: string;
  width: number;
  depth: number;
  category: "living" | "kitchen" | "bedroom" | "bath" | "parking" | "utility" | "outdoor";
};

const initialFormData: FormData = {
  projectName: "",
  plotSize: "",
  floorType: "Ground Floor",
  designStyle: "Modern Minimal",
  bedrooms: "3",
  bathrooms: "2",
  kitchenType: "Open Kitchen",
  parking: "1 Car Parking",
  outdoorSpace: "Balcony",
  requirements: "",
};

const roomStyles = {
  living: "border-cyan-500/30 bg-cyan-500/10",
  kitchen: "border-amber-500/30 bg-amber-500/10",
  bedroom: "border-violet-500/30 bg-violet-500/10",
  bath: "border-blue-500/30 bg-blue-500/10",
  parking: "border-emerald-500/30 bg-emerald-500/10",
  utility: "border-slate-500/30 bg-slate-500/10",
  outdoor: "border-green-500/30 bg-green-500/10",
};

function getRoomSpan(area: number) {
  if (area >= 250) return "md:col-span-2 md:row-span-2";
  if (area >= 160) return "md:col-span-2";
  return "";
}

function getRoomArea(room: GeneratedRoom) {
  return room.width * room.depth;
}

function generateRooms(formData: FormData): GeneratedRoom[] {
  const bedrooms = Math.max(1, Number(formData.bedrooms) || 1);
  const bathrooms = Math.max(1, Number(formData.bathrooms) || 1);
  const requirementText = formData.requirements.toLowerCase();

  const rooms: GeneratedRoom[] = [];

  rooms.push({
    name: "Living Room",
    width: formData.designStyle === "Luxury Contemporary" ? 20 : 16,
    depth: formData.designStyle === "Luxury Contemporary" ? 16 : 14,
    category: "living",
  });

  rooms.push({
    name: "Dining Area",
    width: 12,
    depth: 10,
    category: "living",
  });

  rooms.push({
    name: formData.kitchenType,
    width: formData.kitchenType === "Open Kitchen" ? 14 : 12,
    depth: formData.kitchenType === "Modular Kitchen" ? 12 : 10,
    category: "kitchen",
  });

  for (let i = 1; i <= bedrooms; i += 1) {
    rooms.push({
      name: i === 1 ? "Master Bedroom" : `Bedroom ${i}`,
      width: i === 1 ? 16 : 13,
      depth: i === 1 ? 14 : 12,
      category: "bedroom",
    });
  }

  for (let i = 1; i <= bathrooms; i += 1) {
    rooms.push({
      name: i === 1 ? "Common Bathroom" : `Bathroom ${i}`,
      width: 8,
      depth: 6,
      category: "bath",
    });
  }

  if (formData.parking === "1 Car Parking") {
    rooms.push({
      name: "1 Car Parking",
      width: 12,
      depth: 18,
      category: "parking",
    });
  }

  if (formData.parking === "2 Car Parking") {
    rooms.push({
      name: "2 Car Parking",
      width: 20,
      depth: 18,
      category: "parking",
    });
  }

  if (formData.outdoorSpace !== "None") {
    rooms.push({
      name: formData.outdoorSpace,
      width: formData.outdoorSpace === "Garden Space" ? 18 : 14,
      depth: formData.outdoorSpace === "Garden Space" ? 12 : 10,
      category: "outdoor",
    });
  }

  if (requirementText.includes("office") || requirementText.includes("work")) {
    rooms.push({
      name: "Home Office",
      width: 10,
      depth: 10,
      category: "utility",
    });
  }

  if (requirementText.includes("puja") || requirementText.includes("pooja")) {
    rooms.push({
      name: "Puja Room",
      width: 8,
      depth: 7,
      category: "utility",
    });
  }

  if (requirementText.includes("storage")) {
    rooms.push({
      name: "Storage Room",
      width: 7,
      depth: 6,
      category: "utility",
    });
  }

  if (requirementText.includes("laundry")) {
    rooms.push({
      name: "Laundry Area",
      width: 8,
      depth: 7,
      category: "utility",
    });
  }

  if (requirementText.includes("gym") || requirementText.includes("fitness")) {
    rooms.push({
      name: "Fitness Room",
      width: 12,
      depth: 10,
      category: "utility",
    });
  }

  if (requirementText.includes("guest")) {
    rooms.push({
      name: "Guest Room",
      width: 12,
      depth: 11,
      category: "bedroom",
    });
  }

  return rooms;
}

function generateAiNotes(formData: FormData, rooms: GeneratedRoom[]) {
  const notes: string[] = [];

  notes.push(
    `The ${formData.floorType.toLowerCase()} layout is generated for ${
      formData.projectName || "the selected project"
    } using a ${formData.designStyle.toLowerCase()} planning style.`
  );

  notes.push(
    `The plan includes ${formData.bedrooms} bedroom(s), ${formData.bathrooms} bathroom(s), ${formData.kitchenType.toLowerCase()}, and ${formData.parking.toLowerCase()}.`
  );

  if (formData.kitchenType === "Open Kitchen") {
    notes.push(
      "Open kitchen is placed closer to living and dining zones for better family interaction and daily movement flow."
    );
  } else {
    notes.push(
      "Kitchen is planned as a separate functional zone to improve privacy, ventilation, and service movement."
    );
  }

  if (formData.parking !== "No Parking") {
    notes.push(
      "Parking is considered near the entry side to support easy vehicle access without disturbing private room zones."
    );
  }

  if (formData.outdoorSpace !== "None") {
    notes.push(
      `${formData.outdoorSpace} is included to improve natural light, ventilation, and lifestyle quality.`
    );
  }

  if (formData.requirements.trim().length > 0) {
    notes.push(
      "Special client requirements are considered while generating additional functional spaces such as office, puja, storage, laundry, guest room, or fitness area."
    );
  }

  notes.push(
    `A total of ${rooms.length} spaces are generated dynamically based on the entered requirements.`
  );

  return notes;
}

function calculateSpaceScore(formData: FormData, rooms: GeneratedRoom[]) {
  let score = 60;

  if (formData.projectName.trim()) score += 5;
  if (formData.plotSize.trim()) score += 5;
  if (Number(formData.bedrooms) >= 2) score += 5;
  if (Number(formData.bathrooms) >= 2) score += 5;
  if (formData.parking !== "No Parking") score += 5;
  if (formData.outdoorSpace !== "None") score += 5;
  if (formData.requirements.trim().length > 40) score += 8;
  if (rooms.length >= 8) score += 4;

  return Math.min(score, 96);
}

function getAreaDistribution(rooms: GeneratedRoom[]) {
  const totalArea = rooms.reduce((total, room) => total + getRoomArea(room), 0);

  const categories = [
    { key: "living", label: "Living & Dining" },
    { key: "bedroom", label: "Bedrooms" },
    { key: "kitchen", label: "Kitchen" },
    { key: "bath", label: "Bathrooms" },
    { key: "parking", label: "Parking" },
    { key: "outdoor", label: "Outdoor Space" },
    { key: "utility", label: "Utility Spaces" },
  ];

  return categories
    .map((category) => {
      const area = rooms
        .filter((room) => room.category === category.key)
        .reduce((total, room) => total + getRoomArea(room), 0);

      return {
        label: category.label,
        value: totalArea > 0 ? Math.round((area / totalArea) * 100) : 0,
      };
    })
    .filter((item) => item.value > 0);
}

export default function FloorPlanPage() {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [generatedData, setGeneratedData] = useState<FormData | null>(null);

  const activeData = generatedData || formData;

  const rooms = useMemo(() => {
    return generateRooms(activeData);
  }, [activeData]);

  const aiNotes = useMemo(() => {
    return generateAiNotes(activeData, rooms);
  }, [activeData, rooms]);

  const areaDistribution = useMemo(() => {
    return getAreaDistribution(rooms);
  }, [rooms]);

  const spaceScore = useMemo(() => {
    return calculateSpaceScore(activeData, rooms);
  }, [activeData, rooms]);

  function handleChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  }

  function handleGeneratePlan() {
    setGeneratedData({ ...formData });
  }

  function handleReset() {
    setFormData(initialFormData);
    setGeneratedData(null);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/20">
          <p className="text-sm font-semibold uppercase tracking-[0.35em] text-cyan-400">
            AI Design Intelligence
          </p>

          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-white">
                AI 2D Floor Plan Generator
              </h1>

              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
                Enter client requirements and generate a dynamic conceptual 2D
                floor plan with room zoning, area distribution, and AI planning
                notes.
              </p>
            </div>

            <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 px-5 py-4 text-right">
              <p className="text-sm text-cyan-200">AI Space Score</p>
              <p className="mt-1 text-3xl font-bold text-white">
                {spaceScore}%
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-8 xl:grid-cols-[1fr_360px]">
          <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/20">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-white">
                Client Floor Plan Requirement
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Change the inputs and click Generate. The room layout, AI notes,
                score, and area distribution will update dynamically.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Project Name
                </label>
                <input
                  name="projectName"
                  value={formData.projectName}
                  onChange={handleChange}
                  placeholder="Example: Smart Villa Project"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Plot Size
                </label>
                <input
                  name="plotSize"
                  value={formData.plotSize}
                  onChange={handleChange}
                  placeholder="Example: 40 x 60"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Floor Type
                </label>
                <select
                  name="floorType"
                  value={formData.floorType}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                >
                  <option>Ground Floor</option>
                  <option>First Floor</option>
                  <option>Second Floor</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Design Style
                </label>
                <select
                  name="designStyle"
                  value={formData.designStyle}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                >
                  <option>Luxury Contemporary</option>
                  <option>Modern Minimal</option>
                  <option>Traditional</option>
                  <option>Smart Compact</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Bedrooms
                </label>
                <input
                  name="bedrooms"
                  type="number"
                  min="1"
                  max="8"
                  value={formData.bedrooms}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Bathrooms
                </label>
                <input
                  name="bathrooms"
                  type="number"
                  min="1"
                  max="8"
                  value={formData.bathrooms}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Kitchen Type
                </label>
                <select
                  name="kitchenType"
                  value={formData.kitchenType}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                >
                  <option>Open Kitchen</option>
                  <option>Closed Kitchen</option>
                  <option>Modular Kitchen</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Parking
                </label>
                <select
                  name="parking"
                  value={formData.parking}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                >
                  <option>No Parking</option>
                  <option>1 Car Parking</option>
                  <option>2 Car Parking</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Outdoor Space
                </label>
                <select
                  name="outdoorSpace"
                  value={formData.outdoorSpace}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                >
                  <option>Balcony</option>
                  <option>Garden Space</option>
                  <option>Terrace</option>
                  <option>Courtyard</option>
                  <option>None</option>
                </select>
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Room Requirements
              </label>
              <textarea
                name="requirements"
                value={formData.requirements}
                onChange={handleChange}
                rows={5}
                placeholder="Example: Need home office, puja room, storage, laundry, gym, guest room, good ventilation..."
                className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm leading-6 text-white outline-none transition focus:border-cyan-400"
              />
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleGeneratePlan}
                className="rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                Generate 2D Plan
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                Reset Plan
              </button>
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-3xl border border-cyan-500/20 bg-cyan-500/10 p-6 shadow-2xl shadow-black/20">
              <h2 className="text-xl font-semibold text-cyan-100">
                AI Space Score
              </h2>

              <p className="mt-2 text-sm leading-6 text-cyan-50/80">
                This score changes based on project details, room count,
                parking, outdoor space, and requirement quality.
              </p>

              <div className="mt-6 flex items-end gap-3">
                <p className="text-5xl font-bold text-white">{spaceScore}</p>
                <p className="pb-2 text-sm text-cyan-200">/ 100</p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/20">
              <h2 className="text-xl font-semibold text-white">
                Generated Rooms
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                {rooms.length} rooms/spaces generated dynamically.
              </p>

              <div className="mt-5 space-y-3">
                {rooms.slice(0, 6).map((room) => (
                  <div
                    key={room.name}
                    className="rounded-2xl border border-slate-800 bg-slate-950 p-4"
                  >
                    <p className="text-sm font-semibold text-white">
                      {room.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {room.width} × {room.depth} ft
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </section>

        {generatedData && (
          <>
            <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/20">
              <h2 className="text-xl font-semibold text-white">
                Plan Summary
              </h2>

              <div className="mt-5 grid gap-4 md:grid-cols-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">
                    Project
                  </p>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {activeData.projectName || "Untitled Project"}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">
                    Plot Size
                  </p>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {activeData.plotSize || "Not specified"}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">
                    Floor
                  </p>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {activeData.floorType}
                  </p>
                </div>

                <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">
                    Rooms Generated
                  </p>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {rooms.length}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/20">
              <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    Generated 2D Layout Preview
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    This layout changes based on the inputs entered above.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-300">
                  {activeData.designStyle}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-700 bg-slate-950 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">
                    Dynamic Layout Map
                  </p>
                  <p className="text-xs text-slate-500">
                    Generated from client requirements
                  </p>
                </div>

                <div className="grid min-h-[420px] grid-cols-1 gap-4 md:grid-cols-4">
                  {rooms.map((room) => {
                    const area = getRoomArea(room);

                    return (
                      <div
                        key={room.name}
                        className={`rounded-2xl border p-4 ${
                          roomStyles[room.category]
                        } ${getRoomSpan(area)}`}
                      >
                        <p className="text-sm font-bold text-white">
                          {room.name}
                        </p>

                        <p className="mt-2 text-xs text-slate-400">
                          {room.width} × {room.depth} ft
                        </p>

                        <p className="mt-1 text-xs font-semibold text-cyan-300">
                          {area} sq.ft
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="grid gap-8 xl:grid-cols-[1fr_420px]">
              <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/20">
                <h2 className="text-xl font-semibold text-white">
                  Dynamic AI Planning Notes
                </h2>

                <div className="mt-5 space-y-4">
                  {aiNotes.map((note, index) => (
                    <p
                      key={index}
                      className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-sm leading-6 text-slate-300"
                    >
                      {note}
                    </p>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/20">
                <h2 className="text-xl font-semibold text-white">
                  Dynamic Area Distribution
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Calculated from generated room sizes.
                </p>

                <div className="mt-6 space-y-5">
                  {areaDistribution.map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="text-slate-300">{item.label}</span>
                        <span className="font-semibold text-white">
                          {item.value}%
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-cyan-400"
                          style={{ width: `${item.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}