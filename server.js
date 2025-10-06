import express from 'express';
import { WebSocketServer } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = app.listen(3000, () => console.log('Server jalan di http://localhost:3000'));

// WebSocket
const wss = new WebSocketServer({ server });

wss.on('connection', ws => {
  console.log('Client connected');

  ws.on('message', (message) => {
    const data = JSON.parse(message);
    console.log('Menerima sequence:', data.sequence.length, 'frame');

    // dummy prediksi gesture → teks
    const prediksi = "Halo, apa kabar?";

    ws.send(JSON.stringify({ text: prediksi }));
  });

  ws.on('close', () => console.log('Client disconnected'));
});
