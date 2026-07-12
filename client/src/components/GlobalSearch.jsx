import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const RESULT_SECTIONS = [
  { key: "courses", label: "Courses", render: (r) => `${r.title} (${r.code})` },
  { key: "subjects", label: "Subjects", render: (r) => `${r.title} (${r.code})` },
  { key: "announcements", label: "Announcements", render: (r) => r.title },
  { key: "forumThreads", label: "Forum Threads", render: (r) => r.title },
  { key: "books", label: "Library Books", render: (r) => `${r.title} — ${r.author}` },
];

const GlobalSearch = () => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const containerRef = useRef(null);
  const debounceRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const runSearch = (value) => {
    clearTimeout(debounceRef.current);
    if (!value.trim()) {
      setData(null);
      setOpen(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/ai/search", { params: { q: value } });
        setData(res.data);
        setOpen(true);
      } catch (err) {
        setError(err.response?.data?.message || "Search failed. Please try again.");
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, 400);
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    runSearch(value);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
          🔍
        </span>
        <input
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={() => data && setOpen(true)}
          placeholder="Search courses, announcements, forum, library..."
          className="campus-input pl-9"
        />
      </div>

      {open && (
        <div className="absolute z-40 mt-2 max-h-96 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-800">
          {loading && <p className="p-3 text-sm text-slate-500 dark:text-slate-400">Searching...</p>}
          {!loading && error && <p className="p-3 text-sm text-rose-500">{error}</p>}

          {!loading && !error && data && (
            <>
              {data.totalMatches === 0 && (
                <p className="p-3 text-sm text-slate-500 dark:text-slate-400">
                  No results for "{data.query}".
                </p>
              )}

              {data.aiSummary && (
                <div className="mb-2 rounded-md bg-teal-50 p-3 text-sm text-campus-ink dark:bg-teal-950/40 dark:text-slate-100">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-primary">
                    AI Summary
                  </span>
                  {data.aiSummary}
                </div>
              )}

              {RESULT_SECTIONS.map(({ key, label, render }) => {
                const items = data.results?.[key] || [];
                if (!items.length) return null;
                return (
                  <div key={key} className="mb-1">
                    <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {label}
                    </p>
                    {items.map((item) => (
                      <button
                        key={item._id}
                        onClick={() => {
                          setOpen(false);
                          if (key === "announcements") navigate("/announcements");
                          else if (key === "forumThreads") navigate(`/forum/threads/${item._id}`);
                          else if (key === "books") navigate("/student/library");
                        }}
                        className="block w-full rounded-md px-2 py-2 text-left text-sm text-slate-700 hover:bg-teal-50 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        {render(item)}
                      </button>
                    ))}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
