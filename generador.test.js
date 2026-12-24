const test = require('node:test');
const assert = require('node:assert');
const { GRUPOS, enteroAlAzar, limpiarDato, generar, generarFrase, tiempo, nivel } = require('./generador.js');

const TODO = { minusculas: true, mayusculas: true, numeros: true, simbolos: true, especiales: true, longitud: 16 };

test('respeta la longitud e incluye todos los tipos elegidos', () => {
    for (let longitud = 8; longitud <= 64; longitud++) {
        const { texto } = generar({ ...TODO, longitud });
        assert.equal(texto.length, longitud);
        for (const grupo of Object.values(GRUPOS)) {
            assert.ok([...texto].some((c) => grupo.includes(c)));
        }
    }
});

test('usa solo los tipos elegidos', () => {
    assert.match(generar({ numeros: true, longitud: 30 }).texto, /^\d{30}$/);
});

test('quita los caracteres que se confunden', () => {
    for (let i = 0; i < 200; i++) {
        assert.doesNotMatch(generar({ ...TODO, longitud: 64, sinConfusos: true }).texto, /[0O1lI]/);
    }
});

test('el dato se agrega completo y no aumenta la fuerza', () => {
    const con = generar({ ...TODO, dato: 'Luna' });
    assert.ok(con.texto.includes('Luna'));
    assert.equal(con.texto.length, 20);
    assert.equal(con.bits, generar(TODO).bits);
});

test('limpia el dato y respeta la ñ si se eligió', () => {
    assert.equal(limpiarDato(' Ñandú  Pérez 🐶', false), 'NanduPerez');
    assert.equal(limpiarDato(' N\u0303andú  Pérez 🐶', true), 'ÑandúPérez');
});

test('sin especiales no aparece ninguna ñ ni tilde', () => {
    for (let i = 0; i < 300; i++) {
        assert.match(generar({ ...TODO, especiales: false, longitud: 64 }).texto, /^[\x21-\x7e]+$/);
        assert.match(generarFrase({ palabras: 10 }).texto, /^[a-z-]+$/);
    }
});

test('falla si no hay ningún tipo elegido', () => {
    assert.throws(() => generar({ longitud: 16 }), RangeError);
});

test('el azar cubre todo el rango de forma pareja', () => {
    const conteo = new Array(10).fill(0);
    for (let i = 0; i < 100000; i++) conteo[enteroAlAzar(10)]++;
    for (const n of conteo) assert.ok(n > 9000 && n < 11000);
});

test('niveles de fuerza', () => {
    assert.equal(nivel(generar({ ...TODO, longitud: 8 }).bits).nombre, 'Débil');
    assert.equal(nivel(generar(TODO).bits).nombre, 'Muy fuerte');
    assert.deepEqual([0, 40, 60, 70, 80, 95, 115, 160, 416].map((b) => nivel(b).puntos), [1, 2, 3, 4, 5, 6, 7, 8, 8]);
});

test('la lista tiene 2048 palabras distintas, también al quitar tildes', () => {
    const palabras = require('./palabras.js');
    assert.equal(new Set(palabras).size, 2048);
    assert.ok(palabras.every((p) => /^[a-záéíóúüñ]{3,8}$/.test(p)));
    assert.equal(new Set(palabras.map((p) => limpiarDato(p, false))).size, 2048);
    assert.ok(palabras.includes('muñeca'));
});

test('la frase tiene las palabras pedidas, mayúsculas y un número', () => {
    for (let palabras = 4; palabras <= 10; palabras++) {
        const { texto, partes } = generarFrase({ palabras, completar: true });
        assert.equal(partes.length, palabras);
        assert.ok(partes.every((p) => /^[A-Z][a-z]+\d?$/.test(p)));
        assert.equal(texto.replace(/\D/g, '').length, 1);
    }
    assert.match(generarFrase({ palabras: 5 }).texto, /^[a-z]+(-[a-z]+){4}$/);
});

test('el dato entra en la frase sin aumentar la fuerza', () => {
    const con = generarFrase({ palabras: 5, dato: 'Señor Luna' });
    assert.ok(con.partes.includes('SenorLuna'));
    assert.equal(con.partes.length, 6);
    assert.equal(con.bits, 55);
});

test('tiempo para adivinarla', () => {
    assert.equal(tiempo(30), 'menos de un segundo');
    assert.equal(tiempo(48), '2 minutos');
    assert.equal(tiempo(83), '153 mil años');
    assert.equal(tiempo(100), 'miles de millones de años');
    assert.equal(tiempo(120), 'billones de años');
    assert.equal(tiempo(400), 'trillones de años o más');
});
