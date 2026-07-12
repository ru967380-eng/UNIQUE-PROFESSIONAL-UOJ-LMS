import { useEffect, useRef, useState } from "react";
import api from "../services/api";

/**
 * A searchable, debounced user picker. Renders as a text input; typing
 * queries /users/search and shows a dropdown of matches to pick from.
 * Once a user is selected, the input shows their name and the picker
 * reports the selected user's id (and full record) via onSelect.
 *
 * Props:
 *   value        - currently selected user id (string) or "" if none
 *   onSelect     - (user | null) => void, called with the full user object (or null to clear)
 *   role         - optional role filter, e.g. "student" or "teacher"
 *   placeholder  - input placeholder text
 */
const UserPicker = ({ value, onSelect, role, placeholder = "Search by name or email..." }) => {
  const [query, setQuery] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // If a value is passed in from outside (e.g. resetting the form) and we
  // don't already have a label for it, clear our local label so the input
  // doesn't show stale text.
  useEffect(() => {
    if (!value) setSelectedLabel("");
  }, [value]);

  const runSearch = (text) => {
    clearTimeout(debounceRef.current);
    if (!text.trim()) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const params = { q: text };
        if (role) params.role = role;
        const res = await api.get("/users/search", { params });
        setResults(res.data.users);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  const handleChange = (e) => {
    const text = e.target.value;
    setQuery(text);
    setSelectedLabel("");
    onSelect(null);
    runSearch(text);
  };

  const handlePick = (user) => {
    setSelectedLabel(`${user.name} (${user.email})`);
    setQuery("");
    setOpen(false);
    onSelect(user);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        type="text"
        value={selectedLabel || query}
        onChange={handleChange}
        onFocus={() => results.length && setOpen(true)}
        placeholder={placeholder}
        className="campus-input"
      />
      {open && (
        <div className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
          {loading && <p className="p-2 text-xs text-slate-400">Searching...</p>}
          {!loading && results.length === 0 && (
            <p className="p-2 text-xs text-slate-400 dark:text-slate-500">No matching users.</p>
          )}
          {!loading &&
            results.map((u) => (
              <button
                key={u._id}
                type="button"
                onClick={() => handlePick(u)}
                className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-teal-50 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span className="font-medium">{u.name}</span>{" "}
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {u.email} • {u.role}
                  {u.rollNumber ? ` • ${u.rollNumber}` : ""}
                </span>
              </button>
            ))}
        </div>
      )}
    </div>
  );
};

export default UserPicker;
