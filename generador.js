// Lógica del generador, sin nada de interfaz: así se puede probar con Node.
(function (raiz) {
    'use strict';

    const PALABRAS = typeof module === 'object' ? require('./palabras.js') : raiz.PALABRAS;
    // Sin 0, O, 1, l ni I: se confunden al copiarlos a mano.
    const GRUPOS = {
        minusculas: 'abcdefghijkmnopqrstuvwxyz',
        mayusculas: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
        numeros: '23456789',
        simbolos: '!@#$%^&*-_?',
        especiales: 'ñÑáéíóúÁÉÍÓÚüÜçÇ¿¡'
    };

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
            .map((nombre) => GRUPOS[nombre]);
    }

    function sinTildes(texto) {
        return texto.normalize('NFD').replace(/[^\x21-\x7e]/g, '');
    }

    // Quita espacios y emojis. Las eñes y tildes solo se quedan si se eligió incluirlas.
    function limpiarDato(texto, especiales) {
        return especiales
            ? texto.normalize('NFC').replace(/[^\x21-\x7e\xa1-\xac\xae-\xff]/g, '')
            : sinTildes(texto);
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

        const dato = limpiarDato(opciones.dato || '', opciones.especiales);
        const posicion = enteroAlAzar(azar.length + 1);
        return {
            texto: azar.slice(0, posicion) + dato + azar.slice(posicion),
            dato,
            // El dato personal no suma: hay que asumir que alguien puede adivinarlo.
            bits: Math.floor(opciones.longitud * Math.log2(todos.length))
        };
    }

    // Frase de palabras al azar, por ejemplo "Rueda-Fraude4-Pais".
    function generarFrase(opciones) {
        const total = opciones.palabras;
        const partes = Array.from({ length: total }, () => PALABRAS[enteroAlAzar(PALABRAS.length)])
            .map((palabra) => opciones.especiales ? palabra : sinTildes(palabra));
        let bits = total * Math.log2(PALABRAS.length);

        if (opciones.completar) {
            const elegida = enteroAlAzar(total);
            partes[elegida] += GRUPOS.numeros[enteroAlAzar(GRUPOS.numeros.length)];
            // Las mayúsculas van siempre en el mismo sitio: no suman fuerza.
            partes.forEach((parte, i) => { partes[i] = parte[0].toUpperCase() + parte.slice(1); });
            bits += Math.log2(GRUPOS.numeros.length * total);
        }

        const dato = limpiarDato(opciones.dato || '', opciones.especiales);
        if (dato) partes.splice(enteroAlAzar(total + 1), 0, dato);
        return { texto: partes.join('-'), partes, dato, bits: Math.floor(bits) };
    }

    // Tiempo medio para adivinarla probando un billón (10^12) de claves por segundo.
    function tiempo(bits) {
        const segundos = 2 ** (bits - 1) / 1e12;
        const anios = segundos / 31557600;
        const contar = (n, uno, varios) => {
            const entero = Math.round(n);
            return entero === 1 ? `1 ${uno}` : `${entero} ${varios}`;
        };
        if (segundos < 1) return 'menos de un segundo';
        if (segundos < 60) return contar(segundos, 'segundo', 'segundos');
        if (segundos < 3600) return contar(segundos / 60, 'minuto', 'minutos');
        if (segundos < 86400) return contar(segundos / 3600, 'hora', 'horas');
        if (anios < 1) return contar(segundos / 86400, 'día', 'días');
        if (anios < 1000) return contar(anios, 'año', 'años');
        if (anios < 1e6) return `${Math.round(anios / 1000)} mil años`;
        if (anios < 1e9) return contar(anios / 1e6, 'millón de años', 'millones de años');
        if (anios < 1e12) return 'miles de millones de años';
        if (anios < 1e18) return 'billones de años';
        return 'trillones de años o más';
    }

    const NIVELES = [
        [40, 'Muy débil'],
        [60, 'Débil'],
        [70, 'Aceptable'],
        [80, 'Buena'],
        [95, 'Fuerte'],
        [115, 'Muy fuerte'],
        [160, 'Extrema'],
        [Infinity, 'Blindada']
    ];

    function nivel(bits) {
        const i = NIVELES.findIndex(([limite]) => bits < limite);
        return { puntos: i + 1, nombre: NIVELES[i][1] };
    }

    const api = { GRUPOS, enteroAlAzar, limpiarDato, generar, generarFrase, tiempo, nivel };
    if (typeof module === 'object') module.exports = api;
    else raiz.Generador = api;
})(globalThis);
