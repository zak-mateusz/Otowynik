import { api, sb, db } from './api.js';

/* ============ USTAWIENIA ============ */
const SLOT = 15; // minuty na slot
const H0 = 6,
    H1 = 20; // zakres godzin w kalendarzu
const SH = 18; // wysokość slotu w px (zgodna z .slot w CSS)
const MAX_STAFF = 5;
const DAYS = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
const COLORS = ['#4a7556', '#c98b5a', '#5f87b0', '#a2689a', '#b09a45'];
const STATUSES = ['oczekująca', 'potwierdzona', 'odwołana', 'wykonana'];


/* ============ NARZĘDZIA ============ */
const $ = (s, e = document) => e.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (ds) => new Date(ds + 'T12:00:00');
const mins = (t) => {
    const [a, b] = t.split(':');
    return +a * 60 + +b;
};
const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const addDays = (d, n) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
};
const startOfWeek = (d) => addDays(d, -((d.getDay() + 6) % 7));
const esc = (s) =>
    String(s).replace(
        /[&<>"]/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
    );
const fmtDate = (ds) =>
    parse(ds).toLocaleDateString('pl', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

/* ============ REGUŁY SLOTÓW ============ */
const isOpen = (date, m) => {
    const dow = (date.getDay() + 6) % 7;
    return db.shifts.some(
        (s) => s.days.includes(dow) && mins(s.from) <= m && m < mins(s.to),
    );
};
const isTaken = (ds, s, e) =>
    db.bookings.some(
        (b) =>
            b.date === ds &&
            b.status !== 'odwołana' &&
            s < b.start + b.len &&
            e > b.start,
    );
const canBook = (ds, start, len) => {
    const end = start + len,
        d = parse(ds);
    if (end > H1 * 60) return false;
    for (let m = start; m < end; m += SLOT) if (!isOpen(d, m)) return false;
    return !isTaken(ds, start, end);
};

/* ============ KALENDARZ ============ */
let week = startOfWeek(new Date());

async function renderCal() {
     console.log("START renderCal");
    const [shifts, books, tests] = await Promise.all([
        api.getShifts(),
        api.getBookings(),
        api.getTests(),
    ]);
    const days = [...Array(7)].map((_, i) => addDays(week, i));
    const f = (o) => days[o].toLocaleDateString('pl', { day: 'numeric', month: 'long' });
    $('#range').textContent =
        `${f(0)} – ${days[6].toLocaleDateString('pl', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    const todayS = iso(new Date());

    let h = '<div class="p-inner"><div class="p-grid p-head"><div></div>';
    h +=
        days
            .map((d, i) => {
                const w = shifts.filter((s) => s.days.includes(i));
                return (
                    `<div class="p-dh ${iso(d) === todayS ? 'p-today' : ''}"><b>${DAYS[i]}</b><span class="p-dn">${d.getDate()}</span>` +
                    w
                        .map(
                            (s) =>
                                `<i style="background:${s.color}">${esc(s.name)} ${s.from}–${s.to}</i>`,
                        )
                        .join('') +
                    '</div>'
                );
            })
            .join('') + '</div>';

    h += '<div class="p-scroll"><div class="p-grid"><div class="p-times">';
    for (let t = H0; t < H1; t++)
        h += `<div style="height:${SH * 4}px">${pad(t)}:00</div>`;
    h += '</div>';

    days.forEach((d) => {
        const ds = iso(d);
        h += `<div class="p-col ${ds === todayS ? 'p-today' : ''}" data-date="${ds}">`;
        for (let m = H0 * 60; m < H1 * 60; m += SLOT)
            h += `<div class="p-slot ${isOpen(d, m) ? 'p-free' : 'p-off'} ${(m + SLOT) % 60 === 0 ? 'p-hr' : ''}" data-min="${m}"></div>`;
        books
            .filter((b) => b.date === ds && b.status !== 'odwołana')
            .forEach((b) => {
                const t = tests.find((x) => x.id === b.testId);
                h +=
                    `<div class="p-bk" data-st="${b.status}" data-id="${b.id}" style="top:${((b.start - H0 * 60) / SLOT) * SH}px;height:${(b.len / SLOT) * SH - 2}px">` +
                    `<b>${hm(b.start)}</b> ${esc(b.patient)}<br><small>${esc(t ? t.name : '')}</small></div>`;
            });
        h += '</div>';
    });
    h += '</div></div></div>';
    $('#cal').innerHTML = h;

    const col = $(`.p-col[data-date="${todayS}"]`);
    const n = new Date(),
        m = n.getHours() * 60 + n.getMinutes();
    if (col && m >= H0 * 60 && m < H1 * 60) {
        const l = document.createElement('div');
        l.className = 'p-now';
        l.style.top = ((m - H0 * 60) / SLOT) * SH + 'px';
        col.appendChild(l);
    }

        console.log("KALENDARZ - DANE:", {
    shifts,
    books,
    tests
});


}
window.renderCal = renderCal;

$('#cal').addEventListener('click', (e) => {
    const bk = e.target.closest('.p-bk');
    if (bk) return showBooking(+bk.dataset.id);
    const s = e.target.closest('.p-slot.p-free');
    if (s) newBooking(s.parentElement.dataset.date, +s.dataset.min);
});
$('#prev').onclick = () => {
    week = addDays(week, -7);
    renderCal();
};
$('#next').onclick = () => {
    week = addDays(week, 7);
    renderCal();
};
$('#today').onclick = () => {
    week = startOfWeek(new Date());
    renderCal();
};


/* ============ OKNA: REZERWACJA ============ */
const dlg = $('#dlg');

async function newBooking(ds, m) {
    const tests = (await api.getTests()).filter((t) => t.active && t.name);
    dlg.innerHTML = `<form id="bf"><h2>Nowa rezerwacja</h2>
    <p class="p-muted">${fmtDate(ds)}, od <b>${hm(m)}</b></p>
    <label>Pacjent<input name="p" required autocomplete="off"></label>
    <label>Badanie<select name="t">${tests.map((t) => `<option value="${t.id}">${esc(t.name)} – ${t.price} zł</option>`).join('')}</select></label>
    <label>Czas wizyty<select name="l"><option value="15">15 min</option><option value="30">30 min</option><option value="45">45 min</option><option value="60">60 min</option></select></label>
    <p class="p-err" id="err"></p>
    <div class="p-act"><button type="button" id="cx">Anuluj</button><button class="p-pri">Zarezerwuj</button></div></form>`;
    $('#cx').onclick = () => dlg.close();
    $('#bf').onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target,
            len = +f.l.value;
        if (!canBook(ds, m, len)) {
            $('#err').textContent =
                'Ten czas jest już zajęty lub wypada poza grafikiem. Wybierz krótszą wizytę albo inny slot.';
            return;
        }
        try {
            await api.addBooking({
                date: ds,
                start: m,
                len,
                patient: f.p.value.trim(),
                testId: +f.t.value,
            });
        } catch (err) {
            $('#err').textContent = err.message;
            renderAll();
            return;
        }
        dlg.close();
        renderAll();
    };
    dlg.showModal();
}

async function showBooking(id) {
    const [books, tests] = await Promise.all([api.getBookings(), api.getTests()]);
    const b = books.find((x) => x.id === id),
        t = tests.find((x) => x.id === b.testId);
    dlg.innerHTML = `<h2>${esc(b.patient)}</h2>
    <p>${fmtDate(b.date)}<br><b>${hm(b.start)}–${hm(b.start + b.len)}</b> (${b.len} min)</p>
    <p>${esc(t ? t.name : '')}${t ? ' – ' + t.price + ' zł' : ''}</p>
    <p class="p-muted">Status: ${b.status}</p>
    <div class="p-act"><button id="cx">Zamknij</button><button id="cancelB" class="p-pri">Odwołaj rezerwację</button></div>`;
    $('#cx').onclick = () => dlg.close();
    $('#cancelB').onclick = async () => {
        await api.setBookingStatus(id, 'odwołana');
        dlg.close();
        renderAll();
    };
    dlg.showModal();
}

/* ============ GRAFIK ============ */
async function renderShifts() {
    const s = await api.getShifts();
    $('#shiftCount').textContent = `${s.length}/${MAX_STAFF} osób`;
    $('#shiftList').innerHTML =
        s
            .map(
                (x) =>
                    `<div class="p-card" style="border-left:6px solid ${x.color}"><b>${esc(x.name)}</b>` +
                    `<span>${x.days.map((d) => DAYS[d]).join(', ')}</span><span>${x.from}–${x.to}</span>` +
                    `<button data-del="${x.id}">Usuń</button></div>`,
            )
            .join('') ||
        '<p class="p-muted">Grafik jest pusty. Dodaj pierwszą osobę.</p>';
}
$('#shiftList').addEventListener('click', async (e) => {
    const id = e.target.dataset.del;
    if (id) {
        await api.deleteShift(+id);
        renderAll();
    }
});
$('#shiftForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target,
        msg = $('#shiftErr');
    const days = [...f.querySelectorAll('[name=d]:checked')].map((x) => +x.value);
    if (!days.length || f.from.value >= f.to.value) {
        msg.textContent =
            'Wybierz co najmniej jeden dzień i godzinę końca późniejszą niż początek.';
        return;
    }
    try {
        await api.addShift({
            name: f.n.value.trim(),
            days,
            from: f.from.value,
            to: f.to.value,
        });
        msg.textContent = '';
        f.n.value = '';
        renderAll();
    } catch (err) {
        msg.textContent = err.message;
    }
};

/* ============ BADANIA ============ */
async function renderTests() {
    const t = await api.getTests();
    $('#testBody').innerHTML = t
        .map(
            (x) =>
                `<tr data-id="${x.id}"><td><input data-f="name" value="${esc(x.name)}" placeholder="Nazwa badania"></td>` +
                `<td><input data-f="price" type="number" min="0" step="0.01" value="${x.price}"> zł</td>` +
                `<td class="p-muted">${x.oldPrice != null ? x.oldPrice + ' zł' : '—'}</td>` +
                `<td><input data-f="active" type="checkbox" aria-label="Aktywne" ${x.active ? 'checked' : ''}></td>` +
                `<td><button data-h="${x.id}">Historia cen</button></td></tr>`,
        )
        .join('');
}
$('#testBody').addEventListener('change', async (e) => {
    const f = e.target.dataset.f;
    if (!f) return;
    const v =
        f === 'active'
            ? e.target.checked
            : f === 'price'
              ? +e.target.value
              : e.target.value;
    await api.updateTest(+e.target.closest('tr').dataset.id, { [f]: v });
    renderAll();
});
$('#testBody').addEventListener('click', async (e) => {
    const id = e.target.dataset.h;
    if (!id) return;
    const t = (await api.getTests()).find((x) => x.id === +id);
    dlg.innerHTML =
        `<h2>${esc(t.name || 'Badanie')}</h2><p class="p-muted">Historia zmian ceny</p>` +
        (t.history.length
            ? `<ul class="p-hist">${t.history.map((h) => `<li>${h.date}: ${h.from} zł → <b>${h.to} zł</b></li>`).join('')}</ul>`
            : '<p>Cena nie była jeszcze zmieniana.</p>') +
        '<div class="p-act"><button id="cx">Zamknij</button></div>';
    $('#cx').onclick = () => dlg.close();
    dlg.showModal();
});
$('#addTest').onclick = async () => {
    await api.addTest();
    await renderTests();
    const inputs = document.querySelectorAll('#testBody input[data-f=name]');
    inputs[inputs.length - 1].focus();
};

/* ============ REZERWACJE ============ */
async function renderBookings() {
    const [books, tests] = await Promise.all([api.getBookings(), api.getTests()]);
    const rows = [...books].sort((a, b) =>
        (a.date + hm(a.start)).localeCompare(b.date + hm(b.start)),
    );
    $('#bookBody').innerHTML =
        rows
            .map((b) => {
                const t = tests.find((x) => x.id === b.testId);
                return (
                    `<tr><td>${parse(b.date).toLocaleDateString('pl')} ${hm(b.start)}–${hm(b.start + b.len)}</td>` +
                    `<td>${esc(b.patient)}</td><td>${esc(t ? t.name : '')}</td>` +
                    `<td><select data-s="${b.id}">${STATUSES.map((s) => `<option ${s === b.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`
                );
            })
            .join('') ||
        '<tr><td colspan="4" class="p-muted">Brak rezerwacji. Dodaj pierwszą, klikając wolny slot w kalendarzu.</td></tr>';
}
$('#bookBody').addEventListener('change', async (e) => {
    if (e.target.dataset.s) {
        await api.setBookingStatus(+e.target.dataset.s, e.target.value);
        renderAll();
    }
});

/* ============ START ============ */
document.querySelectorAll('.p-side nav button').forEach(
    (b) =>
        (b.onclick = () => {
            document
                .querySelectorAll('.p-side nav button, .p-view')
                .forEach((x) => x.classList.remove('p-on'));
            b.classList.add('p-on');
            $('#' + b.dataset.view).classList.add('p-on');
        }),
);
const renderAll = () =>
    Promise.all([renderCal(), renderShifts(), renderTests(), renderBookings()]);
(async () => {
    let p;
    try {
        p = await api.init();
    } catch (e) {
        console.error(e);
    }
    if (!p) {
        location.href = '../logowanie';
        return;
    }
    $('#who').textContent = p.lab_all
    ? p.lab_all.nazwa
    : 'Administrator sieci';


    renderAll();
})
// Przełączanie zakładek panelu
document.querySelectorAll('[data-view]').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();

        const view = link.dataset.view;
        const target = document.getElementById(view);

        if (!target) return;

        // Ukryj wszystkie zakładki
        document.querySelectorAll('.p-view').forEach(section => {
            section.classList.remove('p-on');
        });

        // Pokaż wybraną zakładkę
        target.classList.add('p-on');

        // Podświetl aktywny przycisk
        document.querySelectorAll('[data-view]').forEach(item => {
            item.classList.remove('on');
        });

        link.classList.add('on');
    });
});

// Wylogowanie - obsługa dynamicznego navbara
document.addEventListener('click', async (e) => {
    const button = e.target.closest('#logout');

    if (!button) return;

    e.preventDefault();

    const { error } = await sb.auth.signOut();

    if (error) {
        console.error('Błąd wylogowania:', error);
        return;
    }

    window.location.href = '../logowanie/';
});

