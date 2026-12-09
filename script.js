// ============================================
// PAST PAPERS APP: script.js
//
// How this file is organised:
//   1. Imports, settings and state
//   2. Page elements
//   3. Search logic     (which papers match?)
//   4. Display          (how do they look?)
//   5. Putting it together
//   6. Events           (when does it run?)
//   7. Start
// ============================================


// ---------- 1. IMPORTS, SETTINGS AND STATE ----------
import { fetchPapers } from "./firebase.js";   // the only link to Firebase
import { findProblems } from "./validate.js";
const PAGE_SIZE = 10;              // papers shown at a time (use 20 once you have many)

// The app's state: what it is doing right now.
let papers = [];                  // every paper from Firebase (empty until loaded)
let isLoading = true;             // true until the papers have arrived
let currentMatches = [];          // the papers that matched the latest search
let visibleCount = PAGE_SIZE;     // how many of those matches are showing


// ---------- 2. PAGE ELEMENTS ----------
const courseInput = document.querySelector("#course");
const studyYearSelect = document.querySelector("#study-year");
const paperYearSelect = document.querySelector("#paper-year");
const searchForm = document.querySelector("#search form");
const clearButton = document.querySelector("#clear-filters");   // optional: may not exist
const message = document.querySelector("#result-message");
const hint = document.querySelector("#result-hint");
const resultsList = document.querySelector("#results-list");
const showMoreButton = document.querySelector("#show-more");
const retryButton = document.querySelector("#retry-button");


// ---------- 3. SEARCH LOGIC ----------
// Lowercase and ignore spaces and hyphens, so "ICS2203", "ics 2203"
// and "ICS-2203" all count as the same thing.
function normalize(text) {
    return text.toLowerCase().replaceAll(" ", "").replaceAll("-", "");
}

// Does the typed text appear in the course code or the course name?
function matchesSearch(paper, searchText) {
    const clean = normalize(searchText);
    const codeMatches = normalize(paper.courseCode).includes(clean);
    const nameMatches = normalize(paper.courseName).includes(clean);
    return codeMatches || nameMatches;
}

// Dropdowns give text, papers store numbers, so convert with Number().
// An empty choice means "no filter", so everything passes.
function matchesYear(paper, selectedYear) {
    return selectedYear === "" || paper.paperYear === Number(selectedYear);
}

function matchesStudyYear(paper, selectedStudyYear) {
    return selectedStudyYear === "" || paper.studyYear === Number(selectedStudyYear);
}

// A paper is shown only if it passes every filter.
function matchesAll(paper, filters) {
    return matchesSearch(paper, filters.searchText)
        && matchesYear(paper, filters.paperYear)
        && matchesStudyYear(paper, filters.studyYear);
}

function filterPapers(filters) {
    return papers.filter(paper => matchesAll(paper, filters));
}

// Has the student typed or chosen anything yet?
function hasActiveFilters(filters) {
    return filters.searchText.trim() !== ""
        || filters.paperYear !== ""
        || filters.studyYear !== "";
}

