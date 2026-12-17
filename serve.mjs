import http from "http"; import fs from "fs"; import path from "path";
const root = path.dirname(new URL(import.meta.url).pathname);
const types = {".html":"text/html",".css":"text/css",".js":"text/javascript",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".mp4":"video/mp4",".otf":"font/otf",".ttf":"font/ttf",".webp":"image/webp",".woff2":"font/woff2"};
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; else if (!path.extname(p)) { res.writeHead(301, {Location: p + "/"}).end(); return; }
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404).end(); return; }
  const size = fs.statSync(f).size, type = types[path.extname(f)] || "application/octet-stream";
  const r = req.headers.range;
  if (r) { const [s, e] = r.replace("bytes=", "").split("-"); const start = +s, end = Math.min(e ? +e : size - 1, size - 1);
    if (!(start <= end)) { res.writeHead(416, {"Content-Range":`bytes */${size}`}).end(); return; }
    res.writeHead(206, {"Content-Type":type,"Content-Range":`bytes ${start}-${end}/${size}`,"Accept-Ranges":"bytes","Content-Length":end-start+1});
    fs.createReadStream(f, {start, end}).pipe(res); }
  else { res.writeHead(200, {"Cache-Control":"no-store","Content-Type":type,"Content-Length":size,"Accept-Ranges":"bytes"}); fs.createReadStream(f).pipe(res); }
}).listen(4800, () => console.log("http://localhost:4800"));
