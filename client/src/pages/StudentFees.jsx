import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import usePrintVoucher from "../hooks/usePrintVoucher";

const statusColor = { paid: "text-green-600 bg-green-50", partial: "text-yellow-600 bg-yellow-50", unpaid: "text-red-500 bg-red-50" };

const emptyVoucher = {
  semester: "",
  program: "",
  fatherName: "",
  session: "",
  academicYear: String(new Date().getFullYear()),
  description: "Semester Tuition Fee",
  tuitionFee: 22320,
  examinationFee: 2070,
  otherDues: 9450,
  degreeVerificationFee: 1500,
  scholarshipDiscount: 0,
  dueDate: "",
};

const StudentFees = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [message, setMessage] = useState("");
  const [voucher, setVoucher] = useState(emptyVoucher);
  const { printVoucher } = usePrintVoucher();

  const loadFees = () =>
    api
      .get("/student/finance/my-fees")
      .then((res) => setRecords(res.data.records))
      .catch((err) => setErrorMsg(err.response?.data?.message || "Failed to load fee records"));

  useEffect(() => {
    loadFees();
  }, []);

  // Two distinct "Generate Fall Semester Voucher" / "Generate Spring Semester
  // Voucher" buttons submit the same form; the browser's SubmitEvent tells us
  // which one was actually clicked via nativeEvent.submitter, so native
  // "required" field validation keeps working normally either way.
  const createVoucher = async (e) => {
    e.preventDefault();
    const semesterTerm = e.nativeEvent.submitter?.value === "Fall" ? "Fall" : "Spring";
    if (!voucher.dueDate) {
      setErrorMsg("Please set a due date.");
      return;
    }
    try {
      await api.post("/student/finance/vouchers", { ...voucher, semesterTerm });
      setMessage(`${semesterTerm} Semester voucher generated successfully.`);
      setErrorMsg("");
      setVoucher(emptyVoucher);
      loadFees();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Failed to generate voucher");
    }
  };

  return (
    <DashboardLayout title="Fee Status">
      {errorMsg && <p className="text-red-500 text-sm mb-2">{errorMsg}</p>}
      {message && <p className="text-green-600 text-sm mb-2">{message}</p>}
      <form onSubmit={createVoucher} className="mb-6 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Generate Fee Voucher</h2>
        <input type="number" placeholder="Semester (e.g. 4)" value={voucher.semester}
          onChange={(e) => setVoucher({ ...voucher, semester: e.target.value })} className="border rounded-lg px-3 py-2" />
        <input placeholder="Academic Year e.g. 2025" value={voucher.academicYear}
          onChange={(e) => setVoucher({ ...voucher, academicYear: e.target.value })} className="border rounded-lg px-3 py-2" />
        <input placeholder="Program" value={voucher.program}
          onChange={(e) => setVoucher({ ...voucher, program: e.target.value })} className="border rounded-lg px-3 py-2" />
        <input placeholder="Father Name" value={voucher.fatherName}
          onChange={(e) => setVoucher({ ...voucher, fatherName: e.target.value })} className="border rounded-lg px-3 py-2" />
        <input placeholder="Session e.g. 2023-27" value={voucher.session}
          onChange={(e) => setVoucher({ ...voucher, session: e.target.value })} className="border rounded-lg px-3 py-2" />
        <input placeholder="Description" value={voucher.description}
          onChange={(e) => setVoucher({ ...voucher, description: e.target.value })} className="border rounded-lg px-3 py-2" />

        <div className="sm:col-span-2 grid gap-3 rounded-lg border border-dashed p-3 sm:grid-cols-4">
          <label className="text-xs text-gray-500 sm:col-span-4 -mb-1">Fee breakdown (as it appears on the voucher)</label>
          <div>
            <label className="text-xs text-gray-400">Tuition Fee</label>
            <input type="number" value={voucher.tuitionFee}
              onChange={(e) => setVoucher({ ...voucher, tuitionFee: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-400">Examination Fee</label>
            <input type="number" value={voucher.examinationFee}
              onChange={(e) => setVoucher({ ...voucher, examinationFee: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-400">Other Dues</label>
            <input type="number" value={voucher.otherDues}
              onChange={(e) => setVoucher({ ...voucher, otherDues: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-400">Degree Verification Fee</label>
            <input type="number" value={voucher.degreeVerificationFee}
              onChange={(e) => setVoucher({ ...voucher, degreeVerificationFee: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
          </div>
        </div>

        <input type="number" placeholder="Scholarship Discount" value={voucher.scholarshipDiscount}
          onChange={(e) => setVoucher({ ...voucher, scholarshipDiscount: e.target.value })} className="border rounded-lg px-3 py-2" />
        <div>
          <label className="text-xs text-gray-400">Due Date</label>
          <input required type="date" value={voucher.dueDate}
            onChange={(e) => setVoucher({ ...voucher, dueDate: e.target.value })} className="border rounded-lg px-3 py-2 w-full" />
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
      {records.length === 0 ? (
        <p className="text-gray-500 text-sm">No fee challans generated for you yet.</p>
      ) : (
        <div className="grid gap-4">
          {records.map((r) => {
            const paid = r.payments.reduce((sum, p) => sum + p.amount, 0);
            const payable = r.totalAmount - r.scholarshipDiscount;
            return (
              <div key={r._id} className="bg-white border rounded-xl p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium">{r.description}</p>
                    <p className="text-xs text-gray-400">
                      Challan: {r.challanNumber} • {r.semesterTerm || "Spring"} Semester{r.academicYear ? `, ${r.academicYear}` : ""}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor[r.status]}`}>
                    {r.status.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-sm mb-2">
                  <div>
                    <p className="text-gray-400 text-xs">Total</p>
                    <p className="font-medium">{r.totalAmount}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Discount</p>
                    <p className="font-medium">{r.scholarshipDiscount}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Paid</p>
                    <p className="font-medium">{paid} / {payable}</p>
                  </div>
                </div>
                <p className="text-xs text-gray-400">Due {new Date(r.dueDate).toLocaleDateString()}</p>
                <button onClick={() => printVoucher(r, user)} className="mt-3 rounded-lg bg-campus-ink px-4 py-2 text-sm font-semibold text-white">
                  Download / Print Voucher PDF
                </button>

                {r.payments.length > 0 && (
                  <div className="mt-3 border-t pt-2">
                    <p className="text-xs font-medium text-gray-500 mb-1">Payment History (Receipt)</p>
                    {r.payments.map((p, i) => (
                      <p key={i} className="text-xs text-gray-500">
                        {new Date(p.paidAt).toLocaleDateString()} — {p.amount} via {p.method}
                        {p.transactionRef ? ` (${p.transactionRef})` : ""}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentFees;
