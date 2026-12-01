const CONFIG = {
    repository: "erfanxvv/SendMe",
    version: "v1.0.1-beta",

    androidFile: "SendMe_v1.0beta.apk",
    flatpakFile: "sendme.flatpak"
};

const repo = `https://github.com/${CONFIG.repository}`;
const release = `${repo}/releases/download/${CONFIG.version}`;

document.getElementById("githubLink").href = repo;
document.getElementById("sourceLink").href = repo;
document.getElementById("aboutGithub").href = repo;

document.getElementById("androidDownload").href =
    `${release}/${CONFIG.androidFile}`;

document.getElementById("linuxDownload").href =
    `${release}/${CONFIG.flatpakFile}`;

document.getElementById("version").textContent = CONFIG.version;
document.getElementById("year").textContent = new Date().getFullYear();

// Theme
const themeButton = document.getElementById("themeToggle");

if (localStorage.getItem("sendme-theme") === "light") {
    document.documentElement.classList.add("light");
}

function updateThemeButton() {
    themeButton.textContent =
        document.documentElement.classList.contains("light") ? "☾" : "☼";
}

updateThemeButton();

themeButton.addEventListener("click", () => {
    document.documentElement.classList.toggle("light");

    localStorage.setItem(
        "sendme-theme",
        document.documentElement.classList.contains("light")
            ? "light"
            : "dark"
    );

    updateThemeButton();
});

// Mobile navigation
const menuButton = document.getElementById("menuToggle");
const nav = document.querySelector(".header nav");

menuButton.addEventListener("click", () => {
    nav.classList.toggle("open");
});

nav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => nav.classList.remove("open"));
});


// Screenshot gallery and lightbox

const imageModal = document.getElementById("imageModal");
const modalImage = document.getElementById("modalImage");
const closeModal = document.getElementById("closeImageModal");

document.querySelectorAll(
    ".android-frame, .linux-frame"
).forEach(button => {

    button.addEventListener("click", () => {
        const img = button.querySelector("img");

        modalImage.src = img.src;
        modalImage.alt = img.alt;

        imageModal.classList.add("active");
        document.body.style.overflow = "hidden";
    });

});

function closeImagePreview() {
    imageModal.classList.remove("active");
    document.body.style.overflow = "";
    modalImage.src = "";
}

closeModal.addEventListener("click", closeImagePreview);

imageModal.addEventListener("click", event => {
    if (event.target === imageModal) {
        closeImagePreview();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeImagePreview();
    }
});