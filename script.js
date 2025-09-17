// script.js
// Simulation logic for EEG waveform, emotion/confidence, evolving NN accuracy and IoT device toggles.
// Author: Generated for presentation/demo
// Usage: open index.html in browser

// ----- Helpers -----
const log = (text) => {
  const el = document.getElementById('activityLog');
  const now = new Date().toLocaleTimeString();
  el.innerHTML = `<div>[${now}] ${text}</div>` + el.innerHTML;
};

const pushStatus = (text) => {
  const ul = document.getElementById('statusLog');
  const li = document.createElement('li');
  li.textContent = `${new Date().toLocaleTimeString()} — ${text}`;
  ul.prepend(li);
};

// ----- UI elements -----
const startBtn = document.getElementById('startSim');
const stopBtn = document.getElementById('stopSim');
const eegIntensity = document.getElementById('eegIntensity');
const emotionSelect = document.getElementById('emotionSelect');

const deviceFan = document.getElementById('deviceFan');
const deviceLight = document.getElementById('deviceLight');
const sendAlert = document.getElementById('sendAlert');

const fusionDecisionEl = document.getElementById('fusionDecision');

// ----- Canvas EEG -----
const eegCanvas = document.getElementById('eegCanvas');
const eegCtx = eegCanvas.getContext('2d');
let eegAnim = null;
let t = 0;

// draw grid
function drawEEGBackground() {
  const w = eegCanvas.width, h = eegCanvas.height;
  eegCtx.fillStyle = '#071026';
  eegCtx.fillRect(0,0,w,h);
  eegCtx.strokeStyle = 'rgba(255,255,255,0.03)';
  eegCtx.lineWidth = 1;
  for(let i=0;i<10;i++){
    eegCtx.beginPath();
    eegCtx.moveTo(0, (i/10)*h);
    eegCtx.lineTo(w, (i/10)*h);
    eegCtx.stroke();
  }
}

// simulate waveform and draw
function eegStep(intensity, emotion) {
  const w = eegCanvas.width, h = eegCanvas.height;
  drawEEGBackground();
  eegCtx.beginPath();
  eegCtx.moveTo(0, h/2);
  const freq = 0.02 + intensity * 0.003;
  for(let x=0; x<w; x++){
    const noise = (Math.random()-0.5) * (2 + intensity/2);
    // emotion modifies amplitude/frequency
    let emoMod = 1;
    if (emotion === 'stressed') emoMod = 1.8;
    if (emotion === 'happy') emoMod = 1.1;
    if (emotion === 'sleepy') emoMod = 0.6;
    const y = h/2 + Math.sin((x * freq) + t) * (18 * intensity/5) * emoMod + noise;
    eegCtx.lineTo(x, y);
  }
  eegCtx.strokeStyle = 'rgba(6,182,212,0.9)';
  eegCtx.lineWidth = 1.6;
  eegCtx.stroke();
  t += 0.6;
}

// ----- Chart: Emotion confidence -----
const emotionCtx = document.getElementById('emotionChart').getContext('2d');
const emotionChart = new Chart(emotionCtx, {
  type: 'bar',
  data: {
    labels: ['Neutral','Happy','Stressed','Sleepy'],
    datasets: [{
      label: 'Confidence',
      data: [0.4,0.2,0.2,0.2],
    }]
  },
  options: {
    responsive:true,
    maintainAspectRatio:false,
    scales: { y: { min: 0, max: 1 } }
  }
});

// ----- Chart: Model accuracy (evolving) -----
const accCtx = document.getElementById('accuracyChart').getContext('2d');
const accuracyChart = new Chart(accCtx, {
  type: 'line',
  data: {
    labels: Array.from({length:20}, (_,i)=>i+1),
    datasets: [{
      label: 'Validation Accuracy',
      data: Array.from({length:20}, (_,i)=>0.5 + Math.random()*0.08 + i*0.01),
      fill:false,
      tension:0.25,
    }]
  },
  options: { responsive:true, maintainAspectRatio:false, scales:{ y:{min:0,max:1} } }
});

// ----- Simulation state -----
let simInterval = null;
let emotionState = emotionSelect.value;
let intensity = Number(eegIntensity.value);

