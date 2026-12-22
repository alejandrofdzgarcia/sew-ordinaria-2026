"use strict";

class Formulario {
    #parrafoResultado = null;

    /**
     * Inicializa los atributos de puntuación y respuestas del cuestionario y prepara sus eventos.
     */
    constructor() {
        this.puntuacion = 0;
        this.dureza = null;
        this.descripcion = "";
        this.usuario = "";
        this.inicializar();
    }

    /**
     * Programa la vinculación de eventos del formulario una vez que el DOM esté cargado.
     * @returns {void}
     */
    inicializar() {
        if (typeof document === "undefined") {
            return;
        }

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", this.vincularEventos.bind(this));
        } else {
            this.vincularEventos();
        }
    }

    /**
     * Asocia el evento click del botón de envío del formulario con el método analizar().
     * @returns {void}
     */
    vincularEventos() {
        const botonSubmit = document.querySelector('button[type="submit"]');
        if (botonSubmit) {
            botonSubmit.addEventListener("click", this.analizar.bind(this));
        }
    }

    /**
     * Obtiene la puntuación actual del cuestionario.
     * @returns {number} Puntuación obtenida.
     */
    get puntuación() {
        return this.puntuacion;
    }

    /**
     * Establece la puntuación del cuestionario.
     * @param {number} valor Nueva puntuación.
     * @returns {void}
     */
    set puntuación(valor) {
        this.puntuacion = valor;
    }

    /**
     * Obtiene la descripción escrita por el usuario.
     * @returns {string} Descripción de la etapa introducida por el participante.
     */
    get descripción() {
        return this.descripcion;
    }

    /**
     * Establece la descripción de la etapa escrita por el usuario.
     * @param {string} valor Nueva descripción.
     * @returns {void}
     */
    set descripción(valor) {
        this.descripcion = valor;
    }

    /**
     * Evalúa todas las respuestas introducidas en el formulario, calcula la puntuación e invoca a calificar().
     * @param {Event} [event] Evento de envío o clic sobre el botón del formulario.
     * @returns {void}
     */
    analizar(event) {
        if (event) {
            event.preventDefault();
        }

        const boton = event && event.target ? event.target : document.querySelector('button[type="submit"]');
        const form = boton ? (boton.closest("form") || boton.form) : document.querySelector("form");

        if (!form) {
            return;
        }

        this.form = form;

        this.puntuacion = 0;

        const inputDureza = form.querySelector('input[name="dureza-etapa"]') || form.querySelector('input[name="dureza"]');
        this.dureza = inputDureza ? inputDureza.value : "";

        const inputDescripcion = form.querySelector('textarea[name="descripcion-etapa"]') || form.querySelector('textarea[name="descripcion"]');
        this.descripcion = inputDescripcion ? inputDescripcion.value.trim() : "";

        const inputUsuario = form.querySelector('input[name="nombre-participante"]') || form.querySelector('input[name="usuario"]') || form.querySelector('input[name="nombre"]');
        this.usuario = inputUsuario ? inputUsuario.value.trim() : "";

        const numEtapa = form.querySelector('input[name="numero-etapa"]') || form.querySelector('input[name="numero"]');
        if (numEtapa && (numEtapa.value.trim() === "8" || (numEtapa.dataset && numEtapa.dataset.respuesta === numEtapa.value.trim()))) {
            this.puntuacion++;
        }

        const fechaEtapa = form.querySelector('input[name="fecha-etapa"]') || form.querySelector('input[name="fecha"]');
        if (fechaEtapa && (fechaEtapa.value.trim() === "2026-08-29" || (fechaEtapa.dataset && fechaEtapa.dataset.respuesta === fechaEtapa.value.trim()))) {
            this.puntuacion++;
        }

        const salidaEtapa = form.querySelector('select[name="salida-etapa"]') || form.querySelector('select[name="salida"]');
        if (salidaEtapa && (salidaEtapa.value === "Puçol" || (salidaEtapa.dataset && salidaEtapa.dataset.respuesta === salidaEtapa.value))) {
            this.puntuacion++;
        }

        const llegadaEtapa = form.querySelector('select[name="llegada-etapa"]') || form.querySelector('select[name="llegada"]');
        if (llegadaEtapa && (llegadaEtapa.value === "Xeraco" || (llegadaEtapa.dataset && llegadaEtapa.dataset.respuesta === llegadaEtapa.value))) {
            this.puntuacion++;
        }

        const tipoEtapa = form.querySelector('input[name="tipo-etapa"]:checked') || form.querySelector('input[name="tipo"]:checked');
        if (tipoEtapa && (tipoEtapa.value === "llana" || (tipoEtapa.dataset && tipoEtapa.dataset.respuesta === tipoEtapa.value))) {
            this.puntuacion++;
        }

        const hitosEtapa = form.querySelector('input[name="hitos"]:checked') || form.querySelector('input[name="hito"]:checked');
        if (hitosEtapa && (hitosEtapa.value === "puerto-montana" || (hitosEtapa.dataset && hitosEtapa.dataset.respuesta === hitosEtapa.value))) {
            this.puntuacion++;
        }

        const longEtapa = form.querySelector('input[name="longitud-etapa"]') || form.querySelector('input[name="longitud"]');
        if (longEtapa && (Number.parseFloat(longEtapa.value) === 171 || (longEtapa.dataset && Number.parseFloat(longEtapa.dataset.respuesta) === Number.parseFloat(longEtapa.value)))) {
            this.puntuacion++;
        }

        const desnivelEtapa = form.querySelector('input[name="desnivel-etapa"]') || form.querySelector('input[name="desnivel"]');
        if (desnivelEtapa && (Number.parseFloat(desnivelEtapa.value) === 1270 || (desnivelEtapa.dataset && Number.parseFloat(desnivelEtapa.dataset.respuesta) === Number.parseFloat(desnivelEtapa.value)))) {
            this.puntuacion++;
        }

        this.calificar();
    }

    /**
     * Inserta debajo del formulario un párrafo con la puntuación y valoración obtenida por el participante.
     * @returns {HTMLParagraphElement|undefined} Elemento <p> insertado con la calificación o undefined si no hay formulario.
     */
    calificar() {
        const form = this.form || document.querySelector("form");
        if (!form) {
            return;
        }

        const resultadoPrevio = this.#parrafoResultado
            || (form.nextElementSibling && form.nextElementSibling.tagName === "P" && form.nextElementSibling.textContent.includes("has obtenido")
                ? form.nextElementSibling
                : null);
        if (resultadoPrevio) {
            resultadoPrevio.remove();
        }

        const p = document.createElement("p");
        p.textContent = `${this.usuario} has obtenido ${this.puntuacion} puntos, la dureza que has asignado a la etapa es ${this.dureza} y tu descripción ${this.descripcion}`;
        this.#parrafoResultado = p;

        form.insertAdjacentElement("afterend", p);

        return p;
    }
}

const formulario = new Formulario();
