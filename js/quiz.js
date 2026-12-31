/* ActBridge Quiz module
   Load after activities.js. Requires #quiz-feature-root.
*/
(function () {
  "use strict";

  const questions = [
    {
      prompt: "You have a large task due later this week. What is the most useful first move?",
      options: [
        "Break it into a small action you can begin now.",
        "Keep thinking about the whole task without starting.",
        "Wait until the deadline feels close."
      ],
      answer: 0,
      explanation: "A small, clear first action makes the task easier to begin."
    },
    {
      prompt: "You notice that notifications interrupt your work. What should you do first?",
      options: [
        "Identify the interruption and reduce it during one work period.",
        "Add more tasks so you stay busy.",
        "Assume you cannot improve your focus."
      ],
      answer: 0,
      explanation: "Noticing and changing a specific trigger is more useful than judging yourself."
    },
    {
      prompt: "You missed a planned practice yesterday. What is a constructive response?",
      options: [
        "Restart with a realistic step today.",
        "Give up on the plan completely.",
        "Try to do every missed task at once."
      ],
      answer: 0,
      explanation: "A realistic restart helps turn an intention into action again."
    },
    {
      prompt: "A plan is repeatedly not working because it does not fit your schedule. What should you change?",
      options: [
        "Adjust the timing to a realistic available period.",
        "Keep the same plan regardless of your schedule.",
        "Add more tasks to the same time slot."
      ],
      answer: 0,
      explanation: "A useful plan must fit the time and conditions you actually have."
    },
    {
      prompt: "After completing a small task, what is a helpful next step?",
      options: [
        "Notice what helped and choose the next manageable action.",
        "Ignore what happened and make a much larger plan.",
        "Assume every future task will be easy."
      ],
      answer: 0,
      explanation: "Reviewing what worked helps you make the next step more practical."
    }
  ];

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function init() {
    const root = document.getElementById("quiz-feature-root");
    if (!root) return;
    renderIntro(root);
  }

  function renderIntro(root) {
    root.replaceChildren();
    const panel = make("section", "ab-panel");
    panel.append(make("p", "ab-eyebrow", "ACTBRIDGE / QUIZ"));
    panel.append(make("h2", "ab-title", "Everyday decision quiz"));
    panel.append(make("p", "ab-copy", "Answer five short situations and see your score with explanations."));
    const start = make("button", "ab-button", "Start quiz");
    start.type = "button";
    start.addEventListener("click", () => runQuiz(root));
    panel.append(start);
    root.append(panel);
  }

  function runQuiz(root) {
    let index = 0;
    let score = 0;

    function showQuestion() {
      const q = questions[index];
      root.replaceChildren();
      const panel = make("section", "ab-panel");
      panel.append(make("p", "ab-eyebrow", "QUESTION " + (index + 1) + " OF " + questions.length));
      panel.append(make("h3", "ab-title", q.prompt));

      const choices = make("div", "ab-choice-list");
      const feedback = make("p", "ab-feedback");
      feedback.setAttribute("aria-live", "polite");
      const next = make("button", "ab-button", index === questions.length - 1 ? "See results" : "Next question");
      next.type = "button";
      next.hidden = true;

      q.options.forEach((option, optionIndex) => {
        const button = make("button", "ab-choice", option);
        button.type = "button";
        button.addEventListener("click", () => {
          choices.querySelectorAll("button").forEach((b) => { b.disabled = true; });
          const correct = optionIndex === q.answer;
          if (correct) score += 1;
          feedback.textContent = (correct ? "That's right. " : "Not quite. ") + q.explanation;
          button.classList.add(correct ? "is-correct" : "is-selected");
          choices.children[q.answer].classList.add("is-correct");
          next.hidden = false;
        });
        choices.append(button);
      });

      next.addEventListener("click", () => {
        index += 1;
        if (index < questions.length) showQuestion();
        else showResults();
      });

      panel.append(choices, feedback, next);
      root.append(panel);
    }

    function showResults() {
      root.replaceChildren();
      const panel = make("section", "ab-panel");
      panel.append(make("p", "ab-eyebrow", "QUIZ COMPLETE"));
      panel.append(make("h2", "ab-title", "Your score: " + score + " / " + questions.length));
      panel.append(make("p", "ab-copy", score >= 4
        ? "You recognised several practical ways to turn intentions into action."
        : "Review the explanations and choose one small idea to practise."));
      if (window.ActBridgeProgress) {
        window.ActBridgeProgress.record({
          feature: "quiz",
          itemId: "everyday-decisions",
          title: "Everyday decision quiz",
          score,
          total: questions.length,
          detail: "Completed all quiz questions"
        });
      }
      const retry = make("button", "ab-button", "Try again");
      retry.type = "button";
      retry.addEventListener("click", () => runQuiz(root));
      panel.append(retry);
      root.append(panel);
    }

    showQuestion();
  }

  window.ActBridgeQuiz = { init, start: runQuiz };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
