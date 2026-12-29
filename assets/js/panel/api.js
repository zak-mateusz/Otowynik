/* Warstwa danych na Supabase. Zwraca dane w tym samym kształcie co wersja demo. */
import { supabase as sb } from '../wyszukiwarka/supabase.js';


sb.auth.onAuthStateChange((event) => {
    console.log("SUPABASE AUTH:", event);
});

const pad = (n) => String(n).padStart(2, '0');

const iso = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const addDays = (d, n) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
};

const db = { tests: [], shifts: [], bookings: [] }; // podręczna kopia dla reguł slotów
let currentLabId = null;
const must = (r) => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
};

const mapTest = (t) => ({
    id: t.id,
    name: t.name,
    price: +t.price,
    active: t.active,
    oldPrice: t.old_price == null ? null : +t.old_price,
    history: (t.test_price_history || [])
        .sort((a, b) => a.changed_at.localeCompare(b.changed_at))
        .map((h) => ({
            date: h.changed_at.slice(0, 10),
            from: +h.old_price,
            to: +h.new_price,
        })),
});
const mapShift = (s) => ({
    id: s.id,
    name: s.name,
    days: s.days,
    from: s.from_time.slice(0, 5),
    to: s.to_time.slice(0, 5),
    color: s.color,
});
const mapBooking = (b) => ({
    id: b.id,
    date: b.date,
    start: b.start_min,
    len: b.len_min,
    patient: b.patient,
    testId: b.test_id,
    status: b.status,
});

const api = {
    // zwraca profil zalogowanego użytkownika albo null (brak sesji)
    init: async () => {
        const {
            data: { session },
        } = await sb.auth.getSession();
        if (!session) return null;
                const profile = must(
                    await sb
                        .from('profiles')
                        .select('role, laboratory_id, lab_all(id, nazwa, miasto)')
                        .eq('user_id', session.user.id)
                        .single()
                );

                currentLabId = profile.laboratory_id;

                return profile;
                    },
    getTests: async () => {
        db.tests = must(
            await sb
                .from('tests')
                .select('*, test_price_history(old_price, new_price, changed_at)')
                .order('id'),
        ).map(mapTest);
        return db.tests;
    },
    addTest: async () => must(await sb.from('tests').insert({ name: '', price: 0 })),
    updateTest: async (id, patch) =>
        must(await sb.from('tests').update(patch).eq('id', id)),

    getShifts: async () => {
        db.shifts = must(await sb.from('shifts').select('*').order('id')).map(mapShift);
        return db.shifts;
    },
    addShift: async (s) =>
        must(
            await sb.from('shifts').insert({
                laboratory_id: currentLabId,
                name: s.name,
                days: s.days,
                from_time: s.from,
                to_time: s.to,
                color: s.color,

            }),
        ),
    deleteShift: async (id) => must(await sb.from('shifts').delete().eq('id', id)),

    getBookings: async () => {
        db.bookings = must(
            await sb
                .from('bookings')
                .select('*')
                .gte('date', iso(addDays(new Date(), -90)))
                .order('date'),
        ).map(mapBooking);
        return db.bookings;
    },
    addBooking: async (b) => {
        const r = await sb
            .from('bookings')
            .insert({
                date: b.date,
                start_min: b.start,
                len_min: b.len,
                patient: b.patient,
                test_id: b.testId,
            });
        if (r.error)
            throw new Error(
                r.error.code === '23P01'
                    ? 'Ten slot został przed chwilą zajęty.'
                    : r.error.message,
            );
    },
    setBookingStatus: async (id, status) =>
        must(await sb.from('bookings').update({ status }).eq('id', id)),
};
export { api, sb, db };