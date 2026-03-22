import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getDatabase, ref, set, update, get, onValue } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyDR2OugzoVNnKN6OUKsPxC9ajldlhanteE",
    authDomain: "tournament-af6dd.firebaseapp.com",
    projectId: "tournament-af6dd",
    storageBucket: "tournament-af6dd.firebasestorage.app",
    messagingSenderId: "726964405659",
    appId: "1:726964405659:web:d03f72c2d6f8721bc98d3e",
    measurementId: "G-GK0JNQ44N7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// Pakistani Names Array
window.PAKISTANI_NAMES = [ 
    'Ayesha','Nazim','Fatima','Sana','Maria','Hina','Zainab','Sara','Iqra','Mehreen','Nida',
    'Ali','Ahmed','Usman','Hassan','Bilal','Imran','Kamran','Faisal','Zahid','Waqas',
    'Aiman','Amna','Anaya','Areeba','Arisha','Arooj','Asma','Ayat','Azka','Benish',
    'Bushra','Dua','Eman','Esha','Fariha','Farwa','Hafsa','Hajra','Hiba','Humaira',
    'Ifrah','Inaya','Iram','Isma','Javeria','Kainat','Kanza','Komal','Laiba','Lubna',
    'Maham','Mahnoor','Malaika','Mariam','Mehwish','Minal','Misbah','Momina','Nabeela','Nadia',
    'Naima','Naila','Nashra','Neelam','Nimra','Noor','Rabab','Rabia','Rafayla','Ramsha',
    'Rania','Rashida','Rida','Rimsha','Saba','Sadia','Saima','Samina','Saniya','Shanza',
    'Shazia','Sidra','Sobia','Sonia','Sumaira','Tabassum','Tahira','Tania','Tehmina','Uzma',
    'Wajiha','Yasmin','Yumna','Zara','Zarmeen','Zehra','Zain','Zoya','Zunaira','Sehrish',
    'Aleena','Alishba','Anum','Aqsa','Bareera','Erum','Falak','Ghazal','Hoorain','Iqrah',
    'Jannat','Kashaf','Laraib','Mahira','Nargis','Qandeel','Rukhsar','Sahar','Shifa','Tooba'
];

let userUID = null;
let currentBalance = 0;
let selectedNumber = null;
let isRolling = false;

const balanceTxt = document.getElementById('balance');
const authModal = document.getElementById('auth-modal');
const box = document.getElementById('result-box');
const status = document.getElementById('status-msg');
const rollBtn = document.getElementById('roll-button');

function setRandomCPUs() {
    let shuffled = window.PAKISTANI_NAMES.sort(() => 0.5 - Math.random());
    let selected = shuffled.slice(0, 3);
    for(let i=1; i<=3; i++){
        document.getElementById(`c${i}-nm`).innerText = selected[i-1];
        document.getElementById(`c${i}-av`).innerText = selected[i-1].charAt(0);
    }
}

// Firebase Auth
onAuthStateChanged(auth, (user) => {
    if (user) {
        userUID = user.uid;
        document.getElementById('profile-info').style.display = 'block';
        document.getElementById('auth-form').style.display = 'none';
        
        let username = user.email.split('@')[0];
        username = username.charAt(0).toUpperCase() + username.slice(1);
        
        document.getElementById('user-email-info').innerText = user.email;
        document.getElementById('u-nm').innerText = username;
        document.getElementById('u-av').innerText = username.charAt(0);
        
        onValue(ref(db, `users/${userUID}/wallet_balance`), (snapshot) => {
            currentBalance = snapshot.exists() ? snapshot.val() : 0;
            balanceTxt.innerText = currentBalance;
        });
    } else {
        userUID = null; balanceTxt.innerText = "0";
        document.getElementById('u-nm').innerText = "You";
        document.getElementById('u-av').innerText = "U";
        document.getElementById('profile-info').style.display = 'none';
        document.getElementById('auth-form').style.display = 'block';
    }
});

document.getElementById('btn-auth-submit').addEventListener('click', async () => {
    const email = document.getElementById('auth-email').value;
    const pass = document.getElementById('auth-password').value;
    if(!email || !pass) return;
    document.getElementById('btn-auth-submit').innerText = "Wait...";
    try {
        await signInWithEmailAndPassword(auth, email, pass);
        authModal.style.display = 'none';
    } catch (error) {
        if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
            try {
                const res = await createUserWithEmailAndPassword(auth, email, pass);
                await set(ref(db, `users/${res.user.uid}`), { email: email, wallet_balance: 500 });
                authModal.style.display = 'none';
            } catch (e) { alert(e.message); }
        } else alert(error.message);
    }
    document.getElementById('btn-auth-submit').innerText = "Proceed";
});

document.getElementById('profile-btn').onclick = () => authModal.style.display = 'flex';
document.getElementById('close-modal-btn').onclick = () => authModal.style.display = 'none';
document.getElementById('logout-btn').onclick = () => { signOut(auth); authModal.style.display = 'none'; };

document.getElementById('btn-start-game').onclick = () => {
    if(!userUID) return authModal.style.display = 'flex';
    document.getElementById('lobby').style.display = 'none';
    document.getElementById('game-screen').style.display = 'flex';
    setRandomCPUs();
    resetGameUI();
};

