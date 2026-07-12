import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";
import usePrintVoucher from "../hooks/usePrintVoucher";

const emptyFeeForm = {
  studentId: "",
  semester: "",
  academicYear: String(new Date().getFullYear()),
  program: "",
  fatherName: "",
  session: "",
  description: "Semester Tuition Fee",
  tuitionFee: 22320,
  examinationFee: 2070,
  otherDues: 9450,
  degreeVerificationFee: 1500,
  scholarshipDiscount: 0,
  dueDate: "",
};

const AdminFinance = () => {
  const [records, setRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [feeForm, setFeeForm] = useState(emptyFeeForm);
  const [payForm, setPayForm] = useState({}); // { recordId: { amount, method } }
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");
  const [report, setReport] = useState(null);
  const { printVoucher } = usePrintVoucher();

  const loadRecords = async (status = "") => {
    const [res, reportRes] = await Promise.all([
      api.get(`/admin/finance/fees${status ? `?status=${status}` : ""}`),
      api.get("/admin/finance/report"),
    ]);
    setRecords(res.data.records);
    setReport(reportRes.data.summary);
  };

  useEffect(() => {
    api.get("/admin/users?role=student").then((res) => setStudents(res.data.users));
    loadRecords();
  }, []);

  useEffect(() => {
    loadRecords(statusFilter).catch((e) => setErrorMsg(e.response?.data?.message));
  }, [statusFilter]);

  // Two "Generate Fall/Spring Semester Voucher" buttons share one form; the
  // SubmitEvent's submitter tells us which button was actually clicked, so
  // native required-field validation still applies no matter which is used.
  const handleCreateFee = async (e) => {
    e.preventDefault();
    const semesterTerm = e.nativeEvent.submitter?.value === "Fall" ? "Fall" : "Spring";
    try {
      await api.post("/admin/finance/fees", { ...feeForm, semesterTerm });
      setMessage(`${semesterTerm} Semester fee challan generated.`);
      setErrorMsg("");
      setFeeForm(emptyFeeForm);
      await loadRecords(statusFilter);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to create fee record");
    }
  };

  const handlePay = async (recordId) => {
    const entry = payForm[recordId];
    if (!entry?.amount) return;
    try {
      await api.post(`/admin/finance/fees/${recordId}/pay`, {
        amount: Number(entry.amount),
        method: entry.method || "cash",
      });
      setMessage("Payment recorded.");
      setPayForm({ ...payForm, [recordId]: { amount: "", method: "cash" } });
      await loadRecords(statusFilter);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to record payment");
    }
  };

  const statusColor = { paid: "text-green-600", partial: "text-yellow-600", unpaid: "text-red-500" };

  return (
    <DashboardLayout title="Finance & Fees">
      <p className="text-xs text-gray-400 mb-4">
        Payments are recorded manually (cash / bank transfer collected offline). No paid payment
        gateway is wired in — that would need a merchant account with Stripe, PayPal, etc.
      </p>
      {errorMsg && <p className="text-red-500 text-sm mb-2">{errorMsg}</p>}
      {message && <p className="text-green-600 text-sm mb-2">{message}</p>}

      <div className="grid gap-6">
        {report && (
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(report).map(([key, value]) => (
              <div key={key} className="bg-white border rounded-xl p-3">
                <p className="text-xs uppercase text-gray-400">{key.replace(/([A-Z])/g, " $1")}</p>
                <p className="text-xl font-black text-campus-ink">{value}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleCreateFee} className="bg-white border rounded-xl p-4 grid sm:grid-cols-2 gap-3">
          <h2 className="sm:col-span-2 font-semibold">Generate Fee Challan / Voucher</h2>
          <select required value={feeForm.studentId} onChange={(e) => setFeeForm({ ...feeForm, studentId: e.target.value })}
            className="border rounded-lg px-3 py-2 sm:col-span-2">
            <option value="">Select student...</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>{s.name} ({s.rollNumber || "no roll #"})</option>
            ))}
          </select>
          <input type="number" placeholder="Semester (e.g. 4)" value={feeForm.semester}
            onChange={(e) => setFeeForm({ ...feeForm, semester: e.target.value })}
            className="border rounded-lg px-3 py-2" />
          <input placeholder="Academic Year e.g. 2025" value={feeForm.academicYear}
            onChange={(e) => setFeeForm({ ...feeForm, academicYear: e.target.value })}
            className="border rounded-lg px-3 py-2" />
          <input placeholder="Program" value={feeForm.program}
            onChange={(e) => setFeeForm({ ...feeForm, program: e.target.value })}
            className="border rounded-lg px-3 py-2" />
          <input placeholder="Father Name" value={feeForm.fatherName}
            onChange={(e) => setFeeForm({ ...feeForm, fatherName: e.target.value })}
            className="border rounded-lg px-3 py-2" />
          <input placeholder="Session e.g. 2023-27" value={feeForm.session}
            onChange={(e) => setFeeForm({ ...feeForm, session: e.target.value })}
            className="border rounded-lg px-3 py-2" />
          <input placeholder="Description" value={feeForm.description}
            onChange={(e) => setFeeForm({ ...feeForm, description: e.target.value })}
            className="border rounded-lg px-3 py-2" />

          <div className="sm:col-span-2 grid gap-3 rounded-lg border border-dashed p-3 sm:grid-cols-4">
            <label className="text-xs text-gray-500 sm:col-span-4 -mb-1">Fee breakdown (as it appears on the voucher)</label>
            <div>
              <label className="text-xs text-gray-400">Tuition Fee</label>
              <input type="number" value={feeForm.tuitionFee}
                onChange={(e) => setFeeForm({ ...feeForm, tuitionFee: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-400">Examination Fee</label>
              <input type="number" value={feeForm.examinationFee}
                onChange={(e) => setFeeForm({ ...feeForm, examinationFee: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-400">Other Dues</label>
              <input type="number" value={feeForm.otherDues}
                onChange={(e) => setFeeForm({ ...feeForm, otherDues: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-400">Degree Verification Fee</label>
              <input type="number" value={feeForm.degreeVerificationFee}
                onChange={(e) => setFeeForm({ ...feeForm, degreeVerificationFee: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
            </div>
          </div>

          <input type="number" placeholder="Scholarship Discount" value={feeForm.scholarshipDiscount}
            onChange={(e) => setFeeForm({ ...feeForm, scholarshipDiscount: e.target.value })}
            className="border rounded-lg px-3 py-2" />
          <div>
            <label className="text-xs text-gray-400">Due Date</label>
            <input required type="date" value={feeForm.dueDate}
              onChange={(e) => setFeeForm({ ...feeForm, dueDate: e.target.value })}
              className="border rounded-lg px-3 py-2 w-full" />
          </div>

          <div className="sm:col-span-2 grid gap-2 sm:grid-cols-2">
            <button type="submit" name="term" value="Fall"
              className="rounded-lg bg-campus-gold px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-95">
              Generate Fall Semester Voucher
            </button>
            <button type="submit" name="term" value="Spring" className="campus-button">
              Generate Spring Semester Voucher
            </button>
          </div>
        </form>

        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold">Fee Records</h2>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded-lg px-2 py-1 text-sm">
              <option value="">All</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <div className="grid gap-3">
            {records.map((r) => {
              const paid = r.payments.reduce((sum, p) => sum + p.amount, 0);
              const payable = r.totalAmount - r.scholarshipDiscount;
              return (
                <div key={r._id} className="bg-white border rounded-xl p-4">
                  <div className="flex justify-between">
                    <div>
                      <p className="font-medium">{r.student?.name} <span className="text-xs text-gray-400">({r.challanNumber})</span></p>
                      <p className="text-sm text-gray-500">
                        {r.description} • {r.semesterTerm || "Spring"} Semester{r.academicYear ? `, ${r.academicYear}` : ""} • Due {new Date(r.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${statusColor[r.status]}`}>{r.status.toUpperCase()}</p>
                      <p className="text-sm text-gray-500">{paid} / {payable}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 items-center">
                    {r.status !== "paid" && (
                      <>
                        <input
                          type="number"
                          placeholder="Amount"
                          value={payForm[r._id]?.amount || ""}
                          onChange={(e) => setPayForm({ ...payForm, [r._id]: { ...payForm[r._id], amount: e.target.value } })}
                          className="border rounded-lg px-3 py-1.5 text-sm w-32"
                        />
                        <select
                          value={payForm[r._id]?.method || "cash"}
                          onChange={(e) => setPayForm({ ...payForm, [r._id]: { ...payForm[r._id], method: e.target.value } })}
                          className="border rounded-lg px-2 py-1.5 text-sm"
                        >
                          <option value="cash">Cash</option>
                          <option value="bank_transfer">Bank Transfer</option>
                          <option value="card">Card</option>
                          <option value="other">Other</option>
                        </select>
                        <button onClick={() => handlePay(r._id)} className="text-sm bg-primary text-white px-3 py-1.5 rounded-lg">
                          Record Payment
                        </button>
                      </>
                    )}
                    <button onClick={() => printVoucher(r, r.student)} className="text-sm bg-campus-ink text-white px-3 py-1.5 rounded-lg font-semibold">
                      Print / Download Voucher PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminFinance;
