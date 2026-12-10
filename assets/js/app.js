import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";
import { firebaseConfig, ARTIST_PASSWORD } from "./firebase-config.js";

// Check whether user has configured Firebase yet
const isFirebaseConfigured = firebaseConfig.apiKey !== "YOUR_API_KEY";

let db = null;
let storage = null;

if (isFirebaseConfigured) {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    storage = getStorage(app);
}

// Local fallback storage so the site works out-of-the-box before Firebase is connected
const LOCAL_STORAGE_KEY = "greengillink_artworks_v1";

let allArtworks = [];
let currentFilter = "portfolio";
let isOwner = sessionStorage.getItem("greengillink_artist_unlocked") === "true";

// DOM Elements
const menuToggle = document.getElementById("menu-toggle");
const menuDropdown = document.getElementById("menu-dropdown");
const galleryGrid = document.getElementById("gallery-grid");
const galleryHeading = document.getElementById("gallery-heading");
const adminPanel = document.getElementById("admin-panel");
const ownerLoginBtn = document.getElementById("owner-login-btn");
const logoutBtn = document.getElementById("logout-btn");
const uploadForm = document.getElementById("upload-form");

// Login Modal Elements
const loginModal = document.getElementById("login-modal");
const loginClose = document.getElementById("login-close");
const loginForm = document.getElementById("login-form");
const passwordInput = document.getElementById("artist-password");
const loginError = document.getElementById("login-error");

// Lightbox Modal Elements
const lightboxModal = document.getElementById("lightbox-modal");
const lightboxClose = document.getElementById("lightbox-close");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxTitle = document.getElementById("lightbox-title");
const lightboxCategory = document.getElementById("lightbox-category");

// Hamburger Menu Dropdown
menuToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    menuDropdown.classList.toggle("show");
});

window.addEventListener("click", () => {
    menuDropdown.classList.remove("show");
});

// Filter Selection ("portfolio", "digital", "traditional")
menuDropdown.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
        menuDropdown.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        galleryHeading.textContent = currentFilter === "portfolio" ? "Portfolio" : currentFilter;
        renderGallery();
    });
});

// Sync Artist UI State
function updateArtistUI() {
    adminPanel.style.display = isOwner ? "block" : "none";
    adminPanel.setAttribute("aria-hidden", String(!isOwner));
    ownerLoginBtn.style.display = isOwner ? "none" : "inline-block";
    renderGallery();
}

// Open Artist Login Modal
ownerLoginBtn.addEventListener("click", () => {
    loginError.textContent = "";
    passwordInput.value = "";
    loginModal.classList.add("open");
    passwordInput.focus();
});

loginClose.addEventListener("click", () => loginModal.classList.remove("open"));

loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (passwordInput.value === ARTIST_PASSWORD) {
        isOwner = true;
        sessionStorage.setItem("greengillink_artist_unlocked", "true");
        loginModal.classList.remove("open");
        updateArtistUI();
    } else {
        loginError.textContent = "Incorrect password.";
    }
});

logoutBtn.addEventListener("click", () => {
    isOwner = false;
    sessionStorage.removeItem("greengillink_artist_unlocked");
    updateArtistUI();
});

// Lightbox Controls
lightboxClose.addEventListener("click", () => lightboxModal.classList.remove("open"));
lightboxModal.addEventListener("click", (e) => {
    if (e.target === lightboxModal) lightboxModal.classList.remove("open");
});

function openLightbox(art) {
    lightboxImg.src = art.imageUrl;
    lightboxImg.alt = art.title;
    lightboxTitle.textContent = art.title;
    lightboxCategory.textContent = art.category;
    lightboxModal.classList.add("open");
}

// Upload Artwork Handler
uploadForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!isOwner) return;

    const title = document.getElementById("art-title").value.trim();
    const category = document.getElementById("art-category").value;
    const file = document.getElementById("art-file").files[0];
    const status = document.getElementById("upload-status");
    const submitBtn = document.getElementById("upload-submit");

    if (!file) return;

    submitBtn.disabled = true;
    status.textContent = "Uploading...";

    try {
        if (isFirebaseConfigured) {
            const storagePath = `artworks/${Date.now()}_${file.name}`;
            const storageRef = ref(storage, storagePath);
            await uploadBytes(storageRef, file);
            const imageUrl = await getDownloadURL(storageRef);

            await addDoc(collection(db, "artworks"), {
                title,
                category,
                imageUrl,
                storagePath,
                createdAt: serverTimestamp()
            });
        } else {
            // Browser local storage mode when Firebase keys aren't added yet
            const imageUrl = await readFileAsDataURL(file);
            const newItem = {
                id: String(Date.now()),
                title,
                category,
                imageUrl,
                storagePath: null
            };
            const existing = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]");
            existing.unshift(newItem);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(existing));
        }

        uploadForm.reset();
        status.textContent = "Artwork uploaded!";
        await loadArtworks();
    } catch (error) {
        status.textContent = "Error: " + error.message;
    } finally {
        submitBtn.disabled = false;
    }
});

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Load Artworks
async function loadArtworks() {
    if (isFirebaseConfigured) {
        const q = query(collection(db, "artworks"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        allArtworks = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    } else {
        allArtworks = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]");
    }
    renderGallery();
}

// Render Gallery
function renderGallery() {
    galleryGrid.innerHTML = "";
    const filtered = currentFilter === "portfolio"
        ? allArtworks
        : allArtworks.filter((art) => art.category === currentFilter);

    if (filtered.length === 0) {
        galleryGrid.innerHTML = '<p style="color: #8a9985;">No artworks uploaded yet.</p>';
        return;
    }

    filtered.forEach((art) => {
        const card = document.createElement("div");
        card.className = "art-card";

        const img = document.createElement("img");
        img.src = art.imageUrl;
        img.alt = art.title;
        img.loading = "lazy";
        img.addEventListener("click", () => openLightbox(art));

        const info = document.createElement("div");
        info.className = "art-info";

        const meta = document.createElement("div");
        meta.innerHTML = `
            <div class="art-title">${escapeHTML(art.title)}</div>
            <div class="art-category">${escapeHTML(art.category)}</div>
        `;
        info.appendChild(meta);

        if (isOwner) {
            const delBtn = document.createElement("button");
            delBtn.className = "btn-danger";
            delBtn.type = "button";
            delBtn.textContent = "Delete";
            delBtn.addEventListener("click", () => handleDelete(art));
            info.appendChild(delBtn);
        }

        card.appendChild(img);
        card.appendChild(info);
        galleryGrid.appendChild(card);
    });
}

async function handleDelete(art) {
    if (!confirm(`Delete "${art.title}" permanently?`)) return;
    try {
        if (isFirebaseConfigured) {
            await deleteDoc(doc(db, "artworks", art.id));
            if (art.storagePath) {
                await deleteObject(ref(storage, art.storagePath));
            }
        } else {
            const existing = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]");
            const updated = existing.filter((item) => item.id !== art.id);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
        }
        await loadArtworks();
    } catch (err) {
        alert("Failed to delete: " + err.message);
    }
}

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

// Initialize
updateArtistUI();
loadArtworks();
