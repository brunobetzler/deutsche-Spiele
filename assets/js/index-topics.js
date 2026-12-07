if (location.protocol === 'http:' || location.protocol === 'https:') {
  document.querySelectorAll('.chapter-tile').forEach(async tile => {
    try {
      const response = await fetch(tile.querySelector('.chapter-link').href, { cache: 'no-store' });
      if (!response.ok) return;
      const groups = ChapterTopicGroups.extract(await response.text());
      const dropdown = tile.querySelector('.tile-topics');
      if (!dropdown) return;
      dropdown.querySelectorAll('.topic-group, .topic-list, .topics-placeholder').forEach(node => node.remove());
      dropdown.insertAdjacentHTML('beforeend', ChapterTopicGroups.render(groups));
    } catch { /* Retain saved topics if the chapter cannot be loaded. */ }
  });
}