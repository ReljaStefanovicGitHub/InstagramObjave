const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3780;
const ROOT = __dirname;
const DATA = path.join(ROOT, "bookings.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".ico": "image/x-icon",
  ".png": "image/png",
};

function readBookings(){
  try{
    const raw = fs.readFileSync(DATA, "utf8");
    return JSON.parse(raw);
  }catch{
    return { bookings: [] };
  }
}

function writeBookings(data){
  fs.writeFileSync(DATA, JSON.stringify(data, null, 2), "utf8");
}

function send(res, code, body, type = "application/json"){
  res.writeHead(code, {
    "Content-Type": type,
    "Cache-Control": type.includes("json") ? "no-store" : "public, max-age=300",
  });
  res.end(body);
}

function staticFile(urlPath){
  let p = urlPath === "/" ? "/index.html" : urlPath;
  p = path.normalize(p).replace(/^(\.\.[/\\])+/, "");
  const file = path.join(ROOT, p);
  if(!file.startsWith(ROOT)) return null;
  if(!fs.existsSync(file) || fs.statSync(file).isDirectory()) return null;
  return file;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if(req.method === "GET" && url.pathname === "/api/slots"){
    const { bookings } = readBookings();
    const taken = bookings
      .filter(b => b.status !== "cancelled")
      .map(b => ({ id: b.slotId, label: b.slotLabel }));
    return send(res, 200, JSON.stringify({ taken }));
  }

  if(req.method === "GET" && url.pathname === "/api/bookings"){
    const { bookings } = readBookings();
    return send(res, 200, JSON.stringify({ bookings }));
  }

  if(req.method === "POST" && url.pathname === "/api/book"){
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", () => {
      try{
        const payload = JSON.parse(body);
        if(!payload.slotId || !payload.phone || !payload.athleteName){
          return send(res, 400, JSON.stringify({ error: "Nedostaju obavezna polja." }));
        }
        const store = readBookings();
        const dup = store.bookings.find(
          b => b.slotId === payload.slotId && b.status !== "cancelled"
        );
        if(dup){
          return send(res, 409, JSON.stringify({ error: "Termin je upravo zauzet. Izaberite drugi termin." }));
        }
        const entry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          status: "pending",
          ...payload,
        };
        store.bookings.push(entry);
        writeBookings(store);
        send(res, 201, JSON.stringify({ ok: true, id: entry.id }));
      }catch{
        send(res, 400, JSON.stringify({ error: "Neispravan zahtev." }));
      }
    });
    return;
  }

  if(req.method === "GET"){
    const file = staticFile(url.pathname);
    if(file){
      const ext = path.extname(file);
      return send(res, 200, fs.readFileSync(file), MIME[ext] || "application/octet-stream");
    }
  }

  send(res, 404, JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, () => {
  console.log(`Zakazivanje: http://localhost:${PORT}`);
  console.log(`Admin lista: http://localhost:${PORT}/admin.html`);
});