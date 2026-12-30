# Grok on Trial

A beginner-friendly static webpage that helps students check an AI answer instead of trusting it automatically.

You enter a question, paste what Grok said, compare it with a source, rate the answer, and record a verdict. The page does **not** call an AI and does **not** score results for you.

## Purpose

Students often paste a question into an AI and accept the reply. This prototype slows that down. It asks you to:

1. Keep the original question and Grok's answer
2. Add a source and a note on what the source says
3. Rate accuracy, clarity, and usefulness from 1 to 5
4. Choose a verdict
5. Write what Grok got right, what it got wrong, and what you learned

**Student prototype, not official. Do not enter personal information.**

## Features

- Form for a full trial: question, Grok's answer, source, ratings, verdict, and reflections
- Saved trial list with search and filters by subject and verdict
- Dashboard of verdict counts and average ratings, using saved trials only
- Edit and delete, with a confirmation before delete
- Export and import trials as a JSON file; invalid imports are rejected
- A source is required unless the verdict is **Couldn't verify**
- Source links must be `http` or `https`
- Data stays in the browser (`localStorage`)
- User text is shown with `textContent`, never inserted as HTML
- Dark layout that works on phones and with a keyboard
- One example trial, clearly labelled as an example

## How to run it

No build step and no install are required.

1. Open `index.html` in a browser, or
2. From this folder, start a simple local server:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then visit [http://127.0.0.1:8000](http://127.0.0.1:8000).

Use only `index.html`, `styles.css`, and `app.js`. There are no frameworks and no AI API.

## How to test it

1. **Main flow.** Fill every field, choose ratings and a verdict, save. The trial should appear in the list and the dashboard should update.
2. **Example.** On a first visit (or after clearing site data), one Biology example should appear with an "Example trial" label.
3. **Search and filters.** Search for a word from a saved trial. Filter by subject and by verdict.
4. **Dashboard.** Confirm counts and averages match the saved trials. The page should not invent scores.
5. **Edit.** Click Edit, change a field, update. The list should show the new text.
6. **Delete.** Click Delete, choose **Keep trial** and confirm the trial remains. Delete again and confirm it is removed.
7. **Source rule.** Choose **Supported** (or another verdict other than **Couldn't verify**) with no source. Saving should fail. **Couldn't verify** may be saved without a source.
8. **Bad links.** Enter `javascript:alert(1)` or `ftp://example.com` as a source. Saving should fail.
9. **Export / import.** Export, clear or delete trials, then import the file. Try importing a text file or broken JSON; the page should reject it and keep existing trials.
10. **Keyboard.** Tab through the skip link, form, filters, and buttons. Open delete and cancel with the keyboard.
11. **Phone width.** Narrow the window to about 375px. The form, filters, and buttons should stack and stay usable.
12. **Safety.** Paste `<img src=x onerror=alert(1)>` into a field. After saving, the page should show that text, not run it.

Clearing site data for this page removes saved trials.

## Limitations

- Trials are stored only in this browser on this device
- There is no login, shared classroom list, or teacher view
- The page does not fetch or read the source for you
- The page does not talk to Grok or any other AI
- Import replaces the trials currently saved in this browser
- `localStorage` can be cleared by the browser or the student

## Next steps

- Let students attach more than one source
- Add a printable summary of one trial
- Offer a class export that a teacher can collect
- Add optional subject suggestions without locking the list
- Translate the labels for other languages
