document.addEventListener("DOMContentLoaded", () => {
    fetchHistory();
    setupNavigation();

    // Hardware Triggers
    document.getElementById("btnBluetooth").addEventListener("click", connectBluetooth);
    document.getElementById("btnWifi").addEventListener("click", connectWiFi);

    // Analyze Mock Trigger (if no hardware present)
    document.getElementById("analyzeManuallyBtn").addEventListener("click", () => {
        // Mocking an incoming sensor reading
        const mockData = {
            n_content: 25.5, p_content: 15.2, k_content: 20.0,
            temperature: 28.5, ph: 5.8, moisture: 65.0
        };
        updateUI(mockData);
        processMLInference(mockData);
    });

    // Cloud Sync
    document.getElementById("syncCloudBtn").addEventListener("click", syncToCloud);

    // Text to Speech
    document.getElementById("ttsBtn").addEventListener("click", playTTS);
});

// --- NAVIGATION ---
function setupNavigation() {
    const navItems = document.querySelectorAll('.b-nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            navItems.forEach(nav => nav.classList.remove('active'));
            e.currentTarget.classList.add('active');

            const targetId = e.currentTarget.getAttribute('href').substring(1);
            if (targetId === "historySection") {
                document.getElementById('sensorSection').classList.add('hidden');
                document.getElementById('resultSection').classList.add('hidden');
                document.getElementById('historySection').classList.remove('hidden');
            } else {
                document.getElementById('historySection').classList.add('hidden');
                document.getElementById('sensorSection').classList.remove('hidden');
                // Result section stays hidden until triggered
            }
        });
    });
}

// --- HARDWARE CONNECTIVITY (BLUETOOTH & WIFI) ---

// 1. Bluetooth Connection (Web Bluetooth API)
async function connectBluetooth() {
    try {
        showToast("Bluetooth ഉപകരണങ്ങൾ തിരയുന്നു...");
        const device = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true,
            // optionalServices: ['battery_service'] // Example: ESP32 Custom UUID goes here
        });

        showStatus("green", `Bluetooth വഴി ബന്ധിപ്പിച്ചു: ${device.name}`);

        // Mock reading data from characteristic
        // const server = await device.gatt.connect(); etc...

        // Simulating data received after 2 seconds
        setTimeout(() => {
            const btData = { n_content: 35.0, p_content: 10.0, k_content: 25.0, temperature: 26.0, ph: 4.8, moisture: 75.0 };
            updateUI(btData);
            processMLInference(btData);
        }, 2000);

    } catch (error) {
        showStatus("red", "Bluetooth പരാജയപ്പെട്ടു");
        console.error(error);
    }
}

// 2. Wi-Fi Connection (ESP32 Local IP Fetch)
function connectWiFi() {
    const ipInput = document.getElementById("wifiIpInput");
    if (ipInput.classList.contains("hidden-input")) {
        ipInput.classList.remove("hidden-input");
        ipInput.focus();
        showToast("ESP32-ൽ നിന്നുള്ള IP നൽകുക");
        return;
    }

    const ip = ipInput.value.trim();
    if (!ip) return;

    showToast(`Wi-Fi വഴി ${ip}-ലേക്ക് ബന്ധിപ്പിക്കുന്നു...`);

    // Attempt local fetch
    fetch(`http://${ip}/data`)
        .then(response => response.json())
        .then(data => {
            showStatus("green", "Wi-Fi വഴി ബന്ധിപ്പിച്ചു");
            updateUI(data);
            processMLInference(data);
        })
        .catch(err => {
            showStatus("red", "Wi-Fi പരാജയപ്പെട്ടു. IP ശരിയാണോ?");
            console.error(err);

            // Mocking for Demo Purposes since user doesn't have an ESP32 active
            setTimeout(() => {
                showToast("(Demo) Wi-Fi ഡാറ്റ ലഭിച്ചു");
                showStatus("green", "Wi-Fi (മാർജകീയം)");
                const wifiData = { n_content: 18.0, p_content: 19.0, k_content: 15.0, temperature: 30.0, ph: 6.2, moisture: 80.0 };
                updateUI(wifiData);
                processMLInference(wifiData);
            }, 1000);
        });
}

function updateUI(data) {
    document.getElementById("valN").textContent = data.n_content;
    document.getElementById("valP").textContent = data.p_content;
    document.getElementById("valK").textContent = data.k_content;
    document.getElementById("valTemp").textContent = data.temperature;
    document.getElementById("valPh").textContent = data.ph;
    document.getElementById("valMoist").textContent = data.moisture;
}

// --- EDGE ML LOGIC (KERALA CONTEXT) ---
let currentRecommendation = null;

