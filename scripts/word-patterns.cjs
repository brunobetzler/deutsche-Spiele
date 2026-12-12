/** Build-time lookup: no dictionary fetch or extra browser script. */
const patterns = require('../assets/data/word-patterns.json');
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rules = patterns.map(pattern => ({ ...pattern, matchers: pattern.keywords.map(word => new RegExp('(?<![\\p{L}])' + escape(word) + '(?![\\p{L}])', 'u')) }));
function patternsFor(term) {
  return rules.filter(rule => rule.matchers.some(matcher => matcher.test(term))).map(({ de, en }) => ({ de, en }));
}
module.exports = { patternsFor };