// update fusion decision based on simple rules (mock)
function computeFusion(emotionConf, eegVal) {
  // emotionConf: object with confidences, eegVal ~ mean amplitude
  // Return action string
  if (emotionConf['Stressed'] > 0.6 && eegVal > 6) return 'Raise alert • Caregiver notified';
  if (emotionConf['Sleepy'] > 0.6) return 'Play soft music • Dim lights';
  if (emotionConf['Happy'] > 0.5) return 'Keep environment stable';
  // fallback based on devices
  if (deviceFan.checked) return 'Fan ON';
  if (deviceLight.checked) return 'Light ON';
  return 'No action';
}

// simulate one tick
function simTick() {
  // read UI
  intensity = Number(eegIntensity.value);
  emotionState = emotionSelect.value;

  // EEG simulated amplitude (for decision)
  const eegMean = intensity + Math.random()*2;

  // Emotion confidences mock (driven by selection)
  const base = {Neutral:0.25, Happy:0.25, Stressed:0.25, Sleepy:0.25};
  if (emotionState === 'happy') base.Happy = 0.7;
  if (emotionState === 'stressed') base.Stressed = 0.72;
  if (emotionState === 'sleepy') base.Sleepy = 0.8;
  if (emotionState === 'neutral') base.Neutral = 0.6;

  // small noise
  Object.keys(base).forEach(k => {
    base[k] = Math.min(0.98, Math.max(0, base[k] + (Math.random()-0.5)*0.08));
  });

  // update charts
  emotionChart.data.datasets[0].data = [
    base.Neutral, base.Happy, base.Stressed, base.Sleepy
  ];
  emotionChart.update();

  // accuracy evolves slowly
  const accDataset = accuracyChart.data.datasets[0].data;
  const last = accDataset[accDataset.length-1];
  const next = Math.min(0.99, last + 0.002 + (Math.random()*0.01));
  accDataset.push(next);
  accuracyChart.data.labels.push(accChartLabelNext());
  if (accDataset.length > 50) { accDataset.shift(); accuracyChart.data.labels.shift(); }
  accuracyChart.update();

  // compute fusion decision
  const decision = computeFusion(base, eegMean);
  fusionDecisionEl.textContent = decision;

  // log some events occasionally
  if (Math.random() < 0.12) pushStatus(`Decision: ${decision}`);

  // draw EEG with intensity and emotion modifier
  const emoKey = emotionState === 'neutral' ? 'neutral' : emotionState;
  eegStep(intensity, emotionState);
}

// helper for accuracy labels
function accChartLabelNext() {
  const n = accuracyChart.data.labels.length;
  return `T${n+1}`;
}

// ----- start / stop handlers -----
startBtn.addEventListener('click', () => {
  if (simInterval) return;
  simInterval = setInterval(simTick, 600); // tick every 600ms
  startBtn.disabled = true;
  stopBtn.disabled = false;
  pushStatus('Simulation started');
});

stopBtn.addEventListener('click', () => {
  clearInterval(simInterval);
  simInterval = null;
  startBtn.disabled = false;
  stopBtn.disabled = true;
  pushStatus('Simulation stopped');
});

// device toggles
deviceFan.addEventListener('change', (e) => {
  pushStatus(`Fan turned ${e.target.checked? 'ON':'OFF'}`);
});
deviceLight.addEventListener('change', (e) => {
  pushStatus(`Light turned ${e.target.checked? 'ON':'OFF'}`);
});
sendAlert.addEventListener('click', () => {
  pushStatus('Emergency alert sent to caregiver (simulated)');
  alert('Emergency alert SENT (simulated). Check activity log.');
});

// EEG intensity changes redraw immediately
eegIntensity.addEventListener('input', () => {
  // redraw once
  eegStep(Number(eegIntensity.value), emotionSelect.value);
});

// emotion change
emotionSelect.addEventListener('change', () => {
  pushStatus(`Emotion set to ${emotionSelect.value}`);
});

// small theme toggle (light/dark)
document.getElementById('toggleTheme').addEventListener('click', () => {
  document.documentElement.style.setProperty('--bg', Math.random()>0.5? '#f6f7fb': '#071022');
  alert('Theme toggle (demo). You can edit CSS to customize more.');
});

// initial draw
drawEEGBackground();
eegStep(Number(eegIntensity.value), emotionSelect.value);
log('Simulation UI ready.');
