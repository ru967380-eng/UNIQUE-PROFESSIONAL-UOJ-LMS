const Project = require("../models/Project");
const { notifyUsers } = require("../services/notificationService");

// @desc   Student proposes a project (or teacher creates one directly)
// @route  POST /api/projects
exports.createProject = async (req, res) => {
  try {
    const { title, description, students, supervisor, department, semester } = req.body;
    if (!title || !supervisor) {
      return res.status(400).json({ message: "Title and supervisor are required" });
    }

    const studentIds = req.user.role === "student" ? [req.user._id, ...(students || [])] : students || [];

    const project = await Project.create({
      title,
      description,
      students: [...new Set(studentIds.map((s) => s.toString()))],
      supervisor,
      department,
      semester,
      status: req.user.role === "student" ? "proposed" : "approved",
    });

    await notifyUsers([supervisor], {
      type: "system",
      title: `New project proposal: ${title}`,
      link: "/projects",
      relatedId: project._id,
    });

    res.status(201).json({ message: "Project created", project });
  } catch (err) {
    res.status(500).json({ message: "Error creating project", error: err.message });
  }
};

// @desc   List projects relevant to the logged-in user
// @route  GET /api/projects
exports.getMyProjects = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "student") filter = { students: req.user._id };
    else if (req.user.role === "teacher") filter = { supervisor: req.user._id };
    // admin sees all

    const projects = await Project.find(filter)
      .populate("students", "name rollNumber")
      .populate("supervisor", "name")
      .sort({ createdAt: -1 });

    res.json({ projects });
  } catch (err) {
    res.status(500).json({ message: "Error fetching projects", error: err.message });
  }
};

// @desc   Supervisor/admin updates a project (status, grade, milestones, links)
// @route  PUT /api/projects/:id
exports.updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const isSupervisor = project.supervisor.toString() === req.user._id.toString();
    const isAdmin = ["admin", "superadmin"].includes(req.user.role);
    const isMember = project.students.some((s) => s.toString() === req.user._id.toString());

    if (!isSupervisor && !isAdmin && !isMember) {
      return res.status(403).json({ message: "You don't have access to this project" });
    }
    // Students can only update repoUrl/demoUrl/milestones, not grade/status
    if (isMember && !isSupervisor && !isAdmin) {
      const { repoUrl, demoUrl, milestones } = req.body;
      if (repoUrl !== undefined) project.repoUrl = repoUrl;
      if (demoUrl !== undefined) project.demoUrl = demoUrl;
      if (milestones !== undefined) project.milestones = milestones;
    } else {
      Object.assign(project, req.body);
    }

    await project.save();
    res.json({ message: "Project updated", project });
  } catch (err) {
    res.status(500).json({ message: "Error updating project", error: err.message });
  }
};

// @desc   Delete a project (supervisor or admin)
// @route  DELETE /api/projects/:id
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const isSupervisor = project.supervisor.toString() === req.user._id.toString();
    const isAdmin = ["admin", "superadmin"].includes(req.user.role);
    if (!isSupervisor && !isAdmin) {
      return res.status(403).json({ message: "Only the supervisor or admin can delete this project" });
    }

    await project.deleteOne();
    res.json({ message: "Project deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting project", error: err.message });
  }
};
