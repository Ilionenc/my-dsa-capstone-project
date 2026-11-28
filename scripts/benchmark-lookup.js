import { performance } from 'node:perf_hooks';
import { newId, newReference } from '../src/domain/ids.js';

const BOOKINGS = 100_000;
const LOOKUPS = 500;
const bookings = Array.from({ length: BOOKINGS }, () => ({ id: newId(), reference: newReference() }));
const byReference = new Map(bookings.map((booking) => [booking.reference, booking]));
const targets = Array.from({ length: LOOKUPS }, (_, index) => bookings[(index * 197) % BOOKINGS].reference);

let found = 0;
let start = performance.now();
for (const reference of targets) if (byReference.get(reference)) found += 1;
const mapMilliseconds = performance.now() - start;

found = 0;
start = performance.now();
for (const reference of targets) if (bookings.find((booking) => booking.reference === reference)) found += 1;
const arrayMilliseconds = performance.now() - start;

console.log(`Lookups: ${LOOKUPS} among ${BOOKINGS.toLocaleString()} bookings`);
console.log(`Map.get:     ${mapMilliseconds.toFixed(3)} ms`);
console.log(`Array.find:  ${arrayMilliseconds.toFixed(3)} ms`);
