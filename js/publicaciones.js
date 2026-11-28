
import { db } from "./firebase-config.js";

import {
    collection,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const pagina = window.location.pathname.split("/").pop();

const configuracion = {
    "reflexiones.html": {
        section: "reflexiones",
        selector: ".latest-reflections .container"
    },

    "poesia.html": {
        section: "inquieta",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "inquietum.html": {
        section: "inquietum",
        selector: ".community-reflections .container"
    },

    "filosofia.html": {
        section: "reflexiones",
        category: "filosofia",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "sociedad.html": {
        section: "reflexiones",
        category: "sociedad",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "arte-cultura.html": {
        section: "reflexiones",
        category: "arte-cultura",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "amor-relaciones.html": {
        section: "reflexiones",
        category: "amor-relaciones",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "religion-espiritualidad.html": {
        section: "reflexiones",
        category: "religion-espiritualidad",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "ciencia-tecnologia.html": {
        section: "reflexiones",
        category: "ciencia-tecnologia",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "psicologia-emociones.html": {
        section: "reflexiones",
        category: "psicologia-emociones",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "actualidad.html": {
        section: "reflexiones",
        category: "actualidad",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    },

    "misterios-paranormal.html": {
        section: "reflexiones",
        category: "misterios-paranormal",
        selector: ".category-articles .container",
        existingGrid: ".article-grid"
    }
};

async function mostrarPublicaciones() {
    const ajustes = configuracion[pagina];
    if (!ajustes) return;

    const contenedor = document.querySelector(ajustes.selector);
    if (!contenedor) return;

    try {
        const consulta = query(
            collection(db, "publications"),
            where("status", "==", "published"),
            where("section", "==", ajustes.section)
        );

        const resultado = await getDocs(consulta);

        let grid = ajustes.existingGrid
            ? contenedor.querySelector(ajustes.existingGrid)
            : null;

        if (!grid) {
            grid = document.createElement("div");
            grid.className = "article-grid";
            contenedor.appendChild(grid);
        }

        resultado.forEach(documento => {
            const publicacion = documento.data();

            // En las páginas de categorías solo mostramos
            // las publicaciones de su categoría correspondiente.
            if (
                ajustes.category &&
                publicacion.category !== ajustes.category
            ) {
                return;
            }

            const esCategoria = Boolean(ajustes.category);
            const esInquieta = pagina === "poesia.html";

            const tarjeta = document.createElement("article");
            tarjeta.className = (esCategoria || esInquieta)
                ? "reflection-card"
                : "article-card";

            if (esInquieta) {
                tarjeta.classList.add("poem-card");
            }

            tarjeta.style.cursor = "pointer";
            tarjeta.addEventListener("click", () => {
                window.location.href =
                    `publicacion.html?id=${encodeURIComponent(documento.id)}`;
            });

            const contenido = document.createElement("div");
            contenido.className = (esCategoria || esInquieta)
                ? "reflection-card-content"
                : "article-content";

            const titulo = document.createElement("h3");
            titulo.textContent = publicacion.title || "Sin título";

            const autor = document.createElement("p");
            autor.className = "article-meta";
            autor.textContent =
                "Por " + (publicacion.authorName || "Anónimo");

            contenido.append(titulo, autor);
            tarjeta.appendChild(contenido);
            grid.appendChild(tarjeta);
        });

        if (ajustes.section === "inquietum") {
            const espacioVacio = contenedor.querySelector(
                ".community-reflections-empty"
            );

            if (espacioVacio) {
                espacioVacio.remove();
            }
        }

    } catch (error) {
        console.error("No se pudieron cargar las publicaciones:", error);
    }
}

mostrarPublicaciones();
