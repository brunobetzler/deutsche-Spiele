// The existing chapter engine still checks answers; this layer selects its scope.
window.setupTopicTests = function ({ quizData, start }) {
  const appendBilingualTitle = (element, group) => {
    element.append(document.createTextNode(group.title));
    if (group.titleEn) {
      const translation = document.createElement('span');
      translation.className = 'topic-test-title-en';
      translation.lang = 'en';
      translation.textContent = ` — ${group.titleEn}`;
      element.append(translation);
    }
  };
  const file = decodeURIComponent(location.pathname.split('/').pop());
  const savedGroupKey = `deutsche-spiele:active-topic:${file}`;
  const saveGroup = id => {
    try { sessionStorage.setItem(savedGroupKey, id); } catch (_) {}
  };
  const clearSavedGroup = () => {
    try { sessionStorage.removeItem(savedGroupKey); } catch (_) {}
  };
  const definitions = window.QUIZ_TOPIC_GROUPS?.[file] || [];
  const claimed = new Set();
  const groups = definitions.map(definition => {
    const members = new Set(definition.questions);
    const questions = quizData.filter(question => members.has(question.de) && !claimed.has(question));
    questions.forEach(question => claimed.add(question));
    return { ...definition, questions };
  }).filter(group => group.questions.length);
  // New questions remain accessible until they receive a curated topic assignment.
  const newQuestions = quizData.filter(question => !claimed.has(question));
  if (newQuestions.length) groups.push({ id: 'new', title: 'Neue Fragen', titleEn: 'New questions', keywords: [], questions: newQuestions });
  const container = document.querySelector('.container');
  const progress = container.querySelector('.progress-container');
  const practiceStage = progress?.closest('.practice-stage');
  const quizAnchor = practiceStage || progress;
  const anchorMarker = document.createComment('topic-test-anchor');
  quizAnchor.before(anchorMarker);
  const panel = document.createElement('section');
  panel.className = 'topic-test-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Thementest');
  const stage = document.createElement('section');
  stage.className = 'topic-test-stage';
  stage.hidden = true;
  stage.setAttribute('aria-label', 'Thementest');
  // Move the original controls, preserving their event handlers and IDs.
  for (const selector of ['.progress-container', '.stats-bar', '#promptContainer', '#quizForm', '#feedback']) {
    const element = container.querySelector(selector);
    if (element) stage.append(element);
  }
  if (practiceStage) practiceStage.hidden = true;
  const chooser = document.createElement('section');
  chooser.className = 'topic-test-chooser';
  chooser.setAttribute('aria-labelledby', 'topic-tests-heading');
  const heading = document.createElement('h2');
  heading.id = 'topic-tests-heading';
  heading.textContent = 'Wähle deinen Thementest';
  const description = document.createElement('p');
  description.textContent = 'Ein Thema, ein eigener Test. Jede Frage gehört zu genau einer Gruppe.';
  const grid = document.createElement('div');
  grid.className = 'topic-test-grid';
  chooser.append(heading, description, grid);
  const current = document.createElement('div');
  current.className = 'topic-test-current';
  current.hidden = true;
  const currentTitle = document.createElement('h2');
  const change = document.createElement('button');
  change.type = 'button';
  change.textContent = '← Thema wechseln';
  current.append(currentTitle, change);
  const result = document.createElement('section');
  result.className = 'topic-test-result';
  result.hidden = true;
  result.setAttribute('aria-live', 'polite');
  panel.append(current, stage, result);
  anchorMarker.replaceWith(panel);
  panel.before(chooser);
  let selected;
  const overview = () => {
    clearSavedGroup();
    panel.hidden = true;
    stage.hidden = true;
    result.hidden = true;
    current.hidden = true;
    chooser.hidden = false;
    const card = grid.querySelector(`[data-topic="${selected?.id}"]`);
    (card || grid.querySelector('button'))?.focus();
  };
  const run = group => {
    selected = group;
    saveGroup(group.id);
    chooser.hidden = true;
    panel.hidden = false;
    result.hidden = true;
    current.hidden = false;
    stage.hidden = false;
    currentTitle.replaceChildren();
    appendBilingualTitle(currentTitle, group);
    currentTitle.append(document.createTextNode(` · ${group.questions.length} Fragen`));
    start(group.questions);
  };
  change.addEventListener('click', overview);
  groups.forEach((group, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'topic-test-card';
    card.dataset.topic = group.id;
    const number = document.createElement('span');
    number.className = 'topic-test-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const title = document.createElement('span');
    title.className = 'topic-test-title';
    appendBilingualTitle(title, group);
    const keywords = document.createElement('span');
    keywords.className = 'topic-test-keywords';
    keywords.textContent = group.keywords.slice(0, 4).join(' · ');
    const count = document.createElement('span');
    count.className = 'topic-test-count';
    count.textContent = `${group.questions.length} ${group.questions.length === 1 ? 'Frage' : 'Fragen'} →`;
    card.append(number, title, keywords, count);
    card.addEventListener('click', () => run(group));
    grid.append(card);
  });
  try {
    const savedId = sessionStorage.getItem(savedGroupKey);
    const savedGroup = groups.find(group => group.id === savedId);
    if (savedGroup) run(savedGroup);
    else if (savedId) clearSavedGroup();
  } catch (_) {}
  return {
    complete({ score, total }) {
      stage.hidden = true;
      current.hidden = true;
      panel.hidden = false;
      result.hidden = false;
      result.replaceChildren();
      const title = document.createElement('h2');
      title.textContent = 'Thementest abgeschlossen';
      const name = document.createElement('p');
      appendBilingualTitle(name, selected);
      const summary = document.createElement('p');
      summary.className = 'topic-result-score';
      summary.textContent = `${score} / ${total} richtig · ${Math.round(score / total * 100)} %`;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn-primary';
      retry.textContent = 'Diesen Test wiederholen';
      retry.addEventListener('click', () => run(selected));
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'topic-overview-button';
      back.textContent = 'Anderes Thema wählen';
      back.addEventListener('click', overview);
      result.append(title, name, summary, retry, back);
      retry.focus();
    }
  };
};
