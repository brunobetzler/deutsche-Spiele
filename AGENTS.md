After adding, renaming, or removing a yellow reference box (details.reference-details) in a chapter, run `node sync-topics.cjs` to keep the offline index Themen lists and chapter topic headers synchronized. Keep these topic names in German without parenthesized English translations.

Use proper German spelling with ä, ö, ü, Ä, Ö, Ü and ß in displayed German vocabulary, including German words borrowed in translation text (for example, Müsli). Do not transliterate them as ae, oe, ue or ss. Preserve legitimate letter combinations such as in neue, teuer, essen and Wasser, and preserve existing filenames and links.

After adding, renaming or removing any other chapter details block, also run `node sync-topics.cjs`. Index Themen dropdowns group regular teal blocks under Grammatik & Hinweise and orange reference-details blocks under Wortschatz & Themen. Nested table panels are not separate topics.

Chapter details titles show German followed by an English translation in `<span class="topic-title-en" lang="en">`. Keep index and chapter overview Themen labels German-only; topic-groups.js excludes these translation spans. Add corresponding title translations to topic-translations.json when adding or renaming a topic.
