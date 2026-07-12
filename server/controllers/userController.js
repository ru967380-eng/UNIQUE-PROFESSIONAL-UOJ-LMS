const User = require("../models/User");

// @desc   Search users by name/email/roll number/employee ID, optionally
//         filtered by role. Used to power searchable user-picker UI
//         components (e.g. "issue certificate to...", "project supervisor").
//         Returns only non-sensitive fields.
// @route  GET /api/users/search?q=&role=&limit=
exports.searchUsers = async (req, res) => {
  try {
    const { q = "", role, limit = 10 } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (q.trim()) {
      const regex = new RegExp(q.trim(), "i");
      filter.$or = [{ name: regex }, { email: regex }, { rollNumber: regex }, { employeeId: regex }];
    }

    const users = await User.find(filter)
      .select("name email role rollNumber employeeId department")
      .limit(Math.min(Number(limit) || 10, 25));

    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: "Error searching users", error: err.message });
  }
};
