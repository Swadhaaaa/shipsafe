# Tasks to do with Code0

These are real gaps in ShipSafe. Do at least three. For each one, write down your prompt, what Code0 suggested, what you changed or rejected, and how you checked it. Then fill in the table in the README.

Commit each task separately, so the history shows the work.

## 1. Understand the code (start here)

**Ask:** "Explain what happens from clicking Run assessment to the score being saved. Name each file."

**Check it yourself:** follow the path through `Assess.jsx`, `routes/index.js`, `assessmentController.js`, `responses.js` and `scoring.js`. Note anything Code0 got wrong.

## 2. Make the environment variable check automatic

Today it is a manual note. ShipSafe should compare two lists of names and report what is missing.

- Add `server/src/services/checks/environment.js`. It returns `{ passed, detail }`, like the other checks.
- Add it to `automaticChecks` in `checks/index.js`.
- Give the check a new `evidence` type in `checklist.js`, and add its inputs to `Evidence.jsx`.
- Accept names only. If someone pastes `KEY=secret`, drop the value in the browser, before it is sent.
- Automatic checks currently receive one text value, so decide how to pass two lists.
- The `answers` in `api.test.js` use a note for this check, so update them too.

**Check it yourself:** all present, one missing, empty lists, and a pasted value that must never be sent or saved.

## 3. Add the missing API tests

These routes work but have no automated test:

- Deleting a project also deletes its assessments.
- Comparing assessments from two different projects returns 400.
- Comparing an assessment with itself returns 400.

**Check it yourself:** break the code on purpose and confirm that the new test fails.

## 4. Keep unfinished answers

Refreshing the assessment page loses every answer. Save a draft in the browser's `localStorage` for each project, and clear it after a successful assessment.

**Check it yourself:** refresh halfway, finish the assessment, then start another and confirm that it is empty.

## 5. Review the health check for security

**Ask:** "Review `health.js` for ways to reach a private network."

**Check it yourself:** decide whether each finding is real. Add a test for any address that gets through.

## Questions to practise

1. Why is the score calculated on the server and not in the browser?
2. Why can a project with a score of 85 be Blocked?
3. Why does `/assessments/compare` come before `/assessments/:id`?
4. Why are the check names and weights copied into each assessment?
5. What happens if OSV.dev is down?
6. Why does the health check refuse private addresses?
7. How does the ship know how low to sit?
