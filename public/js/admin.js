let productos = [];
let editandoId = null;
let ADMIN_KEY = null;

const catalogo = document.getElementById("catalogo");
const formProducto = document.getElementById("formProducto");
const nombreInput = document.getElementById("nombre");
const categoriaInput = document.getElementById("categoria");
const precioInput = document.getElementById("precio");
const imagenInput = document.getElementById("imagen");
const filtroCategoria = document.getElementById("filtroCategoria");
const busquedaAdmin = document.getElementById("busquedaAdmin");
const btnLimpiarFiltros = document.getElementById("btnLimpiarFiltros");
const notificacionesContainer = document.getElementById("notificaciones-container");

// Elementos de imagen
const imagenFile = document.getElementById("imagenFile");
const btnSubirImagen = document.getElementById("btnSubirImagen");
const previewImagen = document.getElementById("previewImagen");
const imgPreview = document.getElementById("imgPreview");
const imagenPlaceholder = document.getElementById("imagenPlaceholder");
const estadoImagen = document.getElementById("estadoImagen");

// Elementos de login
const loginScreen = document.getElementById("login-screen");
const adminPanel = document.getElementById("admin-panel");
const formLogin = document.getElementById("formLogin");
const passwordInput = document.getElementById("passwordInput");
const loginError = document.getElementById("loginError");

// Función para cerrar sesión
function cerrarSesion() {
    ADMIN_KEY = null;
    loginScreen.classList.remove("oculto");
    adminPanel.classList.add("oculto");
    passwordInput.value = "";
    mostrarNotificacion("Sesión cerrada", "info", 2000);
}

// Vista previa de imagen
imagenFile.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Mostrar vista previa
    const reader = new FileReader();
    reader.onload = (event) => {
        imgPreview.src = event.target.result;
        imgPreview.style.display = "block";
        imagenPlaceholder.style.display = "none";
    };
    reader.readAsDataURL(file);
});

// Subir imagen
btnSubirImagen.addEventListener("click", async () => {
    if (!imagenFile.files[0]) {
        estadoImagen.textContent = "Selecciona una imagen primero";
        estadoImagen.classList.add("error");
        return;
    }
    
    const formData = new FormData();
    formData.append("imagen", imagenFile.files[0]);
    
    console.log("Intentando subir imagen:", imagenFile.files[0].name);
    
    try {
        estadoImagen.textContent = "Subiendo...";
        estadoImagen.classList.remove("error", "exito");
        
        const res = await fetch("/upload", {
            method: "POST",
            headers: { "x-admin-key": ADMIN_KEY },
            body: formData
        });
        
        console.log("Respuesta del servidor:", res.status, res.statusText);
        
        const data = await res.json();
        console.log("Datos del servidor:", data);
        
        if (!res.ok) {
            throw new Error(data.error || "Error al subir imagen");
        }
        
        // Guardar URL en el campo oculto
        imagenInput.value = data.url;
        
        estadoImagen.textContent = "✅ Imagen subida correctamente";
        estadoImagen.classList.add("exito");
        imagenFile.value = "";
        
        // Limpiar preview después de 2 segundos
        setTimeout(() => {
            imgPreview.style.display = "none";
            imagenPlaceholder.style.display = "block";
            estadoImagen.textContent = "";
            estadoImagen.classList.remove("exito");
        }, 2000);
        
    } catch (err) {
        console.error("Error al subir imagen:", err);
        estadoImagen.textContent = `❌ ${err.message}`;
        estadoImagen.classList.add("error");
    }
});

// Función para mostrar notificaciones con estilo
function mostrarNotificacion(mensaje, tipo = 'exito', duracion = 3000) {
    const notif = document.createElement('div');
    notif.className = `notificacion notificacion-${tipo}`;
    notif.innerHTML = `
        <div class="notificacion-contenido">
            <span class="notificacion-icono">${tipo === 'exito' ? '✅' : tipo === 'error' ? '❌' : 'ℹ️'}</span>
            <span class="notificacion-texto">${mensaje}</span>
        </div>
        <button class="notificacion-cerrar" onclick="this.parentElement.remove()">×</button>
    `;
    notificacionesContainer.appendChild(notif);
    
    // Auto-cerrar después de la duración especificada
    if (duracion > 0) {
        setTimeout(() => {
            notif.classList.add('notificacion-ocultar');
            setTimeout(() => notif.remove(), 300);
        }, duracion);
    }
}

