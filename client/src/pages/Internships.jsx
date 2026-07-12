import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import OpportunityBoard from "../components/OpportunityBoard";

const Internships = () => {
  const { user } = useAuth();
  const canPost = ["teacher", "admin", "superadmin"].includes(user?.role);

  return (
    <DashboardLayout title="Internships">
      <OpportunityBoard
        kind="internship"
        endpoint="/internships"
        canPost={canPost}
        postDefaults={{
          title: "",
          company: "",
          description: "",
          department: "",
          duration: "",
          stipend: "",
          location: "",
          applicationDeadline: "",
        }}
        extraPostFields={(form, setForm) => (
          <>
            <input
              placeholder="Duration (e.g. 8 weeks)"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              className="campus-input"
            />
            <input
              placeholder="Stipend (optional)"
              value={form.stipend}
              onChange={(e) => setForm({ ...form, stipend: e.target.value })}
              className="campus-input"
            />
            <input
              placeholder="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="campus-input"
            />
            <input
              placeholder="Department (blank = all)"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="campus-input"
            />
          </>
        )}
      />
    </DashboardLayout>
  );
};

export default Internships;
