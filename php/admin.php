<?php
declare(strict_types=1);

require_once 'controladorAdmin.php';

$controlador = new ControladorAdmin();
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE html>
<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="Alejandro Fernández García" />
    <meta name="description" content="Documento admin.php del proyecto LaVuelta2026 - Administración de la base de datos" />
    <meta name="keywords" content="La Vuelta 2026, administración, base de datos, gestión" />

    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <!-- Enlace al icono -->
    <link rel="icon" href="../multimedia/favicon.ico" />

    <!-- Enlace a las hojas de estilo -->
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css" />

    <!-- Enlace al script del menú adaptativo -->
    <script src="../js/menu.js" defer></script>
    <!-- Enlace al script del buscador -->
    <script src="../js/buscador.js" defer></script>
</head>

<body>
    <header>
        <h1><a href="../index.html" title="Página principal de LaVuelta2026">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="../index.html" title="Página principal de LaVuelta2026">Inicio</a>
            <a href="../ciclista.html" title="Información sobre el ciclista">Ciclista</a>
            <a href="../equipo.html" title="Información sobre el equipo">Equipo</a>
            <a href="../etapa.html" title="Información sobre la etapa">Etapa</a>
            <a href="../meteorologia.html" title="Información meteorológica">Meteorología</a>
            <a href="../clasificaciones.php" title="Clasificaciones de la carrera">Clasificaciones</a>
            <a href="../juegos.html" title="Juegos interactivos de la carrera">Juegos</a>
            <a href="../ayuda.html" title="Ayuda sobre la navegación del sitio">Ayuda</a>
        </nav>
    </header>
    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda">
                <img src="../multimedia/buscador.png" alt="icono lupa" width="16" height="16" />
            </label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="admin.php" title="Acceso a la zona de administración" aria-current="page">
            <img src="../multimedia/admin.png" alt="icono admin" width="16" height="16" />
            Admin
        </a>
    </div>
    <nav aria-label="migas">
        <ol>
            <li><a href="../index.html">Inicio</a></li>
            <li>&gt;&gt;</li>
            <li>Admin</li>
        </ol>
    </nav>
    <main>
        <?= $contenidoMain ?>
    </main>

    <footer>
        <p>Alejandro Fernández García</p>
        <address>
            <a href="mailto:UO295813@uniovi.es">UO295813@uniovi.es</a>
        </address>
    </footer>
</body>
</html>
