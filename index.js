(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const formulario = $('opciones');
    const casillas = [...formulario.querySelectorAll('[type=checkbox]')];
    const tipos = Object.keys(Generador.GRUPOS);
    const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
    const MODOS = {
        caracteres: { min: 8, max: 64, valor: 16, nombre: 'Longitud' },
        frase: { min: 4, max: 10, valor: 7, nombre: 'Palabras' }
    };
    let actual = '';
    let temporizador;
    let animacion;

    const modo = () => formulario.elements.modo.value;

    /* Preferencias: se guardan las opciones, nunca la contraseña ni el dato. */

    function guardar() {
        const datos = { modo: modo() };
        for (const nombre in MODOS) datos[nombre] = MODOS[nombre].valor;
        for (const casilla of casillas) datos[casilla.name] = casilla.checked;
        try { localStorage.setItem('opciones', JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
    }

    function restaurar() {
        let datos;
        try { datos = JSON.parse(localStorage.getItem('opciones')); } catch { /* se usan las de fábrica */ }
        if (!datos) return;
        if (Object.hasOwn(MODOS, datos.modo)) formulario.elements.modo.value = datos.modo;
        for (const nombre in MODOS) {
            const { min, max } = MODOS[nombre];
            const valor = datos[nombre];
            if (Number.isInteger(valor) && valor >= min && valor <= max) MODOS[nombre].valor = valor;
        }
        for (const casilla of casillas) {
            if (typeof datos[casilla.name] === 'boolean') casilla.checked = datos[casilla.name];
        }
        if (!tipos.some((tipo) => formulario.elements[tipo].checked)) {
            for (const tipo of tipos) formulario.elements[tipo].checked = true;
        }
    }

    function prepararModo() {
        const { min, max, valor, nombre } = MODOS[modo()];
        const control = $('longitud');
        control.min = min;
        control.max = max;
        control.value = valor;
        $('longitud-nombre').textContent = nombre;
        $('solo-caracteres').hidden = modo() !== 'caracteres';
        $('solo-frase').hidden = modo() !== 'frase';
    }

    /* Contraseña en pantalla */

    function pintar(letra, caracter) {
        letra.textContent = caracter;
        letra.className = /[0-9]/.test(caracter) ? 'numero' : /[a-z]/i.test(caracter) ? '' : 'simbolo';
    }

    // Cada grupo es una palabra o 4 caracteres. La separación es solo visual: no se copia.
    function mostrar(grupos, animar) {
        clearInterval(animacion);
        const letras = [];
        $('clave').classList.toggle('frase', modo() === 'frase');
        $('clave').replaceChildren(...grupos.map((texto) => {
            const grupo = document.createElement('span');
            grupo.className = 'grupo';
            for (const caracter of texto) {
                const letra = document.createElement('span');
                pintar(letra, caracter);
                letras.push([letra, caracter]);
                grupo.append(letra);
            }
            return grupo;
        }));
        if (animar && !menosMovimiento.matches) revolver(letras);
    }

    // Las letras giran y se van fijando de izquierda a derecha.
    function revolver(letras) {
        const muestra = Object.values(Generador.GRUPOS).join('');
        const pasos = 10;
        let paso = 0;
        const avanzar = () => {
            const fijas = letras.length * paso / pasos;
            letras.forEach(([letra, caracter], i) => {
                pintar(letra, i < fijas ? caracter : muestra[Generador.enteroAlAzar(muestra.length)]);
            });
            if (paso++ === pasos) clearInterval(animacion);
        };
        avanzar();
        animacion = setInterval(avanzar, 35);
    }

    function crear(animar) {
        const esFrase = modo() === 'frase';
        const cantidad = MODOS[modo()].valor;
        const opciones = { longitud: cantidad, palabras: cantidad, dato: $('dato').value };
        for (const casilla of casillas) opciones[casilla.name] = casilla.checked;

        const resultado = esFrase ? Generador.generarFrase(opciones) : Generador.generar(opciones);
        const nivel = Generador.nivel(resultado.bits);
        actual = resultado.texto;

        mostrar(esFrase
            ? resultado.partes.map((parte, i, todas) => i < todas.length - 1 ? `${parte}-` : parte)
            : actual.match(/.{1,4}/g), animar);
        const extra = esFrase ? 'tu dato' : `${resultado.dato.length} de tu dato`;
        $('longitud-valor').textContent = resultado.dato ? `${cantidad} + ${extra}` : cantidad;
        $('medidor').dataset.puntos = nivel.puntos;
        $('fuerza-texto').textContent = nivel.nombre;
        $('tiempo').textContent = Generador.tiempo(resultado.bits);
        clearTimeout(temporizador);
        $('copiar-texto').textContent = 'Copiar';
        $('aviso').textContent = '';
    }

    /* Copiar */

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

    $('otra').addEventListener('click', () => crear(true));
    formulario.addEventListener('submit', (evento) => evento.preventDefault());
    formulario.addEventListener('input', (evento) => {
        const control = evento.target;
        if (tipos.includes(control.name) && !tipos.some((tipo) => formulario.elements[tipo].checked)) {
            control.checked = true;
            $('aviso').classList.remove('oculto');
            $('aviso').textContent = 'Deja al menos un tipo de carácter.';
            return;
        }
        if (control.id === 'longitud') MODOS[modo()].valor = Number(control.value);
        if (control.name === 'modo') prepararModo();
        guardar();
        crear(control.name === 'modo');
    });

    restaurar();
    prepararModo();
    crear(true);
    if (location.hash === '#dato') $('dato').focus();
})();
