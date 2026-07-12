/**
 * GPA / CGPA calculation utilities, using a standard 4.0 scale grading table.
 * Percentage bands can be tuned per university policy.
 */
const GRADE_TABLE = [
  { min: 85, grade: "A", points: 4.0 },
  { min: 80, grade: "A-", points: 3.7 },
  { min: 75, grade: "B+", points: 3.4 },
  { min: 70, grade: "B", points: 3.0 },
  { min: 65, grade: "B-", points: 2.7 },
  { min: 61, grade: "C+", points: 2.4 },
  { min: 58, grade: "C", points: 2.0 },
  { min: 55, grade: "C-", points: 1.7 },
  { min: 50, grade: "D", points: 1.0 },
  { min: 0, grade: "F", points: 0.0 },
];

function percentageToGrade(percentage) {
  const band = GRADE_TABLE.find((b) => percentage >= b.min);
  return band || GRADE_TABLE[GRADE_TABLE.length - 1];
}

/**
 * Computes grade + grade points for each course, and the GPA for the semester
 * (credit-hour weighted average of grade points).
 * @param {Array} courses - [{ marksObtained, totalMarks, creditHours, ... }]
 * @returns {{ courses: Array, gpa: number }}
 */
function calculateSemesterGPA(courses = []) {
  let totalPoints = 0;
  let totalCredits = 0;

  const gradedCourses = courses.map((c) => {
    const total = c.totalMarks || 100;
    const percentage = total > 0 ? (c.marksObtained / total) * 100 : 0;
    const band = percentageToGrade(percentage);
    const credits = c.creditHours || 3;

    totalPoints += band.points * credits;
    totalCredits += credits;

    return {
      ...c,
      grade: band.grade,
      gradePoints: band.points,
    };
  });

  const gpa = totalCredits > 0 ? Number((totalPoints / totalCredits).toFixed(2)) : 0;

  return { courses: gradedCourses, gpa };
}

/**
 * Computes CGPA across all of a student's published semester results,
 * weighted by each semester's total credit hours.
 * @param {Array} results - array of Result documents (with .courses[] and .gpa)
 * @returns {number} cgpa
 */
function calculateCGPA(results = []) {
  let totalPoints = 0;
  let totalCredits = 0;

  results.forEach((r) => {
    (r.courses || []).forEach((c) => {
      const credits = c.creditHours || 3;
      const points = c.gradePoints != null ? c.gradePoints : 0;
      totalPoints += points * credits;
      totalCredits += credits;
    });
  });

  return totalCredits > 0 ? Number((totalPoints / totalCredits).toFixed(2)) : 0;
}

module.exports = { percentageToGrade, calculateSemesterGPA, calculateCGPA, GRADE_TABLE };
