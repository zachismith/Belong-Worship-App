/* Shared ChordPro helpers */
const HDR=/^(intro|verse|pre-?chorus|chorus|bridge|tag|interlude|instrumental|outro|ending|turnaround|refrain|vamp|coda)(\s*\d+)?\s*:?\s*$/i;
/* A token that looks like a chord, and a line made only of chords */
const TOK=/^\(?([A-G][#b]?)(m|maj|min|M|dim|aug|sus|add|\+|°|ø)*[0-9]*((sus|add|maj|no|b|#)[0-9]*|\([^)]*\))*(\/[A-G][#b]?)?\)?$/;
const isChordLine=l=>{const t=l.trim().split(/\s+/).filter(Boolean);return t.length>0&&t.some(w=>TOK.test(w))&&t.every(w=>TOK.test(w)||/^(\||-|\/|x\d+|\(x\d+\)|N\.C\.?)$/i.test(w))};
