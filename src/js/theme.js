const THEME_STORAGE_KEY = "skibase_theme";

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  document.documentElement.classList.toggle("dark", !isLight);
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isLight ? "#f1f5f9" : "#12161a";
}

let storedTheme;
try {
  storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
} catch (error) {
  console.error("Could not read the saved color mode.", error);
}
applyTheme(storedTheme);

window.skiBaseTheme = {
  set(theme) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.error("Could not save the color mode.", error);
      return false;
    }
    applyTheme(theme);
    return true;
  },
};

window.addEventListener("storage", (event) => {
  if (event.key === THEME_STORAGE_KEY || event.key === null) {
    applyTheme(event.newValue);
    window.dispatchEvent(new Event("skibase:themechange"));
  }
});
