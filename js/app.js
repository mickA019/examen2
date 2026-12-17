// Almacenamiento interno (sin tablas visibles en el HTML)
const ciudades = [];
const conexiones = [];
const tablaConexiones = {}; // Tabla interna [origen][destino] = km
let modoBloqueado = false;

// Referencias a elementos del DOM
const inputCantidad = document.getElementById("cantidad");
const labelCiudad = document.getElementById("labelCiudad");
const inputCiudad = document.getElementById("ciudad");
const btnAgregar = document.getElementById("btnAgregar");

const conOrigen = document.getElementById("conOrigen");
const conDestino = document.getElementById("conDestino");
const inputKm = document.getElementById("kilometros");
const btnGuardarCon = document.getElementById("btnGuardarCon");
const btnTerminar = document.getElementById("btnTerminar");

const seccionMejorRuta = document.getElementById("seccionMejorRuta");
const busOrigen = document.getElementById("busOrigen");
const busDestino = document.getElementById("busDestino");
const btnCalcular = document.getElementById("btnCalcular");

const seccionResultados = document.getElementById("seccionResultados");
const lblOrigen = document.getElementById("lblOrigen");
const lblDestino = document.getElementById("lblDestino");
const resDirecta = document.getElementById("resDirecta");
const kmDirecta = document.getElementById("kmDirecta");
const resIntermedia = document.getElementById("resIntermedia");
const kmIntermedia = document.getElementById("kmIntermedia");
const posiblesRutas = document.getElementById("posiblesRutas");
const lblConveniente = document.getElementById("lblConveniente");
const resConveniente = document.getElementById("resConveniente");
const kmConveniente = document.getElementById("kmConveniente");
const btnVerRutas = document.getElementById("btnVerRutas");
const listaRutasB = document.getElementById("listaRutasB");

// Actualiza los 4 menús desplegables con las ciudades guardadas
function actualizarSelects() {
    const selects = [conOrigen, conDestino, busOrigen, busDestino];
    selects.forEach(select => {
        select.innerHTML = '<option value=""></option>';
        ciudades.forEach(ciudad => {
            const option = document.createElement("option");
            option.value = ciudad;
            option.textContent = ciudad;
            select.appendChild(option);
        });
    });
}

// Guarda distancia en la tabla interna
function guardarEnTablaInterna(origen, destino, km) {
    if (!tablaConexiones[origen]) {
        tablaConexiones[origen] = {};
    }
    if (!tablaConexiones[destino]) {
        tablaConexiones[destino] = {};
    }
    tablaConexiones[origen][destino] = km;
    tablaConexiones[destino][origen] = km;
}

// 1. Agregar Ciudad
btnAgregar.addEventListener("click", () => {
    const textoCantidad = inputCantidad.value.trim();
    const maxCantidad = parseInt(textoCantidad, 10);
    const nombreCiudad = inputCiudad.value.trim().toUpperCase();

    if (textoCantidad !== "" && (!/^\d+$/.test(textoCantidad) || maxCantidad <= 0)) {
        alert("Ingresa un número entero válido en Cantidad.");
        return;
    }

    if (!isNaN(maxCantidad) && maxCantidad > 0 && ciudades.length >= maxCantidad) {
        alert(`Ya alcanzaste la cantidad máxima de ${maxCantidad} ciudades.`);
        inputCiudad.value = "";
        return;
    }

    if (nombreCiudad === "") {
        alert("Ingresa el nombre de la ciudad.");
        return;
    }

    if (ciudades.includes(nombreCiudad)) {
        alert(`La ciudad "${nombreCiudad}" ya está registrada.`);
        inputCiudad.value = "";
        return;
    }

    ciudades.push(nombreCiudad);
    actualizarSelects();

    labelCiudad.textContent = `Ciudad ${ciudades.length + 1}:`;
    inputCiudad.value = "";
    inputCiudad.focus();
});

// 2. Guardar Conexión en tabla interna
btnGuardarCon.addEventListener("click", () => {
    const origen = conOrigen.value;
    const destino = conDestino.value;
    const textoKm = inputKm.value.trim().replace(",", ".");
    const km = parseFloat(textoKm);

    if (!origen || !destino) {
        alert("Selecciona la ciudad de origen y destino.");
        return;
    }

    if (origen === destino) {
        alert("El origen y el destino no pueden ser la misma ciudad.");
        return;
    }

    if (textoKm === "" || !/^\d+(\.\d+)?$/.test(textoKm) || isNaN(km) || km <= 0) {
        alert("Ingresa una cantidad válida de kilómetros mayor a 0.");
        return;
    }

    const existente = conexiones.find(
        c => (c.origen === origen && c.destino === destino) || (c.origen === destino && c.destino === origen)
    );

    if (existente) {
        existente.origen = origen;
        existente.destino = destino;
        existente.km = km;
    } else {
        conexiones.push({ origen, destino, km });
    }

    guardarEnTablaInterna(origen, destino, km);

    conOrigen.value = "";
    conDestino.value = "";
    inputKm.value = "";
});

// 3. Botón Terminar (impide poner más datos y muestra Mejor Ruta)
btnTerminar.addEventListener("click", () => {
    modoBloqueado = true;
    inputCantidad.disabled = true;
    inputCiudad.disabled = true;
    btnAgregar.disabled = true;
    conOrigen.disabled = true;
    conDestino.disabled = true;
    inputKm.disabled = true;
    btnGuardarCon.disabled = true;
    btnTerminar.disabled = true;

    seccionMejorRuta.classList.remove("oculto");
    busOrigen.focus();
});

