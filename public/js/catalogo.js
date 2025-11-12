let productos = [];
let carrito = [];
const categoriasDiv = document.getElementById("categorias");
const carritoDiv = document.getElementById("carrito");
const filtroSelect = document.getElementById("filtroCategoria");
const buscador = document.getElementById("buscador");
const btnLimpiarFiltrosProducts = document.getElementById("btnLimpiarFiltrosProducts");

// Obtener categoría de URL si viene desde el index
const urlParams = new URLSearchParams(window.location.search);
const categoriaInicial = urlParams.get("categoria");

// Traer productos desde JSON
fetch("/productos")
  .then(res => res.json())
  .then(data => {
      productos = data;
      llenarCategorias();
      
      // Si viene categoría seleccionada, aplicarla
      if(categoriaInicial) {
          filtroSelect.value = categoriaInicial;
      }
      
      mostrarPorCategoria();
  });

// Llenar el select de categorías
function llenarCategorias() {
    const categorias = [...new Set(productos.map(p => p.categoria))];
    categorias.forEach(cat => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        filtroSelect.appendChild(option);
    });
}

// Mostrar productos filtrados por categoría
filtroSelect.addEventListener("change", mostrarPorCategoria);
buscador.addEventListener("input", mostrarPorCategoria);
if (btnLimpiarFiltrosProducts) {
    btnLimpiarFiltrosProducts.addEventListener('click', (e) => {
        e.preventDefault();
        if (filtroSelect) filtroSelect.value = 'Todas';
        if (buscador) buscador.value = '';
        mostrarPorCategoria();
    });
}

function mostrarPorCategoria() {
    categoriasDiv.innerHTML = "";
    const categoriaSeleccionada = filtroSelect.value;
    const terminoBusqueda = buscador.value.toLowerCase().trim();

    // Si hay búsqueda activa, mostrar resultados de TODAS las categorías
    if(terminoBusqueda) {
        // Buscar en todos los productos
        const productosEncontrados = productos.filter(p => 
            p.nombre.toLowerCase().includes(terminoBusqueda)
        );

        if(productosEncontrados.length > 0) {
            // Agrupar por categoría para mostrar
            const categoriasPorProducto = [...new Set(productosEncontrados.map(p => p.categoria))];
            
            categoriasPorProducto.forEach(categoria => {
                const prods = productosEncontrados.filter(p => p.categoria === categoria);
                
                const cont = document.createElement("div");
                cont.classList.add("categoria-section");
                cont.innerHTML = `<h3>${categoria}</h3>`;

                const grid = document.createElement("div");
                grid.classList.add("catalogo");

                prods.forEach(p => {
                    const card = document.createElement("div");
                    card.classList.add("card");
                    card.innerHTML = `
                        <img src="${p.imagen}" alt="${p.nombre}">
                        <div class="card-content">
                            <p class="nombre">${p.nombre}</p>
                            <p class="precio">L.${p.precio}</p>
                            <input type="number" min="1" value="1" id="cant-${p.id}">
                            <button onclick="agregarCarrito(${p.id})">Agregar al carrito</button>
                        </div>
                    `;
                    grid.appendChild(card);
                });

                cont.appendChild(grid);
                categoriasDiv.appendChild(cont);
            });
        } else {
            categoriasDiv.innerHTML = `
                <div class="sin-resultados">
                    <p>😕 No se encontraron productos</p>
                    <small>Intenta con otro término de búsqueda</small>
                </div>
            `;
        }
    } else {
        // Sin búsqueda: filtrar por categoría
        let categorias = [...new Set(productos.map(p => p.categoria))];
        if(categoriaSeleccionada !== "Todas") {
            categorias = [categoriaSeleccionada];
        }

        categorias.forEach(categoria => {
            const prods = productos.filter(p => p.categoria === categoria);

            const cont = document.createElement("div");
            cont.classList.add("categoria-section");
            cont.innerHTML = `<h3>${categoria}</h3>`;

            const grid = document.createElement("div");
            grid.classList.add("catalogo");

            prods.forEach(p => {
                const card = document.createElement("div");
                card.classList.add("card");
                card.innerHTML = `
                    <img src="${p.imagen}" alt="${p.nombre}">
                    <div class="card-content">
                        <p class="nombre">${p.nombre}</p>
                        <p class="precio">L.${p.precio}</p>
                        <input type="number" min="1" value="1" id="cant-${p.id}">
                        <button onclick="agregarCarrito(${p.id})">Agregar al carrito</button>
                    </div>
                `;
                grid.appendChild(card);
            });

            cont.appendChild(grid);
            categoriasDiv.appendChild(cont);
        });
    }
}

// Agregar al carrito
function agregarCarrito(id) {
    const p = productos.find(x => x.id === id);
    const cant = parseInt(document.getElementById(`cant-${id}`).value);
    const item = carrito.find(x => x.id === id);
    if(item) item.cantidad += cant;
    else carrito.push({id, nombre: p.nombre, precio: p.precio, cantidad: cant});
    mostrarCarrito();
}

// Mostrar carrito
function mostrarCarrito() {
    carritoDiv.innerHTML = "";
    let total = 0;

    carrito.forEach(i => {
        const div = document.createElement("div");
        div.classList.add("carrito-item");
        div.innerHTML = `
            <span>${i.nombre}</span>
            <input type="number" min="1" value="${i.cantidad}" onchange="actualizarCantidad(${i.id}, this.value)">
            <span>L.${i.cantidad*i.precio}</span>
            <button onclick="eliminarDelCarrito(${i.id})">❌</button>
        `;
        carritoDiv.appendChild(div);
        total += i.cantidad * i.precio;
    });

    if(carrito.length > 0){
        carritoDiv.innerHTML += `
            <div class="carrito-total"><strong>Total: L.${total}</strong></div>
            <button class="btn-limpiar" onclick="limpiarCarrito()">🗑️ Limpiar carrito</button>
        `;
    } else {
        carritoDiv.innerHTML = "<p class='carrito-vacio'>El carrito está vacío</p>";
    }
}

// Eliminar del carrito
function eliminarDelCarrito(id) {
    carrito = carrito.filter(item => item.id !== id);
    mostrarCarrito();
}

// Actualizar cantidad
function actualizarCantidad(id, nuevaCantidad) {
    const item = carrito.find(x => x.id === id);
    if(item) item.cantidad = parseInt(nuevaCantidad);
    mostrarCarrito();
}

// Limpiar carrito
function limpiarCarrito() {
    carrito = [];
    mostrarCarrito();
}

// Enviar por WhatsApp
document.getElementById("enviarWhatsApp").addEventListener("click", ()=>{
    if(carrito.length === 0){ 
        alert("El carrito está vacío"); 
        return; 
    }
    let mensaje = "🛍 *Nuevo pedido*%0A";
    carrito.forEach(i => mensaje += `${i.nombre} - Cant: ${i.cantidad} - Subtotal: L.${i.cantidad*i.precio}%0A`);
    const total = carrito.reduce((a,b)=>a+b.cantidad*b.precio,0);
    mensaje += `*TOTAL: L.${total}*`;
    window.open("https://wa.me/50493694250?text=" + mensaje);
});
