require("dotenv").config(); // Cargar variables del .env
const express = require("express");
const fs = require("fs").promises; // Usar async/await
const fsSync = require("fs");
const cors = require("cors");
const path = require("path");
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const archivo = "./productos.json";
const ADMIN_KEY = process.env.ADMIN_KEY || "admin123"; // Cargar desde .env o por defecto

// --- Middleware de autenticación para admin ---
const verificarAdmin = (req, res, next) => {
    const key = req.headers["x-admin-key"];
    if (key !== ADMIN_KEY) {
        return res.status(401).json({ error: "Acceso denegado: clave de admin inválida" });
    }
    next();
};

// --- API de productos ---
app.get("/productos", async (req, res) => {
    try {
        const data = await fs.readFile(archivo, "utf-8");
        res.json(JSON.parse(data));
    } catch (error) {
        console.error("Error al leer productos:", error);
        res.status(500).json({ error: "Error al leer productos" });
    }
});

// --- API de productos (admin) - protegida ---
app.get("/productos/admin", verificarAdmin, async (req, res) => {
    try {
        const data = await fs.readFile(archivo, "utf-8");
        res.json(JSON.parse(data));
    } catch (error) {
        console.error("Error al leer productos:", error);
        res.status(500).json({ error: "Error al leer productos" });
    }
});

app.post("/productos", verificarAdmin, async (req, res) => {
    try {
        const data = await fs.readFile(archivo, "utf-8");
        const productos = JSON.parse(data);
        
        // Generar ID robusto: max(id) + 1
        const nuevoId = productos.length > 0 
            ? Math.max(...productos.map(p => p.id)) + 1 
            : 1;
        
        const nuevo = { id: nuevoId, ...req.body };
        productos.push(nuevo);
        
        await fs.writeFile(archivo, JSON.stringify(productos, null, 2));
        res.json({ mensaje: "Producto agregado", producto: nuevo });
    } catch (error) {
        console.error("Error al agregar producto:", error);
        res.status(500).json({ error: "Error al agregar producto" });
    }
});

app.put("/productos/:id", verificarAdmin, async (req, res) => {
    try {
        const data = await fs.readFile(archivo, "utf-8");
        let productos = JSON.parse(data);
        const id = parseInt(req.params.id);
        
        productos = productos.map(p => p.id === id ? { ...p, ...req.body } : p);
        
        await fs.writeFile(archivo, JSON.stringify(productos, null, 2));
        res.json({ mensaje: "Producto actualizado" });
    } catch (error) {
        console.error("Error al actualizar producto:", error);
        res.status(500).json({ error: "Error al actualizar producto" });
    }
});

app.delete("/productos/:id", verificarAdmin, async (req, res) => {
    try {
        const data = await fs.readFile(archivo, "utf-8");
        let productos = JSON.parse(data);
        const id = parseInt(req.params.id);
        
        productos = productos.filter(p => p.id !== id);
        
        await fs.writeFile(archivo, JSON.stringify(productos, null, 2));
        res.json({ mensaje: "Producto eliminado" });
    } catch (error) {
        console.error("Error al eliminar producto:", error);
        res.status(500).json({ error: "Error al eliminar producto" });
    }
});

// --- Ruta para admin (HTML sin protección, protección en JS) ---
app.get("/admin", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// --- Iniciar servidor ---
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
    console.log(`Admin disponible en http://localhost:${PORT}/admin con header x-admin-key`);
});