function getResultsMessage(count, searchText) {
    const cleanText = searchText.trim();

    if (count === 0 && cleanText !== "") {
        return `No papers found for "${cleanText}"`;
    } else if (count === 0) {
        return "No papers match these filters";
    } else if (count === 1) {
        return "1 paper found";
    } else {
        return `${count} papers found`;
    }
}
// Build a friendly file name for the download, such as
// "ICS 2203 Internet Application Programming 2026 Main Exam.pdf"
function makeDownloadName(paper) {
    const name = `${paper.courseCode} ${paper.courseName.trim()} ${paper.paperYear} ${paper.examType}`;
    const safeName = name.replace(/[\\/:*?"<>|]/g, "-");   // replace characters that aren't allowed in file names
    return `${safeName}.pdf`;
}

// ---------- 4. DISPLAY ----------
// One paper becomes one list item.
// innerHTML is safe here ONLY because nobody but you can write to the database.
function createItem(paper) {
    return `
        <li class="paper-item">
            <div class="paper-info">
                <span class="code">${paper.courseCode}</span>
                <h3>${paper.courseName}</h3>
                <p>${paper.paperYear} · ${paper.examType} · Year ${paper.studyYear}</p>
            </div>
            <div class="paper-actions">
                <a href="${paper.fileUrl}" target="_blank" rel="noopener">Preview</a>
                <a href="${paper.fileUrl}" download="${makeDownloadName(paper)}" class="download">Download</a>
            </div>
        </li>
    `;
}

// Draw the first visibleCount matches, and manage the "Show more" button.
function renderList() {
    const shown = currentMatches.slice(0, visibleCount);
    resultsList.innerHTML = shown.map(createItem).join("");

    const remaining = currentMatches.length - shown.length;
    showMoreButton.hidden = remaining <= 0;
    showMoreButton.textContent = `Show more (${remaining} left)`;
}

// What the student sees before they search: just a hint, no papers.
function showStartState() {
    currentMatches = [];
    message.textContent = "";
    hint.textContent = "Type a course or pick a year to find papers.";
    resultsList.innerHTML = "";
    showMoreButton.hidden = true;
}

// Build the "Year the paper was done" dropdown from the papers themselves.
function fillPaperYearOptions() {
    const years = papers.map(paper => paper.paperYear);
    const uniqueYears = [...new Set(years)];     // a Set keeps each year only once
    uniqueYears.sort((a, b) => b - a);           // newest first

    const options = uniqueYears.map(year => `<option value="${year}">${year}</option>`);
    paperYearSelect.innerHTML = `<option value="">Choose year</option>` + options.join("");
}

// The error state: say what went wrong and let the student try again.
function showLoadError() {
    message.textContent = "Couldn't load the papers. Check your internet connection and try again.";
    hint.textContent = "";
    resultsList.innerHTML = "";
    showMoreButton.hidden = true;
    retryButton.hidden = false;
}


// ---------- 5. PUTTING IT TOGETHER ----------
// Read the three controls into one object.
function getFilters() {
    return {
        searchText: courseInput.value,
        paperYear: paperYearSelect.value,
        studyYear: studyYearSelect.value
    };
}

// Decide what to show: the start hint, or the papers that match.
function updateResults() {
    if (isLoading) {
        return;   // nothing to search yet
    }

    const filters = getFilters();

    if (!hasActiveFilters(filters)) {
        showStartState();
        return;
    }

    currentMatches = filterPapers(filters);
    visibleCount = PAGE_SIZE;   // every new search starts from the first page

    // textContent keeps whatever the student typed as harmless plain text
    message.textContent = getResultsMessage(currentMatches.length, filters.searchText);
    hint.textContent = currentMatches.length === 0 ? "Try a shorter word, or clear the filters." : "";
    renderList();
}

function showMore() {
    visibleCount += PAGE_SIZE;
    renderList();
}

function clearFilters() {
    courseInput.value = "";
    studyYearSelect.value = "";
    paperYearSelect.value = "";
    updateResults();
}
// Keep only complete papers. A broken document is skipped (and reported in the
// Console), so one typing mistake in the database can't break the page for students.
function keepValidPapers(list) {
    const valid = [];

    for (const paper of list) {
        const problems = findProblems(paper);

        if (problems.length === 0) {
            valid.push(paper);
        } else {
            console.warn(`Skipped "${paper.id}":`, problems);
        }
    }

    return valid;
}
// Get the papers from Firebase, showing loading and error states.
async function loadPapers() {
    isLoading = true;
    retryButton.hidden = true;
    message.textContent = "Loading...";
    hint.textContent = "";
    resultsList.innerHTML = "";
    showMoreButton.hidden = true;

    try {
        const loaded = await fetchPapers();                 // wait for Firebase
        papers = keepValidPapers(loaded);                   // drop any broken documents
        papers.sort((a, b) => b.paperYear - a.paperYear);   // newest papers first
        fillPaperYearOptions();
        isLoading = false;
        updateResults();
    } catch (error) {
        console.error("Could not load papers:", error);   // details for you, in the Console
        showLoadError();                                  // a friendly message for the student
    }
}


// ---------- 6. EVENTS ----------
courseInput.addEventListener("input", updateResults);
studyYearSelect.addEventListener("change", updateResults);
paperYearSelect.addEventListener("change", updateResults);
showMoreButton.addEventListener("click", showMore);
retryButton.addEventListener("click", loadPapers);

searchForm.addEventListener("submit", function (event) {
    event.preventDefault();   // stop the page reloading
    updateResults();
});

// Only connect the Clear button if it exists in the HTML.
if (clearButton) {
    clearButton.addEventListener("click", clearFilters);
}


// ---------- 7. START ----------
loadPapers();