// Validar contraseña en el login
formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = passwordInput.value.trim();
    
    if (!password) {
        mostrarNotificacion("Por favor ingresa la contraseña", "error", 3000);
        return;
    }
    
    // Intentar cargar productos con esta contraseña para validarla
    try {
        const res = await fetch("/productos/admin", {
            headers: {
                "x-admin-key": password
            }
        });
        
        if (!res.ok) {
            mostrarNotificacion("Contraseña incorrecta", "error", 3000);
            passwordInput.value = "";
            return;
        }
        
        // Contraseña correcta, guardar y mostrar panel
        ADMIN_KEY = password;
        loginScreen.classList.add("oculto");
        adminPanel.classList.remove("oculto");
        passwordInput.value = "";
        mostrarNotificacion("Bienvenido al panel", "exito", 2000);
        
        // Cargar productos normalmente
        cargarProductos();
    } catch (err) {
        console.error("Error al validar:", err);
        mostrarNotificacion("Error al validar contraseña", "error", 3000);
    }
});

// Headers con autenticación (se generan dinámicamente)
function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "x-admin-key": ADMIN_KEY
    };
}

// Cargar productos
function cargarProductos() {
    fetch("/productos/admin", {
        headers: getAuthHeaders()
    })
    .then(async res => {
        // Intentar parsear como JSON, si falla devolver objeto vacío
        let data = {};
        try {
            const text = await res.text();
            data = text ? JSON.parse(text) : {};
        } catch (e) {
            console.error("Error al parsear JSON:", e);
            data = {};
        }
        
        if (!res.ok) {
            const msg = data.error || `Error ${res.status}`;
            mostrarNotificacion(`Error al cargar: ${msg}`, "error", 5000);
            throw new Error(msg);
        }
        return data;
    })
    .then(data => {
        // Asegurar que data es un array
        productos = Array.isArray(data) ? data : [];
        actualizarCategorias();
        aplicarFiltros();
    })
    .catch(err => {
        console.error("Error al cargar productos:", err);
        mostrarNotificacion("Error al cargar productos", "error", 3000);
    });
}

// Mostrar productos en cards
function mostrarProductos(lista = productos) {
    catalogo.innerHTML = "";
    if (!lista || lista.length === 0) {
        catalogo.innerHTML = '<p class="sin-resultados">No hay productos que coincidan.</p>';
        return;
    }
    lista.forEach(p => {
        const div = document.createElement("div");
        div.classList.add("card", "admin-card");
        div.innerHTML = `
            <img src="${p.imagen || 'https://via.placeholder.com/150'}" alt="${p.nombre}">
            <div class="card-content">
                <p><strong>${p.nombre}</strong></p>
                <p>Categoría: ${p.categoria}</p>
                <p>Precio: L.${p.precio}</p>
                <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                    <button onclick="editarProducto(${p.id})">✏️ Editar</button>
                    <button onclick="eliminarProducto(${p.id})">❌ Eliminar</button>
                </div>
            </div>
        `;
        catalogo.appendChild(div);
    });
}

// Actualiza el select de categorías en admin
function actualizarCategorias() {
    if (!filtroCategoria) return;
    const cats = Array.from(new Set(productos.map(p => p.categoria))).filter(Boolean).sort();
    // limpiar opciones excepto 'all'
    filtroCategoria.innerHTML = '<option value="all">Todas</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join('');
}

// Aplica filtros de categoría y búsqueda
function aplicarFiltros() {
    if (!filtroCategoria || !busquedaAdmin) {
        mostrarProductos();
        return;
    }
    const q = (busquedaAdmin.value || '').trim().toLowerCase();
    const cat = filtroCategoria.value;
    const resultado = productos.filter(p => {
        const matchCat = (cat === 'all') || (p.categoria === cat);
        if (!matchCat) return false;
        if (!q) return true;
        const hay = `${p.nombre} ${p.categoria} ${p.descripcion || ''} ${p.precio}`.toLowerCase();
        return hay.includes(q);
    });
    mostrarProductos(resultado);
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
    
    // Mostrar imagen en preview
    if (p.imagen) {
        imgPreview.src = p.imagen;
        imgPreview.style.display = "block";
        imagenPlaceholder.style.display = "none";
    } else {
        imgPreview.style.display = "none";
        imagenPlaceholder.style.display = "block";
    }
}

