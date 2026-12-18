"use strict";

class Ciudad {
    /**
     * Crea una instancia de Ciudad con sus datos básicos y configuración de consulta a OpenWeatherMap.
     * @param {string} nombre Nombre de la ciudad.
     * @param {string} pais País al que pertenece la ciudad.
     * @param {string} gentilicio Gentilicio de los habitantes de la ciudad.
     */
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = null;
        this.coordenadas = null;

        this.apikey = "47b790fd0fc41878c80c57c9846132cb";
        this.tipo = "&mode=xml";
        this.unidades = "&units=metric";
        this.idioma = "&lang=es";
        this.url = "";
        this.datosXML = null;
        this.meteorologia = null;
    }

    /**
     * Asigna los atributos secundarios de población y coordenadas geográficas de la ciudad.
     * @param {number|string} [poblacion=20291] Número de habitantes de la ciudad.
     * @param {{latitud: number, longitud: number}|string} [coordenadas={ latitud: 39.588701, longitud: -0.319709 }] Coordenadas geográficas de la ciudad.
     * @returns {void}
     */
    rellenarAtributos(poblacion = 20291, coordenadas = { latitud: 39.588701, longitud: -0.319709 }) {
        this.poblacion = poblacion;
        this.coordenadas = coordenadas;
    }

    /**
     * Devuelve el nombre de la ciudad.
     * @returns {string} Nombre de la ciudad.
     */
    getCiudad() {
        return this.nombre;
    }

    /**
     * Devuelve el país de la ciudad.
     * @returns {string} País de la ciudad.
     */
    getPais() {
        return this.pais;
    }

    /**
     * Devuelve la información secundaria de la ciudad (gentilicio y población) como cadena HTML de lista no ordenada.
     * @returns {string} Cadena HTML con el elemento <ul> de información secundaria.
     */
    getInformacionSecundaria() {
        const poblacionTexto = typeof this.poblacion === "number"
            ? `${this.poblacion} habitantes`
            : this.poblacion;

        return `<ul><li>Gentilicio: ${this.gentilicio}</li><li>Población: ${poblacionTexto}</li></ul>`;
    }

    /**
     * Inserta en el documento un párrafo con las coordenadas geográficas de la ciudad.
     * @returns {void}
     */
    escribeCoordenadas() {
        let seccion = document.querySelector("main section") || document.querySelector("section");
        if (!seccion) {
            seccion = document.createElement("section");
            const contenedor = document.querySelector("main") || document.body;
            contenedor.appendChild(seccion);
        }

        const parrafo = document.createElement("p");
        if (typeof this.coordenadas === "object" && this.coordenadas !== null) {
            parrafo.textContent = `Coordenadas: Latitud ${this.coordenadas.latitud}, Longitud ${this.coordenadas.longitud}`;
        } else {
            parrafo.textContent = `Coordenadas: ${this.coordenadas}`;
        }

        seccion.appendChild(parrafo);
    }

    /**
     * Consulta la API de OpenWeatherMap en formato XML mediante jQuery AJAX y muestra los datos meteorológicos.
     * @param {Function} [callback] Función opcional a ejecutar con el documento XML recibido.
     * @returns {Object} Objeto jqXHR devuelto por $.ajax.
     */
    getMeteorologia(callback) {
        let url;
        if (this.coordenadas && this.coordenadas.latitud !== null && this.coordenadas.latitud !== undefined && this.coordenadas.longitud !== null && this.coordenadas.longitud !== undefined) {
            url = `https://api.openweathermap.org/data/2.5/weather?lat=${this.coordenadas.latitud}&lon=${this.coordenadas.longitud}${this.tipo}${this.unidades}${this.idioma}&APPID=${this.apikey}`;
        } else {
            url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(this.nombre)}${this.tipo}${this.unidades}${this.idioma}&APPID=${this.apikey}`;
        }

        this.url = url;

        return $.ajax({
            dataType: "xml",
            url: url,
            method: "GET",
            success: (datos) => {
                this.datosXML = datos;

                this.procesarXML(datos);

                this.mostrarMeteorologia();

                if (typeof callback === "function") {
                    callback(datos);
                }
            },
            error: (jqXHR, textStatus, errorThrown) => {
                console.error("Error al obtener la información meteorológica en XML:", textStatus, errorThrown);
                this.mostrarErrorMeteorologia("No se ha podido obtener la información meteorológica desde OpenWeatherMap.");
            }
        });
    }

    /**
     * Muestra un mensaje de error en la sección meteorológica si falla la petición a OpenWeatherMap.
     * @param {string} mensaje Texto del error a mostrar.
     * @returns {void}
     */
    mostrarErrorMeteorologia(mensaje) {
        if (typeof $ === "undefined") {
            return;
        }

        let $seccion = $("main section").filter(function () {
            return $(this).find("h3").text().includes("El tiempo meteorológico hoy");
        });

        if ($seccion.length === 0) {
            $seccion = $("<section></section>");
            const $contenedor = $("main").length ? $("main") : $("body");
            $contenedor.append($seccion);
        } else {
            $seccion.empty();
        }

        $seccion.append($("<h3></h3>").text("El tiempo meteorológico hoy"));
        $seccion.append($("<p></p>").text(mensaje));
    }

    /**
     * Extrae los parámetros meteorológicos del documento XML de OpenWeatherMap y los almacena en el objeto.
     * @param {XMLDocument} [datosXML] Documento XML devuelto por OpenWeatherMap.
     * @returns {Object|null} Objeto con los datos meteorológicos procesados o null si no hay XML.
     */
    procesarXML(datosXML) {
        const datos = datosXML || this.datosXML;
        if (!datos) {
            console.error("No se ha proporcionado un objeto XML para procesar.");
            return null;
        }

        const temperatura = $("temperature", datos).attr("value");
        const temperaturaUnit = $("temperature", datos).attr("unit") || "celsius";
        const sensacionTermica = $("feels_like", datos).attr("value");
        const humedad = $("humidity", datos).attr("value");
        const humedadUnit = $("humidity", datos).attr("unit") || "%";
        const presion = $("pressure", datos).attr("value");
        const presionUnit = $("pressure", datos).attr("unit") || "hPa";
        const velocidadViento = $("speed", datos).attr("value");
        const nombreViento = $("speed", datos).attr("name");
        const direccionViento = $("direction", datos).attr("value");
        const codigoViento = $("direction", datos).attr("code");
        const nombreDireccionViento = $("direction", datos).attr("name");

        const amanecer = $("sun", datos).attr("rise");
        const oscurecer = $("sun", datos).attr("set");

        const formatearHoraUTC = (cadenaFecha) => {
            if (!cadenaFecha) {
                return "No disponible";
            }
            const fechaISO = /(?:Z|[+-]\d{2}:\d{2})$/.test(cadenaFecha)
                ? cadenaFecha
                : `${cadenaFecha}Z`;
            const fecha = new Date(fechaISO);
            return Number.isNaN(fecha.getTime())
                ? cadenaFecha
                : fecha.toLocaleTimeString("es-ES");
        };

        const amanecerLocal = formatearHoraUTC(amanecer);
        const oscurecerLocal = formatearHoraUTC(oscurecer);

        const icono = $("weather", datos).attr("icon");
        const descripcion = $("weather", datos).attr("value");

        this.meteorologia = {
            temperatura: temperatura,
            temperaturaUnit: temperaturaUnit,
            sensacionTermica: sensacionTermica,
            humedad: humedad,
            humedadUnit: humedadUnit,
            presion: presion,
            presionUnit: presionUnit,
            velocidadViento: velocidadViento,
            nombreViento: nombreViento,
            direccionViento: direccionViento,
            codigoViento: codigoViento,
            nombreDireccionViento: nombreDireccionViento,
            horaSalidaSol: amanecerLocal,
            horaPuestaSol: oscurecerLocal,
            amanecerUTC: amanecer,
            puestaSolUTC: oscurecer,
            icono: icono,
            descripcion: descripcion
        };

        return this.meteorologia;
    }

    /**
     * Genera o actualiza la sección meteorológica del DOM con el icono del tiempo y la lista de parámetros.
     * @returns {Object|null} Objeto jQuery de la sección insertada o actualizada, o null si no hay datos.
     */
    mostrarMeteorologia() {
        if (!this.meteorologia) {
            if (this.datosXML) {
                this.procesarXML(this.datosXML);
            } else {
                return null;
            }
        }

        const m = this.meteorologia;
        if (!m) {
            return null;
        }

        const ahora = new Date();
        const dia = String(ahora.getDate()).padStart(2, "0");
        const mes = String(ahora.getMonth() + 1).padStart(2, "0");
        const anio = ahora.getFullYear();
        const fechaFormateada = `${dia}/${mes}/${anio}`;

        let $seccion = $("main section").filter(function () {
            return $(this).find("h3").text().includes("El tiempo meteorológico hoy");
        });

        if ($seccion.length === 0) {
            $seccion = $("<section></section>");
            const $contenedor = $("main").length ? $("main") : $("body");
            $contenedor.append($seccion);
        } else {
            $seccion.empty();
        }

        const $h3 = $("<h3></h3>").text(`El tiempo meteorológico hoy (${fechaFormateada})`);

        const rutaIcono = m.icono
            ? `https://openweathermap.org/img/wn/${m.icono}@2x.png`
            : "";
        const $imgIcono = $("<img>").attr({
            src: rutaIcono,
            alt: m.descripcion || "Icono del tiempo meteorológico"
        });

        const $ul = $("<ul></ul>");
        const unidadTemp = m.temperaturaUnit === "celsius" ? "°C" : (m.temperaturaUnit || "°C");

        $ul.append($("<li></li>").text(`Temperatura actual: ${m.temperatura ?? "No disponible"} ${unidadTemp}`));
        $ul.append($("<li></li>").text(`Sensación térmica: ${m.sensacionTermica ?? "No disponible"} ${unidadTemp}`));
        $ul.append($("<li></li>").text(`Humedad: ${m.humedad ?? "No disponible"} ${m.humedadUnit || "%"}`));
        $ul.append($("<li></li>").text(`Presión atmosférica: ${m.presion ?? "No disponible"} ${m.presionUnit || "hPa"}`));
        $ul.append($("<li></li>").text(`Velocidad del viento: ${m.velocidadViento ?? "No disponible"} m/s`));

        let direccionTexto = m.direccionViento !== undefined && m.direccionViento !== null
            ? `${m.direccionViento}°`
            : "No disponible";
        if (m.nombreDireccionViento || m.codigoViento) {
            direccionTexto += ` (${m.nombreDireccionViento || m.codigoViento})`;
        }
        $ul.append($("<li></li>").text(`Dirección del viento: ${direccionTexto}`));
        $ul.append($("<li></li>").text(`Hora de salida del sol: ${m.horaSalidaSol ?? "No disponible"}`));
        $ul.append($("<li></li>").text(`Hora de puesta del sol: ${m.horaPuestaSol ?? "No disponible"}`));

        $seccion.append($h3);
        if (rutaIcono) {
            $seccion.append($imgIcono);
        }
        $seccion.append($ul);

        return $seccion;
    }

    /**
     * Alias de mostrarMeteorologia() para mostrar los datos procesados del XML.
     * @returns {Object|null} Objeto jQuery de la sección meteorológica o null si no hay datos.
     */
    mostrarXML() {
        return this.mostrarMeteorologia();
    }

    /**
     * Inserta en el DOM la sección con los datos descriptivos de la localidad de salida.
     * @returns {void}
     */
    mostrarInformacion() {
        if (typeof $ === "undefined" || typeof document === "undefined") {
            return;
        }

        const $seccionCiudad = $("main section").filter(function () {
            return $(this).find("h3").text().includes("Puçol") || $(this).find("h3").text().includes("localidad de salida");
        });

        if ($seccionCiudad.length === 0) {
            const $secCiudad = $("<section></section>");
            const $h3Ciudad = $("<h3></h3>").text(`Datos de la localidad de salida: ${this.getCiudad()} (${this.getPais()})`);
            $secCiudad.append($h3Ciudad);
            $secCiudad.append(this.getInformacionSecundaria());
            const $h2Meteo = $("main h2").first();
            if ($h2Meteo.length > 0) {
                $h2Meteo.after($secCiudad);
            } else {
                $("main").append($secCiudad);
            }

            if (this.coordenadas) {
                this.escribeCoordenadas();
            }
        }
    }

    /**
     * Inicializa la visualización de la información de la ciudad y la consulta meteorológica al cargar el DOM.
     * @returns {void}
     */
    inicializar() {
        if (typeof $ !== "undefined" && typeof document !== "undefined") {
            $(document).ready(() => {
                if ($("main").length && ($("main h2").text().toLowerCase().includes("meteo") || (window.location && window.location.pathname.includes("meteorologia")))) {
                    this.mostrarInformacion();
                    this.getMeteorologia();
                }
            });
        }
    }
}

const ciudad = new Ciudad("Puçol", "España", "Puzolense");
ciudad.rellenarAtributos();
ciudad.inicializar();
