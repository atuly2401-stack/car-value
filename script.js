import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-analytics.js";
import { getFirestore, collection, addDoc } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBKjzs0UcOfTJjGFf1JmZoDiPHmsJZ8kk8",
  authDomain: "car-value-4184a.firebaseapp.com",
  projectId: "car-value-4184a",
  storageBucket: "car-value-4184a.firebasestorage.app",
  messagingSenderId: "3725270060",
  appId: "1:3725270060:web:6c7e25dd1ba93b50000589",
  measurementId: "G-L00H7ENB9D"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

// Expanded Database with more brands and models
const carDatabase = {
    "Maruti Suzuki": { models: ["Swift", "Brezza", "Baleno", "Grand Vitara", "Ertiga", "Fronx", "Jimny"], price: 750000 },
    "Hyundai": { models: ["Creta", "Venue", "i20", "Verna", "Exter", "Tucson", "Alcazar"], price: 950000 },
    "Tata Motors": { models: ["Nexon", "Punch", "Harrier", "Safari", "Tiago", "Altroz"], price: 850000 },
    "Mahindra": { models: ["Thar", "XUV700", "Scorpio-N", "Bolero", "XUV300"], price: 1400000 },
    "Toyota": { models: ["Fortuner", "Innova Hycross", "Glanza", "Hyryder", "Hilux"], price: 2200000 },
    "Kia": { models: ["Seltos", "Sonet", "Carens", "EV6"], price: 1200000 },
    "Honda": { models: ["City", "Amaze", "Elevate"], price: 1100000 },
    "Volkswagen": { models: ["Taigun", "Virtus", "Tiguan", "Polo"], price: 1150000 },
    "Skoda": { models: ["Kushaq", "Slavia", "Kodiaq", "Superb"], price: 1250000 },
    "MG": { models: ["Hector", "Astor", "Gloster", "Comet EV", "ZSEV"], price: 1300000 },
    "Renault": { models: ["Kiger", "Triber", "Kwid", "Duster"], price: 650000 }
};

const brandDropdown = document.getElementById('brand');
const modelDropdown = document.getElementById('model');
const mainForm = document.getElementById('valuation-form');

// Initialize Brands Dropdown
Object.keys(carDatabase).forEach(brand => {
    let el = document.createElement('option');
    el.value = brand; el.textContent = brand;
    brandDropdown.appendChild(el);
});

// Update Models when Brand changes
brandDropdown.addEventListener('change', () => {
    modelDropdown.innerHTML = '<option value="">Select Model</option>';
    if (brandDropdown.value) {
        modelDropdown.disabled = false;
        carDatabase[brandDropdown.value].models.forEach(m => {
            let el = document.createElement('option');
            el.value = m; el.textContent = m;
            modelDropdown.appendChild(el);
        });
    } else {
        modelDropdown.disabled = true;
    }
});

// Calculate Value Logic
mainForm.addEventListener('submit', async (e) => {
    e.preventDefault();
   
    // Core Inputs
    const brand = brandDropdown.value;
    const year = parseInt(document.getElementById('year').value);
    const kms = parseInt(document.getElementById('kms').value);
    const fuel = document.getElementById('fuel').value;
   
    // Detailed Inputs
    const variant = document.getElementById('variant').value;
    const owner = document.getElementById('owner').value;
    const condition = document.getElementById('condition').value;
    const tyres = document.getElementById('tyres').value;
    const color = document.getElementById('color').value;

    let basePrice = carDatabase[brand].price;
    let age = 2026 - year;
   
    // Core Depreciation based on Age and KMs
    let depRate = (age * 0.08) + (kms / 120000 * 0.1);
   
    // Input Multipliers
    let fuelMod = (fuel === "EV") ? 1.12 : (fuel === "Diesel" ? 0.95 : 1.0);
    let variantMod = (variant === 'top') ? 1.15 : (variant === 'base' ? 0.85 : 1.0);
    let ownerMod = (owner === '1') ? 1.0 : (owner === '2' ? 0.95 : 0.88);
    let conditionMod = (condition === 'excellent') ? 1.05 : (condition === 'fair' ? 0.90 : 1.0);
    let tyreMod = (tyres === 'new') ? 1.02 : (tyres === 'bad' ? 0.97 : 1.0);
    let colorMod = (color === 'other') ? 0.98 : 1.0;

    // Premium Features Value Addition
    let featureBonus = 0;
    if(document.getElementById('f-sunroof').checked) featureBonus += 0.03;  
    if(document.getElementById('f-alloys').checked) featureBonus += 0.015;
    if(document.getElementById('f-adas').checked) featureBonus += 0.04;    
    if(document.getElementById('f-leather').checked) featureBonus += 0.015;
   
    // Final Advanced Calculation
    let estimatedValue = (basePrice * (1 - depRate)) * fuelMod * variantMod * ownerMod * conditionMod * tyreMod * colorMod * (1 + featureBonus);
   
    // Ensure value doesn't drop below 15% of base price
    if(estimatedValue < basePrice * 0.15) estimatedValue = basePrice * 0.15;

    // Output Updates
    document.getElementById('res-car-name').innerText = `${brand} ${modelDropdown.value} (${variant.toUpperCase()})`;
    document.getElementById('estimated-value').innerText = Math.round(estimatedValue).toLocaleString('en-IN');
   
    // Calculate new price based on variant
    const newPrice = basePrice * variantMod * 1.25;
    document.getElementById('res-new-price').innerText = `₹ ${(newPrice/100000).toFixed(1)}L`;
    document.getElementById('res-your-price').innerText = `₹ ${(estimatedValue/100000).toFixed(1)}L`;
   
    // Save to Firebase Firestore
    try {
        await addDoc(collection(db, "valuations"), {
            brand,
            model: modelDropdown.value,
            variant,
            fuel,
            year,
            owner,
            condition,
            tyres,
            color,
            kms,
            features: {
                sunroof: document.getElementById('f-sunroof').checked,
                alloys: document.getElementById('f-alloys').checked,
                adas: document.getElementById('f-adas').checked,
                leather: document.getElementById('f-leather').checked,
            },
            estimatedValue,
            newPrice,
            timestamp: new Date()
        });
        console.log("Valuation saved to Firebase successfully!");
    } catch (error) {
        console.error("Error adding document: ", error);
    }

    // Transition to Results Page
    document.getElementById('details-page').classList.add('hidden');
    document.getElementById('results-page').classList.remove('hidden');
   
    // Animate Bar
    setTimeout(() => {
        const pct = (estimatedValue / newPrice) * 100;
        document.getElementById('used-bar').style.width = Math.min(pct, 100) + "%";
    }, 200);
});

// --- SPA NAVIGATION FUNCTIONS --- //
window.goToLanding = function() {
    document.getElementById('details-page').classList.add('hidden');
    document.getElementById('results-page').classList.add('hidden');
    document.getElementById('landing-page').classList.remove('hidden');
}

window.goToForm = function() {
    document.getElementById('landing-page').classList.add('hidden');
    document.getElementById('results-page').classList.add('hidden');
    document.getElementById('details-page').classList.remove('hidden');
}