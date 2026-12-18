"use strict";

class Menu {
    /**
     * Inicializa el menú adaptativo localizando el botón hamburguesa y la barra de navegación.
     */
    constructor() {
        this.boton = null;
        this["botón"] = null;
        this.menu = null;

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
     * Localiza el botón y el menú y registra el evento click para alternar su despliegue.
     * @returns {void}
     */
    inicializar() {
        this.boton = document.querySelector("header > button") || document.querySelector("header button");
        this["botón"] = this.boton;
        this.menu = document.querySelector("header nav") || document.querySelector("nav");

        if (this.boton) {
            this.boton.addEventListener("click", this.desplegar.bind(this));
        }
    }

    /**
     * Alterna la visibilidad del menú de navegación y actualiza el icono y el atributo aria-expanded del botón.
     * @returns {void}
     */
    desplegar() {
        const nav = this.menu || document.querySelector("header nav") || document.querySelector("nav");
        if (!nav) {
            return;
        }

        const estaAbierto = nav.classList.toggle("abierto");

        const boton = this.boton || document.querySelector("header > button") || document.querySelector("header button");
        if (boton) {
            boton.textContent = estaAbierto ? "x" : "☰";
            boton.setAttribute("aria-expanded", estaAbierto ? "true" : "false");
        }
    }
}

const menu = new Menu();