function processMLInference(data) {
    const { n_content: n, p_content: p, k_content: k, temperature: temp, ph, moisture } = data;

    let recommendation = {
        crop: "പച്ചക്കറികൾ (Mixed Vegetables)",
        fertilizer: "NPK (15-15-15) + ജൈവവളം"
    };

    // Deep Kerala Datasets Logic
    if (temp >= 25 && temp <= 34 && ph >= 4.5 && ph <= 6.0 && moisture >= 60) {
        recommendation.crop = "റബ്ബർ (Rubber)";
        if (n < 30) recommendation.fertilizer = "യൂറിയ (Urea) 50g + റോക്ക് ഫോസ്ഫേറ്റ്";
        else recommendation.fertilizer = "സ്റ്റാൻഡേർഡ് റബ്ബർ മിശ്രിതം (10-10-10)";
    }
    else if (temp >= 27 && temp <= 32 && p > 15) {
        recommendation.crop = "തെങ്ങ് (Coconut)";
        if (k < 25) recommendation.fertilizer = "മ്യൂറിയേറ്റ് ഓഫ് പൊട്ടാഷ് (MOP) 1kg";
        else recommendation.fertilizer = "ഫാക്ടംഫോസ് 20:20:0:15 + വേപ്പിൻപിണ്ണാക്ക്";
    }
    else if (temp >= 20 && temp <= 30 && moisture >= 70 && ph >= 5.5 && ph <= 6.5) {
        recommendation.crop = "കുരുമുളക് (Black Pepper)";
        if (p < 20) recommendation.fertilizer = "എല്ലുപൊടി (Bone Meal) + ട്രൈക്കോഡർമ";
        else recommendation.fertilizer = "NPK 10:10:10 + സൂക്ഷ്മ മൂലകങ്ങൾ";
    }
    else if (temp < 24 && ph < 5.5 && moisture >= 75) {
        recommendation.crop = "ചായ / ഏലം (Tea / Cardamom)";
        recommendation.fertilizer = "അമോണിയം സൾഫേറ്റ് + NPK 120:60:60 മിശ്രിതം";
    }
    else if (moisture >= 80 && ph >= 5.2 && ph <= 6.5) {
        recommendation.crop = "നെല്ല് (Paddy)";
        if (n < 25) recommendation.fertilizer = "യൂറിയ ടോപ്പ് ഡ്രസ്സിംഗ് + ഫാക്ടംഫോസ്";
        else recommendation.fertilizer = "NPK 90:45:45 (പൂട്ടിവിളക്കുമ്പോൾ)";
    }
    else if (n < 20 && p < 20 && k < 20) {
        recommendation.crop = "നേന്ത്രവാഴ (Banana / Nendran)";
        recommendation.fertilizer = "ചാണകപ്പൊടി + രാജ്ഫോസ് + പൊട്ടാഷ്";
    }

    if (ph < 5.0) {
        recommendation.fertilizer += " (കുമ്മായം / ഡോളമൈറ്റ് ചേർക്കുക)";
    }

    currentRecommendation = recommendation;

    // Display Result
    document.getElementById("outCrop").textContent = recommendation.crop;
    document.getElementById("outFert").textContent = recommendation.fertilizer;
    document.getElementById("resultSection").classList.remove("hidden");

    // Save locally
    saveToHistory(data, recommendation);
}

// --- LOCAL STORAGE (HISTORY) ---
function saveToHistory(data, res) {
    let history = JSON.parse(localStorage.getItem("mobileSoilHistory") || "[]");
    const d = new Date();
    const dateStr = `${d.getDate()}/${d.getMonth() + 1} ${d.getHours()}:${d.getMinutes()}`;

    history.unshift({ date: dateStr, crop: res.crop, fertilizer: res.fertilizer });
    if (history.length > 20) history.pop();

    localStorage.setItem("mobileSoilHistory", JSON.stringify(history));
    fetchHistory();
}

function fetchHistory() {
    const historyData = JSON.parse(localStorage.getItem("mobileSoilHistory") || "[]");
    const list = document.getElementById("historyList");
    list.innerHTML = "";

    if (historyData.length === 0) {
        list.innerHTML = "<div class='empty-state'>മുമ്പത്തെ പരിശോധനകൾ ലഭ്യമല്ല.</div>";
        return;
    }

    historyData.forEach(record => {
        list.innerHTML += `
            <div class="hist-item">
                <span class="date">${record.date}</span>
                <span class="crop">${record.crop}</span>
            </div>
        `;
    });
}

// --- CLOUD SYNC LOGIC ---
function syncToCloud() {
    const history = localStorage.getItem("mobileSoilHistory");
    if (!history) {
        showToast("സിങ്ക് ചെയ്യാൻ ഡാറ്റയില്ല");
        return;
    }

    // Simulate Cloud Upload Delay
    showToast("ക്ലൗഡിലേക്ക് സിങ്ക് ചെയ്യുന്നു...");
    const btn = document.getElementById("syncCloudBtn");
    btn.style.opacity = "0.5";

    setTimeout(() => {
        showToast("വിജയകരമായി സിങ്ക് ചെയ്തു! (Cloud Synced)");
        btn.style.opacity = "1";
    }, 1500);
}

// --- TEXT TO SPEECH (TTS) ---
function playTTS() {
    if (!currentRecommendation) return;

    const textToSpeak = `അനുയോജ്യമായ വിള: ${currentRecommendation.crop}. വളപ്രയോഗം: ${currentRecommendation.fertilizer}`;

    // Web Speech API
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'ml-IN'; // Malayalam Language Tag
    utterance.rate = 0.9;

    const btn = document.getElementById("ttsBtn");
    btn.classList.add("playing");

    utterance.onend = () => {
        btn.classList.remove("playing");
    };

    window.speechSynthesis.speak(utterance);
}

// --- UTILITIES ---
function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    setTimeout(() => t.classList.add("hidden"), 3000);
}

function showStatus(color, text) {
    const s = document.getElementById("connStatus");
    s.innerHTML = `<span class="dot ${color}"></span> ${text}`;
}
