"use strict";

class Etapa {
    /**
     * Inicializa la gestión de carga y visualización de la etapa comprobando el soporte de la API File.
     */
    constructor() {
        this.xml = null;
        this.xmlDoc = null;
        this.inputArchivo = null;
        this.cargadorKML = null;

        if (typeof window !== "undefined" && window.File && window.FileReader && window.FileList && window.Blob) {
            this.inicializarEventos();
        } else if (typeof document !== "undefined") {
            this.mostrarMensaje("Este navegador no soporta el API File de HTML5.");
        }
    }

    /**
     * Registra el escuchador del evento change sobre el selector de archivo XML cuando el DOM está listo.
     * @returns {void}
     */
    inicializarEventos() {
        if (typeof document === "undefined") {
            return;
        }

        const registrarListener = () => {
            this.inputArchivo = document.querySelector('main input[type="file"]') || document.querySelector('input[type="file"]');
            if (this.inputArchivo) {
                this.inputArchivo.addEventListener("change", (evento) => {
                    this.cargarArchivo(evento);
                });
            }
        };

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", registrarListener);
        } else {
            registrarListener();
        }
    }

    /**
     * Lee el archivo XML seleccionado por el usuario mediante FileReader y lanza su procesamiento.
     * @param {Event|FileList} evento Evento change del input file o lista directa de archivos.
     * @returns {void}
     */
    cargarArchivo(evento) {
        let archivos = null;
        if (evento && evento.target && evento.target.files) {
            archivos = evento.target.files;
        } else if (evento && typeof evento.length === "number") {
            archivos = evento;
        } else if (this.inputArchivo && this.inputArchivo.files) {
            archivos = this.inputArchivo.files;
        }

        if (!archivos || archivos.length === 0) {
            return;
        }

        const archivo = archivos[0];
        const esXML = /xml/i.test(archivo.type) || archivo.name.toLowerCase().endsWith(".xml");

        if (!esXML) {
            this.xml = null;
            this.xmlDoc = null;
            this.limpiarContenidoGenerado();
            this.mostrarMensaje("Error: el archivo seleccionado no es un documento XML válido.");
            return;
        }

        const lector = new FileReader();

        lector.onload = () => {
            this.xml = lector.result;
            this.procesarXML();
        };

        lector.onerror = () => {
            this.xml = null;
            this.xmlDoc = null;
            this.limpiarContenidoGenerado();
            this.mostrarMensaje("Error al leer el archivo XML seleccionado.");
        };

        lector.readAsText(archivo);
    }

    /**
     * Analiza la cadena XML cargada y devuelve el árbol DOM XML resultante.
     * @returns {XMLDocument|null} Documento XML analizado o null si está vacío o mal formado.
     */
    parsearXML() {
        if (!this.xml) {
            return null;
        }

        try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(this.xml, "application/xml");

            if (xmlDoc.querySelector("parsererror")) {
                return null;
            }
            return xmlDoc;
        } catch (error) {
            console.error("Error al analizar el archivo XML:", error);
            return null;
        }
    }

    /**
     * Orquesta el análisis del XML y la generación de todas las secciones dinámicas de la etapa y el mapa KML.
     * @returns {void}
     */
    procesarXML() {
        if (!this.xml) {
            return;
        }

        this.limpiarContenidoGenerado();

        const xmlDoc = this.parsearXML();
        if (!xmlDoc) {
            this.xmlDoc = null;
            this.mostrarMensaje("Error: el archivo XML está mal formado.");
            return;
        }

        this.xmlDoc = xmlDoc;
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        this.cargadorKML = new CargadorKML();
        this.cargadorKML.leerArchivoKML();
        this.limpiarSelector();
    }

    /**
     * Obtiene el contenido textual recortado del primer elemento XML que coincida con el selector.
     * @param {string} selector Selector CSS del nodo XML a consultar.
     * @param {Document|Element} [contexto=this.xmlDoc] Nodo raíz desde el que realizar la búsqueda.
     * @returns {string} Texto extraído o cadena vacía si no existe.
     */
    obtenerTextoElemento(selector, contexto = this.xmlDoc) {
        if (!contexto) {
            return "";
        }

        if (typeof $ !== "undefined") {
            return $(contexto).find(selector).first().text().trim();
        }

        const elemento = contexto.querySelector(selector);
        return elemento ? elemento.textContent.trim() : "";
    }

    /**
     * Obtiene el valor de un atributo del primer elemento XML que coincida con el selector.
     * @param {string} selector Selector CSS del nodo XML a consultar.
     * @param {string} atributo Nombre del atributo a recuperar.
     * @param {Document|Element} [contexto=this.xmlDoc] Nodo raíz desde el que realizar la búsqueda.
     * @returns {string} Valor del atributo o cadena vacía si no existe.
     */
    obtenerAtributoElemento(selector, atributo, contexto = this.xmlDoc) {
        if (!contexto) {
            return "";
        }

        if (typeof $ !== "undefined") {
            return $(contexto).find(selector).first().attr(atributo) || "";
        }

        const elemento = contexto.querySelector(selector);
        return elemento ? (elemento.getAttribute(atributo) || "") : "";
    }

    /**
     * Formatea la ciudad y coordenadas geográficas de un lugar de la etapa a partir de su selector XML.
     * @param {string} selectorLugar Selector XML del bloque de lugar (salida o meta).
     * @returns {string} Cadena formateada con ciudad, longitud, latitud y altitud.
     */
    formatearCoordenadas(selectorLugar) {
        const ciudad = this.obtenerTextoElemento(`${selectorLugar} > ciudad`);
        const longitud = this.obtenerTextoElemento(`${selectorLugar} > coordenadas > longitud`);
        const unidadLon = this.obtenerAtributoElemento(`${selectorLugar} > coordenadas > longitud`, "unidad");
        const latitud = this.obtenerTextoElemento(`${selectorLugar} > coordenadas > latitud`);
        const unidadLat = this.obtenerAtributoElemento(`${selectorLugar} > coordenadas > latitud`, "unidad");
        const altitud = this.obtenerTextoElemento(`${selectorLugar} > coordenadas > altitud`);
        const unidadAlt = this.obtenerAtributoElemento(`${selectorLugar} > coordenadas > altitud`, "unidad");

        const prefijoCiudad = ciudad ? ` (${ciudad})` : "";
        return `${prefijoCiudad}: Longitud ${longitud} ${unidadLon}, Latitud ${latitud} ${unidadLat}, Altitud ${altitud} ${unidadAlt}`;
    }

    /**
     * Actualiza el encabezado <h2> de la página con el número, recorrido y fecha de la etapa.
     * @returns {void}
     */
    actualizarTitulo() {
        if (!this.xmlDoc && this.xml) {
            this.xmlDoc = this.parsearXML();
        }

        if (!this.xmlDoc) {
            return;
        }

        const numEtapa = this.obtenerTextoElemento("numero");
        const salidaEtapa = this.obtenerTextoElemento("lugar_salida > ciudad");
        const metaEtapa = this.obtenerTextoElemento("lugar_meta > ciudad");
        const fechaEtapa = this.obtenerTextoElemento("fecha");

        if (typeof $ !== "undefined") {
            const $h2 = $("main h2").length ? $("main h2").first() : $("h2").first();
            $h2.text(`Etapa ${numEtapa}: ${salidaEtapa} a ${metaEtapa} (${fechaEtapa})`);
        } else {
            const h2 = document.querySelector("main h2") || document.querySelector("h2");
            if (h2) {
                h2.textContent = `Etapa ${numEtapa}: ${salidaEtapa} a ${metaEtapa} (${fechaEtapa})`;
            }
        }
    }

    /**
     * Genera e inserta la sección de datos generales y referencias de la etapa en el DOM.
     * @returns {void}
     */
    generarInformacionGeneral() {
        if (!this.xmlDoc && this.xml) {
            this.xmlDoc = this.parsearXML();
        }

        if (!this.xmlDoc) {
            return;
        }

        const longitud = this.obtenerTextoElemento("longitud_etapa");
        const unidadLongitud = this.obtenerAtributoElemento("longitud_etapa", "unidad");
        const desnivel = this.obtenerTextoElemento("desnivel");
        const unidadDesnivel = this.obtenerAtributoElemento("desnivel", "unidad");
        const tiempoGanador = this.obtenerTextoElemento("tiempo_ganador");
        const coordsSalida = this.formatearCoordenadas("lugar_salida");
        const coordsMeta = this.formatearCoordenadas("lugar_meta");

        const seccion = document.createElement("section");

        const h3Datos = document.createElement("h3");
        h3Datos.textContent = "Datos";
        seccion.appendChild(h3Datos);

        const ulDatos = document.createElement("ul");
        const elementosDatos = [
            `Longitud: ${longitud} ${unidadLongitud}`.trim(),
            `Desnivel: ${desnivel} ${unidadDesnivel}`.trim(),
            `Coordenadas de la salida${coordsSalida}`,
            `Coordenadas de la meta${coordsMeta}`,
            `Tiempo del ganador: ${tiempoGanador}`
        ];

        elementosDatos.forEach((texto) => {
            const li = document.createElement("li");
            li.textContent = texto;
            ulDatos.appendChild(li);
        });

        seccion.appendChild(ulDatos);

        const h4Referencias = document.createElement("h4");
        h4Referencias.textContent = "Referencias";
        seccion.appendChild(h4Referencias);

        const ulReferencias = document.createElement("ul");
        const agregarReferencia = (textoOriginal) => {
            const texto = textoOriginal.replace(/\s+/g, " ").trim();
            if (!texto) {
                return;
            }
            const li = document.createElement("li");
            const coincidenciaUrl = texto.match(/https?:\/\/[^\s)]+/);
            if (coincidenciaUrl) {
                const enlace = document.createElement("a");
                enlace.href = coincidenciaUrl[0];
                enlace.target = "_blank";
                enlace.rel = "noopener noreferrer";
                enlace.textContent = texto;
                li.appendChild(enlace);
            } else {
                li.textContent = texto;
            }
            ulReferencias.appendChild(li);
        };

        if (typeof $ !== "undefined") {
            $(this.xmlDoc).find("referencias > referencia").each((_, nodo) => {
                agregarReferencia($(nodo).text());
            });
        } else {
            this.xmlDoc.querySelectorAll("referencias > referencia").forEach((nodo) => {
                agregarReferencia(nodo.textContent);
            });
        }

        seccion.appendChild(ulReferencias);

        const main = document.querySelector("main") || document.body;
        const input = main.querySelector('input[type="file"]');
        if (input && input.parentElement === main) {
            input.insertAdjacentElement("afterend", seccion);
        } else {
            const h2 = main.querySelector("h2");
            if (h2) {
                h2.insertAdjacentElement("afterend", seccion);
            } else {
                main.appendChild(seccion);
            }
        }
    }

    /**
     * Crea una lista ordenada HTML a partir de un bloque de clasificación del documento XML.
     * @param {string} selectorContenedor Selector del contenedor XML de la clasificación.
     * @param {string} selectorItem Selector de cada elemento clasificado.
     * @param {string} selectorNombre Selector del nodo con el nombre del corredor o equipo.
     * @returns {HTMLOListElement} Elemento <ol> con los clasificados ordenados por posición.
     */
    crearListaClasificacion(selectorContenedor, selectorItem, selectorNombre) {
        const ol = document.createElement("ol");
        const elementos = [];

        const extraerItem = (nodo) => {
            const posicion = Number.parseInt(this.obtenerTextoElemento("posicion", nodo), 10) || 0;
            const nombre = this.obtenerTextoElemento(selectorNombre, nodo);
            const tiempo = this.obtenerTextoElemento("tiempo", nodo);
            const diferencia = this.obtenerTextoElemento("diferencia", nodo);
            elementos.push({ posicion, nombre, tiempo, diferencia });
        };

        if (typeof $ !== "undefined") {
            $(this.xmlDoc).find(`${selectorContenedor} > ${selectorItem}`).each((_, nodo) => {
                extraerItem(nodo);
            });
        } else {
            this.xmlDoc.querySelectorAll(`${selectorContenedor} > ${selectorItem}`).forEach((nodo) => {
                extraerItem(nodo);
            });
        }

        elementos.sort((a, b) => a.posicion - b.posicion);

        elementos.forEach(({ nombre, tiempo, diferencia }) => {
            const li = document.createElement("li");
            const marcas = [tiempo, diferencia].filter(Boolean).join(", ");
            li.textContent = marcas ? `${nombre} (${marcas})` : nombre;
            ol.appendChild(li);
        });

        return ol;
    }

    /**
     * Genera e inserta en el DOM la sección de clasificaciones de la etapa, general y por equipos.
     * @returns {void}
     */
    generarClasificaciones() {
        if (!this.xmlDoc && this.xml) {
            this.xmlDoc = this.parsearXML();
        }

        if (!this.xmlDoc) {
            return;
        }

        const seccion = document.createElement("section");

        const h3 = document.createElement("h3");
        h3.textContent = "Clasificaciones";
        seccion.appendChild(h3);

        const bloques = [
            {
                titulo: "Clasificación de la etapa",
                contenedor: "clasificacion_etapa",
                item: "clasificado",
                nombre: "corredor"
            },
            {
                titulo: "Clasificación general",
                contenedor: "clasificacion_general",
                item: "clasificado",
                nombre: "corredor"
            },
            {
                titulo: "Clasificación general por equipos",
                contenedor: "clasificacion_equipos",
                item: "equipo",
                nombre: "nombre_equipo"
            }
        ];

        bloques.forEach(({ titulo, contenedor, item, nombre }) => {
            const h4 = document.createElement("h4");
            h4.textContent = titulo;
            seccion.appendChild(h4);

            const ol = this.crearListaClasificacion(contenedor, item, nombre);
            seccion.appendChild(ol);
        });

        const main = document.querySelector("main") || document.body;
        const seccionDatos = Array.from(main.querySelectorAll("section")).find((sec) => {
            const encabezado = sec.querySelector("h3");
            return encabezado && encabezado.textContent.trim() === "Datos";
        });

        if (seccionDatos) {
            seccionDatos.insertAdjacentElement("afterend", seccion);
        } else {
            main.appendChild(seccion);
        }
    }

    /**
     * Determina el tipo MIME correspondiente a un recurso de vídeo o audio según su extensión.
     * @param {string} ruta Ruta o nombre del archivo multimedia.
     * @param {string} categoria Categoría del recurso ("video" o "audio").
     * @returns {string} Tipo MIME deducido para la etiqueta <source>.
     */
    obtenerTipoMIME(ruta, categoria) {
        const extension = ruta.split(".").pop().toLowerCase();
        if (categoria === "video") {
            const tiposVideo = {
                mp4: "video/mp4",
                webm: "video/webm",
                ogg: "video/ogg",
                ogv: "video/ogg"
            };
            return tiposVideo[extension] || "video/mp4";
        }

        const tiposAudio = {
            mp3: "audio/mpeg",
            wav: "audio/wav",
            ogg: "audio/ogg"
        };
        return tiposAudio[extension] || "audio/mpeg";
    }

    /**
     * Obtiene una lista con el contenido textual no vacío de todos los nodos XML coincidentes con el selector.
     * @param {string} selector Selector CSS de los nodos XML a extraer.
     * @returns {Array<string>} Lista de textos encontrados.
     */
    obtenerListaTextos(selector) {
        const resultados = [];
        if (typeof $ !== "undefined") {
            $(this.xmlDoc).find(selector).each((_, nodo) => {
                const texto = $(nodo).text().trim();
                if (texto) {
                    resultados.push(texto);
                }
            });
        } else {
            this.xmlDoc.querySelectorAll(selector).forEach((nodo) => {
                const texto = nodo.textContent.trim();
                if (texto) {
                    resultados.push(texto);
                }
            });
        }
        return resultados;
    }

    /**
     * Genera e inserta en el DOM la sección multimedia con fotografías, vídeos y audios de la etapa.
     * @returns {void}
     */
    generarMultimedia() {
        if (!this.xmlDoc && this.xml) {
            this.xmlDoc = this.parsearXML();
        }

        if (!this.xmlDoc) {
            return;
        }

        const nombreEtapa = this.obtenerTextoElemento("nombre");
        const fotografias = this.obtenerListaTextos("galeria_fotografias > fotografia");
        const videos = this.obtenerListaTextos("galeria_videos > video");
        const audios = this.obtenerListaTextos("galeria_sonidos > podcast");

        const seccion = document.createElement("section");

        const h3 = document.createElement("h3");
        h3.textContent = "Multimedia";
        seccion.appendChild(h3);

        if (fotografias.length > 0) {
            const h4Fotos = document.createElement("h4");
            h4Fotos.textContent = "Fotografías";
            seccion.appendChild(h4Fotos);

            fotografias.forEach((ruta, indice) => {
                const img = document.createElement("img");
                img.src = ruta;
                img.alt = nombreEtapa
                    ? `Fotografía ${indice + 1} de la etapa ${nombreEtapa}`
                    : `Fotografía ${indice + 1} de la etapa`;
                seccion.appendChild(img);
            });
        }

        if (videos.length > 0) {
            const h4Videos = document.createElement("h4");
            h4Videos.textContent = "Vídeos";
            seccion.appendChild(h4Videos);

            videos.forEach((ruta) => {
                const video = document.createElement("video");
                video.controls = true;

                const source = document.createElement("source");
                source.src = ruta;
                source.type = this.obtenerTipoMIME(ruta, "video");
                video.appendChild(source);

                video.appendChild(document.createTextNode("Su navegador no soporta el elemento video."));
                seccion.appendChild(video);
            });
        }

        if (audios.length > 0) {
            const h4Audios = document.createElement("h4");
            h4Audios.textContent = "Audios";
            seccion.appendChild(h4Audios);

            audios.forEach((ruta) => {
                const audio = document.createElement("audio");
                audio.controls = true;

                const source = document.createElement("source");
                source.src = ruta;
                source.type = this.obtenerTipoMIME(ruta, "audio");
                audio.appendChild(source);

                audio.appendChild(document.createTextNode("Su navegador no soporta el elemento audio."));
                seccion.appendChild(audio);
            });
        }

        const main = document.querySelector("main") || document.body;
        const seccionClasificaciones = Array.from(main.querySelectorAll("section")).find((sec) => {
            const encabezado = sec.querySelector("h3");
            return encabezado && encabezado.textContent.trim() === "Clasificaciones";
        });

        if (seccionClasificaciones) {
            seccionClasificaciones.insertAdjacentElement("afterend", seccion);
        } else {
            main.appendChild(seccion);
        }
    }

    /**
     * Genera e inserta en el DOM la sección de altimetría con el gráfico SVG de la etapa.
     * @returns {void}
     */
    generarAltimetria() {
        if (!this.xmlDoc && this.xml) {
            this.xmlDoc = this.parsearXML();
        }

        const nombreEtapa = this.xmlDoc ? this.obtenerTextoElemento("nombre") : "";

        const seccion = document.createElement("section");

        const h3 = document.createElement("h3");
        h3.textContent = "Altimetría";
        seccion.appendChild(h3);

        const img = document.createElement("img");
        img.src = "xml/altimetria.svg";
        img.alt = nombreEtapa
            ? `Gráfico de altimetría de la etapa ${nombreEtapa}`
            : "Gráfico de altimetría de la etapa";
        seccion.appendChild(img);

        const main = document.querySelector("main") || document.body;
        main.appendChild(seccion);
    }

    /**
     * Elimina del DOM la etiqueta y el control input de selección de archivo XML tras procesarlo.
     * @returns {void}
     */
    limpiarSelector() {
        const etiqueta = document.querySelector("main label");
        if (etiqueta) {
            etiqueta.remove();
        }

        const input = document.querySelector('main input[type="file"]');
        if (input) {
            input.remove();
        }

        this.inputArchivo = null;
    }

    /**
     * Destruye el mapa dinámico si existe y elimina las secciones y párrafos generados previamente en main.
     * @returns {void}
     */
    limpiarContenidoGenerado() {
        if (this.cargadorKML) {
            this.cargadorKML.destruirMapa();
        }

        const main = document.querySelector("main");
        if (!main) {
            return;
        }

        main.querySelectorAll("section, p").forEach((elemento) => {
            elemento.remove();
        });
    }

    /**
     * Inserta un párrafo con un mensaje informativo o de error en el contenido principal.
     * @param {string} texto Mensaje a mostrar al usuario.
     * @returns {void}
     */
    mostrarMensaje(texto) {
        const contenedor = document.querySelector("main") || document.body;
        if (!contenedor) {
            return;
        }

        const parrafo = document.createElement("p");
        parrafo.textContent = texto;
        contenedor.appendChild(parrafo);
    }
}

