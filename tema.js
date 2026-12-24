// Se carga antes de pintar la página para que no parpadee en claro.
(function () {
    'use strict';

    const raiz = document.documentElement;
    const sistema = matchMedia('(prefers-color-scheme: dark)');
    const leer = () => {
        try { return localStorage.getItem('tema'); } catch { return null; }
    };

    function aplicar() {
        const elegido = leer();
        poner(elegido === 'claro' || elegido === 'oscuro' ? elegido : sistema.matches ? 'oscuro' : 'claro');
    }

    function poner(tema) {
        raiz.dataset.tema = tema;
        document.querySelector('meta[name=theme-color]').content = tema === 'oscuro' ? '#170E0D' : '#E4FDE1';
        const boton = document.getElementById('tema');
        if (boton) boton.textContent = tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro';
    }

    aplicar();
    sistema.addEventListener('change', aplicar);
    document.addEventListener('DOMContentLoaded', () => {
        aplicar();
        document.getElementById('tema').addEventListener('click', () => {
            const nuevo = raiz.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
            try { localStorage.setItem('tema', nuevo); } catch { /* sin almacenamiento: dura esta visita */ }
            poner(nuevo);
        });
    });
})();
