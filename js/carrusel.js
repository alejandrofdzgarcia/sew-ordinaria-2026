"use strict";

class Carrusel {
    #intervalo = null;
    #imagen = null;

    /**
     * Crea una instancia del carrusel fotográfico con el término de búsqueda indicado.
     * @param {string} [busqueda="lavuelta2026"] Término o etiquetas de búsqueda en Flickr.
     */
    constructor(busqueda = "lavuelta2026") {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotografias = [];
        this.fotos = this.fotografias;
        this.imagenes = this.fotografias;
        this.datosJSON = null;
        this.datos = null;
    }

    /**
     * Obtiene el término de búsqueda actual.
     * @returns {string} Término de búsqueda configurado.
     */
    get "búsqueda"() {
        return this.busqueda;
    }

    /**
     * Establece un nuevo término de búsqueda.
     * @param {string} valor Nuevo término de búsqueda.
     * @returns {void}
     */
    set "búsqueda"(valor) {
        this.busqueda = valor;
    }

    /**
     * Obtiene el índice máximo de fotografías del carrusel.
     * @returns {number} Índice máximo permitido.
     */
    get "máximo"() {
        return this.maximo;
    }

    /**
     * Establece el índice máximo de fotografías del carrusel.
     * @param {number} valor Nuevo índice máximo.
     * @returns {void}
     */
    set "máximo"(valor) {
        this.maximo = valor;
    }

    /**
     * Solicita las fotografías a la API pública de Flickr mediante jQuery AJAX (JSONP) y actualiza el carrusel.
     * @param {Function} [callback] Función opcional que recibe el objeto JSON devuelto por Flickr.
     * @returns {Object} Objeto jqXHR devuelto por $.ajax.
     */
    getFotografias(callback) {
        const flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne";
        const tags = this.busqueda.includes(",")
            ? this.busqueda
            : this.busqueda.trim().split(/\s+/).join(",");

        return $.ajax({
            url: flickrAPI,
            dataType: "jsonp",
            jsonp: "jsoncallback",
            data: {
                tags: tags,
                tagmode: "all",
                format: "json"
            },
            method: "GET",
            success: (datos) => {
                if (datos && Array.isArray(datos.items)) {
                    datos.items.forEach(item => {
                        if (item.media && item.media.m) {
                            item.media.m = item.media.m.replace("_m.jpg", "_z.jpg");
                            item.media.z = item.media.m;
                        }
                    });
                }

                this.datosJSON = datos;
                this.datos = datos;

                this.procesarJSONFotografias(datos);

                this.mostrarFotografias();

                if (typeof callback === "function") {
                    callback(datos);
                }
            },
            error: (jqXHR, textStatus, errorThrown) => {
                console.error("Error al obtener fotografías de Flickr:", textStatus, errorThrown);
                this.mostrarError("No se han podido obtener las fotografías de Flickr en este momento.");
            }
        });
    }

    /**
     * Muestra un mensaje de error en el artículo del carrusel cuando falla la carga desde Flickr.
     * @param {string} mensaje Texto descriptivo del error a mostrar.
     * @returns {void}
     */
    mostrarError(mensaje) {
        if (typeof $ === "undefined") {
            return;
        }

        const $contenedor = $("main").length ? $("main") : $("body");
        let $articulo = $("article").filter(function () {
            return $(this).find("h2").text().trim().includes("Instantáneas de LaVuelta");
        });

        if ($articulo.length === 0) {
            $articulo = $("<article></article>");
            $articulo.append($("<h2></h2>").text("Instantáneas de LaVuelta"));
            const $primeraSeccion = $contenedor.children("section").first();
            if ($primeraSeccion.length > 0) {
                $primeraSeccion.before($articulo);
            } else {
                $contenedor.append($articulo);
            }
        } else {
            $articulo.find("p").remove();
        }

        $articulo.append($("<p></p>").text(mensaje));
    }

