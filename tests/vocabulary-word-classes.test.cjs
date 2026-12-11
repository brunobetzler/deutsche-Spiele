const assert=require('node:assert/strict');
const {classify}=require('../scripts/vocabulary-word-classes.cjs');
for(const [term,expected] of Object.entries({'der Laptop, die Laptops':'nomen','herunterladen · er lädt herunter':'verben','sich vorstellen':'verben','arbeitslos':'adjektive','erwachsen':'adjektive','verboten':'adjektive','willkommen':'adjektive','gestern':'adverbien','vorgestern':'adverbien','mehrmals':'adverbien','vor + Dativ (Wo?)':'praepositionen','in Stichpunkten':'wendungen','auf je zwei Kärtchen':'wendungen'}))assert.equal(classify(term),expected,term);
console.log('Word classes: nouns, verbs, adjectives, adverbs, prepositions and ambiguous phrases passed.');
