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

        const form = document.getElementById("updateForm");
        const message = document.getElementById("formMessage");
        const button = form.querySelector('button[type="submit"]');

        const file = document.getElementById("labFile").files[0];

        // Walidacja załącznika
        if (file) {

            const maxSize = 10 * 1024 * 1024;
            const allowedExtensions = ["pdf", "xls", "xlsx"];

            const extension = file.name
                .split(".")
                .pop()
                .toLowerCase();

            if (!allowedExtensions.includes(extension)) {
                alert("Dozwolone są tylko pliki PDF i Excel.");
                return;
            }

            if (file.size > maxSize) {
                alert("Maksymalny rozmiar pliku to 10 MB.");
                return;
            }
        }

        // Pobranie tokenu Cloudflare Turnstile
        const turnstileToken = document.querySelector(
            '[name="cf-turnstile-response"]'
        )?.value;

        if (!turnstileToken) {
            alert("Potwierdź weryfikację bezpieczeństwa.");
            return;
        }

        // Przygotowanie danych
        const formData = new FormData();

        formData.append(
            "wojewodztwo",
            document.getElementById("wojewodztwo").value
        );

        formData.append(
            "labolatorium",
            document.getElementById("lab").value
        );

        formData.append(
            "telefon",
            document.getElementById("telefon").value
        );

        formData.append(
            "www",
            document.getElementById("www").value
        );

        formData.append(
            "email",
            document.getElementById("email").value
        );

        formData.append(
            "hours",
            document.getElementById("hours").value
        );

        formData.append(
            "uwagi",
            document.getElementById("uwagi").value
        );

        formData.append("turnstileToken", turnstileToken);

        if (file) {
            formData.append("file", file);
        }

        // Blokada wielokrotnego wysyłania
        button.disabled = true;
        button.textContent = "⏳ Przesyłanie zgłoszenia...";

        message.textContent = "";

        try {

            // Wysłanie formularza do Edge Function
            const { data, error } = await supabase.functions.invoke(
                "upload-lab-attachment",
                {
                    body: formData
                }
            );

            if (error || !data?.success) {

                let errorMessage = data?.error || error?.message;

                if (error?.context) {
                    try {
                        const details = await error.context.json();
                        errorMessage = details.error || errorMessage;
                    } catch {
                        // Zachowujemy pierwotny komunikat
                    }
                }

                throw new Error(
                    errorMessage || "Nie udało się przesłać zgłoszenia."
                );
            }

            // Sukces
            message.className = "success";

            message.textContent =
                "✅ Dziękujemy za przesłanie aktualizacji. " +
                "Zgłoszenie zostało zapisane i oczekuje na weryfikację.";

            form.reset();

        } catch (error) {

            console.error("Błąd formularza:", error);

            message.className = "error";

            message.textContent =
                "❌ " + (error.message || "Wystąpił błąd.");

        } finally {

            button.disabled = false;
            button.textContent = "✅ Prześlij aktualizację danych";

            // Odświeżenie zabezpieczenia
            if (window.turnstile) {
                window.turnstile.reset();
            }
        }
    });

    
loadRegions();