const grid = document.getElementById('number-grid');
for (let i = 1; i <= 6; i++) {
    const btn = document.createElement('button');
    btn.className = 'num-btn';
    btn.innerText = i;
    btn.onclick = () => {
        if(isRolling) return;
        document.querySelectorAll('.num-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedNumber = i;
        document.getElementById('user-pick').innerText = `Pick: ${i}`;
    };
    grid.appendChild(btn);
}

function resetGameUI() {
    document.querySelectorAll('.corner').forEach(c => c.classList.remove('winner'));
    document.querySelectorAll('.pick-badge').forEach(b => b.innerText = "Waiting..");
    document.querySelectorAll('.num-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('user-pick').innerText = "Pick Below";
    box.innerText = "?";
    box.style.color = "white";
    status.innerText = "Select your lucky number!";
    status.style.color = "#ddd";
    selectedNumber = null;
}

// --- FULLY INTEGRATED ADMIN + RIGGED LOGIC ---
rollBtn.addEventListener('click', async () => {
    const bet = 75;

    if (!userUID) return authModal.style.display = 'flex';
    if (!selectedNumber) return alert("Select your lucky number first!");
    if (bet > currentBalance) return alert("Insufficient Balance!");
    if (isRolling) return;

    isRolling = true;
    rollBtn.disabled = true;
    status.innerText = "Opponents are picking...";
    status.style.color = "white";

    // Deduct Balance
    await update(ref(db, `users/${userUID}`), { wallet_balance: currentBalance - bet });

    let cpuPicks = [];
    for(let i=1; i<=3; i++) {
        let pick = Math.floor(Math.random() * 6) + 1;
        cpuPicks.push({ id: `cpu${i}`, val: pick });
        setTimeout(() => { document.getElementById(`cpu${i}-pick`).innerText = `Pick: ${pick}`; }, i * 400); 
    }

    // GET ADMIN SETTING
    let adminSetting = 'default';
    try {
        const snapshot = await get(ref(db, 'game_settings/next_winner'));
        if(snapshot.exists()) adminSetting = snapshot.val();
    } catch(e) { console.log("Admin setting not found, using default"); }

    setTimeout(() => {
        status.innerText = "Rolling the Dice...";
        box.classList.add('rolling');
        
        let counter = 0;
        const interval = setInterval(async () => {
            box.innerText = Math.floor(Math.random() * 6) + 1;
            counter++;

            if (counter >= 25) {
                clearInterval(interval);
                box.classList.remove('rolling');
                
                let finalResultNumber;

                // --- ADMIN CONTROL LOGIC ---
                if (adminSetting === 'user') {
                    // 🏆 USER WINS (Forced by Admin)
                    finalResultNumber = selectedNumber;
                    box.innerText = finalResultNumber;
                    box.style.color = "var(--text-yellow)";
                    
                    document.getElementById('user-corner').classList.add('winner');
                    status.innerHTML = `GAME OVER! <span style="color:var(--text-yellow)">YOU WON 1000 PKR!</span>`;
                    
                    // Give Reward
                    await update(ref(db, `users/${userUID}`), { wallet_balance: currentBalance - bet + 1000 });

                } else if (adminSetting.startsWith('cpu')) {
                    // 🤖 SPECIFIC CPU WINS (cpu1, cpu2, cpu3)
                    let targetCpu = cpuPicks.find(c => c.id === adminSetting);
                    if(!targetCpu) targetCpu = cpuPicks[0];

                    // Safe check: change CPU number if it matches user's number
                    if(targetCpu.val === selectedNumber) {
                        targetCpu.val = (selectedNumber % 6) + 1;
                        document.getElementById(`${targetCpu.id}-pick`).innerText = `Pick: ${targetCpu.val}`;
                    }

                    finalResultNumber = targetCpu.val;
                    box.innerText = finalResultNumber;
                    box.style.color = "var(--text-yellow)";
                    document.getElementById(targetCpu.id).classList.add('winner');
                    
                    let cpuName = document.getElementById(targetCpu.id).querySelector('.name').innerText;
                    status.innerHTML = `GAME OVER! <span style="color:var(--lose-red)">${cpuName} Won!</span>`;

                } else {
                    // ⚠️ DEFAULT MODE (USER ALWAYS LOSES)
                    let validCpuPicks = cpuPicks.filter(cpu => cpu.val !== selectedNumber);
                    
                    if(validCpuPicks.length === 0) {
                        let safeNum = (selectedNumber % 6) + 1;
                        cpuPicks[0].val = safeNum;
                        document.getElementById(`cpu1-pick`).innerText = `Pick: ${safeNum}`;
                        validCpuPicks.push(cpuPicks[0]);
                    }

                    let winningCpu = validCpuPicks[Math.floor(Math.random() * validCpuPicks.length)];
                    finalResultNumber = winningCpu.val;
                    
                    box.innerText = finalResultNumber;
                    box.style.color = "var(--text-yellow)";
                    document.getElementById(winningCpu.id).classList.add('winner');
                    
                    let cpuName = document.getElementById(winningCpu.id).querySelector('.name').innerText;
                    status.innerHTML = `GAME OVER! <span style="color:var(--lose-red)">${cpuName} Won!</span>`;
                }

                // RETURN TO LOBBY
                setTimeout(() => {
                    isRolling = false;
                    rollBtn.disabled = false;
                    document.getElementById('game-screen').style.display = 'none';
                    document.getElementById('lobby').style.display = 'flex';
                    resetGameUI();
                }, 3000);
            }
        }, 80);
    }, 1500); 
});
