// Shared A1 quiz runtime. Each chapter supplies its own window.quizData array.
(() => {
  const quizData = window.quizData;
  if (!Array.isArray(quizData)) return;

  let activeQuizData = [];
  let currentIndex = 0;
  let score = 0;
  let attempted = 0;
  let shuffledData = [];
  let isAnswered = false;
  let topicTestController;

  const byId = id => document.getElementById(id);
  const normalizeText = text => text.trim().replace(/[.!?]+$/, '');

  function shuffle(items) {
    const array = [...items];
    for (let index = array.length - 1; index > 0; index--) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [array[index], array[randomIndex]] = [array[randomIndex], array[index]];
    }
    return array;
  }

  function updateStats() {
    byId('progressText').innerText = `${currentIndex + 1} / ${shuffledData.length}`;
    byId('scoreText').innerText = score;
    const accuracy = attempted > 0 ? Math.round((score / attempted) * 100) : 100;
    byId('accuracyText').innerText = `${accuracy}%`;
    byId('progressBar').style.width = `${(currentIndex / shuffledData.length) * 100}%`;
  }

  function initGame() {
    shuffledData = shuffle(activeQuizData);
    currentIndex = 0;
    score = 0;
    attempted = 0;
    loadQuestion();
  }

  function loadQuestion() {
    if (currentIndex >= shuffledData.length) {
      topicTestController.complete({ score, total: shuffledData.length });
      return;
    }

    isAnswered = false;
    const question = shuffledData[currentIndex];
    let prompt = `<div class="vi-text">${window.quizLanguageBadge('vi')} ${question.vi}</div>`;
    if (question.en) prompt += `<div class="en-text">${window.quizLanguageBadge('en')} ${question.en}</div>`;
    if (question.achtung) prompt += `<div class="achtung-badge">⚠️ Achtung: ${question.achtung}</div>`;
    byId('promptContainer').innerHTML = prompt;

    const input = byId('userAnswer');
    input.value = '';
    input.disabled = false;
    window.hideWarning();
    byId('feedback').style.display = 'none';
    byId('submitBtn').innerText = 'Submit Answer';
    updateStats();
    input.focus();
  }

  window.hideWarning = () => { byId('warningMsg').style.display = 'none'; };
  window.showWarning = () => { byId('warningMsg').style.display = 'block'; };

  function checkAnswer() {
    const input = byId('userAnswer');
    const userAnswer = input.value;
    if (isAnswered) {
      currentIndex++;
      loadQuestion();
      return;
    }
    if (!userAnswer.trim()) {
      window.showWarning();
      input.focus();
      return;
    }

    const question = shuffledData[currentIndex];
    const feedback = byId('feedback');
    const answers = [question.de, ...(question.acceptedDe || [])];
    window.hideWarning();
    attempted++;
    isAnswered = true;
    input.disabled = true;

    if (answers.some(answer => normalizeText(userAnswer) === normalizeText(answer))) {
      feedback.className = 'feedback-card correct';
      feedback.innerHTML = '✅ <strong>Perfect!</strong> Your sentence is correct.';
      score++;
    } else {
      const label = question.acceptedDe?.length ? 'Correct German Answer(s):' : 'Correct German Sentence:';
      feedback.className = 'feedback-card incorrect';
      feedback.innerHTML = `❌ <strong>Not quite right!</strong><br><span class="answer-label">${label}</span><span class="correct-answer-text">${answers.join('<br>')}</span>`;
    }

    feedback.style.display = 'block';
    updateStats();
    byId('submitBtn').innerText = 'Next Question ➡️';
    input.disabled = false;
    input.focus();
  }

  window.checkAnswer = checkAnswer;
  byId('userAnswer').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      checkAnswer();
    }
  });

  topicTestController = window.setupTopicTests({
    quizData,
    start(questions) {
      activeQuizData = questions;
      initGame();
    }
  });
})();
