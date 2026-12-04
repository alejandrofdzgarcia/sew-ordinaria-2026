"use strict";

class Ciclista {
    /**
     * Crea una instancia de Ciclista a partir de argumentos individuales o de un objeto de datos.
     * @param {string|number|Object} nombre Nombre del ciclista, dorsal numérico u objeto con sus propiedades.
     * @param {string} [apellidos] Apellidos del ciclista.
     * @param {number|string} [dorsal] Número de dorsal del ciclista.
     * @param {string} [fechaNacimiento] Fecha de nacimiento del ciclista.
     * @param {string} [nacionalidad] Nacionalidad del ciclista.
     * @param {string} [nacionalidadCodigo] Código UCI de nacionalidad del ciclista.
     */
    constructor(nombre, apellidos, dorsal, fechaNacimiento, nacionalidad, nacionalidadCodigo) {
        if (typeof nombre === "object" && nombre !== null) {
            const datos = nombre;
            this.nombre = datos.nombre;
            this.apellidos = datos.apellidos;
            this.dorsal = datos.dorsal;
            this.fechaNacimiento = datos.fecha_nacimiento || datos.fechaNacimiento;
            this.nacionalidad = datos.nacionalidad;
            this.nacionalidadCodigo = datos.nacionalidad_codigo || datos.nacionalidadCodigo;
        } else if (typeof nombre === "number") {
            this.dorsal = nombre;
            this.nacionalidad = apellidos;
            this.nacionalidadCodigo = dorsal;
            this.nombre = fechaNacimiento;
            this.apellidos = nacionalidad;
            this.fechaNacimiento = nacionalidadCodigo;
        } else {
            this.nombre = nombre;
            this.apellidos = apellidos;
            this.dorsal = dorsal;
            this.fechaNacimiento = fechaNacimiento;
            this.nacionalidad = nacionalidad;
            this.nacionalidadCodigo = nacionalidadCodigo;
        }

        this.fecha_nacimiento = this.fechaNacimiento;
        this.nacionalidad_codigo = this.nacionalidadCodigo;
    }

    /**
     * Devuelve el nombre y los apellidos del ciclista formateados.
     * @returns {string} Nombre completo del ciclista.
     */
    getNombreCompleto() {
        return `${this.nombre} – ${this.apellidos}`;
    }

    /**
     * Devuelve el número de dorsal del ciclista.
     * @returns {number|string} Dorsal del ciclista.
     */
    getDorsal() {
        return this.dorsal;
    }

    /**
     * Devuelve la fecha de nacimiento y la nacionalidad del ciclista.
     * @returns {string} Información adicional formateada.
     */
    getInformacionAdicional() {
        return `${this.fechaNacimiento}, ${this.nacionalidad}`;
    }
}

