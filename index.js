(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const formulario = $('opciones');
    const casillas = [...formulario.querySelectorAll('[type=checkbox]')];
    const tipos = Object.keys(Generador.GRUPOS).filter((tipo) => tipo !== 'especiales');
    const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
    const MODOS = {
        caracteres: { min: 8, max: 64, valor: 16, nombre: 'Longitud', unidad: 'caracteres' },
        frase: { min: 4, max: 10, valor: 7, nombre: 'Palabras', unidad: 'palabras' }
    };
    let actual = '';
    let temporizador;
    let escena = 0;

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
        Object.assign($('deslizar'), { min, max, value: valor });
        $('longitud-nombre').textContent = nombre;
        for (const parte of formulario.querySelectorAll('[data-solo]')) {
            parte.hidden = parte.dataset.solo !== modo();
        }
    }

    /* Contraseña en pantalla: un tablero de tarjetas partidas a la mitad */

    const clase = (caracter) => /[0-9]/.test(caracter) ? 'numero' : /\p{L}/u.test(caracter) ? 'texto' : 'simbolo';
    const pausa = (ms) => new Promise((listo) => setTimeout(listo, ms));

    // En modo frase cada grupo es una palabra, para no cortarla entre dos líneas.
    function mostrar(grupos, anterior, animar, enPalabras = modo() === 'frase') {
        const antes = [...anterior];
        const letras = [];
        $('clave').classList.toggle('frase', enPalabras);
        $('clave').replaceChildren(...grupos.map((texto) => {
            const grupo = document.createElement('span');
            grupo.className = 'grupo';
            for (const caracter of texto) {
                const letra = document.createElement('span');
                letra.className = `letra ${clase(caracter)}`;
                letra.textContent = caracter;
                letras.push([letra, caracter]);
                grupo.append(letra);
            }
            return grupo;
        }));
        if (!animar || (menosMovimiento.matches && animar !== 'pedida')) return;
        letras.forEach(([letra, caracter], i) => voltear(letra, antes[i] || '', caracter));
    }

    // Como en los tableros de aeropuerto: todas giran a la vez, pasan sus hojas en orden y frenan en la suya.
    const TAMBOR = Object.values(Generador.GRUPOS).join('');
    const HOJA = 75;

    async function voltear(letra, inicio, final) {
        const poner = (capa, caracter) => {
            capa.dataset.letra = caracter;
            capa.classList.remove('numero', 'texto', 'simbolo');
            capa.classList.add(clase(caracter));
        };
        const [arriba, abajo, cae, llega] = ['arriba', 'abajo', 'arriba cae', 'abajo llega'].map((lado) => {
            const capa = document.createElement('i');
            capa.className = `mitad ${lado}`;
            poner(capa, inicio);
            return capa;
        });
        letra.classList.add('girando');
        letra.append(arriba, abajo, cae, llega);

        // Cada una da entre 3 y 5 vueltas antes de la suya, para que no frenen todas juntas.
        const vueltas = 3 + Generador.enteroAlAzar(3);
        const lugar = Math.max(0, TAMBOR.indexOf(final));
        let vieja = inicio;
        for (let faltan = vueltas; faltan >= 0; faltan--) {
            if (!letra.isConnected) return; // ya se creó otra contraseña
            const nueva = faltan ? TAMBOR[(lugar - faltan + TAMBOR.length) % TAMBOR.length] : final;
            poner(arriba, nueva);
            poner(abajo, vieja);
            poner(cae, vieja);
            poner(llega, nueva);
            cae.animate({ transform: ['perspective(5em) rotateX(0)', 'perspective(5em) rotateX(-90deg)'], backgroundColor: ['#3F2B27', '#150C0A'] },
                { duration: HOJA / 2, easing: 'ease-in', fill: 'both' });
            // La última rebota un poco al caer.
            const giros = faltan ? [90, 0] : [90, 0, 24, 0];
            await llega.animate({ transform: giros.map((grados) => `perspective(5em) rotateX(${grados}deg)`), backgroundColor: ['#5A4039', '#33221F'] },
                { duration: faltan ? HOJA / 2 : 170, delay: HOJA / 2, easing: 'ease-out', fill: 'both' }).finished;
            vieja = nueva;
        }
        letra.classList.remove('girando');
        for (const capa of [arriba, abajo, cae, llega]) capa.remove();
    }

    function leer(clave) {
        try { return localStorage.getItem(clave); } catch { return null; }
    }

    // El texto de la carta, con o sin mayúsculas, tildes y punto final.
    function esTextoDeCarta(texto) {
        return texto.normalize('NFD').replace(/[\u0300-\u036f.]/g, '').toLowerCase().trim().replace(/\s+/g, ' ') === 'la bola siempre vuelve';
    }

    // Si el dato es ese texto, el tablero da la frase de la puerta a quien ya la encontró.
    async function recibirTexto() {
        const turno = ++escena;
        const hayPuerta = leer('circunferencia-puerta') === 'si';
        await pausa(700); // por si el dato sigue
        if (turno !== escena) return;
        let anterior = '';
        $('dato').blur();
        $('clave').scrollIntoView({ block: 'center', behavior: menosMovimiento.matches ? 'auto' : 'smooth' });
        document.body.classList.add('apagada');
        for (const palabras of [['SON ', 'LAS ', '3:14'], hayPuerta ? ['SIEMPRE ', 'DICES ', 'QUE ', 'SÍ'] : ['AÚN ', 'NO ', 'HAY ', 'PUERTA']]) {
            mostrar(palabras, anterior, true, true);
            anterior = palabras.join('');
            if (hayPuerta && !anterior.startsWith('SON')) break;
            await pausa(anterior.startsWith('SON') ? 3200 : 5500);
            if (turno !== escena) return;
        }
        $('dato').value = '';
        if (!hayPuerta) return crear(true);
        // Se queda en el tablero hasta que la copien. Después todo sigue como siempre.
        actual = 'siempre dices que sí';
        $('copiar-texto').textContent = 'Copiar';
        document.body.classList.add('unica');
        try { localStorage.setItem('circunferencia-ruta', 5); } catch { /* sin almacenamiento */ }
        $('aviso').classList.remove('oculto');
        $('aviso').textContent = 'Son veinte. Esta contraseña sale una sola vez.';
    }

    function mostrarAyudaLongitud(dato) {
        const { min, max, unidad } = MODOS[modo()];
        $('longitud-ayuda').textContent = `De ${min} a ${max} ${unidad}.${dato ? ` Tu dato se suma aparte: +${dato.length} caracteres.` : ''}`;
    }

    function explicar(bits, cantidad) {
        const ceros = Math.floor(bits * Math.log10(2));
        const origen = modo() === 'frase'
            ? `${cantidad} palabras al azar de una lista de 2048`
            : `${cantidad} caracteres al azar de los tipos que elegiste`;
        return `Tu contraseña usa ${origen}. Eso da más combinaciones que un 1 seguido de ${ceros} ceros.`;
    }

    function crear(animar) {
        escena++;
        document.body.classList.remove('apagada', 'unica');
        const esFrase = modo() === 'frase';
        const cantidad = MODOS[modo()].valor;
        const opciones = { longitud: cantidad, palabras: cantidad, dato: $('dato').value };
        for (const casilla of casillas) opciones[casilla.name] = casilla.checked;

        const resultado = esFrase ? Generador.generarFrase(opciones) : Generador.generar(opciones);
        const nivel = Generador.nivel(resultado.bits);
        const anterior = actual;
        actual = resultado.texto;

        mostrar(esFrase
            ? resultado.partes.map((parte, i, todas) => i < todas.length - 1 ? `${parte}-` : parte)
            : [actual], anterior, animar);
        mostrarAyudaLongitud(resultado.dato);
        $('longitud').removeAttribute('aria-invalid');
        $('calculo').textContent = explicar(resultado.bits, cantidad);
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
        // La de una sola vez se va en cuanto se copia y todo vuelve a la normalidad.
        if (copiado && document.body.classList.contains('unica')) crear(true);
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

    $('otra').addEventListener('click', () => crear('pedida')); // si lo pide, gira aunque el equipo tenga menos movimiento
    formulario.addEventListener('submit', (evento) => evento.preventDefault());
    formulario.addEventListener('input', (evento) => {
        const control = evento.target;
        if (tipos.includes(control.name) && !tipos.some((tipo) => formulario.elements[tipo].checked)) {
            control.checked = true;
            $('aviso').classList.remove('oculto');
            $('aviso').textContent = 'Deja al menos un tipo de carácter.';
            return;
        }
        if (control.id === 'longitud') {
            // Mientras se escribe (por ejemplo el "1" de "16") se conserva la contraseña anterior.
            if (!control.value || !control.validity.valid) {
                control.setAttribute('aria-invalid', 'true');
                return;
            }
            MODOS[modo()].valor = Number(control.value);
            $('deslizar').value = control.value;
        }
        if (control.id === 'deslizar') MODOS[modo()].valor = Number($('longitud').value = control.value);
        if (control.name === 'modo') prepararModo();
        guardar();
        crear(!['dato', 'deslizar'].includes(control.id));
        if (control.id === 'dato' && esTextoDeCarta(control.value)) recibirTexto();
    });

    // Al salir del campo, un número fuera de rango pasa al más cercano permitido.
    $('longitud').addEventListener('change', (evento) => {
        const control = evento.target;
        if (control.value && control.validity.valid) return;
        const ajuste = MODOS[modo()];
        if (control.value) {
            ajuste.valor = Math.min(ajuste.max, Math.max(ajuste.min, Math.round(Number(control.value))));
        }
        control.value = $('deslizar').value = ajuste.valor;
        guardar();
        crear();
    });

    restaurar();
    prepararModo();
    crear(true);
    if (location.hash === '#dato') $('dato').focus();
})();
