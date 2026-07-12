import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

// Empty string means "same origin as the page" - correct once client+server
// are one deployed service. Local dev overrides this via VITE_SOCKET_URL
// in client/.env.development.
const FILE_BASE_URL = (import.meta.env.VITE_SOCKET_URL || "").replace(/\/$/, "");

const TeacherMaterials = () => {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [chapterTitle, setChapterTitle] = useState("");
  const [type, setType] = useState("notesUrl");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [chapters, setChapters] = useState([]);

  const loadCourses = async () => {
    const res = await api.get("/teacher/dashboard");
    setCourses(res.data.courses);
    if (res.data.courses.length && !courseId) setCourseId(res.data.courses[0]._id);
  };

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    const course = courses.find((c) => c._id === courseId);
    setChapters(course?.chapters || []);
  }, [courseId, courses]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg("Please choose a file first");
      return;
    }
    setUploading(true);
    setMessage("");
    setErrorMsg("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("chapterTitle", chapterTitle || "Untitled Chapter");
      formData.append("type", type);

      await api.post(`/teacher/courses/${courseId}/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setMessage("File uploaded successfully.");
      setFile(null);
      setChapterTitle("");
      await loadCourses();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashboardLayout title="Course Materials">
      <div className="grid gap-6 max-w-xl">
        <form onSubmit={handleUpload} className="bg-white border rounded-xl p-4 grid gap-3">
          <h2 className="font-semibold">Upload Lecture Material</h2>

          {message && <p className="text-green-600 text-sm">{message}</p>}
          {errorMsg && <p className="text-red-500 text-sm">{errorMsg}</p>}

          <div>
            <label className="text-sm font-medium block mb-1">Course</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Chapter Title</label>
            <input
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder="e.g. Week 1 - Introduction"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Material Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full border rounded-lg px-3 py-2">
              <option value="notesUrl">PDF Notes</option>
              <option value="pptUrl">PPT Slides</option>
              <option value="videoUrl">Video Lecture</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">File</label>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files[0])}
              className="w-full border rounded-lg px-3 py-2"
            />
            <p className="text-xs text-gray-400 mt-1">
              Accepted: PDF, DOC(X), PPT(X), MP4/MOV/AVI, JPG/PNG. Max 100MB. Stored on your server's local disk
              — no paid storage service required.
            </p>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="bg-primary text-white rounded-lg py-2 font-medium hover:opacity-90 disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </form>

        {chapters.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold mb-3">Uploaded Chapters</h2>
            <div className="bg-white border rounded-xl divide-y">
              {chapters.map((ch, i) => (
                <div key={i} className="p-3 text-sm">
                  <p className="font-medium">{ch.title}</p>
                  <div className="flex gap-3 mt-1 text-xs">
                    {ch.notesUrl && <a className="text-primary" href={`${FILE_BASE_URL}${ch.notesUrl}`} target="_blank" rel="noreferrer">Notes</a>}
                    {ch.pptUrl && <a className="text-primary" href={`${FILE_BASE_URL}${ch.pptUrl}`} target="_blank" rel="noreferrer">Slides</a>}
                    {ch.videoUrl && <a className="text-primary" href={`${FILE_BASE_URL}${ch.videoUrl}`} target="_blank" rel="noreferrer">Video</a>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TeacherMaterials;
