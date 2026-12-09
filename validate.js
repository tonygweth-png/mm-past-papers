// validate.js: checks that a paper from the database has everything the app needs

const REQUIRED_TEXT_FIELDS = ["courseCode", "courseName", "examType", "fileUrl"];
const REQUIRED_NUMBER_FIELDS = ["paperYear", "studyYear"];

// Returns a list of problems. An empty list means the paper is fine.
export function findProblems(paper) {
    const problems = [];

    for (const field of REQUIRED_TEXT_FIELDS) {
        if (typeof paper[field] !== "string" || paper[field].trim() === "") {
            problems.push(`${field} is missing or is not text`);
        }
    }

    for (const field of REQUIRED_NUMBER_FIELDS) {
        if (typeof paper[field] !== "number") {
            problems.push(`${field} is missing or is not a number`);
        }
    }

    // File names must be lowercase with no spaces, so they also work on a real web server
    if (typeof paper.fileUrl === "string") {
        if (paper.fileUrl !== paper.fileUrl.toLowerCase()) {
            problems.push("fileUrl has capital letters (use lowercase only)");
        }
        if (paper.fileUrl.includes(" ")) {
            problems.push("fileUrl contains a space");
        }
        if (!paper.fileUrl.endsWith(".pdf")) {
            problems.push("fileUrl should end in .pdf");
        }
    }

    return problems;
}