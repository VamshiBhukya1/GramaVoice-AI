FROM node:22-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json
RUN npm ci --include=optional
RUN npm install --no-save --include=optional @rollup/rollup-linux-x64-gnu@4.68.9

COPY frontend ./frontend
ARG VITE_API_URL=http://localhost:5000
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build --workspace frontend

ENV NODE_ENV=production
EXPOSE 5173
USER node
CMD ["node", "-e", "const http=require('http'),fs=require('fs'),path=require('path');const root='/app/frontend/dist';const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');let name=decodeURIComponent(url.pathname).replace(/^\\/+/,'');let file=path.join(root,name||'index.html');if(!file.startsWith(root)||(!fs.existsSync(file)&&path.extname(name))){res.writeHead(404);return res.end('Not found')}if(!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});fs.createReadStream(file).pipe(res)}).listen(5173,'0.0.0.0',()=>console.log('GramaVoice frontend listening on port 5173'))"]
