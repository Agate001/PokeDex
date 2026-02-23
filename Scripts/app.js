const pokeIMG = document.getElementById("pokeIMG");
const pokeIMGShiny = document.getElementById("pokeIMGShiny");
const pokeName = document.getElementById("pokeNamee");
const pokeDexNum = document.getElementById("pokeDexNum");
const pokeElement = document.getElementById("pokeElement");
const pokeLocation = document.getElementById("pokeLocation");

// Search
const searchInput = document.getElementById("default-search");
const searchForm = document.querySelector("form");

// Buttons
const randomBtn = document.getElementById("randomBtn");
const favBtn = document.getElementById("favBtn");
const clearFavsBtn = document.getElementById("clearFavsBtn");

// Extra Cards
const evoText = document.getElementById("evoText");
const evoContainer = document.getElementById("evoContainer");
const abilitiesList = document.getElementById("abilitiesList");
const movesList = document.getElementById("movesList");
const favoritesList = document.getElementById("favoritesList");

const maxGen = 649;
const favKey = "pokedex_favorites";

let currentPokemonId = 1;
let currentPokemonName = "bulbasaur";


// ================= FAVORITES =================

function getFavs() {
  const raw = localStorage.getItem(favKey);
  if (raw === null) {
    return [];
  }
  return JSON.parse(raw);
}

function setFavs(arr) {
  localStorage.setItem(favKey, JSON.stringify(arr));
}

function renderFavorites() {
  if (!favoritesList) return;

  const favs = getFavs();
  favoritesList.innerHTML = "";

  if (favs.length === 0) {
    favoritesList.innerHTML = "<li>No favorites yet.</li>";
    return;
  }

  for (let i = 0; i < favs.length; i++) {
    const li = document.createElement("li");
    li.className = "flex justify-between items-center";

    li.innerHTML = `
      <button class="text-left">${favs[i].name} (#${favs[i].id})</button>
      <button class="text-red-600 text-sm">Remove</button>
    `;

    const loadBtn = li.querySelectorAll("button")[0];
    const removeBtn = li.querySelectorAll("button")[1];

    loadBtn.addEventListener("click", () => {
      loadPokemon(favs[i].id);
      searchInput.value = favs[i].id;
    });

    removeBtn.addEventListener("click", () => {
      const updated = [];
      for (let x = 0; x < favs.length; x++) {
        if (favs[x].id !== favs[i].id) {
          updated.push(favs[x]);
        }
      }
      setFavs(updated);
      renderFavorites();
    });

    favoritesList.appendChild(li);
  }
}

if (favBtn) {
  favBtn.addEventListener("click", () => {
    const favs = getFavs();
    let exists = false;

    for (let i = 0; i < favs.length; i++) {
      if (favs[i].id === currentPokemonId) {
        exists = true;
        favs.splice(i, 1);
        break;
      }
    }

    if (!exists) {
      favs.push({
        id: currentPokemonId,
        name: currentPokemonName
      });
    }

    setFavs(favs);
    renderFavorites();
  });
}

if (clearFavsBtn) {
  clearFavsBtn.addEventListener("click", () => {
    localStorage.removeItem(favKey);
    renderFavorites();
  });
}


// ================= EVOLUTIONS =================

async function loadEvolution(id) {

  evoText.textContent = "Loading...";
  evoContainer.innerHTML = "";

  const speciesResponse = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`);
  const speciesData = await speciesResponse.json();

  if (!speciesData.evolution_chain) {
    evoText.textContent = "N/A";
    return;
  }

  const chainResponse = await fetch(speciesData.evolution_chain.url);
  const chainData = await chainResponse.json();

  let names = [];

  function walk(node) {
    names.push(node.species.name);
    if (node.evolves_to.length > 0) {
      walk(node.evolves_to[0]);
    }
  }

  walk(chainData.chain);

  if (names.length <= 1) {
    evoText.textContent = "N/A";
    return;
  }

  evoText.textContent = names.join(" → ");

  for (let i = 0; i < names.length; i++) {
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${names[i]}`);
    const data = await res.json();

    if (data.id > maxGen) continue;

    const div = document.createElement("div");
    div.className = "text-center";

    div.innerHTML = `
      <img class="w-20 mx-auto" src="${data.sprites.front_default}">
      <p>${data.name}</p>
    `;

    div.addEventListener("click", () => {
      loadPokemon(data.id);
      searchInput.value = data.id;
    });

    evoContainer.appendChild(div);
  }
}


// ================= MAIN FETCH =================

async function getPokemon(userInput) {

  if (userInput === "") {
    alert("Pokemon name or ID is required.");
    return null;
  }

  userInput = userInput.toString().trim().toLowerCase();

const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${userInput}`);

  if (!response.ok) {
    alert("Pokemon not found.");
    return null;
  }

  const data = await response.json();

  if (data.id > maxGen) {
    alert("Only Gen 1 - 5 Pokemon allowed (1 - 649).");
    return null;
  }

  let location = "N/A";

  const locationRes = await fetch(data.location_area_encounters);
  const locations = await locationRes.json();

  if (locations.length > 0) {
    location = locations[0].location_area.name;
  }

  return {
    id: data.id,
    name: data.name,
    image: data.sprites.front_default,
    shiny: data.sprites.front_shiny,
    types: data.types,
    abilities: data.abilities,
    moves: data.moves,
    location: location
  };
}

async function loadPokemon(userInput) {

  const p = await getPokemon(userInput);
  if (p === null) return;

  currentPokemonId = p.id;
  currentPokemonName = p.name;

  pokeName.textContent = p.name;
  pokeDexNum.textContent = "Dex: #" + p.id;
  pokeElement.textContent = "Type: " + p.types.map(t => t.type.name).join(", ");
  pokeLocation.textContent = "Location: " + p.location;

  pokeIMG.src = p.image;
  pokeIMGShiny.src = p.shiny;

  // Abilities
  abilitiesList.innerHTML = "";
  for (let i = 0; i < p.abilities.length; i++) {
    const li = document.createElement("li");
    li.textContent = p.abilities[i].ability.name;
    abilitiesList.appendChild(li);
  }

  // Moves
  movesList.innerHTML = "";
  for (let i = 0; i < p.moves.length; i++) {
    const li = document.createElement("li");
    li.textContent = p.moves[i].move.name;
    movesList.appendChild(li);
  }

  await loadEvolution(p.id);
}


// ================= EVENTS =================

if (searchForm) {
  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    loadPokemon(searchInput.value);
  });
}

if (randomBtn) {
  randomBtn.addEventListener("click", () => {
    const randomId = Math.floor(Math.random() * maxGen) + 1;
    searchInput.value = randomId;
    loadPokemon(randomId);
  });
}


// ================= Init =================

renderFavorites();
loadPokemon("1");