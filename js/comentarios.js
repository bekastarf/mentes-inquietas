
import { auth, db } from "./firebase-config.js";

import {
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    query,
    where,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const params = new URLSearchParams(window.location.search);
const publicationId = params.get("id");

const form = document.getElementById("comment-form");
const commentsContainer = document.getElementById("comments-container");
const commentMessage = document.getElementById("comment-message");

async function loadComments() {
    try {
        const commentsQuery = query(
            collection(db, "comments"),
            where("status", "==", "approved")
        );

        const result = await getDocs(commentsQuery);

        commentsContainer.innerHTML = "";

        const comments = result.docs
            .filter(document => document.data().publicationId === publicationId);

        if (comments.length === 0) {
            commentsContainer.textContent =
                "Todavía no hay comentarios. ¡Puedes ser el primero!";
            return;
        }

            comments.forEach(commentDoc => {
            const data = commentDoc.data();

            const article = document.createElement("article");
            article.className = "comment-card";

            const author = document.createElement("strong");
            author.textContent = data.authorName || "Anónimo";

            const text = document.createElement("p");
            text.textContent = data.text;

            article.append(author, text);

            if (data.editorReply) {
                const reply = document.createElement("div");
                reply.className = "editor-reply";

                const replyTitle = document.createElement("strong");
                replyTitle.textContent = "Equipo de redacción";

                const replyText = document.createElement("p");
                replyText.textContent = data.editorReply;

                reply.append(replyTitle, replyText);
                article.append(reply);
            }

            commentsContainer.append(article);
        });

    } catch (error) {
        console.error("Error al cargar comentarios:", error);
        commentsContainer.textContent =
            "No se han podido cargar los comentarios.";
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const authorName =
        document.getElementById("comment-author").value.trim();

    const text =
        document.getElementById("comment-text").value.trim();

    if (!publicationId || !text) return;

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    commentMessage.textContent = "Enviando comentario...";

    try {
        if (!auth.currentUser) {
            await signInAnonymously(auth);
        }

        if (!auth.currentUser.isAnonymous) {
            throw new Error(
                "Cierra la sesión del equipo de redacción para enviar un comentario como visitante."
            );
        }

        await addDoc(collection(db, "comments"), {
            publicationId,
            authorName,
            text,
            status: "pending",
            createdAt: serverTimestamp()
        });

        form.reset();

        commentMessage.textContent =
            "¡Gracias! Tu comentario queda pendiente de aprobación.";

    } catch (error) {
        console.error("Error al enviar comentario:", error);
        commentMessage.textContent =
            error.message || "No se ha podido enviar el comentario.";

    } finally {
        button.disabled = false;
    }
});

loadComments();
