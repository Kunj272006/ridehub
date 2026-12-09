import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { AccountHubLayout } from "../../components/common/AccountHubLayout";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/ToastProvider";
import { Home, Briefcase, GraduationCap, MapPin, Plus, Trash2, ArrowRight } from "lucide-react";

interface SavedPlace {
  id: string;
  label: string;
  address: string;
  category: "home" | "work" | "college" | "other";
}

const DEFAULT_PLACES: SavedPlace[] = [
  {
    id: "place-1",
    label: "Home",
    address: "Miramar Circle, Panaji, Goa",
    category: "home",
  },
  {
    id: "place-2",
    label: "Work",
    address: "100 Feet Road, Indiranagar, Bengaluru",
    category: "work",
  },
  {
    id: "place-3",
    label: "Weekend Hub",
    address: "Rajpur Road, Dehradun, Uttarakhand",
    category: "other",
  },
];

export const SavedPlacesPage: React.FC = () => {
  const { currentUser, setSearchState } = useApp();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const storageKey = currentUser ? `ridehub_saved_places_${currentUser.id}` : null;

  const [places, setPlaces] = useState<SavedPlace[]>(() => {
    if (!storageKey) return [];
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as SavedPlace[]) : DEFAULT_PLACES;
    } catch {
      return DEFAULT_PLACES;
    }
  });

  useEffect(() => {
    if (!storageKey) {
      setPlaces([]);
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      setPlaces(raw ? (JSON.parse(raw) as SavedPlace[]) : DEFAULT_PLACES);
    } catch {
      setPlaces(DEFAULT_PLACES);
    }
  }, [storageKey]);

  const persistPlaces = (next: SavedPlace[]) => {
    setPlaces(next);
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [labelInput, setLabelInput] = useState("");
  const [addressInput, setAddressInput] = useState("");
  const [categoryInput, setCategoryInput] = useState<SavedPlace["category"]>("other");

  const handleAddPlace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelInput.trim() || addressInput.trim().length < 4) return;
    const newItem: SavedPlace = {
      id: `place-${Date.now()}`,
      label: labelInput.trim(),
      address: addressInput.trim(),
      category: categoryInput,
    };
    persistPlaces([...places, newItem]);
    setModalOpen(false);
    setLabelInput("");
    setAddressInput("");
    showToast(`${newItem.label} saved to your places.`, "success");
  };

  const handleDeletePlace = (id: string) => {
    persistPlaces(places.filter((p) => p.id !== id));
    showToast("Saved place removed.", "info");
  };

  const handleQuickExplore = (address: string) => {
    setSearchState((prev) => ({ ...prev, location: address }));
    navigate(`/explore?location=${encodeURIComponent(address)}`);
  };

  const renderIcon = (cat: SavedPlace["category"]) => {
    if (cat === "home") return { icon: Home, bg: "bg-[#DBEAFE] text-[#2563EB]" };
    if (cat === "work") return { icon: Briefcase, bg: "bg-[#EAF2FC] text-[#1D4ED8]" };
    if (cat === "college") return { icon: GraduationCap, bg: "bg-[#DBEAFE] text-[#172B45]" };
    return { icon: MapPin, bg: "bg-[#EAF2FC] text-[#2563EB]" };
  };

  return (
    <AccountHubLayout
      title="Saved Places"
      accentWord="Places"
      subtitle="Keep your favorite pickup neighborhoods ready for faster bookings."
      backTo="/rides"
      backLabel="Back to My Rides"
    >
      <div className="bg-white rounded-2xl border border-[#D4E1F0] p-6 shadow-[0_6px_22px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4E1F0] pb-4">
          <h2 className="font-heading font-bold text-lg text-[#172B45]">My Saved Places</h2>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-[10px] flex items-center gap-1.5 cursor-pointer shadow-[0_6px_16px_rgba(37,99,235,0.22)] transition-colors"
          >
            <Plus size={14} /> Add New Place
          </button>
        </div>

        <div className="space-y-3">
          {places.map((p) => {
            const meta = renderIcon(p.category);
            const Icon = meta.icon;
            return (
              <div
                key={p.id}
                className="p-4 rounded-2xl bg-[#F8FBFF] border border-[#D4E1F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#2563EB]/40 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${meta.bg}`}
                  >
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading font-bold text-sm text-[#172B45] truncate">
                      {p.label}
                    </h3>
                    <p className="text-xs text-[#64748B] truncate">{p.address}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleQuickExplore(p.address)}
                    className="px-3.5 py-1.5 bg-white hover:bg-[#EAF2FC] border border-[#E2E8F0] hover:border-[#2563EB] text-xs font-bold text-[#2563EB] rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <span>Find Rides Here</span>
                    <ArrowRight size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePlace(p.id)}
                    aria-label={`Remove ${p.label}`}
                    className="p-2 rounded-lg bg-white hover:bg-red-50 border border-[#E2E8F0] text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Saved Place"
        subtitle="Save a quick city landmark or neighborhood for one-tap search."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddPlace} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#172B45] mb-1">Place Label *</label>
            <input
              type="text"
              required
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="e.g. Baga Beach Stay"
              className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172B45] mb-1">Category</label>
            <select
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value as SavedPlace["category"])}
              className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm bg-white"
            >
              <option value="home">Home</option>
              <option value="work">Work</option>
              <option value="college">College</option>
              <option value="other">Weekend / Travel</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172B45] mb-1">Address / Area *</label>
            <input
              type="text"
              required
              minLength={4}
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Calangute, Goa"
              className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 border border-[#E2E8F0] rounded-lg text-xs font-bold text-[#64748B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              Save Place
            </button>
          </div>
        </form>
      </Modal>
    </AccountHubLayout>
  );
};
