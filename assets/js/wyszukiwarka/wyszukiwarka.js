console.log("Wyszukiwarka działa");

import { supabase } from './supabase.js';


let laboratories = [];

function renderLaboratories(labs) {

    const container = document.getElementById("laboratories-container");

    let html = "";

    labs.forEach(lab => {

            html += `
                <div class="laboratory-card">

                    <h2>${lab.lab}</h2>

                    <p>📍 <strong>Miasto:</strong> ${lab.miasto}</p>

                    <p>🏠 <strong>Ulica:</strong> ${lab.ulica}</p>

                    <p>📮 <strong>Kod:</strong> ${lab.kod}</p>

                </div>
            `;

    });

    container.innerHTML = html;

    document.getElementById("resultsCount").textContent =
        labs.length;
}

function populateCities(labs) {

    const cityFilter =
        document.getElementById("cityFilter");

    cityFilter.innerHTML =
        '<option value="">Wszystkie miasta</option>';

    const cities = [...new Set(
        labs
            .map(lab => lab.miasto)
            .filter(Boolean)
    )];

    cities.sort();

    cities.forEach(city => {

        cityFilter.innerHTML += `
            <option value="${city}">
                ${city}
            </option>
        `;

    });

}

function normalizeText(text) {
    return (text || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function applyFilters() {

    const searchInput =
        document.getElementById("searchInput");

    const cityFilter =
        document.getElementById("cityFilter");

    const searchTerm =
        normalizeText(searchInput.value);

    const selectedCity =
        cityFilter.value;

    const filteredLabs = laboratories.filter(lab => {

       const name =
            normalizeText(lab.lab);

        const city =
            normalizeText(lab.miasto);

        const street =
            normalizeText(lab.ulica);

        const postCode =
            normalizeText(lab.kod);

        const matchesSearch =
            name.includes(searchTerm) ||
            city.includes(searchTerm) ||
            street.includes(searchTerm) ||
            postCode.includes(searchTerm);

        const matchesCity =
            selectedCity === "" ||
            lab.miasto === selectedCity;

        return matchesSearch && matchesCity;

    });

    renderLaboratories(filteredLabs);

}

async function init() {

    const wojewodztwo =
        document.body.dataset.wojewodztwo;

    const { data, error } = await supabase
        .from("lab_all")
        .select("*")
        .eq("wojewodztwo", wojewodztwo);

    if (error) {
        console.error(error);
        return;
    }

    laboratories = data;

    console.log("Liczba rekordów:", laboratories.length);

    populateCities(laboratories);

    renderLaboratories(laboratories);

    const searchInput =
        document.getElementById("searchInput");

    const cityFilter =
        document.getElementById("cityFilter");

    searchInput.addEventListener(
        "input",
        applyFilters
    );

    cityFilter.addEventListener(
        "change",
        applyFilters
    );
}

init();