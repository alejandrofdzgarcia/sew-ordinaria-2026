<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    public function crearBaseDatos(): string
    {
        $conexion = null;

        try {
            $sql = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            if (!$conexion->multi_query($sql)) {
                throw new Exception($conexion->error);
            }

            do {
                if ($resultado = $conexion->store_result()) {
                    $resultado->free();
                }
            } while ($conexion->more_results() && $conexion->next_result());

            if ($conexion->errno !== 0) {
                throw new Exception($conexion->error);
            }

            return "Base de datos '{$this->database}' y sus tablas creadas correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error MySQL al crear la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    public function borrarBaseDatos(): string
    {
        $conexion = null;

        try {
            $sql = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            if (!$conexion->multi_query($sql)) {
                throw new Exception($conexion->error);
            }

            do {
                if ($resultado = $conexion->store_result()) {
                    $resultado->free();
                }
            } while ($conexion->more_results() && $conexion->next_result());

            if ($conexion->errno !== 0) {
                throw new Exception($conexion->error);
            }

            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error MySQL al borrar la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }
    
    public function inicializarBaseDatos(): string
    {
        $conexion = null;

        try {
            $sql = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            if (!$conexion->multi_query($sql)) {
                throw new Exception($conexion->error);
            }

            do {
                if ($resultado = $conexion->store_result()) {
                    $resultado->free();
                }
            } while ($conexion->more_results() && $conexion->next_result());

            if ($conexion->errno !== 0) {
                throw new Exception($conexion->error);
            }

            return "Todas las tablas de la base de datos '{$this->database}' han sido vaciadas correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error MySQL al reinicializar la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                try {
                    while ($conexion->more_results() && $conexion->next_result()) {
                        if ($res = $conexion->store_result()) {
                            $res->free();
                        }
                    }
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1;");
                } catch (Exception $e) {
                    /* Ignorar si la conexión ya no permite reactivar las claves foráneas */
                }
                $conexion->close();
            }
        }
    }
    
    public function cargarCSV(): string
    {
        $conexion = null;
        $stmt = null;
        $archivo = null;

        try {
            $rutaCSV = __DIR__ . "/etapas.csv";
            if (!file_exists($rutaCSV)) {
                throw new Exception("No se encuentra el archivo 'etapas.csv'.");
            }

            $sql = $this->leerScriptSQL("insertarEtapa.sql");
            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);

            $archivo = fopen($rutaCSV, "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo 'etapas.csv'.");
            }

            /* Saltar la línea de cabecera del CSV */
            fgetcsv($archivo, 0, ";", '"', "\\");

            $insertadas = 0;
            while (($fila = fgetcsv($archivo, 0, ";", '"', "\\")) !== false) {
                if (count($fila) < 5 || trim($fila[0]) === "") {
                    continue;
                }

                $numEtapa = (int) trim($fila[0]);
                $fecha = trim($fila[1]);
                $salida = trim($fila[2]);
                $llegada = trim($fila[3]);
                $kilometros = (float) str_replace(",", ".", trim(str_ireplace("km", "", $fila[4])));

                $stmt->bind_param("isssd", $numEtapa, $fecha, $salida, $llegada, $kilometros);
                $stmt->execute();
                $insertadas++;
            }

            return "Se han cargado correctamente $insertadas etapas desde etapas.csv.";
        } catch (mysqli_sql_exception $e) {
            return "Error MySQL al cargar el archivo CSV de etapas: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar el archivo CSV de etapas: " . $e->getMessage();
        } finally {
            if (is_resource($archivo)) {
                fclose($archivo);
            }
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    public function cargarJSON(): string
    {
        $conexion = null;
        $stmtEquipo = null;
        $stmtCorredor = null;

        try {
            $rutaJSON = __DIR__ . "/../js/lavuelta.json";
            if (!file_exists($rutaJSON)) {
                throw new Exception("No se encuentra el archivo 'js/lavuelta.json'.");
            }

            $contenido = file_get_contents($rutaJSON);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo 'js/lavuelta.json'.");
            }

            $datos = json_decode($contenido, true);
            if (json_last_error() !== JSON_ERROR_NONE || !is_array($datos) || !isset($datos["equipos"]) || !is_array($datos["equipos"])) {
                throw new Exception("El archivo 'lavuelta.json' no tiene un formato JSON válido.");
            }

            $sqlEquipo = $this->leerScriptSQL("insertarEquipo.sql");
            $sqlCorredor = $this->leerScriptSQL("insertarCorredor.sql");

            $conexion = $this->conectarBaseDatos();
            $stmtEquipo = $conexion->prepare($sqlEquipo);
            $stmtCorredor = $conexion->prepare($sqlCorredor);

            $idEquipo = 0;
            $equiposInsertados = 0;
            $corredoresInsertados = 0;

            foreach ($datos["equipos"] as $equipo) {
                $idEquipo++;
                $codigoUCI = trim((string) ($equipo["codigo_uci"] ?? ""));
                $nombreEquipo = trim((string) ($equipo["nombre"] ?? ""));

                $stmtEquipo->bind_param("iss", $idEquipo, $codigoUCI, $nombreEquipo);
                $stmtEquipo->execute();
                $equiposInsertados++;

                $corredores = $equipo["corredores"] ?? [];
                foreach ($corredores as $corredor) {
                    $dorsal = (int) ($corredor["dorsal"] ?? 0);
                    $nombreCorredor = trim(((string) ($corredor["nombre"] ?? "")) . " " . ((string) ($corredor["apellidos"] ?? "")));
                    $nacionalidad = trim((string) ($corredor["nacionalidad_codigo"] ?? ""));

                    $stmtCorredor->bind_param("issi", $dorsal, $nombreCorredor, $nacionalidad, $idEquipo);
                    $stmtCorredor->execute();
                    $corredoresInsertados++;
                }
            }

            return "Se han cargado correctamente $equiposInsertados equipos y $corredoresInsertados corredores desde lavuelta.json.";
        } catch (mysqli_sql_exception $e) {
            return "Error MySQL al cargar el archivo JSON de equipos y corredores: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar el archivo JSON de equipos y corredores: " . $e->getMessage();
        } finally {
            if ($stmtCorredor instanceof mysqli_stmt) {
                $stmtCorredor->close();
            }
            if ($stmtEquipo instanceof mysqli_stmt) {
                $stmtEquipo->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    public function cargarXML(): string
    {
        $conexion = null;
        $stmt = null;

        try {
            $rutaXML = __DIR__ . "/abandonos.xml";
            if (!file_exists($rutaXML)) {
                throw new Exception("No se encuentra el archivo 'abandonos.xml'.");
            }

            $contenido = file_get_contents($rutaXML);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo 'abandonos.xml'.");
            }

            $xml = new SimpleXMLElement($contenido);
            $sql = $this->leerScriptSQL("insertarAbandono.sql");

            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);

            $insertados = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];

                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);

                    $stmt->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $stmt->execute();
                    $insertados++;
                }
            }

            return "Se han cargado correctamente $insertados abandonos desde abandonos.xml.";
        } catch (mysqli_sql_exception $e) {
            return "Error MySQL al cargar el archivo XML de abandonos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar el archivo XML de abandonos: " . $e->getMessage();
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $archivo = null;
            $corredores = [];

            try {
                $rutaCSV = __DIR__ . "/etapa21.csv";
                if (!file_exists($rutaCSV)) {
                    throw new Exception("No se encuentra el archivo 'etapa21.csv'.");
                }

                $archivo = fopen($rutaCSV, "r");
                if ($archivo === false) {
                    throw new Exception("No se pudo abrir el archivo 'etapa21.csv'.");
                }

                /* Saltar la línea de cabecera del CSV */
                fgetcsv($archivo, 0, ";", '"', "\\");

                while (($fila = fgetcsv($archivo, 0, ";", '"', "\\")) !== false) {
                    if (count($fila) < 8 || trim($fila[2]) === "") {
                        continue;
                    }

                    $corredores[] = new Corredor(
                        trim($fila[0]),
                        trim($fila[1]),
                        trim($fila[2]),
                        trim($fila[3]),
                        trim($fila[4]),
                        trim($fila[5]),
                        trim($fila[6]),
                        trim($fila[7])
                    );
                }

                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer 'etapa21.csv': " . $e->getMessage());
            } finally {
                if (is_resource($archivo)) {
                    fclose($archivo);
                }
            }
        }

        $url = $this->urlBaseEtapa . $numEtapa;
        $scraper = new ScraperVuelta($url);
        return $scraper->procesar();
    }

    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(300);

        $conexion = null;
        $stmt = null;

        try {
            if ($etapa < 1 || $etapa > 21) {
                throw new Exception("El número de etapa debe estar comprendido entre 1 y 21.");
            }

            $sqlVaciar = $this->leerScriptSQL("vaciarClasificacionEtapa.sql");
            $sqlInsertar = $this->leerScriptSQL("insertarClasificacionEtapa.sql");

            $conexion = $this->conectarBaseDatos();
            $conexion->query($sqlVaciar);
            $stmt = $conexion->prepare($sqlInsertar);

            $totalRegistros = 0;

            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    $posicion = (int) $corredor->puesto;

                    /* Omitir registros vacíos (p. ej., etapas sin clasificación publicada como la etapa 3) */
                    if ($dorsal <= 0 || $posicion <= 0) {
                        continue;
                    }

                    $tiempoSegundos = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacionSegundos = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacionSegundos = $this->tiempoEnSegundos($corredor->penalizacion);

                    $stmt->bind_param(
                        "iiiiii",
                        $numEtapa,
                        $dorsal,
                        $posicion,
                        $tiempoSegundos,
                        $bonificacionSegundos,
                        $penalizacionSegundos
                    );
                    $stmt->execute();
                    $totalRegistros++;
                }
            }

            return "Se han cargado correctamente $totalRegistros registros de clasificación hasta la etapa $etapa.";
        } catch (mysqli_sql_exception $e) {
            return "Error MySQL al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }
    
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;

        try {
            $conexion = $this->conectarBaseDatos();
            $sqlUltima = $this->leerScriptSQL("consultarUltimaEtapa.sql");
            $resultado = $conexion->query($sqlUltima);
            $fila = $resultado->fetch_assoc();
            $resultado->free();

            $etapaActual = ($fila && $fila['ultima'] !== null) ? (int) $fila['ultima'] : 0;

            if ($etapaActual === 0) {
                return [
                    'etapaActual' => 0,
                    'infoEtapa'   => '',
                    'etapa'       => [],
                    'general'     => [],
                    'equipos'     => []
                ];
            }

            return [
                'etapaActual' => $etapaActual,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $etapaActual),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $etapaActual),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $etapaActual),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $etapaActual)
            ];
        } catch (mysqli_sql_exception $e) {
            throw new Exception("Error MySQL al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $stmt = null;

        try {
            $sql = $this->leerScriptSQL("consultarInfoEtapa.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $etapa);
            $stmt->execute();

            $resultado = $stmt->get_result();
            $fila = $resultado->fetch_assoc();
            $resultado->free();

            if (!$fila) {
                return "";
            }

            $fechaObj = DateTime::createFromFormat("Y-m-d", (string) $fila["fecha"]);
            $fechaFormateada = $fechaObj ? $fechaObj->format("d/m/Y") : (string) $fila["fecha"];

            return "{$fila['salida']} > {$fila['llegada']} - {$fechaFormateada}";
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $stmt = null;

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionEtapa.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $etapa);
            $stmt->execute();

            $resultado = $stmt->get_result();
            $clasificacion = [];

            while ($fila = $resultado->fetch_assoc()) {
                $clasificacion[] = [
                    'posicion' => (int) $fila['posicion'],
                    'dorsal' => (int) $fila['dorsal'],
                    'ciclista' => (string) $fila['ciclista'],
                    'nacionalidad' => (string) $fila['nacionalidad'],
                    'equipo' => (string) $fila['equipo'],
                    'tiempo' => (string) $fila['tiempo']
                ];
            }

            $resultado->free();
            return $clasificacion;
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $stmt = null;

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionGeneral.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $stmt->execute();

            $resultado = $stmt->get_result();
            $clasificacion = [];
            $posicion = 1;

            while ($fila = $resultado->fetch_assoc()) {
                $clasificacion[] = [
                    'posicion' => $posicion++,
                    'dorsal' => (int) $fila['dorsal'],
                    'ciclista' => (string) $fila['ciclista'],
                    'nacionalidad' => (string) $fila['nacionalidad'],
                    'equipo' => (string) $fila['equipo'],
                    'tiempo' => (string) $fila['tiempo_total']
                ];
            }

            $resultado->free();
            return $clasificacion;
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $stmt = null;

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionEquipos.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $hastaEtapa);
            $stmt->execute();

            $resultado = $stmt->get_result();

            $tiemposPorEtapaEquipo = [];
            $infoEquipos = [];

            while ($fila = $resultado->fetch_assoc()) {
                $etapa = (int) $fila['etapa'];
                $idEquipo = (int) $fila['id_equipo'];

                if (!isset($infoEquipos[$idEquipo])) {
                    $infoEquipos[$idEquipo] = [
                        'codigo_uci' => (string) $fila['codigo_uci'],
                        'equipo' => (string) $fila['equipo']
                    ];
                }

                $tiemposPorEtapaEquipo[$etapa][$idEquipo][] = (int) $fila['tiempo_segundos'];
            }

            $resultado->free();

            $totalesPorEquipo = [];

            foreach ($tiemposPorEtapaEquipo as $equiposEtapa) {
                foreach ($equiposEtapa as $idEquipo => $tiempos) {
                    sort($tiempos, SORT_NUMERIC);
                    $tresMejores = array_slice($tiempos, 0, 3);
                    $sumaEtapa = array_sum($tresMejores);

                    if (!isset($totalesPorEquipo[$idEquipo])) {
                        $totalesPorEquipo[$idEquipo] = 0;
                    }
                    $totalesPorEquipo[$idEquipo] += $sumaEtapa;
                }
            }

            asort($totalesPorEquipo, SORT_NUMERIC);

            $clasificacion = [];
            $posicion = 1;

            foreach ($totalesPorEquipo as $idEquipo => $totalSegundos) {
                $horas = intdiv($totalSegundos, 3600);
                $minutos = intdiv($totalSegundos % 3600, 60);
                $segundos = $totalSegundos % 60;
                $tiempoFormateado = sprintf("%02d:%02d:%02d", $horas, $minutos, $segundos);

                $clasificacion[] = [
                    'posicion' => $posicion++,
                    'codigo_uci' => $infoEquipos[$idEquipo]['codigo_uci'],
                    'equipo' => $infoEquipos[$idEquipo]['equipo'],
                    'tiempo' => $tiempoFormateado
                ];
            }

            return $clasificacion;
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
