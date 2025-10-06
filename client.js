import * as handpose from 'https://cdn.jsdelivr.net/npm/@tensorflow-models/hand-pose-detection';
import * as tf from 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs';

const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const output = document.getElementById('output');

let model;
let sequenceBuffer = [];
let ws;
let lastSpoken = "";

// WebSocket
function connectWS() {
  ws = new WebSocket('ws://localhost:3000');
  ws.onopen = () => console.log('WebSocket connected');
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    speak(data.text);
    output.innerText = "Prediksi: " + data.text;
  };
}

// suara AI cowok
function speak(text){
  if(!text || text===lastSpoken) return;
  lastSpoken = text;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "id-ID";
  const voices = speechSynthesis.getVoices();
  utter.voice = voices.find(v=>v.lang.includes("id") && v.name.toLowerCase().includes("male")) || voices[0];
  speechSynthesis.speak(utter);
}

// kamera
async function initCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
    video.play();
  } catch (err) {
    alert("Gagal akses kamera: "+err.message);
  }
}

// deteksi tangan
async function detectHands() {
  const hands = await model.estimateHands(video);
  ctx.clearRect(0,0,canvas.width,canvas.height);

  if(hands.length>0){
    const hand = hands[0];
    const points = hand.keypoints;

    // garis
    const connections = [
      [0,1],[1,2],[2,3],[3,4],
      [0,5],[5,6],[6,7],[7,8],
      [0,9],[9,10],[10,11],[11,12],
      [0,13],[13,14],[14,15],[15,16],
      [0,17],[17,18],[18,19],[19,20]
    ];
    connections.forEach(c=>{
      const [i,j]=c;
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[j].x, points[j].y);
      ctx.strokeStyle='lime';
      ctx.lineWidth=2;
      ctx.stroke();
    });

    // titik
    points.forEach(p=>{
      ctx.beginPath();
      ctx.arc(p.x,p.y,5,0,2*Math.PI);
      ctx.fillStyle='red';
      ctx.fill();
    });

    // kotak
    const xs = points.map(p=>p.x);
    const ys = points.map(p=>p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    ctx.strokeStyle = 'yellow';
    ctx.lineWidth = 3;
    ctx.strokeRect(minX-10, minY-10, maxX-minX+20, maxY-minY+20);

    // Loading → Sukses
    ctx.fillStyle = 'yellow';
    ctx.font = '20px sans-serif';
    ctx.fillText('Loading...', minX-10, minY-15);
    setTimeout(()=>ctx.fillText('Sukses', minX-10, minY-15), 500);

    // simpan sequence
    let landmarks = points.map(p=>[p.x,p.y,p.z]).flat();
    sequenceBuffer.push(landmarks);
    if(sequenceBuffer.length>30) sequenceBuffer.shift();

    // kirim ke server
    if(sequenceBuffer.length===30 && ws.readyState===1){
      ws.send(JSON.stringify({ sequence: sequenceBuffer }));
    }

  } else {
    output.innerText = "Prediksi: ...";
  }

  requestAnimationFrame(detectHands);
}

// init
async function init() {
  status.innerText = "Loading...";
  connectWS();
  await initCamera();
  const detectorConfig = { runtime:'tfjs', modelType:'full' };
  model = await handpose.createDetector(handpose.SupportedModels.MediaPipeHands, detectorConfig);
  status.innerText = "Sukses ✅";
  detectHands();
}

init();
