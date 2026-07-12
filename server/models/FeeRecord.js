const mongoose = require("mongoose");
const crypto = require("crypto");

const paymentSchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  method: { type: String, enum: ["cash", "bank_transfer", "card", "other"], default: "cash" },
  transactionRef: { type: String, default: "" },
  paidAt: { type: Date, default: Date.now },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
});

const feeRecordSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    semester: { type: Number },
    semesterTerm: { type: String, enum: ["Spring", "Fall"], default: "Spring" },
    academicYear: { type: String, default: "" },
    program: { type: String, default: "" },
    fatherName: { type: String, default: "" },
    session: { type: String, default: "" },
    description: { type: String, default: "Semester Tuition Fee" },
    challanNumber: { type: String, unique: true },
    // Individual fee heads, matching the printed voucher line items
    tuitionFee: { type: Number, default: 0 },
    examinationFee: { type: Number, default: 0 },
    otherDues: { type: Number, default: 0 },
    degreeVerificationFee: { type: Number, default: 0 },
    // totalAmount is kept as the authoritative "net payable" figure used for
    // payment tracking; it's auto-derived from the fee heads above when they're
    // provided (see financeController), so it always stays in sync with the voucher.
    totalAmount: { type: Number, required: true },
    scholarshipDiscount: { type: Number, default: 0 },
    dueDate: { type: Date, required: true },
    payments: [paymentSchema],
    status: { type: String, enum: ["unpaid", "partial", "paid"], default: "unpaid" },
  },
  { timestamps: true }
);

feeRecordSchema.pre("validate", function (next) {
  if (!this.challanNumber) {
    this.challanNumber = "CHL-" + crypto.randomBytes(5).toString("hex").toUpperCase();
  }
  next();
});

feeRecordSchema.methods.recalculateStatus = function () {
  const paid = this.payments.reduce((sum, p) => sum + p.amount, 0);
  const payable = this.totalAmount - this.scholarshipDiscount;
  if (paid >= payable) this.status = "paid";
  else if (paid > 0) this.status = "partial";
  else this.status = "unpaid";
};

module.exports = mongoose.model("FeeRecord", feeRecordSchema);
