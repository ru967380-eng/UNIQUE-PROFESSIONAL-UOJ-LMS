import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import OpportunityBoard from "../components/OpportunityBoard";

const Placements = () => {
  const { user } = useAuth();
  const canPost = ["admin", "superadmin"].includes(user?.role);

  return (
    <DashboardLayout title="Placement Portal">
      <OpportunityBoard
        kind="placement"
        endpoint="/placements"
        canPost={canPost}
        postDefaults={{
          title: "",
          company: "",
          description: "",
          type: "full_time",
          eligibility: "",
          salaryRange: "",
          location: "",
          applicationDeadline: "",
        }}
        extraPostFields={(form, setForm) => (
          <>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="campus-input">
              <option value="full_time">Full time</option>
              <option value="part_time">Part time</option>
              <option value="contract">Contract</option>
            </select>
            <input
              placeholder="Eligibility (e.g. CGPA 3.0+, final year)"
              value={form.eligibility}
              onChange={(e) => setForm({ ...form, eligibility: e.target.value })}
              className="campus-input"
            />
            <input
              placeholder="Salary range (optional)"
              value={form.salaryRange}
              onChange={(e) => setForm({ ...form, salaryRange: e.target.value })}
              className="campus-input"
            />
            <input
              placeholder="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="campus-input"
            />
          </>
        )}
      />
    </DashboardLayout>
  );
};

export default Placements;