class CargadorKML {
    #kmlDoc = null;
    #marcadores_kml = [];
    #mapa = null;
    #capaKML = null;

    /**
     * Crea una instancia encargada de cargar, procesar y representar en mapa un archivo KML.
     * @param {string} [ruta_kml="xml/etapa.kml"] Ruta relativa o URL del archivo KML.
     */
    constructor(ruta_kml = "xml/etapa.kml") {
        this.ruta_kml = ruta_kml;
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
    }

    /**
     * Libera y elimina la instancia del mapa Leaflet activa si existe.
     * @returns {void}
     */
    destruirMapa() {
        if (this.#mapa) {
            this.#mapa.remove();
            this.#mapa = null;
            this.#capaKML = null;
        }
    }

    /**
     * Descarga el archivo KML mediante fetch(), procesa sus coordenadas e inserta la capa en el mapa.
     * @returns {Promise<string|null>} Promesa que resuelve con el contenido XML del KML o null si ocurre un error.
     */
    async leerArchivoKML() {
        try {
            const respuesta = await fetch(this.ruta_kml);
            if (!respuesta.ok) {
                throw new Error(`Error al cargar el archivo KML (${respuesta.status}): ${this.ruta_kml}`);
            }
            this.xml = await respuesta.text();
            this.procesarArchivoKML();
            this.insertarCapaKML();
            return this.xml;
        } catch (error) {
            console.error("Error al leer el archivo KML:", error);
            this.#mostrarErrorMapa("No se ha podido cargar el recorrido KML en el mapa dinámico.");
            return null;
        }
    }

