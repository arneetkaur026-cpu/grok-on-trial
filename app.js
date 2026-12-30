/* Grok on Trial — beginner-friendly page logic.
   Trials are saved in this browser with localStorage.
   The page never calls an AI and never scores answers automatically. */

(function () {
  "use strict";

  var STORAGE_KEY = "grokOnTrial.trials";
  var VERDICTS = [
    "Supported",
    "Partly supported",
    "Not supported",
    "Couldn't verify"
  ];

  var form = document.getElementById("trial-form");
  var trialIdInput = document.getElementById("trial-id");
  var formError = document.getElementById("form-error");
  var formSuccess = document.getElementById("form-success");
  var editBanner = document.getElementById("edit-banner");
  var cancelEditButton = document.getElementById("cancel-edit");
  var saveButton = document.getElementById("save-button");
  var formHeading = document.getElementById("form-heading");
  var searchInput = document.getElementById("search");
  var subjectFilter = document.getElementById("filter-subject");
  var verdictFilter = document.getElementById("filter-verdict");
  var listEl = document.getElementById("trial-list");
  var listStatus = document.getElementById("list-status");
  var dashboardEl = document.getElementById("dashboard");
  var exportButton = document.getElementById("export-button");
  var importInput = document.getElementById("import-file");
  var backupMessage = document.getElementById("backup-message");
  var deleteDialog = document.getElementById("delete-dialog");
  var confirmDeleteButton = document.getElementById("confirm-delete");
  var cancelDeleteButton = document.getElementById("cancel-delete");

  var pendingDeleteId = null;

  // One labelled example so a new visitor can see what a finished trial looks like.
  function exampleTrial() {
    return {
      id: "example-photosynthesis",
      isExample: true,
      subject: "Biology",
      question: "What gas do plants take in during photosynthesis?",
      grokAnswer:
        "Plants take in carbon dioxide and release oxygen during photosynthesis.",
      sourceUrl: "https://www.britannica.com/science/photosynthesis",
      sourceNote:
        "Britannica explains that photosynthesis uses carbon dioxide and water, and that oxygen is released.",
      accuracy: 5,
      clarity: 4,
      usefulness: 5,
      verdict: "Supported",
      gotRight: "It named carbon dioxide as the gas plants take in and oxygen as a product.",
      gotWrong: "Nothing major in this short answer.",
      learned: "A short correct answer still needs a source check before I trust it.",
      createdAt: "2026-01-15T12:00:00.000Z",
      updatedAt: "2026-01-15T12:00:00.000Z"
    };
  }

  function loadTrials() {
    var raw = localStorage.getItem(STORAGE_KEY);
    // First visit: seed the labelled example.
    if (raw === null) {
      var seeded = [exampleTrial()];
      saveTrials(seeded);
      return seeded;
    }
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed;
    } catch (err) {
      return [];
    }
  }

  function saveTrials(trials) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trials));
  }

  function makeId() {
    return "trial-" + Date.now() + "-" + Math.floor(Math.random() * 10000);
  }

  // Accept only http and https links. javascript: and data: links are rejected.
  function isHttpUrl(value) {
    try {
      var url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (err) {
      return false;
    }
  }

  function ratingValue(name) {
    var chosen = form.querySelector('input[name="' + name + '"]:checked');
    return chosen ? Number(chosen.value) : 0;
  }

  function showError(message) {
    formError.hidden = false;
    formError.textContent = message;
    formSuccess.hidden = true;
  }

  function showSuccess(message) {
    formSuccess.hidden = false;
    formSuccess.textContent = message;
    formError.hidden = true;
  }

  function hideFormMessages() {
    formError.hidden = true;
    formSuccess.hidden = true;
    formError.textContent = "";
    formSuccess.textContent = "";
  }

  function readForm() {
    return {
      id: trialIdInput.value,
      subject: document.getElementById("subject").value.trim(),
      question: document.getElementById("question").value.trim(),
      grokAnswer: document.getElementById("grok-answer").value.trim(),
      sourceUrl: document.getElementById("source-url").value.trim(),
      sourceNote: document.getElementById("source-note").value.trim(),
      accuracy: ratingValue("accuracy"),
      clarity: ratingValue("clarity"),
      usefulness: ratingValue("usefulness"),
      verdict: (form.querySelector('input[name="verdict"]:checked') || {}).value || "",
      gotRight: document.getElementById("got-right").value.trim(),
      gotWrong: document.getElementById("got-wrong").value.trim(),
      learned: document.getElementById("learned").value.trim()
    };
  }

  // Shared checks for the form and for imported files.
  function validateTrial(trial, requireNotes) {
    if (!trial.subject) {
      return "Please enter a subject.";
    }
    if (!trial.question) {
      return "Please enter your question.";
    }
    if (!trial.grokAnswer) {
      return "Please paste Grok's answer.";
    }
    if (!isRating(trial.accuracy) || !isRating(trial.clarity) || !isRating(trial.usefulness)) {
      return "Please rate accuracy, clarity, and usefulness from 1 to 5.";
    }
    if (VERDICTS.indexOf(trial.verdict) === -1) {
      return "Please choose a verdict.";
    }
    // A source is required for every verdict except "Couldn't verify".
    if (trial.verdict !== "Couldn't verify") {
      if (!trial.sourceUrl) {
        return "Please add a source link for this verdict.";
      }
      if (!trial.sourceNote) {
        return "Please add a note on what the source says.";
      }
    }
    if (trial.sourceUrl && !isHttpUrl(trial.sourceUrl)) {
      return "Source links must start with http:// or https://.";
    }
    if (requireNotes) {
      if (!trial.gotRight) {
        return "Please explain what Grok got right.";
      }
      if (!trial.gotWrong) {
        return "Please explain what Grok got wrong. If nothing, write that.";
      }
      if (!trial.learned) {
        return "Please write what you learned.";
      }
    }
    return "";
  }

  function isRating(value) {
    return Number.isInteger(value) && value >= 1 && value <= 5;
  }

  function fillForm(trial) {
    trialIdInput.value = trial.id;
    document.getElementById("subject").value = trial.subject;
    document.getElementById("question").value = trial.question;
    document.getElementById("grok-answer").value = trial.grokAnswer;
    document.getElementById("source-url").value = trial.sourceUrl || "";
    document.getElementById("source-note").value = trial.sourceNote || "";
    document.getElementById("got-right").value = trial.gotRight;
    document.getElementById("got-wrong").value = trial.gotWrong;
    document.getElementById("learned").value = trial.learned;
    setRadio("accuracy", trial.accuracy);
    setRadio("clarity", trial.clarity);
    setRadio("usefulness", trial.usefulness);
    setRadio("verdict", trial.verdict);
    editBanner.hidden = false;
    cancelEditButton.hidden = false;
    formHeading.textContent = "Edit trial";
    saveButton.textContent = "Update trial";
    hideFormMessages();
    document.getElementById("subject").focus();
  }

  function setRadio(name, value) {
    var inputs = form.querySelectorAll('input[name="' + name + '"]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].checked = String(inputs[i].value) === String(value);
    }
  }

  function resetForm() {
    form.reset();
    trialIdInput.value = "";
    editBanner.hidden = true;
    cancelEditButton.hidden = true;
    formHeading.textContent = "Start a trial";
    saveButton.textContent = "Save trial";
  }

  function matchesSearch(trial, query) {
    if (!query) {
      return true;
    }
    var haystack = [
      trial.subject,
      trial.question,
      trial.grokAnswer,
      trial.sourceUrl,
      trial.sourceNote,
      trial.verdict,
      trial.gotRight,
      trial.gotWrong,
      trial.learned
    ]
      .join(" ")
      .toLowerCase();
    return haystack.indexOf(query) !== -1;
  }

  function filteredTrials(trials) {
    var query = searchInput.value.trim().toLowerCase();
    var subject = subjectFilter.value;
    var verdict = verdictFilter.value;
    return trials.filter(function (trial) {
      if (subject && trial.subject !== subject) {
        return false;
      }
      if (verdict && trial.verdict !== verdict) {
        return false;
      }
      return matchesSearch(trial, query);
    });
  }

  function refreshSubjectFilter(trials) {
    var current = subjectFilter.value;
    var subjects = [];
    trials.forEach(function (trial) {
      if (subjects.indexOf(trial.subject) === -1) {
        subjects.push(trial.subject);
      }
    });
    subjects.sort();

    subjectFilter.textContent = "";
    var allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All subjects";
    subjectFilter.appendChild(allOption);

    subjects.forEach(function (subject) {
      var option = document.createElement("option");
      option.value = subject;
      option.textContent = subject;
      subjectFilter.appendChild(option);
    });

    if (subjects.indexOf(current) !== -1) {
      subjectFilter.value = current;
    }
  }

  // Dashboard numbers come only from saved trials.
  function renderDashboard(trials) {
    dashboardEl.textContent = "";

    if (trials.length === 0) {
      var empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = "No saved trials yet. Save a trial to see counts and averages.";
      dashboardEl.appendChild(empty);
      return;
    }

    var counts = {};
    VERDICTS.forEach(function (verdict) {
      counts[verdict] = 0;
    });

    var accuracySum = 0;
    var claritySum = 0;
    var usefulnessSum = 0;

    trials.forEach(function (trial) {
      if (counts[trial.verdict] !== undefined) {
        counts[trial.verdict] += 1;
      }
      accuracySum += Number(trial.accuracy) || 0;
      claritySum += Number(trial.clarity) || 0;
      usefulnessSum += Number(trial.usefulness) || 0;
    });

    addStat("Saved trials", String(trials.length));
    VERDICTS.forEach(function (verdict) {
      addStat(verdict, String(counts[verdict]));
    });
    addStat("Avg accuracy", average(accuracySum, trials.length));
    addStat("Avg clarity", average(claritySum, trials.length));
    addStat("Avg usefulness", average(usefulnessSum, trials.length));
  }

  function average(sum, count) {
    return (sum / count).toFixed(1);
  }

  function addStat(label, value) {
    var box = document.createElement("div");
    box.className = "stat";
    var strong = document.createElement("strong");
    strong.textContent = value;
    var span = document.createElement("span");
    span.textContent = label;
    box.appendChild(strong);
    box.appendChild(span);
    dashboardEl.appendChild(box);
  }

  // Build each card with textContent so pasted HTML cannot run.
  function renderList(trials) {
    var visible = filteredTrials(trials);
    listEl.textContent = "";

    if (trials.length === 0) {
      listStatus.textContent = "No trials saved in this browser.";
      return;
    }

    if (visible.length === 0) {
      listStatus.textContent = "No trials match your search or filters.";
      return;
    }

    listStatus.textContent =
      "Showing " + visible.length + " of " + trials.length + " saved trial" +
      (trials.length === 1 ? "" : "s") + ".";

    visible.forEach(function (trial) {
      listEl.appendChild(buildCard(trial));
    });
  }

  function buildCard(trial) {
    var item = document.createElement("li");
    item.className = "trial-card";

    if (trial.isExample) {
      var badge = document.createElement("p");
      badge.className = "badge";
      badge.textContent = "Example trial — sample data, not a real student check";
      item.appendChild(badge);
    }

    var title = document.createElement("h3");
    title.textContent = trial.question;
    item.appendChild(title);

    var meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent =
      trial.subject +
      " · " +
      trial.verdict +
      " · Accuracy " +
      trial.accuracy +
      " · Clarity " +
      trial.clarity +
      " · Usefulness " +
      trial.usefulness;
    item.appendChild(meta);

    addLabeledText(item, "Grok's answer", trial.grokAnswer);

    if (trial.sourceUrl) {
      var sourceLine = document.createElement("p");
      var sourceLabel = document.createElement("strong");
      sourceLabel.textContent = "Source: ";
      sourceLine.appendChild(sourceLabel);
      // Only attach a link after the URL has already been checked.
      if (isHttpUrl(trial.sourceUrl)) {
        var link = document.createElement("a");
        link.href = trial.sourceUrl;
        link.textContent = trial.sourceUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        sourceLine.appendChild(link);
      } else {
        var unsafe = document.createElement("span");
        unsafe.textContent = trial.sourceUrl;
        sourceLine.appendChild(unsafe);
      }
      item.appendChild(sourceLine);
    }

    if (trial.sourceNote) {
      addLabeledText(item, "What the source says", trial.sourceNote);
    }
    addLabeledText(item, "What Grok got right", trial.gotRight);
    addLabeledText(item, "What Grok got wrong", trial.gotWrong);
    addLabeledText(item, "What you learned", trial.learned);

    var actions = document.createElement("div");
    actions.className = "card-actions";

    var editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", function () {
      fillForm(trial);
      document.getElementById("trial-form").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    var deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "danger";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", function () {
      pendingDeleteId = trial.id;
      deleteDialog.showModal();
      // Focus the safer choice so Enter does not delete by accident.
      cancelDeleteButton.focus();
    });

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);
    item.appendChild(actions);
    return item;
  }

  function addLabeledText(parent, label, value) {
    var p = document.createElement("p");
    var strong = document.createElement("strong");
    strong.textContent = label + ": ";
    p.appendChild(strong);
    var span = document.createElement("span");
    span.textContent = value;
    p.appendChild(span);
    parent.appendChild(p);
  }

  function renderAll() {
    var trials = loadTrials();
    refreshSubjectFilter(trials);
    renderDashboard(trials);
    renderList(trials);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = readForm();
    var problem = validateTrial(data, true);
    if (problem) {
      showError(problem);
      return;
    }

    var trials = loadTrials();
    var now = new Date().toISOString();

    if (data.id) {
      trials = trials.map(function (trial) {
        if (trial.id !== data.id) {
          return trial;
        }
        return {
          id: trial.id,
          isExample: Boolean(trial.isExample),
          subject: data.subject,
          question: data.question,
          grokAnswer: data.grokAnswer,
          sourceUrl: data.sourceUrl,
          sourceNote: data.sourceNote,
          accuracy: data.accuracy,
          clarity: data.clarity,
          usefulness: data.usefulness,
          verdict: data.verdict,
          gotRight: data.gotRight,
          gotWrong: data.gotWrong,
          learned: data.learned,
          createdAt: trial.createdAt,
          updatedAt: now
        };
      });
      saveTrials(trials);
      resetForm();
      showSuccess("Trial updated.");
    } else {
      trials.push({
        id: makeId(),
        isExample: false,
        subject: data.subject,
        question: data.question,
        grokAnswer: data.grokAnswer,
        sourceUrl: data.sourceUrl,
        sourceNote: data.sourceNote,
        accuracy: data.accuracy,
        clarity: data.clarity,
        usefulness: data.usefulness,
        verdict: data.verdict,
        gotRight: data.gotRight,
        gotWrong: data.gotWrong,
        learned: data.learned,
        createdAt: now,
        updatedAt: now
      });
      saveTrials(trials);
      resetForm();
      showSuccess("Trial saved.");
    }

    renderAll();
  });

  cancelEditButton.addEventListener("click", function () {
    resetForm();
    hideFormMessages();
  });

  searchInput.addEventListener("input", function () {
    renderList(loadTrials());
  });
  subjectFilter.addEventListener("change", function () {
    renderList(loadTrials());
  });
  verdictFilter.addEventListener("change", function () {
    renderList(loadTrials());
  });

  confirmDeleteButton.addEventListener("click", function () {
    if (!pendingDeleteId) {
      deleteDialog.close();
      return;
    }
    var trials = loadTrials().filter(function (trial) {
      return trial.id !== pendingDeleteId;
    });
    saveTrials(trials);
    if (trialIdInput.value === pendingDeleteId) {
      resetForm();
    }
    pendingDeleteId = null;
    deleteDialog.close();
    renderAll();
  });

  cancelDeleteButton.addEventListener("click", function () {
    pendingDeleteId = null;
    deleteDialog.close();
  });

  deleteDialog.addEventListener("cancel", function () {
    pendingDeleteId = null;
  });

  exportButton.addEventListener("click", function () {
    var payload = {
      app: "Grok on Trial",
      version: 1,
      exportedAt: new Date().toISOString(),
      trials: loadTrials()
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "grok-on-trial.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    backupMessage.textContent = "Exported " + payload.trials.length + " trial(s).";
  });

  importInput.addEventListener("change", function () {
    var file = importInput.files && importInput.files[0];
    backupMessage.textContent = "";
    if (!file) {
      return;
    }

    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        var incoming = extractImportedTrials(parsed);
        if (!incoming) {
          backupMessage.textContent =
            "Import rejected: the file is not a valid Grok on Trial export.";
          importInput.value = "";
          return;
        }

        var cleaned = [];
        for (var i = 0; i < incoming.length; i++) {
          var item = normalizeImportedTrial(incoming[i], i);
          if (!item) {
            backupMessage.textContent =
              "Import rejected: trial " + (i + 1) + " is missing required fields or has invalid data.";
            importInput.value = "";
            return;
          }
          var problem = validateTrial(item, true);
          if (problem) {
            backupMessage.textContent = "Import rejected: trial " + (i + 1) + " — " + problem;
            importInput.value = "";
            return;
          }
          cleaned.push(item);
        }

        // Replace saved trials only after the whole file passes.
        saveTrials(cleaned);
        resetForm();
        hideFormMessages();
        renderAll();
        backupMessage.textContent = "Imported " + cleaned.length + " trial(s).";
      } catch (err) {
        backupMessage.textContent = "Import rejected: the file is not valid JSON.";
      }
      importInput.value = "";
    };
    reader.onerror = function () {
      backupMessage.textContent = "Import rejected: the file could not be read.";
      importInput.value = "";
    };
    reader.readAsText(file);
  });

  function extractImportedTrials(parsed) {
    if (Array.isArray(parsed)) {
      return parsed;
    }
    if (parsed && Array.isArray(parsed.trials)) {
      return parsed.trials;
    }
    return null;
  }

  function normalizeImportedTrial(raw, index) {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    var accuracy = Number(raw.accuracy);
    var clarity = Number(raw.clarity);
    var usefulness = Number(raw.usefulness);
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : "imported-" + index + "-" + makeId(),
      isExample: Boolean(raw.isExample),
      subject: String(raw.subject || "").trim(),
      question: String(raw.question || "").trim(),
      grokAnswer: String(raw.grokAnswer || "").trim(),
      sourceUrl: String(raw.sourceUrl || "").trim(),
      sourceNote: String(raw.sourceNote || "").trim(),
      accuracy: accuracy,
      clarity: clarity,
      usefulness: usefulness,
      verdict: String(raw.verdict || ""),
      gotRight: String(raw.gotRight || "").trim(),
      gotWrong: String(raw.gotWrong || "").trim(),
      learned: String(raw.learned || "").trim(),
      createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString()
    };
  }

  renderAll();
})();