// Botón Ver rutas / Ocultar rutas para ver todas las rutas intermedias
btnVerRutas.addEventListener("click", () => {
    const estaOculta = listaRutasB.classList.contains("oculto");
    if (estaOculta) {
        listaRutasB.classList.remove("oculto");
        btnVerRutas.textContent = "Ocultar rutas";
    } else {
        listaRutasB.classList.add("oculto");
        btnVerRutas.textContent = "Ver rutas";
    }
});

// Obtiene vecinos de una ciudad desde la tabla interna
function obtenerVecinos(ciudad) {
    const vecinos = [];
    const fila = tablaConexiones[ciudad] || {};
    for (const [vecino, km] of Object.entries(fila)) {
        vecinos.push({ destino: vecino, km });
    }
    return vecinos;
}

// Algoritmo DFS para encontrar todas las rutas simples (sin ciclos)
function buscarRutasDFS(actual, destino, visitados, camino, kmAcumulados, resultados) {
    if (actual === destino) {
        resultados.push({
            camino: [...camino],
            km: kmAcumulados
        });
        return;
    }

    const vecinos = obtenerVecinos(actual);
    for (const edge of vecinos) {
        if (!visitados.has(edge.destino)) {
            visitados.add(edge.destino);
            camino.push(edge.destino);

            buscarRutasDFS(edge.destino, destino, visitados, camino, kmAcumulados + edge.km, resultados);

            camino.pop();
            visitados.delete(edge.destino);
        }
    }
}

// 4. Calcular Mejor Ruta
btnCalcular.addEventListener("click", () => {
    const origen = busOrigen.value;
    const destino = busDestino.value;

    if (!origen || !destino) {
        alert("Selecciona la ciudad de origen y destino para calcular.");
        return;
    }

    if (origen === destino) {
        alert("Selecciona dos ciudades diferentes.");
        return;
    }

    seccionResultados.classList.remove("oculto");
    lblOrigen.textContent = origen;
    lblDestino.textContent = destino;

    const todasLasRutas = [];
    buscarRutasDFS(origen, destino, new Set([origen]), [origen], 0, todasLasRutas);

    // Separar ruta directa (A) y rutas intermedias (B) ordenadas de menor a mayor km
    const rutasDirectas = todasLasRutas
        .filter(r => r.camino.length === 2)
        .sort((a, b) => a.km - b.km);

    const rutasIntermedias = todasLasRutas
        .filter(r => r.camino.length > 2)
        .sort((a, b) => a.km - b.km);

    const rutaDirecta = rutasDirectas[0] || null;
    const mejorIntermedia = rutasIntermedias[0] || null;

    // A: Ruta Directa
    if (rutaDirecta) {
        resDirecta.textContent = rutaDirecta.camino.join(" - ");
        kmDirecta.textContent = `(${rutaDirecta.km}) Km`;
    } else {
        resDirecta.textContent = "No hay ruta directa";
        kmDirecta.textContent = "(0) Km";
    }

    // B: Ruta con nodos intermedios + listado desplegable de la más corta a la más larga
    listaRutasB.innerHTML = "";
    listaRutasB.classList.add("oculto");
    btnVerRutas.textContent = "Ver rutas";

    if (mejorIntermedia) {
        resIntermedia.textContent = mejorIntermedia.camino.join(" - ");
        kmIntermedia.textContent = `(${mejorIntermedia.km}) Km`;
        posiblesRutas.textContent = `${rutasIntermedias.length} posibles rutas`;
        btnVerRutas.classList.remove("oculto");

        rutasIntermedias.forEach((ruta, idx) => {
            const item = document.createElement("div");
            item.className = "item-ruta-b";
            item.textContent = `${idx + 1}. ${ruta.camino.join(" - ")} (${ruta.km}) Km`;
            listaRutasB.appendChild(item);
        });
    } else {
        resIntermedia.textContent = "No hay rutas intermedias";
        kmIntermedia.textContent = "(0) Km";
        posiblesRutas.textContent = "0 posibles rutas";
        btnVerRutas.classList.add("oculto");
    }

    // Ruta más conveniente (siempre prioriza la ruta existente de menor km)
    if (rutaDirecta && mejorIntermedia) {
        if (rutaDirecta.km <= mejorIntermedia.km) {
            lblConveniente.textContent = "A";
            resConveniente.textContent = rutaDirecta.camino.join(" - ");
            kmConveniente.textContent = `(${rutaDirecta.km}) Km`;
        } else {
            lblConveniente.textContent = "B";
            resConveniente.textContent = mejorIntermedia.camino.join(" - ");
            kmConveniente.textContent = `(${mejorIntermedia.km}) Km`;
        }
    } else if (mejorIntermedia) {
        lblConveniente.textContent = "B";
        resConveniente.textContent = mejorIntermedia.camino.join(" - ");
        kmConveniente.textContent = `(${mejorIntermedia.km}) Km`;
    } else if (rutaDirecta) {
        lblConveniente.textContent = "A";
        resConveniente.textContent = rutaDirecta.camino.join(" - ");
        kmConveniente.textContent = `(${rutaDirecta.km}) Km`;
    } else {
        lblConveniente.textContent = "A";
        resConveniente.textContent = `${origen} - ${destino}`;
        kmConveniente.textContent = "(0) Km";
    }

    // Borrar lo seleccionado en el buscador
    busOrigen.value = "";
    busDestino.value = "";
});