// Grab HTML elements we need to read or update
const canvas = document.getElementById("sim-canvas");
const ctx = canvas.getContext("2d");

const tabs = document.querySelectorAll(".tab");
const moduleTitle = document.getElementById("module-title");
const trainingText = document.getElementById("training-text");
const formulaBox = document.getElementById("formula-box");
const jobDescription = document.getElementById("job-description");
const jobStatus = document.getElementById("job-status");
const controlsArea = document.getElementById("controls-area");
const hintBtn = document.getElementById("hint-btn");
const hintText = document.getElementById("hint-text");
const resetBtn = document.getElementById("reset-btn");
const verifyBtn = document.getElementById("verify-btn");

const readout1 = document.getElementById("readout-1");
const readout2 = document.getElementById("readout-2");
const readout3 = document.getElementById("readout-3");

// Current active module and state variables (tools & readings)
let currentModule = "motor";
let wheelAngle = 0;
let wavePulse = 0;

let state = {
  motor: { powerWire: false, pwm: 20, resistance: 25, fixed: false },
  sensor: { targetDist: 100, threshold: 40, noiseFilter: false, fixed: false },
  arm: { baseAngle: 35, elbowAngle: -20, fixed: false },
};

// Lesson content for all 3 modules
const modules = {
  motor: {
    title: "DC Motor & PWM Speed Control",
    training:
      "A robot wheel uses a DC motor controlled by PWM (Pulse Width Modulation). Instead of changing battery voltage, the controller rapidly switches power ON and OFF. A higher duty cycle (%) spins the motor faster.",
    formula: "Effective Voltage = Battery Voltage × (PWM % / 100)\nTarget Speed ≈ 120 RPM at ~60% PWM",
    job:
      "The rover's left wheel is completely dead! Reconnect the loose Power Wire, then tune the PWM Duty Cycle so the wheel spins safely between 110 and 130 RPM (without overheating above 10Ω wire resistance).",
    hint:
      "1) Click 'Reconnect Power Wire' to turn it ON.\n2) Slide PWM Duty Cycle to around 60%.\n3) Lower Wire Resistance to 10Ω or less.",
  },
  sensor: {
    title: "Ultrasonic Distance Sensor (HC-SR04)",
    training:
      "An ultrasonic sensor sends out a sound wave (Trig) and listens for the echo (Echo). Because sound travels to the wall and bounces back, we divide the total time by 2 to get the true distance.",
    formula: "Distance (cm) = (Speed of Sound × Echo Time) / 2\nSpeed of Sound ≈ 0.0343 cm/µs",
    job:
      "The obstacle-avoidance sensor is giving shaky readings and failing to stop the robot! Enable the Noise Filter and calibrate the Stop Threshold so the robot stops when an obstacle is 30 cm away (between 28 and 32 cm).",
    hint:
      "1) Turn ON the Noise Filter.\n2) Set the Stop Threshold slider to 30 cm.",
  },
  arm: {
    title: "2-Joint Servo Robot Arm (Kinematics)",
    training:
      "A robotic arm moves using servo motors at its joints (Shoulder/Base and Elbow). By setting each joint to the right angle, the gripper at the tip lands exactly on the target part.",
    formula: "Tip X = L₁·cos(θ₁) + L₂·cos(θ₁ + θ₂)\nTip Y = L₁·sin(θ₁) + L₂·sin(θ₁ + θ₂)",
    job:
      "The factory gripper is missing the microchip crate! Adjust the Base Servo and Elbow Servo angles until the gripper tip touches the glowing target box (within 18 pixels).",
    hint:
      "Try setting the Base Servo close to -35° and the Elbow Servo close to 65° until the red tip enters the green target circle.",
  },
};

