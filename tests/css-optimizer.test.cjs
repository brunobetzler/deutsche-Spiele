const assert=require('node:assert/strict'),optimize=require('../scripts/optimize-css.cjs');
assert(!optimize('.a{color:red}.a{color:blue}').css.includes('red'));
assert(optimize('.a{color:red!important}.a{color:blue}').css.includes('red'));
assert(optimize('.a{color:red}@media(max-width:600px){.a{color:blue}}').css.includes('red'));
assert(optimize('.a{margin:10px;margin-left:5px}.a{margin-left:8px}').css.includes('margin:10px'));
assert.equal(optimize('.a{color:blue}').count,0);
console.log('CSS optimizer: cascade order, importance, media scoping and shorthand protection passed.');
