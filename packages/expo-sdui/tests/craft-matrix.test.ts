import{test}from'node:test';import{strict as assert}from'node:assert';import{normalizeMatrixBlocks}from'../src/craft-matrix.mjs'
test('matrix keeps typed allowed blocks and normalizes props',()=>assert.deepEqual(normalizeMatrixBlocks([{type:'quote',props:{text:'Hello'}},{type:'unknown'},{type:'cta_banner'}]),[{type:'quote',props:{text:'Hello'}},{type:'cta_banner',props:{}}]))
test('matrix accepts block envelope',()=>assert.deepEqual(normalizeMatrixBlocks({blocks:[{type:'heading_text'}]}),[{type:'heading_text',props:{}}]))
