const Book = require("../models/Book");
const BorrowRecord = require("../models/BorrowRecord");
const FeeRecord = require("../models/FeeRecord");

const FINE_PER_DAY = 5; // currency units per day overdue - adjust to your institution's policy
const LOAN_DAYS = 14;

// @desc   List/search books
// @route  GET /api/library/books?search=...
exports.getBooks = async (req, res) => {
  try {
    const filter = {};
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: "i" } },
        { author: { $regex: req.query.search, $options: "i" } },
        { category: { $regex: req.query.search, $options: "i" } },
      ];
    }
    const books = await Book.find(filter).sort({ title: 1 });
    res.json({ books });
  } catch (err) {
    res.status(500).json({ message: "Error fetching books", error: err.message });
  }
};

// @desc   Add a new book to the library
// @route  POST /api/admin/library/books
exports.addBook = async (req, res) => {
  try {
    const { title, author, isbn, category, totalCopies } = req.body;
    const book = await Book.create({
      title,
      author,
      isbn,
      category,
      totalCopies: totalCopies || 1,
      availableCopies: totalCopies || 1,
    });
    res.status(201).json({ message: "Book added", book });
  } catch (err) {
    res.status(500).json({ message: "Error adding book", error: err.message });
  }
};

// @desc   Update a book's details (e.g. add more copies)
// @route  PUT /api/admin/library/books/:id
exports.updateBook = async (req, res) => {
  try {
    const { title, author, category, totalCopies } = req.body;
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    if (totalCopies !== undefined) {
      const diff = totalCopies - book.totalCopies;
      book.totalCopies = totalCopies;
      book.availableCopies = Math.max(0, book.availableCopies + diff);
    }
    if (title !== undefined) book.title = title;
    if (author !== undefined) book.author = author;
    if (category !== undefined) book.category = category;

    await book.save();
    res.json({ message: "Book updated", book });
  } catch (err) {
    res.status(500).json({ message: "Error updating book", error: err.message });
  }
};

// @desc   Issue a book to a student
// @route  POST /api/admin/library/issue
exports.issueBook = async (req, res) => {
  try {
    const { bookId, studentId, borrowDate, dueDate: requestedDueDate } = req.body;
    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: "Book not found" });
    if (book.availableCopies < 1) return res.status(400).json({ message: "No copies available" });

    const unpaidFees = await FeeRecord.countDocuments({ student: studentId, status: { $ne: "paid" } });
    if (unpaidFees > 0) {
      return res.status(400).json({ message: "Book cannot be issued until the student's fee is fully paid" });
    }

    const issueDate = borrowDate ? new Date(borrowDate) : new Date();
    const dueDate = requestedDueDate ? new Date(requestedDueDate) : new Date(issueDate);
    if (!requestedDueDate) dueDate.setDate(dueDate.getDate() + LOAN_DAYS);

    const record = await BorrowRecord.create({ book: bookId, student: studentId, borrowDate: issueDate, dueDate });

    book.availableCopies -= 1;
    await book.save();

    res.status(201).json({ message: "Book issued", record });
  } catch (err) {
    res.status(500).json({ message: "Error issuing book", error: err.message });
  }
};

// @desc   Return a book, auto-calculating any overdue fine
// @route  POST /api/admin/library/return
exports.returnBook = async (req, res) => {
  try {
    const { recordId } = req.body;
    const record = await BorrowRecord.findById(recordId).populate("book");
    if (!record) return res.status(404).json({ message: "Borrow record not found" });
    if (record.status === "returned") return res.status(400).json({ message: "Already returned" });

    const now = new Date();
    const overdueDays = Math.max(0, Math.ceil((now - record.dueDate) / (1000 * 60 * 60 * 24)));
    const fine = overdueDays * FINE_PER_DAY;

    record.returnDate = now;
    record.status = "returned";
    record.fine = fine;
    await record.save();

    const book = await Book.findById(record.book._id);
    book.availableCopies += 1;
    await book.save();

    res.json({ message: "Book returned", record, fine });
  } catch (err) {
    res.status(500).json({ message: "Error returning book", error: err.message });
  }
};

// @desc   Get all borrow records (admin view)
// @route  GET /api/admin/library/records
exports.getAllRecords = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const records = await BorrowRecord.find(filter)
      .populate("book", "title author")
      .populate("student", "name rollNumber")
      .sort({ createdAt: -1 });
    res.json({ records });
  } catch (err) {
    res.status(500).json({ message: "Error fetching records", error: err.message });
  }
};

exports.getLibraryReport = async (req, res) => {
  try {
    const [totalBooks, availableBooks, issuedBooks, overdueBooks, returnedBooks, records] = await Promise.all([
      Book.countDocuments(),
      Book.aggregate([{ $group: { _id: null, count: { $sum: "$availableCopies" } } }]),
      BorrowRecord.countDocuments({ status: "borrowed" }),
      BorrowRecord.countDocuments({ status: "borrowed", dueDate: { $lt: new Date() } }),
      BorrowRecord.countDocuments({ status: "returned" }),
      BorrowRecord.find()
        .populate("book", "title author category")
        .populate("student", "name rollNumber department")
        .sort({ createdAt: -1 })
        .limit(100),
    ]);

    res.json({
      summary: {
        totalBooks,
        availableCopies: availableBooks[0]?.count || 0,
        issuedBooks,
        overdueBooks,
        returnedBooks,
      },
      records,
    });
  } catch (err) {
    res.status(500).json({ message: "Error generating library report", error: err.message });
  }
};

// @desc   Student's own borrowed books
// @route  GET /api/student/library/my-books
exports.getMyBorrowedBooks = async (req, res) => {
  try {
    const records = await BorrowRecord.find({ student: req.user._id })
      .populate("book", "title author category")
      .sort({ createdAt: -1 });
    res.json({ records });
  } catch (err) {
    res.status(500).json({ message: "Error fetching your books", error: err.message });
  }
};
