const FeeRecord = require("../models/FeeRecord");

// Pulls the four voucher fee heads out of a request body, coerces them to
// numbers, and sums them into totalAmount so the printed voucher and the
// stored/payable amount can never drift apart. Falls back to a manually
// supplied totalAmount for older callers that don't send a breakdown.
const buildFeeBreakdown = (body) => {
  const tuitionFee = Number(body.tuitionFee) || 0;
  const examinationFee = Number(body.examinationFee) || 0;
  const otherDues = Number(body.otherDues) || 0;
  const degreeVerificationFee = Number(body.degreeVerificationFee) || 0;
  const breakdownSum = tuitionFee + examinationFee + otherDues + degreeVerificationFee;

  return {
    tuitionFee,
    examinationFee,
    otherDues,
    degreeVerificationFee,
    totalAmount: breakdownSum > 0 ? breakdownSum : Number(body.totalAmount) || 0,
  };
};

// @desc   Create a fee challan for a student
// @route  POST /api/admin/finance/fees
exports.createFeeRecord = async (req, res) => {
  try {
    const { studentId, semester, semesterTerm, academicYear, program, fatherName, session, description, scholarshipDiscount, dueDate } = req.body;

    const record = await FeeRecord.create({
      student: studentId,
      semester,
      semesterTerm: semesterTerm === "Fall" ? "Fall" : "Spring",
      academicYear: academicYear || "",
      program: program || "",
      fatherName: fatherName || "",
      session: session || "",
      description,
      ...buildFeeBreakdown(req.body),
      scholarshipDiscount: scholarshipDiscount || 0,
      dueDate,
    });

    res.status(201).json({ message: "Fee challan generated", record });
  } catch (err) {
    res.status(500).json({ message: "Error creating fee record", error: err.message });
  }
};

// @desc   Get all fee records (admin), optionally filtered by status
// @route  GET /api/admin/finance/fees?status=unpaid
exports.getAllFeeRecords = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const records = await FeeRecord.find(filter)
      .populate("student", "name rollNumber email department semester")
      .sort({ createdAt: -1 });
    res.json({ records });
  } catch (err) {
    res.status(500).json({ message: "Error fetching fee records", error: err.message });
  }
};

exports.verifyStudentFeeStatus = async (req, res) => {
  try {
    const records = await FeeRecord.find({ student: req.params.studentId }).sort({ createdAt: -1 });
    const unpaid = records.filter((record) => record.status !== "paid");
    res.json({
      isClear: unpaid.length === 0,
      unpaidCount: unpaid.length,
      records,
    });
  } catch (err) {
    res.status(500).json({ message: "Error verifying student fee status", error: err.message });
  }
};

exports.getFinanceReport = async (req, res) => {
  try {
    const records = await FeeRecord.find().populate("student", "name rollNumber department semester").sort({ createdAt: -1 });
    const summary = records.reduce(
      (acc, record) => {
        const paid = record.payments.reduce((sum, payment) => sum + payment.amount, 0);
        const payable = record.totalAmount - record.scholarshipDiscount;
        acc.totalPayable += payable;
        acc.totalCollected += paid;
        acc.balance += Math.max(0, payable - paid);
        acc[record.status] += 1;
        return acc;
      },
      { totalPayable: 0, totalCollected: 0, balance: 0, paid: 0, partial: 0, unpaid: 0 }
    );
    res.json({ summary, records });
  } catch (err) {
    res.status(500).json({ message: "Error generating finance report", error: err.message });
  }
};

// @desc   Record a payment against a fee challan (cash/bank transfer collected offline —
//         no paid payment gateway required)
// @route  POST /api/admin/finance/fees/:id/pay
exports.recordPayment = async (req, res) => {
  try {
    const { amount, method, transactionRef } = req.body;
    const record = await FeeRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: "Fee record not found" });

    record.payments.push({
      amount,
      method: method || "cash",
      transactionRef: transactionRef || "",
      recordedBy: req.user._id,
    });
    record.recalculateStatus();

    await record.save();
    res.json({ message: "Payment recorded", record });
  } catch (err) {
    res.status(500).json({ message: "Error recording payment", error: err.message });
  }
};

// @desc   Student's own fee status + receipts
// @route  GET /api/student/finance/my-fees
exports.getMyFees = async (req, res) => {
  try {
    const records = await FeeRecord.find({ student: req.user._id }).sort({ createdAt: -1 });
    res.json({ records });
  } catch (err) {
    res.status(500).json({ message: "Error fetching your fees", error: err.message });
  }
};

exports.generateMyVoucher = async (req, res) => {
  try {
    const { semester, semesterTerm, academicYear, program, fatherName, session, description, scholarshipDiscount, dueDate } = req.body;
    const record = await FeeRecord.create({
      student: req.user._id,
      semester: semester || req.user.semester,
      semesterTerm: semesterTerm === "Fall" ? "Fall" : "Spring",
      academicYear: academicYear || "",
      program: program || "",
      fatherName: fatherName || "",
      session: session || "",
      description: description || "Student Generated Fee Voucher",
      ...buildFeeBreakdown(req.body),
      scholarshipDiscount: scholarshipDiscount || 0,
      dueDate,
    });
    res.status(201).json({ message: "Voucher generated", record });
  } catch (err) {
    res.status(500).json({ message: "Error generating voucher", error: err.message });
  }
};
