/* Organize existing homepage content; no lesson content is copied or fetched. */
document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('.workspace-navigation');
  if (!nav) return;
  const main = document.querySelector('.dashboard');
  const topics = document.querySelector('[data-search-kind="topics"]');
  const grammarSearch = document.querySelector('[data-search-kind="grammar"]');
  const search = document.querySelector('.hub-search');
  const grammar = document.getElementById('grammar');
  const exam = document.querySelector('.exam-hub-entry');
  exam.id = 'exam';
  const chapters = document.createElement('section');
  chapters.id = 'chapters';
  chapters.className = 'workspace-panel';
  const reference = document.createElement('section');
  reference.id = 'references';
  reference.className = 'workspace-panel';
  const practice = document.createElement('section');
  practice.id = 'exam-preparation';
  practice.className = 'workspace-panel';
  const addSearch = (panel, card) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'hub-search workspace-search';
    wrapper.append(card); panel.append(wrapper);
  };
  main.insertBefore(chapters, search);
  main.insertBefore(reference, search);
  main.insertBefore(practice, search);
  addSearch(chapters, topics);
  chapters.append(document.querySelector('.level-navigation'), document.querySelector('.dashboard-columns'));
  const future = document.querySelector('.future-levels');
  if (future) chapters.append(future);
  const coming=document.querySelector('.coming-levels');
  if(coming)chapters.append(coming);
  addSearch(reference, grammarSearch); reference.append(grammar, document.querySelector('.chapter-grammar-catalog'));
  const topicCatalog=document.getElementById('topics');
  main.insertBefore(topicCatalog,chapters);
  practice.append(exam); search.remove();
  window.StudyTabs.create({ navigation: nav, items: [
    { trigger: nav.querySelector('[href="#topics"]'), panel: topicCatalog },
    { trigger: nav.querySelector('[href="#grammar"]'), panel: reference },
    { trigger: nav.querySelector('[href="#exam"]'), panel: practice },
    { trigger: nav.querySelector('[href="#chapters"]'), panel: chapters }
  ] });
});
