// Lógica del generador, sin nada de interfaz: así se puede probar con Node.
(function (raiz) {
    'use strict';

    const GRUPOS = {
        minusculas: 'abcdefghijklmnopqrstuvwxyz',
        mayusculas: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        numeros: '0123456789',
        simbolos: '!@#$%^&*-_?'
    };
    const CONFUSOS = /[0O1lI]/g;

    // Entero al azar en [0, max). Se descartan los valores sobrantes para que
    // todos los caracteres tengan exactamente la misma probabilidad.
    function enteroAlAzar(max) {
        const limite = Math.floor(0x100000000 / max) * max;
        const valor = new Uint32Array(1);
        do {
            crypto.getRandomValues(valor);
        } while (valor[0] >= limite);
        return valor[0] % max;
    }

    function gruposActivos(opciones) {
        return Object.keys(GRUPOS)
            .filter((nombre) => opciones[nombre])
            .map((nombre) => opciones.sinConfusos ? GRUPOS[nombre].replace(CONFUSOS, '') : GRUPOS[nombre]);
    }

    // Muchos sitios rechazan tildes, eñes y espacios, así que se convierten o se quitan.
    function limpiarDato(texto) {
        return texto.normalize('NFD').replace(/[^\x21-\x7e]/g, '');
    }

    function generar(opciones) {
        const grupos = gruposActivos(opciones);
        if (!grupos.length || opciones.longitud < grupos.length) {
            throw new RangeError('Faltan tipos de caracteres o longitud');
        }
        const todos = grupos.join('');

        // Se repite hasta que aparezca al menos un carácter de cada tipo elegido.
        let azar;
        do {
            azar = Array.from({ length: opciones.longitud }, () => todos[enteroAlAzar(todos.length)]).join('');
        } while (!grupos.every((grupo) => [...azar].some((c) => grupo.includes(c))));

        const dato = limpiarDato(opciones.dato || '');
        const posicion = enteroAlAzar(azar.length + 1);
        return {
            texto: azar.slice(0, posicion) + dato + azar.slice(posicion),
            dato,
            // El dato personal no suma: hay que asumir que alguien puede adivinarlo.
            bits: Math.floor(opciones.longitud * Math.log2(todos.length))
        };
    }

    function nivel(bits) {
        if (bits < 50) return { puntos: 1, nombre: 'Débil' };
        if (bits < 70) return { puntos: 2, nombre: 'Aceptable' };
        if (bits < 90) return { puntos: 3, nombre: 'Fuerte' };
        return { puntos: 4, nombre: 'Muy fuerte' };
    }

    const api = { GRUPOS, enteroAlAzar, limpiarDato, generar, nivel };
    if (typeof module === 'object') module.exports = api;
    else raiz.Generador = api;
})(globalThis);