    /**
     * Procesa la respuesta JSON de Flickr y extrae hasta 5 fotografías únicas con tamaño de 640 px.
     * @param {Object|string} [respuestaJSON] Objeto o cadena JSON devuelto por Flickr.
     * @returns {Array<Object>} Lista de objetos con la información de las fotografías extraídas.
     */
    procesarJSONFotografias(respuestaJSON) {
        let datos = respuestaJSON || this.datosJSON || this.datos;

        if (typeof datos === "string") {
            try {
                datos = JSON.parse(datos);
            } catch (error) {
                console.error("Error al analizar la cadena JSON:", error);
                return [];
            }
        }

        const items = Array.isArray(datos)
            ? datos
            : (datos && Array.isArray(datos.items) ? datos.items : []);

        const fotos = [];
        const enlacesVistos = new Set();

        for (let i = 0; i < items.length && fotos.length < 5; i++) {
            const item = items[i];
            const urlOriginal = (item.media && item.media.m) ? item.media.m : "";
            const url640 = urlOriginal.replace("_m.jpg", "_z.jpg");
            const clave = item.link || url640 || `foto_${i}`;

            if (!enlacesVistos.has(clave)) {
                enlacesVistos.add(clave);
                fotos.push({
                    titulo: item.title,
                    title: item.title,
                    url: url640,
                    src: url640,
                    enlace: item.link,
                    link: item.link,
                    autor: item.author,
                    author: item.author,
                    descripcion: item.description,
                    description: item.description,
                    fecha: item.date_taken || item.published || "",
                    media: {
                        m: urlOriginal,
                        z: url640
                    }
                });
            }
        }

        this.fotografias = fotos;
        this.fotos = fotos;
        this.imagenes = fotos;

        return fotos;
    }

    /**
     * Inserta o actualiza el artículo del carrusel en el DOM y programa el cambio automático cada 3 segundos.
     * @returns {Object|null} Objeto jQuery del artículo insertado o actualizado, jqXHR si inicia carga, o null si no hay datos.
     */
    mostrarFotografias() {
        if (!this.fotografias || this.fotografias.length === 0) {
            if (typeof $ !== "undefined" && typeof $.ajax === "function") {
                return this.getFotografias();
            }
            return null;
        }

        const foto = this.fotografias[this.actual] || this.fotografias[0];
        if (!foto) {
            return null;
        }

        let $articulo = $("article").filter(function () {
            return $(this).find("h2").text().trim().includes("Instantáneas de LaVuelta");
        });

        if ($articulo.length === 0) {
            $articulo = $("<article></article>");
            const $encabezado = $("<h2></h2>").text("Instantáneas de LaVuelta");
            const $imagen = $("<img>").attr({
                src: foto.url,
                alt: foto.titulo || "Instantánea de LaVuelta"
            });
            this.#imagen = $imagen;

            $articulo.append($encabezado);
            $articulo.append($imagen);

            const $contenedor = $("main").length ? $("main") : $("body");
            const $primeraSeccion = $contenedor.children("section").first();
            if ($primeraSeccion.length > 0) {
                $primeraSeccion.before($articulo);
            } else {
                $contenedor.append($articulo);
            }
        } else {
            this.#imagen = $articulo.find("img").first();
            this.#imagen.attr({
                src: foto.url,
                alt: foto.titulo || "Instantánea de LaVuelta"
            });
        }

        if (this.#intervalo) {
            clearInterval(this.#intervalo);
        }
        this.#intervalo = setInterval(this.cambiarFotografia.bind(this), 3000);

        return $articulo;
    }

    /**
     * Avanza a la siguiente fotografía del carrusel de forma cíclica y actualiza la imagen mostrada.
     * @returns {void}
     */
    cambiarFotografia() {
        if (!this.fotografias || this.fotografias.length === 0) {
            return;
        }

        if (this.actual >= this.maximo || this.actual >= this.fotografias.length - 1) {
            this.actual = 0;
        } else {
            this.actual++;
        }

        const foto = this.fotografias[this.actual];
        if (foto && this.#imagen && this.#imagen.length) {
            this.#imagen.attr({
                src: foto.url,
                alt: foto.titulo || "Instantánea de LaVuelta"
            });
        }
    }

    /**
     * Inicializa la carga automática de fotografías cuando el DOM está listo.
     * @returns {void}
     */
    inicializar() {
        if (typeof $ !== "undefined" && typeof document !== "undefined") {
            $(document).ready(() => {
                if ($("main").length) {
                    this.getFotografias();
                }
            });
        }
    }
}

const carrusel = new Carrusel();
carrusel.inicializar();
