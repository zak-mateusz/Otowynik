import { supabase } from './supabase.js';

async function loadLabCounts() {
  const { data, error } = await supabase
    .from("lab_all")
    .select("wojewodztwo")
    .range(0, 12000);

  if (error) {
    console.error(error);
    return;
  }

  const counts = {};

  window.labCounts = counts;


  data.forEach(row => {
    const woj = row.wojewodztwo?.trim();

    if (!woj) return;

    counts[woj] = (counts[woj] || 0) + 1;
  });
  console.log(counts);
  const mapping = {
    "Dolnośląskie": "dolnoslaskie-count",
    "Kujawsko-pomorskie": "kujawsko-pomorskie-count",
    "Lubelskie": "lubelskie-count",
    "Lubuskie": "lubuskie-count",
    "Łódzkie": "lodzkie-count",
    "Małopolskie": "malopolskie-count",
    "Mazowieckie": "mazowieckie-count",
    "Opolskie": "opolskie-count",
    "Podkarpackie": "podkarpackie-count",
    "Podlaskie": "podlaskie-count",
    "Pomorskie": "pomorskie-count",
    "Śląskie": "slaskie-count",
    "Świętokrzyskie": "swietokrzyskie-count",
    "Warmińsko-mazurskie": "warminsko-mazurskie-count",
    "Wielkopolskie": "wielkopolskie-count",
    "Zachodniopomorskie": "zachodniopomorskie-count"
  };
  const mapRegions = {
    "Dolnośląskie": "PL-02",
    "Kujawsko-pomorskie": "PL-04",
    "Lubelskie": "PL-06",
    "Lubuskie": "PL-08",
    "Łódzkie": "PL-10",
    "Małopolskie": "PL-12",
    "Mazowieckie": "PL-14",
    "Opolskie": "PL-16",
    "Podkarpackie": "PL-18",
    "Podlaskie": "PL-20",
    "Pomorskie": "PL-22",
    "Śląskie": "PL-24",
    "Świętokrzyskie": "PL-26",
    "Warmińsko-mazurskie": "PL-28",
    "Wielkopolskie": "PL-30",
    "Zachodniopomorskie": "PL-32"
  };
  Object.entries(mapping).forEach(([woj, id]) => {
    const element = document.getElementById(id);

  if (element) {
    element.textContent = `🏥 ${counts[woj] || 0} laboratoriów`;
  }
      // Liczba laboratoriów dla mapy Polski
      const mapElement = document.getElementById(`map-${id}`);

      if (mapElement) {
        mapElement.textContent = `${counts[woj] || 0} laboratoriów`;
      }


  });
}

// Koniec funkcji loadLabCounts()

async function loadPolandMap() {

    const response = await fetch("./poland.svg");

    if (!response.ok) {
        console.error("Nie udało się wczytać mapy Polski.");
        return;
    }

    const svg = await response.text();

    const mapContainer = document.getElementById("poland-map");
    const tooltip = document.getElementById("map-tooltip");

    if (!mapContainer || !tooltip) return;

    mapContainer.innerHTML = svg;

    const regions = {
        "PL-02": "Dolnośląskie",
        "PL-04": "Kujawsko-pomorskie",
        "PL-06": "Lubelskie",
        "PL-08": "Lubuskie",
        "PL-10": "Łódzkie",
        "PL-12": "Małopolskie",
        "PL-14": "Mazowieckie",
        "PL-16": "Opolskie",
        "PL-18": "Podkarpackie",
        "PL-20": "Podlaskie",
        "PL-22": "Pomorskie",
        "PL-24": "Śląskie",
        "PL-26": "Świętokrzyskie",
        "PL-28": "Warmińsko-mazurskie",
        "PL-30": "Wielkopolskie",
        "PL-32": "Zachodniopomorskie"
    };

    Object.entries(regions).forEach(([id, name]) => {

        const region = mapContainer.querySelector(
            `[id="${id}"]`
        );

        if (!region) return;

          region.addEventListener("click", () => {

            const slug = name
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/ł/g, "l")
                .replace(/\s+/g, "-");

            window.location.href =
                `./wyszukiwarka-laboratoriow/laboratoria-${slug}/`;

        });

        region.addEventListener("mouseenter", () => {

            const count = window.labCounts?.[name] ?? 0;

            tooltip.textContent = `${name}: ${count} laboratoriów`;
            tooltip.style.display = "block";

        });

        region.addEventListener("mousemove", (event) => {

            const rect = mapContainer.parentElement.getBoundingClientRect();

            tooltip.style.left = `${event.clientX - rect.left + 15}px`;
            tooltip.style.top = `${event.clientY - rect.top + 15}px`;

        });

        region.addEventListener("mouseleave", () => {

            tooltip.style.display = "none";

        });

    });

}


// Uruchomienie funkcji
loadLabCounts();
loadPolandMap();