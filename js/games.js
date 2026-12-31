/* ActBridge Games module
   Load after activities.js. Requires #games-feature-root.
*/
(function () {
  "use strict";

  const scenarios = [
    {
      prompt: "You planned to work on an assignment, but you keep postponing the first step. What will you do?",
      options: [
        { label: "Open the file and write one rough heading.", points: 2, response: "Good move: you chose a specific, manageable starting action." },
        { label: "Wait until you feel more motivated.", points: 0, response: "Waiting does not create a clear starting point. Try choosing a small action." },
        { label: "Plan the entire assignment in detail first.", points: 1, response: "Planning can help, but keep it short enough that you still begin." }
      ]
    },
    {
      prompt: "A notification pulls you away while you are working. What is your next move?",
      options: [
        { label: "Identify the interruption and silence it for one work period.", points: 2, response: "You changed the environment instead of relying only on willpower." },
        { label: "Open several other apps before returning.", points: 0, response: "More switching adds friction. Return to one task at a time." },
        { label: "Notice it, then return to the exact point where you paused.", points: 1, response: "Returning to a clear point is useful; reducing repeat interruptions can help too." }
      ]
    },
    {
      prompt: "You have 15 minutes available. How will you use that time?",
      options: [
        { label: "Choose one task that can make visible progress in 15 minutes.", points: 2, response: "A realistic, bounded task makes good use of a short time window." },
        { label: "Start three unrelated tasks at once.", points: 0, response: "Splitting attention makes it harder to finish a meaningful step." },
        { label: "Spend all 15 minutes deciding what to do.", points: 0, response: "A quick choice is enough. Save most of the time for action." }
      ]
    }
  ];

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function init() {
    const root = document.getElementById("games-feature-root");
    if (root) renderIntro(root);
  }

  function renderIntro(root) {
    root.replaceChildren();
    const panel = make("section", "ab-panel");
    panel.append(make("p", "ab-eyebrow", "ACTBRIDGE / GAMES"));
    panel.append(make("h2", "ab-title", "Decision sprint"));
    panel.append(make("p", "ab-copy", "Make a choice in three everyday situations and see how your decisions support action."));
    const start = make("button", "ab-button", "Play game");
    start.type = "button";
    start.addEventListener("click", () => play(root));
    panel.append(start);
    root.append(panel);
  }

  function play(root) {
    let index = 0;
    let points = 0;

    function showStep() {
      const scenario = scenarios[index];
      root.replaceChildren();
      const panel = make("section", "ab-panel");
      panel.append(make("p", "ab-eyebrow", "ROUND " + (index + 1) + " OF " + scenarios.length));
      panel.append(make("h3", "ab-title", scenario.prompt));
      const choices = make("div", "ab-choice-list");
      const feedback = make("p", "ab-feedback");
      feedback.setAttribute("aria-live", "polite");
      const next = make("button", "ab-button", index === scenarios.length - 1 ? "Finish game" : "Next round");
      next.type = "button";
      next.hidden = true;

      scenario.options.forEach((option) => {
        const button = make("button", "ab-choice", option.label);
        button.type = "button";
        button.addEventListener("click", () => {
          choices.querySelectorAll("button").forEach((b) => { b.disabled = true; });
          points += option.points;
          feedback.textContent = option.response;
          button.classList.add(option.points === 2 ? "is-correct" : "is-selected");
          next.hidden = false;
        });
        choices.append(button);
      });

      next.addEventListener("click", () => {
        index += 1;
        if (index < scenarios.length) showStep();
        else showResults();
      });

      panel.append(choices, feedback, next);
      root.append(panel);
    }

    function showResults() {
      root.replaceChildren();
      const panel = make("section", "ab-panel");
      panel.append(make("p", "ab-eyebrow", "GAME COMPLETE"));
      panel.append(make("h2", "ab-title", "Decision score: " + points + " / 6"));
      panel.append(make("p", "ab-copy", points >= 5
        ? "You selected practical actions in most situations."
        : "Review the feedback and replay to explore more useful decisions."));
      if (window.ActBridgeProgress) {
        window.ActBridgeProgress.record({
          feature: "game",
          itemId: "decision-sprint",
          title: "Decision sprint",
          score: points,
          total: 6,
          detail: "Completed all game rounds"
        });
      }
      const replay = make("button", "ab-button", "Play again");
      replay.type = "button";
      replay.addEventListener("click", () => play(root));
      panel.append(replay);
      root.append(panel);
    }

    showStep();
  }

  window.ActBridgeGames = { init, start: play };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
