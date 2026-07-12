const Event = require("../models/Event");

// @desc   Admin/teacher creates an academic calendar event
// @route  POST /api/events
exports.createEvent = async (req, res) => {
  try {
    const { title, description, type, startDate, endDate, department, audienceRoles, location } = req.body;
    if (!title || !startDate) {
      return res.status(400).json({ message: "Title and startDate are required" });
    }

    const event = await Event.create({
      title,
      description,
      type,
      startDate,
      endDate,
      department: department || "",
      audienceRoles: audienceRoles || [],
      location,
      createdBy: req.user._id,
    });

    res.status(201).json({ message: "Event created", event });
  } catch (err) {
    res.status(500).json({ message: "Error creating event", error: err.message });
  }
};

// @desc   Get events relevant to the logged-in user, optionally within a date range
// @route  GET /api/events?from=&to=
exports.getMyEvents = async (req, res) => {
  try {
    const user = req.user;
    const filter = {
      $and: [
        { $or: [{ audienceRoles: { $size: 0 } }, { audienceRoles: user.role }] },
        { $or: [{ department: "" }, { department: user.department || "" }] },
      ],
    };

    if (req.query.from || req.query.to) {
      filter.startDate = {};
      if (req.query.from) filter.startDate.$gte = new Date(req.query.from);
      if (req.query.to) filter.startDate.$lte = new Date(req.query.to);
    }

    const events = await Event.find(filter).populate("createdBy", "name role").sort({ startDate: 1 });
    res.json({ events });
  } catch (err) {
    res.status(500).json({ message: "Error fetching events", error: err.message });
  }
};

// @desc   Update an event (creator or admin)
// @route  PUT /api/events/:id
exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const isOwner = event.createdBy.toString() === req.user._id.toString();
    const isAdmin = ["admin", "superadmin"].includes(req.user.role);
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You can only edit your own events" });
    }

    Object.assign(event, req.body);
    await event.save();
    res.json({ message: "Event updated", event });
  } catch (err) {
    res.status(500).json({ message: "Error updating event", error: err.message });
  }
};

// @desc   Delete an event (creator or admin)
// @route  DELETE /api/events/:id
exports.deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const isOwner = event.createdBy.toString() === req.user._id.toString();
    const isAdmin = ["admin", "superadmin"].includes(req.user.role);
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You can only delete your own events" });
    }

    await event.deleteOne();
    res.json({ message: "Event deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting event", error: err.message });
  }
};
