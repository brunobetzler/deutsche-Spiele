const adjectives=new Set(('alt jung neu groß klein gut schlecht schön hässlich teuer billig leicht schwer schnell langsam lang kurz hoch tief weit nah heiß kalt warm kühl gesund krank müde fit sportlich freundlich unfreundlich nett ruhig laut still lustig traurig fröhlich glücklich zufrieden unzufrieden schwierig einfach praktisch modern bequem interessant langweilig spannend logisch real kritisch blöd peinlich privat dumm vorsichtig tot wichtig richtig falsch reich arm voll leer frei fertig pünktlich spät früh arbeitslos verheiratet geschieden ledig geboren verwandt selbstständig öffentlich möglich nötig notwendig lecker süß sauer salzig bitter scharf frisch trocken feucht weich hart knusprig fettig lecker bekannt beliebt').split(' '));
const adverbs=new Set(('gern lieber immer oft manchmal selten nie niemals heute gestern morgen jetzt damals früher bald später schon wieder mehrmals plötzlich überhaupt unbedingt zuletzt genauso ebenso deshalb darum deswegen trotzdem außerdem zusammen allein draußen drinnen dort hier überall irgendwo nirgends links rechts oben unten ungefähr etwa fast ziemlich sehr besonders wirklich echt einfach').split(' '));
function classify(term){const first=term.split(' · ')[0].split(',')[0].replace(/\([^)]*\)/g,'').trim(),word=first.toLocaleLowerCase('de');
 if(['erwachsen','verboten','willkommen','offen'].includes(word))return 'adjektive';
 if(word==='vorgestern')return 'adverbien';
 if(/^(der\/die|der|die|das)\s/.test(first))return 'nomen';
 if(adjectives.has(word))return 'adjektive';
 if(adverbs.has(word))return 'adverbien';
 if(/^(als|wie|dass|weil|denn|wenn|ob|obwohl|und|oder|aber)$/.test(word))return 'verknuepfungen';
 if(/^(ich|du|er|sie|es|wir|ihr|man|jemand|niemand|etwas|nichts|alles|viele|vieles|einige|einiges)$/.test(word))return 'pronomen';
 if(/^(mein|dein|sein|ihr|unser|euer|manche|dieser|jeder|welcher|kein)$/.test(word))return 'begleiter';
 if(/(?:Akkusativ|Dativ|Genitiv|\+ Akk|\+ Dat)/i.test(first)||/^(mit|nach|bei|von|zu|aus|seit|für|ohne|gegen|durch|um|vor|hinter|unter|über|zwischen|neben|auf|in|an)$/.test(word))return 'praepositionen';
 if(/(?:en|ern|eln)$/.test(word)&&!/[A-ZÄÖÜ]/.test(first[0])&&!/\b[A-ZÄÖÜ][\p{L}-]*$/u.test(first))return 'verben';
 return 'wendungen';
}
const labels={nomen:['Nomen','Nouns'],verben:['Verben','Verbs and verb phrases'],adjektive:['Adjektive','Adjectives'],adverbien:['Adverbien','Adverbs'],pronomen:['Pronomen','Pronouns'],begleiter:['Begleiter','Determiners'],praepositionen:['Präpositionen','Prepositions'],verknuepfungen:['Partikeln und Verknüpfungen','Particles and linking words'],wendungen:['Weitere Wörter und Wendungen','Other words and expressions']};
module.exports={classify,labels};
