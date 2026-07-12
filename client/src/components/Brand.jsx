export const LOGO_SRC = "/brand/uoj-logo.png";
export const CAMPUS_SRC = "/brand/uoj-campus.png";

const Brand = ({ compact = false }) => (
  <div className="flex items-center gap-3">
    <img
      src={LOGO_SRC}
      alt="University of Jhang"
      className={compact ? "h-10 w-10 object-contain" : "h-14 w-14 object-contain"}
    />
    <div>
      <p className={compact ? "text-base font-black text-campus-ink" : "text-xl font-black text-campus-ink"}>
        University of Jhang
      </p>
      <p className="text-xs font-semibold uppercase tracking-wide text-campus-gold">
        Learning Management System
      </p>
    </div>
  </div>
);

export default Brand;