// Eliminar producto
function eliminarProducto(id) {
    if(!confirm("¿Seguro quieres eliminar este producto?")) return;
    fetch(`/productos/${id}`, { 
        method: "DELETE",
        headers: getAuthHeaders()
    })
    .then(async res => {
        let body = {};
        try {
            const text = await res.text();
            body = text ? JSON.parse(text) : {};
        } catch (e) {
            console.error("Error al parsear JSON:", e);
        }
        if (!res.ok) {
            const msg = body.error || body.mensaje || `Error ${res.status}`;
            mostrarNotificacion(`No se pudo eliminar: ${msg}`, "error", 4000);
            throw new Error(msg);
        }
        return body;
    })
    .then(() => {
        mostrarNotificacion("Producto eliminado exitosamente", "exito");
        cargarProductos();
    })
    .catch(err => {
        console.error("Error al eliminar:", err);
        // Si ya mostramos un alert con el error del servidor, no volver a alertar genérico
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
        .then(async res => {
            let body = {};
            try {
                const text = await res.text();
                body = text ? JSON.parse(text) : {};
            } catch (e) {
                console.error("Error al parsear JSON:", e);
            }
            if (!res.ok) {
                const msg = body.error || body.mensaje || `Error ${res.status}`;
                mostrarNotificacion(`No se pudo actualizar: ${msg}`, "error", 4000);
                throw new Error(msg);
            }
            return body;
        })
        .then(()=>{
            mostrarNotificacion("Producto actualizado exitosamente", "exito");
            editandoId = null;
            formProducto.reset();
            cargarProductos();
        })
        .catch(err => {
            console.error("Error al actualizar:", err);
        });
    } else {
        fetch("/productos", {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(nuevoProducto)
        })
        .then(async res => {
            let body = {};
            try {
                const text = await res.text();
                body = text ? JSON.parse(text) : {};
            } catch (e) {
                console.error("Error al parsear JSON:", e);
            }
            if (!res.ok) {
                const msg = body.error || body.mensaje || `Error ${res.status}`;
                mostrarNotificacion(`No se pudo agregar: ${msg}`, "error", 4000);
                throw new Error(msg);
            }
            return body;
        })
        .then(()=>{
            mostrarNotificacion("Producto agregado exitosamente", "exito");
            formProducto.reset();
            cargarProductos();
        })
        .catch(err => {
            console.error("Error al agregar:", err);
        });
    }
});

// Listeners para filtros en admin
if (filtroCategoria) filtroCategoria.addEventListener('change', aplicarFiltros);
if (busquedaAdmin) busquedaAdmin.addEventListener('input', aplicarFiltros);
if (btnLimpiarFiltros) btnLimpiarFiltros.addEventListener('click', (e) => {
    e.preventDefault();
    if (filtroCategoria) filtroCategoria.value = 'all';
    if (busquedaAdmin) { busquedaAdmin.value = ''; }
    aplicarFiltros();
});

// Botón de cerrar sesión
const btnCerrarSesion = document.getElementById("btnCerrarSesion");
if (btnCerrarSesion) {
    btnCerrarSesion.addEventListener('click', (e) => {
        e.preventDefault();
        cerrarSesion();
    });
}

// Limpiar sesión al navegar hacia atrás (usar sessionStorage)
window.addEventListener('beforeunload', () => {
    // Si el usuario recarga o navega a otra página, limpiar la sesión
    sessionStorage.removeItem('adminSesion');
});

// Verificar si hay sesión válida al cargar (prevenir que se mantenga)
if (sessionStorage.getItem('adminSesion')) {
    sessionStorage.removeItem('adminSesion');
}

// Detectar cuando vuelves a la página (navegación atrás/adelante)
window.addEventListener('pageshow', (event) => {
    // Si es una navegación desde el historial (no carga normal)
    if (event.persisted) {
        // Limpiar sesión y volver al login
        ADMIN_KEY = null;
        loginScreen.classList.remove("oculto");
        adminPanel.classList.add("oculto");
        passwordInput.value = "";
        mostrarNotificacion("Sesión expirada. Por favor inicia sesión de nuevo", "info", 3000);
    }
});
