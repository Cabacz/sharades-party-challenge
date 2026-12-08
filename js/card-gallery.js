(() => {
  const grid = document.querySelector("#grid"), search = document.querySelector("#search");
  const category = document.querySelector("#category"), count = document.querySelector("#count");
  const status = document.querySelector("#status");
  const saved = (() => { try { return JSON.parse(localStorage.getItem("sharades_release_v2") || "null"); } catch { return null; } })();
  const language = saved?.lang === "en" ? "en" : "cs";
  const copy = language === "en" ? {
    back: "← Back to game", title: "All cards", description: "Browse the words and their matching illustrations.",
    search: "Search", searchPlaceholder: "Search in Czech or English", category: "Category", all: "All categories",
    loading: "Loading cards…", count: n => `${n} cards`, shown: (n, total) => `Showing ${n} of ${total} cards`,
    empty: "No cards found.", error: "Could not load the cards. Try refreshing the page."
  } : {
    back: "← Zpět do hry", title: "Všechny kartičky", description: "Prohlédni si slova i jejich odpovídající obrázky.",
    search: "Hledat", searchPlaceholder: "Slovo česky nebo anglicky", category: "Kategorie", all: "Všechny kategorie",
    loading: "Načítám kartičky…", count: n => `${n} kartiček`, shown: (n, total) => `Zobrazeno ${n} z ${total} kartiček`,
    empty: "Nic jsme nenašli.", error: "Kartičky se nepodařilo načíst. Zkus stránku obnovit."
  };
  document.documentElement.lang = language;
  document.title = language === "en" ? "Sharades Cards" : "Kartičky Sharades";
  document.querySelector("#backLink").textContent = copy.back;
  document.querySelector("#galleryTitle").textContent = copy.title;
  document.querySelector("#galleryDescription").textContent = copy.description;
  document.querySelector("#searchLabel").textContent = copy.search;
  search.placeholder = copy.searchPlaceholder;
  document.querySelector("#categoryLabel").textContent = copy.category;
  category.options[0].textContent = copy.all;
  status.textContent = copy.loading;
  fetch("data/cards.json?v=cards-corrected38").then(response => {
    if (!response.ok) throw new Error("Card catalogue request failed.");
    return response.json();
  }).then(cards => {
    const categoryField = language === "en" ? "categoryEn" : "categoryCs";
    const categories = [...new Set(cards.map(card => card[categoryField]))];
    categories.forEach(name => { const option = document.createElement("option"); option.value = name; option.textContent = name; category.append(option); });
    count.textContent = copy.count(cards.length);
    const render = () => {
      const query = search.value.trim().toLocaleLowerCase(language), selected = category.value;
      const visible = cards.filter(card => (selected === "all" || card[categoryField] === selected) &&
        (!query || `${card.wordCs} ${card.wordEn} ${card.categoryCs} ${card.categoryEn}`.toLocaleLowerCase(language).includes(query)));
      grid.replaceChildren(); status.textContent = copy.shown(visible.length, cards.length);
      const fragments = document.createDocumentFragment();
      for (const card of visible) {
        const article = document.createElement("article"); article.className = "card";
        const art = document.createElement("div"); art.className = "art"; art.style.backgroundImage = `url("${card.sheet}")`;
        if (card.kind === "generated" || card.kind === "sprite") {
          const columns = card.columns || 4, rows = card.rows || 4, column = card.index % columns, row = Math.floor(card.index / columns);
          art.style.backgroundSize = `${columns * 100}% ${rows * 100}%`;
          art.style.backgroundPosition = `${columns === 1 ? 50 : column / (columns - 1) * 100}% ${rows === 1 ? 50 : row / (rows - 1) * 100}%`;
        } else { art.style.backgroundSize = "contain"; art.style.backgroundPosition = "center"; }
        art.setAttribute("role", "img"); art.setAttribute("aria-label", `${card.wordCs} / ${card.wordEn}`);
        const words = document.createElement("div"); words.className = "words";
        const cat = document.createElement("div"); cat.className = "category"; cat.textContent = `${card.categoryCs} · ${card.categoryEn}`;
        const csWord = document.createElement("div"); csWord.className = "cs"; csWord.textContent = card.wordCs;
        const enWord = document.createElement("div"); enWord.className = "en"; enWord.textContent = card.wordEn;
        words.append(cat, csWord, enWord); article.append(art, words); fragments.append(article);
      }
      grid.append(fragments);
      if (!visible.length) { const empty = document.createElement("p"); empty.className = "empty"; empty.textContent = copy.empty; grid.append(empty); }
    };
    search.addEventListener("input", render); category.addEventListener("change", render); render();
  }).catch(error => { status.textContent = copy.error; console.error(error); });
})();