import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {gzipSync} from 'node:zlib'
const root=resolve('dist')
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm','.woff2':'font/woff2','.xml':'application/xml','.txt':'text/plain'}
createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname
    const file=resolve(root,'.'+path+(extname(path)?'':'/index.html'))
    if(!file.startsWith(root+sep)) throw Error()
    const data=await readFile(file)
    const zip=/\.(js|css|html|svg|xml|txt|glb|hdr|wasm)$/.test(file)&&/gzip/.test(req.headers['accept-encoding']||'')
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':file.includes(sep+'assets'+sep)?'public, max-age=31536000, immutable':'no-cache',...(zip?{'Content-Encoding':'gzip'}:{})})
    res.end(zip?gzipSync(data):data)
  } catch {
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'})
    res.end(await readFile('dist/404.html').catch(()=> 'Not found'))
  }
}).listen(4191,'127.0.0.1',()=>console.log('http://127.0.0.1:4191'))