// Build the interactive sliders and buttons for whichever module is open
function renderControls() {
  controlsArea.innerHTML = "";

  if (currentModule === "motor") {
    const m = state.motor;
    controlsArea.innerHTML = `
      <div class="control-group">
        <button id="wire-toggle" class="toggle-btn ${m.powerWire ? "on" : ""}">
          Power Wire: ${m.powerWire ? "CONNECTED ✅" : "DISCONNECTED ❌ (Click to Fix)"}
        </button>
      </div>
      <div class="control-group">
        <label><span>PWM Duty Cycle</span><span>${m.pwm}%</span></label>
        <input id="pwm-slider" type="range" min="0" max="100" value="${m.pwm}" />
      </div>
      <div class="control-group">
        <label><span>Wire Resistance (Corrosion)</span><span>${m.resistance} Ω</span></label>
        <input id="res-slider" type="range" min="2" max="30" value="${m.resistance}" />
      </div>
    `;

    document.getElementById("wire-toggle").onclick = () => {
      m.powerWire = !m.powerWire;
      renderControls();
    };
    document.getElementById("pwm-slider").oninput = (e) => {
      m.pwm = Number(e.target.value);
      e.target.previousElementSibling.lastElementChild.textContent = `${m.pwm}%`;
    };
    document.getElementById("res-slider").oninput = (e) => {
      m.resistance = Number(e.target.value);
      e.target.previousElementSibling.lastElementChild.textContent = `${m.resistance} Ω`;
    };
  }

  if (currentModule === "sensor") {
    const s = state.sensor;
    controlsArea.innerHTML = `
      <div class="control-group">
        <button id="filter-toggle" class="toggle-btn ${s.noiseFilter ? "on" : ""}">
          Signal Noise Filter: ${s.noiseFilter ? "ENABLED ✅" : "OFF ❌ (Click to Enable)"}
        </button>
      </div>
      <div class="control-group">
        <label><span>Test Obstacle Distance</span><span>${s.targetDist} cm</span></label>
        <input id="dist-slider" type="range" min="15" max="140" value="${s.targetDist}" />
      </div>
      <div class="control-group">
        <label><span>Stop Threshold Calibration</span><span>${s.threshold} cm</span></label>
        <input id="thresh-slider" type="range" min="10" max="80" value="${s.threshold}" />
      </div>
    `;

    document.getElementById("filter-toggle").onclick = () => {
      s.noiseFilter = !s.noiseFilter;
      renderControls();
    };
    document.getElementById("dist-slider").oninput = (e) => {
      s.targetDist = Number(e.target.value);
      e.target.previousElementSibling.lastElementChild.textContent = `${s.targetDist} cm`;
    };
    document.getElementById("thresh-slider").oninput = (e) => {
      s.threshold = Number(e.target.value);
      e.target.previousElementSibling.lastElementChild.textContent = `${s.threshold} cm`;
    };
  }

  if (currentModule === "arm") {
    const a = state.arm;
    controlsArea.innerHTML = `
      <div class="control-group">
        <label><span>Base Servo Angle (θ₁)</span><span>${a.baseAngle}°</span></label>
        <input id="base-slider" type="range" min="-90" max="90" value="${a.baseAngle}" />
      </div>
      <div class="control-group">
        <label><span>Elbow Servo Angle (θ₂)</span><span>${a.elbowAngle}°</span></label>
        <input id="elbow-slider" type="range" min="-110" max="110" value="${a.elbowAngle}" />
      </div>
    `;

    document.getElementById("base-slider").oninput = (e) => {
      a.baseAngle = Number(e.target.value);
      e.target.previousElementSibling.lastElementChild.textContent = `${a.baseAngle}°`;
    };
    document.getElementById("elbow-slider").oninput = (e) => {
      a.elbowAngle = Number(e.target.value);
      e.target.previousElementSibling.lastElementChild.textContent = `${a.elbowAngle}°`;
    };
  }
}

// Load a module when the user clicks a top tab
function loadModule(name) {
  currentModule = name;
  const info = modules[name];
  moduleTitle.textContent = info.title;
  trainingText.textContent = info.training;
  formulaBox.textContent = info.formula;
  jobDescription.textContent = info.job;
  hintText.textContent = info.hint;
  hintText.classList.add("hidden");

  updateStatusBadge(state[name].fixed);
  renderControls();
}

function updateStatusBadge(isFixed) {
  if (isFixed) {
    jobStatus.textContent = "Status: REPAIRED & PASSED ✅";
    jobStatus.classList.add("fixed");
  } else {
    jobStatus.textContent = "Status: Broken — Inspect & Repair";
    jobStatus.classList.remove("fixed");
  }
}

// Calculate tip coordinates for the 2-joint robotic arm
function getArmCoordinates() {
  const baseX = 140;
  const baseY = 230;
  const L1 = 120;
  const L2 = 95;
  const rad1 = (state.arm.baseAngle * Math.PI) / 180;
  const rad2 = ((state.arm.baseAngle + state.arm.elbowAngle) * Math.PI) / 180;

  const elbowX = baseX + L1 * Math.cos(rad1);
  const elbowY = baseY + L1 * Math.sin(rad1);
  const tipX = elbowX + L2 * Math.cos(rad2);
  const tipY = elbowY + L2 * Math.sin(rad2);

  const targetX = 320;
  const targetY = 205;
  const distToTarget = Math.hypot(tipX - targetX, tipY - targetY);

  return { baseX, baseY, elbowX, elbowY, tipX, tipY, targetX, targetY, distToTarget };
}

// Check if the user actually fixed the broken robot part
verifyBtn.onclick = () => {
  if (currentModule === "motor") {
    const m = state.motor;
    const rpm = m.powerWire ? Math.round(m.pwm * 2 - m.resistance * 0.6) : 0;
    m.fixed = m.powerWire && m.resistance <= 10 && rpm >= 110 && rpm <= 130;
  } else if (currentModule === "sensor") {
    const s = state.sensor;
    s.fixed = s.noiseFilter && s.threshold >= 28 && s.threshold <= 32;
  } else if (currentModule === "arm") {
    const coords = getArmCoordinates();
    state.arm.fixed = coords.distToTarget <= 18;
  }
  updateStatusBadge(state[currentModule].fixed);
};

