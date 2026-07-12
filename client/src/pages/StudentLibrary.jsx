import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const STATUS_COLORS = {
  issued: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  returned: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  overdue: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
};

// Deterministic cover color per book so the same title always gets the same
// gradient, giving the catalog a "real digital library" feel without needing
// uploaded cover images.
const COVER_GRADIENTS = [
  "from-teal-500 to-emerald-600",
  "from-sky-500 to-blue-600",
  "from-violet-500 to-purple-600",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-600",
];
const coverGradient = (seed = "") => {
  const hash = Array.from(seed).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return COVER_GRADIENTS[hash % COVER_GRADIENTS.length];
};

const BookCover = ({ title }) => (
  <div
    className={`flex h-16 w-12 shrink-0 items-center justify-center rounded-md bg-gradient-to-br text-lg font-black text-white shadow-sm ${coverGradient(title)}`}
  >
    {title?.charAt(0)?.toUpperCase() || "📖"}
  </div>
);

const StudentLibrary = () => {
  const [books, setBooks] = useState([]);
  const [myBooks, setMyBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const loadBooks = async (q = "") => {
    const res = await api.get(`/library/books${q ? `?search=${encodeURIComponent(q)}` : ""}`);
    setBooks(res.data.books);
  };

  useEffect(() => {
    Promise.all([loadBooks(), api.get("/student/library/my-books").then((res) => setMyBooks(res.data.records))])
      .catch((err) => setErrorMsg(err.response?.data?.message || "Failed to load the library"))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadBooks(search).catch((err) => setErrorMsg(err.response?.data?.message || "Search failed"));
  };

  const dueStatus = (r) => {
    if (r.status === "returned") return "returned";
    return new Date(r.dueDate) < new Date() ? "overdue" : "issued";
  };

  return (
    <DashboardLayout title="Digital Library">
      <div className="grid gap-6">
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}

        {myBooks.length > 0 && (
          <div>
            <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">My Borrowed Books</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {myBooks.map((r) => {
                const status = dueStatus(r);
                return (
                  <div key={r._id} className="campus-card flex gap-3 rounded-xl p-4">
                    <BookCover title={r.book?.title} />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-semibold text-campus-ink dark:text-slate-100">{r.book?.title}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{r.book?.author}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_COLORS[status]}`}>
                          {status}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          Due {new Date(r.dueDate).toLocaleDateString()}
                        </span>
                      </div>
                      {r.fine > 0 && <p className="mt-1 text-xs font-semibold text-rose-500">Fine: Rs. {r.fine}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-campus-ink dark:text-slate-100">Browse Catalog</h2>
            <p className="text-xs text-slate-400 dark:text-slate-500">{books.length} titles</p>
          </div>

          <form onSubmit={handleSearch} className="mb-4 flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, author, or category"
              className="campus-input flex-1"
            />
            <button type="submit" className="campus-button shrink-0">
              Search
            </button>
          </form>

          {loading ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading catalog...</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {books.map((b) => (
                <div key={b._id} className="campus-card flex gap-3 rounded-xl p-4">
                  <BookCover title={b.title} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-semibold text-campus-ink dark:text-slate-100">{b.title}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {b.author} • {b.category}
                    </p>
                    <span
                      className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                        b.availableCopies > 0
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300"
                      }`}
                    >
                      {b.availableCopies}/{b.totalCopies} available
                    </span>
                  </div>
                </div>
              ))}
              {books.length === 0 && (
                <p className="col-span-full text-sm text-slate-500 dark:text-slate-400">No books found.</p>
              )}
            </div>
          )}

          <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
            To borrow a book, visit the library desk or ask your admin to issue it to your account.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentLibrary;
