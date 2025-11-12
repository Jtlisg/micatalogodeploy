let productos = [];

// Traer productos desde JSON
fetch("/productos")
  .then(res => res.json())
  .then(data => {
      productos = data;
      mostrarCategorias();
  });

// Mostrar solo las categorías como tarjetas
function mostrarCategorias() {
    const categoriasGrid = document.getElementById("categorias-grid");
    categoriasGrid.innerHTML = "";

    // Obtener categorías únicas
    const categorias = [...new Set(productos.map(p => p.categoria))];

    categorias.forEach(categoria => {
        const card = document.createElement("div");
        card.classList.add("categoria-card");
        
        // Obtener imagen de la primera producto de la categoría
        const primerProducto = productos.find(p => p.categoria === categoria);
        const imagen = primerProducto ? primerProducto.imagen : "https://via.placeholder.com/300?text=Categoría";
        
        card.innerHTML = `
            <div class="categoria-card-image">
                <img src="${imagen}" alt="${categoria}">
            </div>
            <div class="categoria-card-content">
                <h3>${categoria}</h3>
                <p>${productos.filter(p => p.categoria === categoria).length} productos</p>
                <a href="productos.html?categoria=${encodeURIComponent(categoria)}" class="btn-categoria">Ver Categoría</a>
            </div>
        `;
        categoriasGrid.appendChild(card);
    });
}
