let productos = [];
let editandoId = null;
let ADMIN_KEY = null;

const catalogo = document.getElementById("catalogo");
const formProducto = document.getElementById("formProducto");
const nombreInput = document.getElementById("nombre");
const categoriaInput = document.getElementById("categoria");
const precioInput = document.getElementById("precio");
const imagenInput = document.getElementById("imagen");

// Función para pedir la clave al usuario
function obtenerClave() {
    const clave = prompt("Ingresa la clave de admin:");
    if (!clave) {
        alert("Clave de admin requerida");
        throw new Error("Sin clave de admin");
    }
    return clave;
}

// Headers con autenticación (se generan dinámicamente)
function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "x-admin-key": ADMIN_KEY
    };
}

// Cargar productos
function cargarProductos() {
    fetch("/productos")
    .then(res => res.json())
    .then(data => {
        productos = data;
        mostrarProductos();
    })
    .catch(err => {
        console.error("Error al cargar productos:", err);
        alert("Error al cargar productos");
    });
}

// Mostrar productos en cards
function mostrarProductos() {
    catalogo.innerHTML = "";
    productos.forEach(p => {
        const div = document.createElement("div");
        div.classList.add("card", "admin-card");
        div.innerHTML = `
            <img src="${p.imagen || 'https://via.placeholder.com/150'}" alt="${p.nombre}">
            <div class="card-content">
                <p><strong>${p.nombre}</strong></p>
                <p>Categoría: ${p.categoria}</p>
                <p>Precio: L.${p.precio}</p>
                <button onclick="editarProducto(${p.id})">✏️ Editar</button>
                <button onclick="eliminarProducto(${p.id})">❌ Eliminar</button>
            </div>
        `;
        catalogo.appendChild(div);
    });
}

// Editar producto
function editarProducto(id) {
    const p = productos.find(x => x.id === id);
    if (!p) return;
    editandoId = id;
    nombreInput.value = p.nombre;
    categoriaInput.value = p.categoria;
    precioInput.value = p.precio;
    imagenInput.value = p.imagen || "";
}

// Eliminar producto
function eliminarProducto(id) {
    if(!confirm("¿Seguro quieres eliminar este producto?")) return;
    fetch(`/productos/${id}`, { 
        method: "DELETE",
        headers: getAuthHeaders()
    })
    .then(res => res.json())
    .then(() => cargarProductos())
    .catch(err => {
        console.error("Error al eliminar:", err);
        alert("Error al eliminar producto");
    });
}

// Agregar / actualizar producto
formProducto.addEventListener("submit", (e) => {
    e.preventDefault();
    const nuevoProducto = {
        nombre: nombreInput.value,
        categoria: categoriaInput.value,
        precio: parseFloat(precioInput.value),
        imagen: imagenInput.value || "https://via.placeholder.com/150"
    };

    if(editandoId){
        fetch(`/productos/${editandoId}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify(nuevoProducto)
        })
        .then(res => res.json())
        .then(()=>{
            editandoId = null;
            formProducto.reset();
            cargarProductos();
        })
        .catch(err => {
            console.error("Error al actualizar:", err);
            alert("Error al actualizar producto");
        });
    } else {
        fetch("/productos", {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(nuevoProducto)
        })
        .then(res => res.json())
        .then(()=>{
            formProducto.reset();
            cargarProductos();
        })
        .catch(err => {
            console.error("Error al agregar:", err);
            alert("Error al agregar producto");
        });
    }
});

// Inicializar - pedir clave una sola vez al cargar
ADMIN_KEY = obtenerClave();
cargarProductos();
