(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const formulario = $('opciones');
    const tipos = Object.keys(Generador.GRUPOS);
    let actual = '';
    let temporizador;

    function claseDe(caracter) {
        if (/[0-9]/.test(caracter)) return 'numero';
        if (/[a-z]/i.test(caracter)) return '';
        return 'simbolo';
    }

    // Grupos de 4 para leerla mejor. El espacio es solo visual: no se copia.
    function mostrar(texto) {
        const grupos = [];
        for (let i = 0; i < texto.length; i += 4) {
            const grupo = document.createElement('span');
            grupo.className = 'grupo';
            for (const caracter of texto.slice(i, i + 4)) {
                const letra = document.createElement('span');
                letra.className = claseDe(caracter);
                letra.textContent = caracter;
                grupo.append(letra);
            }
            grupos.push(grupo);
        }
        $('clave').replaceChildren(...grupos);
    }

    function crear() {
        const opciones = { longitud: Number($('longitud').value), dato: $('dato').value };
        for (const casilla of formulario.querySelectorAll('[type=checkbox]')) {
            opciones[casilla.name] = casilla.checked;
        }

        const resultado = Generador.generar(opciones);
        const nivel = Generador.nivel(resultado.bits);
        actual = resultado.texto;

        mostrar(actual);
        $('longitud-valor').textContent = resultado.dato
            ? `${opciones.longitud} + ${resultado.dato.length} de tu dato`
            : opciones.longitud;
        $('medidor').dataset.puntos = nivel.puntos;
        $('fuerza-texto').textContent = nivel.nombre;
        clearTimeout(temporizador);
        $('copiar-texto').textContent = 'Copiar';
        $('aviso').textContent = '';
    }

    async function copiarTexto(texto) {
        try {
            await navigator.clipboard.writeText(texto);
            return true;
        } catch {
            // Navegadores viejos o páginas sin HTTPS.
            const area = document.createElement('textarea');
            area.value = texto;
            area.className = 'oculto';
            document.body.append(area);
            area.select();
            const copiado = document.execCommand('copy');
            area.remove();
            $('copiar').focus();
            return copiado;
        }
    }

    $('copiar').addEventListener('click', async () => {
        const texto = actual;
        const copiado = await copiarTexto(texto);
        if (texto !== actual) return;
        clearTimeout(temporizador);
        $('aviso').classList.toggle('oculto', copiado); // el botón ya dice "Copiada"
        $('copiar-texto').textContent = copiado ? 'Copiada' : 'Copiar';
        $('aviso').textContent = copiado
            ? 'Contraseña copiada.'
            : 'No se pudo copiar. Selecciona la contraseña y cópiala a mano.';
        if (copiado) {
            temporizador = setTimeout(() => {
                $('copiar-texto').textContent = 'Copiar';
                $('aviso').textContent = '';
            }, 2500);
        }
    });

    $('otra').addEventListener('click', crear);
    formulario.addEventListener('submit', (evento) => evento.preventDefault());
    formulario.addEventListener('input', (evento) => {
        const casilla = evento.target;
        if (tipos.includes(casilla.name) && !tipos.some((tipo) => formulario.elements[tipo].checked)) {
            casilla.checked = true;
            $('aviso').classList.remove('oculto');
            $('aviso').textContent = 'Deja al menos un tipo de carácter.';
            return;
        }
        crear();
    });

    crear();
    if (location.hash === '#dato') $('dato').focus();
})();
