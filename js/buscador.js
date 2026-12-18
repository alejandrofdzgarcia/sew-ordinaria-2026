"use strict";

class Buscador {
    #lupa = null;
    #input = null;

    /**
     * Inicializa el buscador preparando la localización del icono de lupa y el campo de búsqueda.
     */
    constructor() {
        if (typeof document === "undefined") {
            return;
        }

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", this.inicializar.bind(this));
        } else {
            this.inicializar();
        }
    }

    /**
     * Localiza los controles y asocia los eventos de clic en la lupa y pulsación de Enter en el campo de texto.
     * @returns {void}
     */
    inicializar() {
        this.#lupa = document.querySelector("search label img") || document.querySelector("search img");
        this.#input = document.querySelector("search input");

        if (this.#lupa) {
            this.#lupa.addEventListener("click", this.buscar.bind(this));
        }

        if (this.#input) {
            this.#input.addEventListener("keydown", (event) => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    this.buscar();
                }
            });
        }
    }

    /**
     * Busca el texto introducido en el cuerpo del documento y resalta cada coincidencia con <mark>.
     * @returns {void}
     */
    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const input = this.#input || document.querySelector("search input");
        const texto = input ? input.value.trim() : "";

        if (texto === "") {
            return;
        }

        const textoEscapado = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regexp = new RegExp(textoEscapado, "gi");

        const etiquetasExcluidas = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

        let node = walker.nextNode();

        while (node) {
            const padre = node.parentElement;
            if (padre && !etiquetasExcluidas.has(padre.tagName)) {
                regexp.lastIndex = 0;
                if (regexp.test(node.textContent)) {
                    resultados.push(node);
                }
            }
            node = walker.nextNode();
        }

        resultados.forEach((nodoTexto) => {
            if (!nodoTexto.parentElement) {
                return;
            }

            const contenido = nodoTexto.textContent;
            const fragmento = document.createDocumentFragment();
            let ultimoIndice = 0;

            for (const coincidencia of contenido.matchAll(regexp)) {
                if (coincidencia.index > ultimoIndice) {
                    fragmento.appendChild(document.createTextNode(contenido.slice(ultimoIndice, coincidencia.index)));
                }
                const marca = document.createElement("mark");
                marca.textContent = coincidencia[0];
                fragmento.appendChild(marca);
                ultimoIndice = coincidencia.index + coincidencia[0].length;
            }

            if (ultimoIndice < contenido.length) {
                fragmento.appendChild(document.createTextNode(contenido.slice(ultimoIndice)));
            }

            nodoTexto.replaceWith(fragmento);
        });
    }

    /**
     * Elimina todos los resaltados <mark> previos y normaliza los nodos de texto del documento.
     * @returns {void}
     */
    limpiar_busqueda() {
        const marcas = document.querySelectorAll("mark");
        marcas.forEach((mark) => {
            const nodoTexto = document.createTextNode(mark.textContent);
            mark.replaceWith(nodoTexto);
        });

        if (document.body) {
            document.body.normalize();
        }
    }
}

const buscador = new Buscador();
