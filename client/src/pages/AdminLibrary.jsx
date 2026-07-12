import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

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

const AdminLibrary = () => {
  const [books, setBooks] = useState([]);
  const [records, setRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", category: "", totalCopies: 1 });
  const [issueForm, setIssueForm] = useState({ bookId: "", studentId: "", borrowDate: "", dueDate: "" });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");

  const loadAll = async () => {
    const [booksRes, recordsRes, usersRes, reportRes] = await Promise.all([
      api.get("/library/books"),
      api.get("/admin/library/records"),
      api.get("/admin/users?role=student"),
      api.get("/admin/library/report"),
    ]);
    setBooks(booksRes.data.books);
    setRecords(recordsRes.data.records);
    setStudents(usersRes.data.users);
    setReport(reportRes.data.summary);
  };

  useEffect(() => {
    loadAll()
      .catch((e) => setErrorMsg(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  const handleAddBook = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      await api.post("/admin/library/books", bookForm);
      setBookForm({ title: "", author: "", isbn: "", category: "", totalCopies: 1 });
      setMessage("Book added.");
      await loadAll();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to add book");
    }
  };

  const handleIssue = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!issueForm.bookId || !issueForm.studentId) return;
    try {
      await api.post("/admin/library/issue", issueForm);
      setMessage("Book issued.");
      setIssueForm({ bookId: "", studentId: "", borrowDate: "", dueDate: "" });
      await loadAll();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to issue book");
    }
  };

  const handleReturn = async (recordId) => {
    setErrorMsg("");
    try {
      const res = await api.post("/admin/library/return", { recordId });
      setMessage(`Returned. Fine: ${res.data.fine || 0}`);
      await loadAll();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to return book");
    }
  };

  return (
    <DashboardLayout title="Library Management">
      <div className="grid gap-6">
        {errorMsg && <p className="text-sm text-rose-500">{errorMsg}</p>}
        {message && <p className="text-sm text-emerald-600">{message}</p>}

        {report && (
          <div className="grid gap-3 sm:grid-cols-5">
            {Object.entries(report).map(([key, value]) => (
              <div key={key} className="campus-card rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {key.replace(/([A-Z])/g, " $1")}
                </p>
                <p className="text-2xl font-black text-campus-ink dark:text-slate-100">{value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="campus-card rounded-xl p-4">
          <h2 className="mb-3 font-semibold text-campus-ink dark:text-slate-100">Add a Book</h2>
          <form onSubmit={handleAddBook} className="grid gap-3 sm:grid-cols-2">
            <input required placeholder="Title" value={bookForm.title}
              onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
              className="campus-input" />
            <input required placeholder="Author" value={bookForm.author}
              onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
              className="campus-input" />
            <input placeholder="ISBN" value={bookForm.isbn}
              onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
              className="campus-input" />
            <input placeholder="Category" value={bookForm.category}
              onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })}
              className="campus-input" />
            <input type="number" min="1" placeholder="Total Copies" value={bookForm.totalCopies}
              onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })}
              className="campus-input" />
            <button type="submit" className="campus-button sm:col-span-2">
              Add Book
            </button>
          </form>
        </div>

        <div className="campus-card rounded-xl p-4">
          <h2 className="mb-3 font-semibold text-campus-ink dark:text-slate-100">Issue a Book</h2>
          <form onSubmit={handleIssue} className="grid items-end gap-3 sm:grid-cols-3">
            <select value={issueForm.bookId} onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
              className="campus-input">
              <option value="">Select book...</option>
              {books.map((b) => (
                <option key={b._id} value={b._id} disabled={b.availableCopies < 1}>
                  {b.title} ({b.availableCopies} available)
                </option>
              ))}
            </select>
            <select value={issueForm.studentId} onChange={(e) => setIssueForm({ ...issueForm, studentId: e.target.value })}
              className="campus-input">
              <option value="">Select student...</option>
              {students.map((s) => (
                <option key={s._id} value={s._id}>{s.name} ({s.rollNumber || "no roll #"})</option>
              ))}
            </select>
            <input type="date" value={issueForm.borrowDate} onChange={(e) => setIssueForm({ ...issueForm, borrowDate: e.target.value })}
              className="campus-input" />
            <input type="date" value={issueForm.dueDate} onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
              className="campus-input" />
            <button type="submit" className="campus-button sm:col-span-1">Issue Book</button>
          </form>
        </div>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-campus-ink dark:text-slate-100">Catalog</h2>
            <p className="text-xs text-slate-400 dark:text-slate-500">{books.length} titles</p>
          </div>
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
                <p className="col-span-full text-sm text-slate-500 dark:text-slate-400">No books yet.</p>
              )}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-campus-ink dark:text-slate-100">Borrow Records</h2>
          <div className="grid gap-3">
            {records.map((r) => (
              <div key={r._id} className="campus-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-sm">
                <div>
                  <p className="font-semibold text-campus-ink dark:text-slate-100">{r.book?.title}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {r.student?.name} • Issued {new Date(r.borrowDate).toLocaleDateString()} • Due{" "}
                    {new Date(r.dueDate).toLocaleDateString()} •{" "}
                    <span
                      className={
                        r.status === "returned"
                          ? "font-semibold text-emerald-600 dark:text-emerald-400"
                          : "font-semibold text-amber-600 dark:text-amber-400"
                      }
                    >
                      {r.status}
                    </span>
                    {r.fine > 0 && <span className="font-semibold text-rose-500"> • Fine: Rs. {r.fine}</span>}
                  </p>
                </div>
                {r.status !== "returned" && (
                  <button onClick={() => handleReturn(r._id)} className="campus-button-secondary text-xs">
                    Mark Returned
                  </button>
                )}
              </div>
            ))}
            {records.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No borrow records yet.</p>}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminLibrary;