    /**
     * Muestra un mensaje de error en la sección del mapa dinámico cuando falla la lectura del KML.
     * @param {string} mensaje Texto descriptivo del error.
     * @returns {void}
     */
    #mostrarErrorMapa(mensaje) {
        if (typeof document === "undefined") {
            return;
        }

        const main = document.querySelector("main") || document.body;
        if (!main) {
            return;
        }

        const seccionExistente = Array.from(main.querySelectorAll("section")).find((sec) => {
            const encabezado = sec.querySelector("h3");
            return encabezado && encabezado.textContent.trim() === "Mapa dinámico";
        });
        if (seccionExistente) {
            seccionExistente.remove();
        }

        const seccion = document.createElement("section");
        const h3 = document.createElement("h3");
        h3.textContent = "Mapa dinámico";
        const p = document.createElement("p");
        p.textContent = mensaje;
        seccion.appendChild(h3);
        seccion.appendChild(p);
        main.appendChild(seccion);
    }

    /**
     * Analiza el contenido KML y extrae el punto de salida, los marcadores y los puntos del recorrido.
     * @param {string} [contenidoKML=this.xml] Cadena XML con el contenido del archivo KML.
     * @returns {{salida: Object|null, puntos_kml: Array<Object>}|null} Objeto con la salida y lista de puntos o null si no hay contenido.
     */
    procesarArchivoKML(contenidoKML = this.xml) {
        if (!contenidoKML) {
            return null;
        }

        const parser = new DOMParser();
        const kmlDoc = parser.parseFromString(contenidoKML, "application/xml");

        if (!kmlDoc || kmlDoc.querySelector("parsererror")) {
            throw new Error("El archivo KML no es un documento XML válido.");
        }

        this.#kmlDoc = kmlDoc;
        this.puntos_kml = [];
        this.salida = null;
        this.#marcadores_kml = [];

        const placemarks = this.#kmlDoc.getElementsByTagName("Placemark");
        for (const placemark of placemarks) {
            const nombreEl = placemark.getElementsByTagName("name")[0];
            const descEl = placemark.getElementsByTagName("description")[0];
            const nombre = nombreEl ? nombreEl.textContent.trim() : "";
            const descripcion = descEl ? descEl.textContent.trim() : "";

            const puntoEl = placemark.getElementsByTagName("Point")[0];
            if (puntoEl) {
                const coordsEl = puntoEl.getElementsByTagName("coordinates")[0];
                if (coordsEl) {
                    const partes = coordsEl.textContent.trim().split(",");
                    const longitud = Number.parseFloat(partes[0]);
                    const latitud = Number.parseFloat(partes[1]);
                    const altitud = partes.length > 2 ? Number.parseFloat(partes[2]) : 0;

                    if (!Number.isNaN(latitud) && !Number.isNaN(longitud)) {
                        const punto = { nombre, descripcion, latitud, longitud, altitud };
                        this.#marcadores_kml.push(punto);
                        if (!this.salida && nombre.toLowerCase().includes("salida")) {
                            this.salida = punto;
                        }
                    }
                }
            }

            const lineaEl = placemark.getElementsByTagName("LineString")[0];
            if (lineaEl) {
                const coordsEl = lineaEl.getElementsByTagName("coordinates")[0];
                if (coordsEl) {
                    const pares = coordsEl.textContent.trim().split(/\s+/);
                    for (const par of pares) {
                        const partes = par.split(",");
                        const longitud = Number.parseFloat(partes[0]);
                        const latitud = Number.parseFloat(partes[1]);
                        const altitud = partes.length > 2 ? Number.parseFloat(partes[2]) : 0;
                        if (!Number.isNaN(latitud) && !Number.isNaN(longitud)) {
                            this.puntos_kml.push({ latitud, longitud, altitud });
                        }
                    }
                }
            }
        }

        if (this.puntos_kml.length === 0 && this.#marcadores_kml.length > 0) {
            this.puntos_kml = this.#marcadores_kml.map(({ latitud, longitud, altitud }) => ({
                latitud,
                longitud,
                altitud
            }));
        }

        if (!this.salida) {
            if (this.#marcadores_kml.length > 0) {
                this.salida = this.#marcadores_kml[0];
            } else if (this.puntos_kml.length > 0) {
                this.salida = {
                    nombre: "Salida",
                    descripcion: "Punto de salida de la etapa",
                    ...this.puntos_kml[0]
                };
            }
        }

        return {
            salida: this.salida,
            puntos_kml: this.puntos_kml
        };
    }

    /**
     * Crea la sección del mapa dinámico debajo de la altimetría y dibuja la ruta y el marcador de salida con Leaflet.
     * @returns {Object|null} Capa L.FeatureGroup añadida al mapa o null si no se pudo renderizar.
     */
    insertarCapaKML() {
        if (typeof L === "undefined") {
            console.error("La biblioteca Leaflet no está cargada.");
            return null;
        }

        if (typeof document === "undefined") {
            return null;
        }

        if (!this.puntos_kml.length && !this.salida) {
            return null;
        }

        this.destruirMapa();

        const main = document.querySelector("main") || document.body;

        const seccionExistente = Array.from(main.querySelectorAll("section")).find((sec) => {
            const encabezado = sec.querySelector("h3");
            return encabezado && encabezado.textContent.trim() === "Mapa dinámico";
        });
        if (seccionExistente) {
            seccionExistente.remove();
        }

        const seccion = document.createElement("section");

        const h3 = document.createElement("h3");
        h3.textContent = "Mapa dinámico";
        seccion.appendChild(h3);

        const divMapa = document.createElement("div");
        seccion.appendChild(divMapa);

        const seccionAltimetria = Array.from(main.querySelectorAll("section")).find((sec) => {
            const encabezado = sec.querySelector("h3");
            return encabezado && encabezado.textContent.trim() === "Altimetría";
        });

        if (seccionAltimetria) {
            seccionAltimetria.insertAdjacentElement("afterend", seccion);
        } else {
            main.appendChild(seccion);
        }

        const centro = this.salida
            ? [this.salida.latitud, this.salida.longitud]
            : [this.puntos_kml[0].latitud, this.puntos_kml[0].longitud];

        this.#mapa = L.map(divMapa).setView(centro, 8);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(this.#mapa);

        const capa = L.featureGroup();

        if (this.puntos_kml.length > 0) {
            const coordenadasRuta = this.puntos_kml.map((p) => [p.latitud, p.longitud]);
            L.polyline(coordenadasRuta, {
                color: "#d62828",
                weight: 4,
                opacity: 0.9
            }).addTo(capa);
        }

        if (this.salida) {
            const marcadorSalida = L.marker([this.salida.latitud, this.salida.longitud]);
            const textoPopup = this.salida.descripcion
                ? `${this.salida.nombre} - ${this.salida.descripcion}`
                : (this.salida.nombre || "Salida");
            marcadorSalida.bindPopup(textoPopup);
            marcadorSalida.addTo(capa);
        }

        capa.addTo(this.#mapa);
        this.#capaKML = capa;

        return this.#capaKML;
    }
}

const etapa = new Etapa();