class Equipo {
    /**
     * Crea una instancia de Equipo con sus datos identificativos básicos.
     * @param {string} nombre Nombre oficial del equipo.
     * @param {string} codigoUCI Código UCI de tres letras del equipo.
     * @param {string} pais País de registro del equipo.
     */
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = null;
        this.categoria = null;
        this.paginaWeb = null;
        this.alineacion = [];
    }

    /**
     * Rellena los atributos secundarios del equipo.
     * @param {string} [director="Brent Copeland"] Director deportivo del equipo.
     * @param {string} [categoria="UCI WorldTeam"] Categoría UCI del equipo.
     * @param {string} [paginaWeb="https://www.lavuelta.es/es/equipo/JAY/team-jayco-alula"] URL oficial del equipo.
     * @returns {void}
     */
    rellenarAtributos(
        director = "Brent Copeland",
        categoria = "UCI WorldTeam",
        paginaWeb = "https://www.lavuelta.es/es/equipo/JAY/team-jayco-alula"
    ) {
        this.director = director;
        this.categoria = categoria;
        this.paginaWeb = paginaWeb;
    }

    /**
     * Devuelve el nombre del equipo junto con su código UCI.
     * @returns {string} Cadena con el nombre y código UCI del equipo.
     */
    datosBasicos() {
        return `${this.nombre} (${this.codigoUCI})`;
    }

    /**
     * Devuelve el país del equipo.
     * @returns {string} País del equipo.
     */
    getPais() {
        return this.pais;
    }

    /**
     * Genera una lista HTML no ordenada con el director y la categoría del equipo.
     * @returns {HTMLUListElement} Elemento <ul> con la información secundaria.
     */
    getInformacionSecundaria() {
        const ul = document.createElement("ul");

        const liDirector = document.createElement("li");
        liDirector.textContent = `Director: ${this.director}`;
        ul.appendChild(liDirector);

        const liCategoria = document.createElement("li");
        liCategoria.textContent = `Categoría: ${this.categoria}`;
        ul.appendChild(liCategoria);

        return ul;
    }

    /**
     * Inserta en la sección del equipo un párrafo con el enlace a su página web oficial.
     * @returns {void}
     */
    getPaginaWeb() {
        let seccion = document.querySelector("main section") || document.querySelector("section");
        if (!seccion) {
            seccion = document.createElement("section");
            const contenedor = document.querySelector("main") || document.body;
            contenedor.appendChild(seccion);
        }

        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = this.paginaWeb;
        parrafo.appendChild(enlace);

        seccion.appendChild(parrafo);
    }

    /**
     * Crea e inserta en el documento la sección con los datos generales del equipo.
     * @returns {void}
     */
    mostrarDatos() {
        const seccionEquipo = document.createElement("section");

        const encabezadoEquipo = document.createElement("h3");
        encabezadoEquipo.textContent = `${this.datosBasicos()} - ${this.getPais()}`;
        seccionEquipo.appendChild(encabezadoEquipo);

        seccionEquipo.appendChild(this.getInformacionSecundaria());

        const encabezadoH2 = Array.from(document.querySelectorAll("h2")).find(h =>
            h.textContent.trim().toLowerCase().includes("equipo")
        ) || document.querySelector("h2");

        if (encabezadoH2) {
            encabezadoH2.insertAdjacentElement("afterend", seccionEquipo);
        }

        this.getPaginaWeb();
    }

    /**
     * Inicializa el pintado de los datos del equipo y la carga asíncrona de su alineación.
     * @returns {void}
     */
    inicializar() {
        if (typeof document === "undefined") {
            return;
        }

        this.mostrarDatos();
        this.leerEquipo();
    }

    /**
     * Obtiene los datos del equipo desde el archivo JSON mediante fetch(), crea la alineación y la muestra.
     * @param {string} [url="js/lavuelta.json"] Ruta del archivo JSON con los equipos.
     * @returns {Promise<Object|undefined>} Promesa que resuelve con el equipo encontrado o undefined si falla.
     */
    async leerEquipo(url = "js/lavuelta.json") {
        try {
            const respuesta = await fetch(url);
            if (!respuesta.ok) {
                throw new Error(`Error al cargar el archivo JSON: ${respuesta.statusText}`);
            }
            const datos = await respuesta.json();
            const equipoSeleccionado = datos.equipos.find(equipo => equipo.codigo_uci === this.codigoUCI);

            if (equipoSeleccionado) {
                this.alinearCiclistas(equipoSeleccionado);
                this.mostrarAlineacion();
            } else {
                console.warn(`No se encontró ningún equipo con código UCI: ${this.codigoUCI}`);
            }
            return equipoSeleccionado;
        } catch (error) {
            console.error("Error en leerEquipo:", error);
            this.mostrarError("No se ha podido cargar la alineación de corredores.");
        }
    }

    /**
     * Muestra un mensaje de error en la sección de alineación cuando falla la lectura del JSON.
     * @param {string} mensaje Texto descriptivo del error.
     * @returns {void}
     */
    mostrarError(mensaje) {
        const seccionAlineacion = Array.from(document.querySelectorAll("section")).find(sec => {
            const h3 = sec.querySelector("h3");
            return h3 && h3.textContent.trim().toLowerCase().includes("alineaci");
        }) || document.querySelector("main");

        if (seccionAlineacion) {
            const parrafoError = document.createElement("p");
            parrafoError.textContent = mensaje;
            seccionAlineacion.appendChild(parrafoError);
        }
    }

    /**
     * Construye el array de instancias de Ciclista a partir de los datos del equipo.
     * @param {Object|Array<Object>} equipo Objeto de equipo con propiedad corredores o lista directa de corredores.
     * @returns {void}
     */
    alinearCiclistas(equipo) {
        this.alineacion = [];
        const corredores = Array.isArray(equipo)
            ? equipo
            : (equipo && equipo.corredores ? equipo.corredores : []);

        corredores.forEach(corredor => {
            const ciclista = new Ciclista(
                corredor.nombre,
                corredor.apellidos,
                corredor.dorsal,
                corredor.fecha_nacimiento,
                corredor.nacionalidad,
                corredor.nacionalidad_codigo
            );
            this.alineacion.push(ciclista);
        });
    }

    /**
     * Renderiza en el DOM las fichas de todos los corredores de la alineación ordenados por dorsal.
     * @returns {void}
     */
    mostrarAlineacion() {
        const seccionAlineacion = Array.from(document.querySelectorAll("section")).find(sec => {
            const h3 = sec.querySelector("h3");
            return h3 && h3.textContent.trim().toLowerCase().includes("alineaci");
        }) || document.querySelectorAll("section")[1] || document.querySelector("section");

        if (!seccionAlineacion) {
            return;
        }

        const articulosPrevios = seccionAlineacion.querySelectorAll("article");
        articulosPrevios.forEach(art => art.remove());

        const corredoresOrdenados = [...this.alineacion].sort((a, b) => Number(a.getDorsal()) - Number(b.getDorsal()));

        corredoresOrdenados.forEach(ciclista => {
            const articulo = document.createElement("article");

            const h4 = document.createElement("h4");
            h4.textContent = ciclista.getNombreCompleto();
            articulo.appendChild(h4);

            const img = document.createElement("img");
            img.src = "multimedia/ciclista_generico.jpg";
            img.alt = "Icono de ciclista genérico";
            img.width = 128;
            img.height = 128;
            articulo.appendChild(img);

            const pDorsal = document.createElement("p");
            pDorsal.textContent = ciclista.getDorsal();
            articulo.appendChild(pDorsal);

            const pInfo = document.createElement("p");
            pInfo.textContent = ciclista.getInformacionAdicional();
            articulo.appendChild(pInfo);

            seccionAlineacion.appendChild(articulo);
        });
    }
}

const equipo = new Equipo("Team Jayco AlUla", "JAY", "Australia");
equipo.rellenarAtributos("Brent Copeland", "UCI WorldTeam", "https://www.lavuelta.es/es/equipo/JAY/team-jayco-alula");
equipo.inicializar();
