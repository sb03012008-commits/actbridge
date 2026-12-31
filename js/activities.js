/* ActBridge Activities module
   Load this file before quiz.js and games.js.
   Requires containers with IDs: activities-feature-root, quiz-feature-root, games-feature-root.
*/
(function () {
  "use strict";

  const PROGRESS_KEY = "actbridge.feature.progress.v1";

  function readProgress() {
    try {
      const value = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) {
      console.warn("ActBridge: could not read feature progress.", error);
      return [];
    }
  }

  function recordProgress(entry) {
    const records = readProgress();
    const record = {
      id: "feature-" + Date.now() + "-" + Math.random().toString(16).slice(2),
      feature: entry.feature,
      itemId: entry.itemId,
      title: entry.title,
      completedAt: new Date().toISOString(),
      score: Number.isFinite(entry.score) ? entry.score : null,
      total: Number.isFinite(entry.total) ? entry.total : null,
      reflection: entry.reflection || "",
      detail: entry.detail || ""
    };
    records.push(record);
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(records));
    } catch (error) {
      console.warn("ActBridge: could not save feature progress.", error);
    }
    window.dispatchEvent(new CustomEvent("actbridge:feature-completed", { detail: record }));
    return record;
  }

  window.ActBridgeProgress = {
    key: PROGRESS_KEY,
    all: readProgress,
    record: recordProgress
  };

  const activities = [
    {
      id: "start-small",
      title: "Make the first step smaller",
      category: "Getting started",
      situation: "You have an assignment to begin, but the whole task feels difficult to approach.",
      prompt: "Which action would make starting easier?",
      choices: [
        "Open the document and write one rough heading.",
        "Wait until you feel completely motivated.",
        "Plan every detail before doing anything."
      ],
      feedback: [
        "A tiny, visible first action reduces the effort needed to begin.",
        "Motivation can change. Waiting for it may keep the task untouched.",
        "Planning helps, but excessive planning can delay the first action."
      ]
    },
    {
      id: "notice-distraction",
      title: "Notice the distraction",
      category: "Self-awareness",
      situation: "You sit down to study, but keep switching between your work and unrelated notifications.",
      prompt: "What is the most useful first response?",
      choices: [
        "Notice what pulled your attention away and remove that interruption for one work period.",
        "Decide that you are simply bad at concentrating.",
        "Switch to several other tasks at the same time."
      ],
      feedback: [
        "Identifying the trigger gives you something specific you can change.",
        "Labelling yourself does not explain the situation or create a useful next step.",
        "More task-switching usually makes it harder to return to the original task."
      ]
    },
    {
      id: "recover-after-delay",
      title: "Restart after a delay",
      category: "Consistency",
      situation: "You planned to practise yesterday but did not get to it. Today is another opportunity.",
      prompt: "What is a constructive next move?",
      choices: [
        "Choose one short practice and decide when you will do it today.",
        "Abandon the plan because you missed one day.",
        "Try to complete every missed task immediately."
      ],
      feedback: [
        "A realistic restart turns the intention into a specific action.",
        "One missed day does not make the whole plan useless.",
        "Trying to compensate for everything at once can make restarting harder."
      ]
    }
  ];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderActivity(root, activity) {
    root.replaceChildren();
    const panel = el("section", "ab-panel");
    panel.append(el("p", "ab-eyebrow", activity.category));
    panel.append(el("h3", "ab-title", activity.title));
    panel.append(el("p", "ab-copy", activity.situation));
    panel.append(el("h4", "ab-question", activity.prompt));

    const feedback = el("p", "ab-feedback");
    feedback.setAttribute("aria-live", "polite");
    let selected = -1;

    const choices = el("div", "ab-choice-list");
    activity.choices.forEach((choice, index) => {
      const button = el("button", "ab-choice", choice);
      button.type = "button";
      button.addEventListener("click", () => {
        selected = index;
        choices.querySelectorAll("button").forEach((item, i) => {
          item.classList.toggle("is-selected", i === index);
          item.disabled = true;
        });
        feedback.textContent = activity.feedback[index];
        reflection.hidden = false;
        saveButton.hidden = false;
      });
      choices.append(button);
    });
    panel.append(choices, feedback);

    const reflectionLabel = el("label", "ab-label", "Reflection: What will you try in your own situation?");
    const reflection = document.createElement("textarea");
    reflection.className = "ab-textarea";
    reflection.rows = 3;
    reflection.maxLength = 500;
    reflection.placeholder = "Write one practical next step…";
    reflection.hidden = true;
    reflectionLabel.append(reflection);
    panel.append(reflectionLabel);

    const actions = el("div", "ab-actions");
    const saveButton = el("button", "ab-button", "Complete activity");
    saveButton.type = "button";
    saveButton.hidden = true;
    saveButton.addEventListener("click", () => {
      if (selected < 0) return;
      window.ActBridgeProgress.record({
        feature: "activity",
        itemId: activity.id,
        title: activity.title,
        reflection: reflection.value.trim(),
        detail: "Selected option " + (selected + 1)
      });
      root.replaceChildren(
        el("div", "ab-success", "Activity completed. Your progress has been saved on this device.")
      );
      const back = el("button", "ab-button ab-button-secondary", "Back to activities");
      back.type = "button";
      back.addEventListener("click", () => renderActivityList(root));
      root.append(back);
    });

    const back = el("button", "ab-button ab-button-secondary", "Back");
    back.type = "button";
    back.addEventListener("click", () => renderActivityList(root));
    actions.append(back, saveButton);
    panel.append(actions);
    root.append(panel);
  }

  function renderActivityList(root) {
    root.replaceChildren();
    const heading = el("div", "ab-heading");
    heading.append(el("p", "ab-eyebrow", "ACTBRIDGE / ACTIVITIES"));
    heading.append(el("h2", "ab-title", "Turn awareness into action"));
    heading.append(el("p", "ab-copy", "Choose a short scenario, make a decision, and reflect on one next step."));
    root.append(heading);

    const grid = el("div", "ab-card-grid");
    activities.forEach((activity) => {
      const card = el("article", "ab-card");
      card.append(el("p", "ab-eyebrow", activity.category));
      card.append(el("h3", "ab-title", activity.title));
      card.append(el("p", "ab-copy", activity.situation));
      const button = el("button", "ab-button", "Start activity");
      button.type = "button";
      button.addEventListener("click", () => renderActivity(root, activity));
      card.append(button);
      grid.append(card);
    });
    root.append(grid);
  }

  function init() {
    const root = document.getElementById("activities-feature-root");
    if (root) renderActivityList(root);
  }

  window.ActBridgeActivities = { init, render: renderActivityList };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
