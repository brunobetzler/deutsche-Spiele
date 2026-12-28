import sanitizeHtml from 'sanitize-html';
import { randomUUID } from 'node:crypto';

export const marker = '<script type="application/json" id="study-published-edits">';
export const jsonForHtml = value => JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026');
export function readPublished(html) {
  const match = html.match(/<script type="application\/json" id="study-published-edits">([\s\S]*?)<\/script>/);
  if (!match) return { revision: null, patches: [] };
  const result = JSON.parse(match[1]);
  if (!Array.isArray(result.patches) || typeof result.revision !== 'string') throw new Error('Invalid published content');
  return result;
}
const colour = /^(?:#[\da-f]{3,8}|[a-z]+|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%]+\))$/i;
export function cleanPublishedHtml(html) {
  return sanitizeHtml(html, {
    allowedTags: ['a','abbr','aside','audio','b','blockquote','br','caption','code','col','colgroup','dd','del','details','div','dl','dt','em','figure','figcaption','h1','h2','h3','h4','h5','h6','hr','i','img','kbd','li','mark','ol','p','pre','s','section','small','source','span','strong','sub','summary','sup','table','tbody','td','tfoot','th','thead','tr','u','ul','svg','g','path','rect','circle','line','polygon','polyline','text','tspan','title'],
    allowedAttributes: {
      '*': ['class','lang','title','style','aria-label','aria-hidden'],
      a: ['href','title'], img: ['src','alt','width','height','loading'],
      audio: ['src','controls','preload'], source: ['src','type'],
      td: ['colspan','rowspan'], th: ['colspan','rowspan','scope'],
      col: ['span'], colgroup: ['span'], ol: ['start','type'], li: ['value'], details: ['open'],
      svg: ['viewBox','width','height','role','xmlns','preserveAspectRatio'],
      g: ['transform','fill','stroke','stroke-width'],
      path: ['d','fill','stroke','stroke-width','transform'], rect: ['x','y','width','height','rx','ry','fill','stroke','stroke-width'],
      circle: ['cx','cy','r','fill','stroke','stroke-width'], line: ['x1','x2','y1','y2','stroke','stroke-width'],
      polygon: ['points','fill','stroke'], polyline: ['points','fill','stroke'],
      text: ['x','y','fill','font-size','text-anchor'], tspan: ['x','y','dx','dy']
    },
    allowedSchemes: ['https','http','mailto','tel'], allowProtocolRelative: false,
    allowedStyles: { '*': {
      color: [colour], 'background-color': [colour], 'font-weight': [/^(?:normal|bold|[1-9]00)$/],
      'font-style': [/^(?:normal|italic)$/], 'text-decoration': [/^(?:none|underline|line-through)$/],
      'text-align': [/^(?:left|right|center|justify)$/], 'vertical-align': [/^(?:top|middle|bottom|baseline)$/],
      'white-space': [/^(?:normal|pre-wrap|nowrap)$/]
    } },
    parser: { lowerCaseTags: false, lowerCaseAttributeNames: false },
    transformTags: { audio: sanitizeHtml.simpleTransform('audio', { preload: 'none' }) }
  });
}
export function validatePatches(values) {
  if (!Array.isArray(values) || values.length > 3000) throw new Error('Too many edits');
  const seen = new Set();
  return values.map(value => {
    if (!value || typeof value.id !== 'string' || !/^(?:u\d+|card:[^\s<>]{1,400}|topic:lesson-[a-f\d]{12}:\d+)$/.test(value.id)
      || typeof value.hash !== 'string' || !/^[a-z\d]{1,20}$/.test(value.hash)
      || typeof value.html !== 'string' || Buffer.byteLength(value.html) > 1024 * 1024) throw new Error('Invalid edit');
    if (seen.has(value.id)) throw new Error('Duplicate edit');
    seen.add(value.id);
    return { id: value.id, hash: value.hash, html: cleanPublishedHtml(value.html) };
  });
}
export function embedPublished(html, patches, { revision = randomUUID(), updatedAt = new Date().toISOString() } = {}) {
  const content = { version: 1, revision, updatedAt, patches: validatePatches(patches) };
  const block = marker + jsonForHtml(content) + '</script>';
  if (html.includes(marker)) return { html: html.replace(/<script type="application\/json" id="study-published-edits">[\s\S]*?<\/script>/, block), content };
  const at = html.indexOf('<script');
  if (at < 0 || !html.includes('study-editor-loader.js') || !html.includes('</head>')) throw new Error('Not an editable study page');
  return { html: html.slice(0, at) + block + '\n' + html.slice(at), content };
}
