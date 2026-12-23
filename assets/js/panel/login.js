import { supabase } from '../wyszukiwarka/supabase.js';


// Formularz logowania
const form =
    document.getElementById("loginForm");

const message =
    document.getElementById("message");

const loginButton =
    document.getElementById("loginButton");


// Sprawdzenie, czy użytkownik jest już zalogowany
async function checkSession() {

    const { data, error } =
        await supabase.auth.getSession();

    if (error) {
        console.error(error);
        return;
    }

    

}


// Logowanie użytkownika
async function loginUser(event) {

    console.log("Kliknięto przycisk logowania");


    event.preventDefault();

    message.textContent = "";

    loginButton.disabled = true;


    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;


    const { data, error } =
        await supabase.auth.signInWithPassword({

            email: email,
            password: password

        });
            console.log("Błąd logowania:", error);
            console.log("Użytkownik:", data?.user?.id);

    if (error) {

        console.error(error);

        message.textContent =
            "Nie udało się zalogować. Sprawdź adres e-mail i hasło.";

        loginButton.disabled = false;

        return;

    }


    console.log("Logowanie zakończone pomyślnie");

    window.location.replace("../panel/");

}


// Obsługa formularza
form.addEventListener(
    "submit",
    loginUser
);


// Sprawdzenie sesji po otwarciu strony
checkSession();