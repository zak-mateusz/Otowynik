import { supabase } from './supabase.js';

async function loadLabCounts() {
  const { data, error } = await supabase
    .from("lab_all")
    .select("wojewodztwo")
    .range(0, 12000);



    console.log(data.length);

    const regions = [...new Set(data.map(x => x.wojewodztwo))];
    console.log(regions);


    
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

  Object.entries(mapping).forEach(([woj, id]) => {
    const element = document.getElementById(id);

  if (element) {
    element.textContent = `🏥 ${counts[woj] || 0} laboratoriów`;
  }
  });
}

loadLabCounts();