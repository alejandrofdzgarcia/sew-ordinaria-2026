"use strict";

class Noticias {
    /**
     * Crea una instancia del gestor de noticias con el término de búsqueda y la clave de TheNewsAPI.
     * @param {string} [busqueda="Vuelta a España"] Término de búsqueda de noticias.
     * @param {string} [apiKey="wXrMfHOPOdvIfnZpHkdhWbPwMucbNpTal97eMGr2"] Clave de acceso a TheNewsAPI.
     */
    constructor(busqueda = "Vuelta a España", apiKey = "wXrMfHOPOdvIfnZpHkdhWbPwMucbNpTal97eMGr2") {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apiKey = apiKey;
        this.datosJSON = null;
        this.noticias = [];
    }

    /**
     * Realiza la petición a TheNewsAPI mediante fetch() para obtener las noticias en formato JSON.
     * @returns {Promise<Object>} Promesa que resuelve con el objeto JSON devuelto por la API.
     */
    async buscar() {
        const urlConsulta = `${this.url}?api_token=${encodeURIComponent(this.apiKey)}&search=${encodeURIComponent(this.busqueda)}&language=es`;

        const respuesta = await fetch(urlConsulta);
        if (!respuesta.ok) {
            throw new Error(`Error al consultar TheNewsAPI: ${respuesta.status} ${respuesta.statusText}`);
        }

        const datos = await respuesta.json();
        this.datosJSON = datos;
        return datos;
    }

    /**
     * Procesa la respuesta JSON de TheNewsAPI y normaliza los campos relevantes de cada noticia.
     * @param {Object|string} [datosJSON] Objeto o cadena JSON devuelto por la API.
     * @returns {Array<Object>} Lista de noticias procesadas.
     */
    procesarInformacion(datosJSON) {
        let datos = datosJSON || this.datosJSON;

        if (typeof datos === "string") {
            try {
                datos = JSON.parse(datos);
            } catch (error) {
                console.error("Error al analizar la cadena JSON de noticias:", error);
                this.noticias = [];
                return this.noticias;
            }
        }

        const articulos = Array.isArray(datos)
            ? datos
            : (datos && Array.isArray(datos.data) ? datos.data : []);

        this.noticias = articulos.map((articulo) => ({
            uuid: articulo.uuid || "",
            titular: articulo.title || "",
            entradilla: articulo.description || articulo.snippet || "",
            snippet: articulo.snippet || "",
            enlace: articulo.url || "",
            imagen: articulo.image_url || "",
            fuente: articulo.source || "",
            fecha: articulo.published_at || "",
            idioma: articulo.language || "",
            categorias: Array.isArray(articulo.categories) ? articulo.categories : []
        }));

        return this.noticias;
    }

    /**
     * Crea o actualiza en el DOM la sección de noticias con titular, entradilla y enlace a la fuente.
     * @returns {Object} Objeto jQuery de la sección de noticias insertada o actualizada.
     */
    mostrarNoticias() {
        if ((!this.noticias || this.noticias.length === 0) && this.datosJSON) {
            this.procesarInformacion(this.datosJSON);
        }

        const $contenedor = $("main").length ? $("main") : $("body");

        let $seccion = $contenedor.children("section").filter(function () {
            return $(this).children("h3").text().trim() === "Noticias";
        });

        if ($seccion.length === 0) {
            $seccion = $("<section></section>");
            const $carrusel = $contenedor.children("article").last();
            if ($carrusel.length > 0) {
                $carrusel.after($seccion);
            } else {
                $contenedor.append($seccion);
            }
        } else {
            $seccion.empty();
        }

        const $tituloSeccion = $("<h3></h3>").text("Noticias");
        $seccion.append($tituloSeccion);

        if (!this.noticias || this.noticias.length === 0) {
            const $vacio = $("<p></p>").text("No se han encontrado noticias disponibles en este momento.");
            $seccion.append($vacio);
            return $seccion;
        }

        this.noticias.forEach((noticia) => {
            const $titular = $("<h4></h4>").text(noticia.titular || "Sin titular");
            const $entradilla = $("<p></p>").text(noticia.entradilla || "Sin descripción disponible.");

            const $fuente = $("<p></p>").text("Fuente: ");
            const $enlace = $("<a></a>")
                .attr({
                    href: noticia.enlace || "#",
                    title: noticia.titular || "Leer noticia completa"
                })
                .text(noticia.fuente || noticia.enlace || "Leer noticia completa");
            $fuente.append($enlace);

            $seccion.append($titular, $entradilla, $fuente);
        });

        return $seccion;
    }

    /**
     * Muestra un mensaje de error en la sección de noticias cuando falla la consulta a la API.
     * @param {string} mensaje Texto descriptivo del error.
     * @returns {void}
     */
    mostrarError(mensaje) {
        if (typeof $ === "undefined") {
            return;
        }

        const $contenedor = $("main").length ? $("main") : $("body");
        let $seccion = $contenedor.children("section").filter(function () {
            return $(this).children("h3").text().trim() === "Noticias";
        });

        if ($seccion.length === 0) {
            $seccion = $("<section></section>");
            const $carrusel = $contenedor.children("article").last();
            if ($carrusel.length > 0) {
                $carrusel.after($seccion);
            } else {
                $contenedor.append($seccion);
            }
        } else {
            $seccion.empty();
        }

        $seccion.append($("<h3></h3>").text("Noticias"));
        $seccion.append($("<p></p>").text(mensaje));
    }

    /**
     * Ejecuta el flujo completo de consulta, procesamiento y visualización de noticias gestionando errores.
     * @returns {Promise<void>} Promesa que finaliza cuando se han mostrado las noticias o el mensaje de error.
     */
    async cargarNoticias() {
        try {
            const datos = await this.buscar();
            this.procesarInformacion(datos);
            this.mostrarNoticias();
        } catch (error) {
            console.error("Error al obtener las noticias:", error);
            this.mostrarError("No se han podido obtener las noticias en este momento.");
        }
    }

    /**
     * Inicia la carga de noticias automáticamente cuando el documento está listo.
     * @returns {void}
     */
    inicializar() {
        if (typeof $ !== "undefined" && typeof document !== "undefined") {
            $(document).ready(() => {
                if ($("main").length) {
                    this.cargarNoticias();
                }
            });
        }
    }
}

const noticias = new Noticias();
noticias.inicializar();
