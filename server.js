const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const morgan = require('morgan');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(morgan('dev'));
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname)));

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'items.json');

// ensure directories
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// default initial items
const defaultItems = [
  { id: Date.now() + 1, title: 'Botol Minum Biru', location: 'Kantin Belakang', image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=500&q=80', status: 'available', description: '' },
  { id: Date.now() + 2, title: 'Kunci Motor Honda', location: 'Parkiran Siswa', image: 'https://images.unsplash.com/photo-1510218830377-1e9c2170bb06?auto=format&fit=crop&w=500&q=80', status: 'available', description: '' },
  { id: Date.now() + 3, title: 'Jaket Hoodie Hitam', location: 'Lab Komputer', image: 'https://images.unsplash.com/photo-1583333222044-2881a8142f25?auto=format&fit=crop&w=500&q=80', status: 'taken', description: '' }
];

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(defaultItems, null, 2));
}

// multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '-'))
});
const upload = multer({ storage });

// helpers
function readItems() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) || [];
  } catch (e) {
    return [];
  }
}
function saveItems(items) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2));
}

// routes
app.get('/api/items', (req, res) => {
  res.json(readItems());
});

app.post('/api/items', upload.single('image'), (req, res) => {
  try {
    const { name, location, description } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : (req.body.image || '');
    const items = readItems();
    const item = { id: Date.now(), title: name || 'Tanpa nama', location: location || '', description: description || '', image, status: 'available' };
    items.unshift(item);
    saveItems(items);
    res.json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menyimpan item' });
  }
});


app.patch('/api/items/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const items = readItems();
    const idx = items.findIndex(i => i.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Item tidak ditemukan' });
    items[idx] = { ...items[idx], ...req.body };
    saveItems(items);
    res.json(items[idx]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal memperbarui item' });
  }
});

// Delete item (admin functionality)
app.delete('/api/items/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const items = readItems();
    const idx = items.findIndex(i => i.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Item tidak ditemukan' });
    items.splice(idx, 1);
    saveItems(items);
    res.json({ message: 'Item dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Gagal menghapus item' });
  }
});

// Serve admin page (frontend-only)
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

// serve uploads
app.use('/uploads', express.static(UPLOAD_DIR));

app.listen(PORT, () => {
  console.log(`Server berjalan pada http://localhost:${PORT}`);
});