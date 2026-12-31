import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
for(const light of ['bright','precision','cream','burgundy','blush']){
 const data = read('dist/environments/'+light+'.hdr')
 const image=new HDRLoader().parse(Uint8Array.from(data).buffer)
 assert(image.width>=384 && image.height>=192, light)
}
for(const tier of ['desktop','mobile','low']){
 for(const model of 'molar anatomy arch bridge chair crown implant instruments mirror monogram pediatric restorative shade tray'.split(' ')){
  const glb=read('dist/models/'+tier+'/'+model+'.glb')
  assert.equal(glb.toString('ascii',0,4),'glTF')
  assert.equal(glb.readUInt32LE(8),glb.length)
  assert(JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12))).meshes.length)
 }
}
const titles=new Set()
for(const [,url] of read('dist/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)){
 const html=read('dist'+new URL(url).pathname+'/index.html','utf8')
 const title=html.match(/<title>(.*?)<\/title>/)?.[1]
 assert(title && !titles.has(title),url)
 titles.add(title)
 assert.equal(html.match(/<h1\b/g)?.length,1,url)
 assert(html.includes('rel="canonical" href="'+url+'"'),url)
 assert.equal(html.match(/name="description"/g)?.length,1,url)
 assert(html.includes('application/ld+json'),url)
}
assert(titles.size>=38)
console.log('Checked',titles.size,'routes, 5 HDR maps and 42 GLB containers')