// Hint & Reset buttons
hintBtn.onclick = () => hintText.classList.toggle("hidden");

resetBtn.onclick = () => {
  if (currentModule === "motor") {
    state.motor = { powerWire: false, pwm: 20, resistance: 25, fixed: false };
  } else if (currentModule === "sensor") {
    state.sensor = { targetDist: 100, threshold: 40, noiseFilter: false, fixed: false };
  } else if (currentModule === "arm") {
    state.arm = { baseAngle: 35, elbowAngle: -20, fixed: false };
  }
  loadModule(currentModule);
};

// Tab click listeners
tabs.forEach((tab) => {
  tab.onclick = () => {
    tabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    loadModule(tab.dataset.module);
  };
});

// Animation loop that redraws the robot simulation 60 times per second
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw subtle workbench grid
  ctx.strokeStyle = "#111c33";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  if (currentModule === "motor") {
    const m = state.motor;
    const rpm = m.powerWire ? Math.max(0, Math.round(m.pwm * 2 - m.resistance * 0.6)) : 0;
    wheelAngle += rpm * 0.0012;

    // Draw battery wire
    ctx.strokeStyle = m.powerWire ? "#22c55e" : "#ef4444";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(60, 150);
    ctx.lineTo(m.powerWire ? 210 : 140, 150);
    ctx.stroke();

    // Draw spinning wheel
    ctx.save();
    ctx.translate(270, 150);
    ctx.rotate(wheelAngle);
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, Math.PI * 2);
    ctx.fillStyle = "#1e293b";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = rpm > 140 ? "#f59e0b" : "#38bdf8";
    ctx.stroke();
    // Spokes so rotation is visible
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(66, 0);
      ctx.stroke();
    }
    ctx.restore();

    readout1.textContent = `${rpm} RPM`;
    readout2.textContent = "110–130 RPM";
    readout3.textContent = m.powerWire ? `${m.resistance} Ω` : "OPEN CIRCUIT";
  }

  if (currentModule === "sensor") {
    const s = state.sensor;
    wavePulse = (wavePulse + 2) % 100;
    const sensorX = 90;
    const wallX = sensorX + s.targetDist * 2.7;
    const jitter = s.noiseFilter ? 0 : Math.sin(Date.now() * 0.04) * 9;
    const measured = Math.round(s.targetDist + jitter);

    // Sensor body
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(sensorX - 30, 120, 30, 60);

    // Sound wave arcs
    ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
    ctx.lineWidth = 2;
    const r = (wavePulse / 100) * Math.max(20, wallX - sensorX);
    ctx.beginPath();
    ctx.arc(sensorX, 150, r, -0.45, 0.45);
    ctx.stroke();

    // Obstacle wall
    ctx.fillStyle = measured <= s.threshold ? "#ef4444" : "#f59e0b";
    ctx.fillRect(wallX, 75, 22, 150);

    readout1.textContent = `${measured} cm`;
    readout2.textContent = "Stop at 30 cm";
    readout3.textContent = s.noiseFilter ? "CLEAN SIGNAL" : "NOISY ECHO";
  }

  if (currentModule === "arm") {
    const c = getArmCoordinates();

    // Target box
    ctx.beginPath();
    ctx.arc(c.targetX, c.targetY, 18, 0, Math.PI * 2);
    ctx.fillStyle = c.distToTarget <= 18 ? "rgba(34, 197, 94, 0.35)" : "rgba(250, 204, 21, 0.25)";
    ctx.fill();
    ctx.strokeStyle = c.distToTarget <= 18 ? "#22c55e" : "#facc15";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Base mount
    ctx.fillStyle = "#475569";
    ctx.fillRect(c.baseX - 30, c.baseY, 60, 20);

    // Arm segments
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(c.baseX, c.baseY);
    ctx.lineTo(c.elbowX, c.elbowY);
    ctx.lineTo(c.tipX, c.tipY);
    ctx.stroke();

    // Joints
    [
      [c.baseX, c.baseY],
      [c.elbowX, c.elbowY],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#e2e8f0";
      ctx.fill();
    });

    // Gripper tip
    ctx.beginPath();
    ctx.arc(c.tipX, c.tipY, 7, 0, Math.PI * 2);
    ctx.fillStyle = c.distToTarget <= 18 ? "#22c55e" : "#ef4444";
    ctx.fill();

    readout1.textContent = `${Math.round(c.distToTarget)} px off`;
    readout2.textContent = "≤ 18 px";
    readout3.textContent = c.distToTarget <= 18 ? "TARGET LOCKED" : "MISALIGNED";
  }

  requestAnimationFrame(draw);
}

// Start the app
loadModule("motor");
draw();
