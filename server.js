const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname)));

const dbFile = path.join(__dirname, 'data.db');
const db = new sqlite3.Database(dbFile);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS anuncio (
    id INTEGER PRIMARY KEY,
    titulo TEXT,
    subtitulo TEXT,
    descricao TEXT,
    caracteristicas TEXT,
    valor TEXT,
    localizacao TEXT,
    whatsapp TEXT,
    creci TEXT,
    imagens TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  db.get('SELECT COUNT(*) AS c FROM anuncio', (err, row) => {
    if (!err && row && row.c === 0) {
      db.run(`INSERT INTO anuncio (titulo,subtitulo,descricao,caracteristicas,valor,localizacao,whatsapp,creci,imagens)
              VALUES (?,?,?,?,?,?,?,?,?)`,
        ['Casa para Alugar','Descrição breve do anúncio','Casa espaçosa...','3 quartos...','','','','', JSON.stringify([])]);
    }
  });
});

app.get('/api/anuncio', (req, res) => {
  db.get('SELECT * FROM anuncio ORDER BY updated_at DESC LIMIT 1', (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.json({});
    try { row.imagens = JSON.parse(row.imagens || '[]'); } catch(e){ row.imagens = []; }
    res.json(row);
  });
});

app.post('/api/anuncio', (req, res) => {
  const p = req.body || {};
  const imagens = Array.isArray(p.imagens) ? JSON.stringify(p.imagens) : JSON.stringify([]);
  db.serialize(() => {
    db.get('SELECT id FROM anuncio LIMIT 1', (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (row && row.id) {
        const sql = `UPDATE anuncio SET
          titulo = ?, subtitulo = ?, descricao = ?, caracteristicas = ?, valor = ?, localizacao = ?, whatsapp = ?, creci = ?, imagens = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?`;
        db.run(sql, [p.titulo||'', p.subtitulo||'', p.descricao||'', p.caracteristicas||'', p.valor||'', p.localizacao||'', p.whatsapp||'', p.creci||'', imagens, row.id], function(err2){
          if (err2) return res.status(500).json({ error: err2.message });
          res.json({ ok: true });
        });
      } else {
        const sql = `INSERT INTO anuncio (titulo,subtitulo,descricao,caracteristicas,valor,localizacao,whatsapp,creci,imagens)
                     VALUES (?,?,?,?,?,?,?,?,?)`;
        db.run(sql, [p.titulo||'', p.subtitulo||'', p.descricao||'', p.caracteristicas||'', p.valor||'', p.localizacao||'', p.whatsapp||'', p.creci||'', imagens], function(err2){
          if (err2) return res.status(500).json({ error: err2.message });
          res.json({ ok: true, id: this.lastID });
        });
      }
    });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on http://localhost:' + PORT));