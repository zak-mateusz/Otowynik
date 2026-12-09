import { supabase } from '../wyszukiwarka/supabase.js';

async function loadRegions() {

    const { data, error } = await supabase
        .from("lab_all")
        .select("wojewodztwo");

    if (error) {
        console.error(error);
        return;
    }

    const uniqueRegions =
        [...new Set(data.map(x => x.wojewodztwo))]
        .sort();

    const select =
        document.getElementById("wojewodztwo");

    uniqueRegions.forEach(region => {

        const option =
            document.createElement("option");

        option.value = region;
        option.textContent = region;

        select.appendChild(option);
    });
}

async function loadLabs(wojewodztwo) {

    const { data, error } = await supabase
        .from("lab_all")
        .select("lab")
        .eq("wojewodztwo", wojewodztwo);

    if (error) {
        console.error(error);
        return;
    }

    const select =
        document.getElementById("lab");

    select.innerHTML =
        '<option value="">Wybierz laboratorium</option>';

    const uniqueLabs =
        [...new Set(data.map(x => x.lab))]
        .sort();

    uniqueLabs.forEach(lab => {

        const option =
            document.createElement("option");

        option.value = lab;
        option.textContent = lab;

        select.appendChild(option);
    });
}


document
    .getElementById("wojewodztwo")
    .addEventListener("change", (e) => {

        loadLabs(e.target.value);

    });
document
    .getElementById("updateForm")
    .addEventListener("submit", async (e) => {

        e.preventDefault();

        const { error } = await supabase
            .from("lab_updates")
            .insert([{
                wojewodztwo: document.getElementById("wojewodztwo").value,
                labolatorium: document.getElementById("lab").value,
                telefon: document.getElementById("telefon").value,
                www: document.getElementById("www").value,
                email: document.getElementById("email").value,
                hours: document.getElementById("hours").value,
                uwagi: document.getElementById("uwagi").value,
                status: "pending"
            }]);

        if (error) {
            console.error(error);
            alert(error.message);
            return;
        }

        alert("Dziękujemy za przesłanie aktualizacji.");

        document.getElementById("updateForm").reset();
    });
    
loadRegions();

