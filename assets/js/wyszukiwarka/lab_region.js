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

    document.getElementById("poland-map").innerHTML = svg;
}


// Uruchomienie funkcji
loadLabCounts();
loadPolandMap();