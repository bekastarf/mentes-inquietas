
import { auth, db } from "./firebase-config.js";

import {
    signInAnonymously,
    signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const form = document.getElementById("inquietum-submission-form");
const sendButton = document.getElementById("send-reflection");
const message = document.getElementById("submission-message");

const authorTypeSelect = document.getElementById("author-type");
const authorNameInput = document.getElementById("author-name");
const authorNameGroup = document.getElementById("author-name-group");
const authorNameLabel = document.getElementById("author-name-label");

function updateAuthorField() {
    if (!authorTypeSelect || !authorNameInput || !authorNameGroup) return;

    const type = authorTypeSelect.value;

    if (type === "anonymous") {
        authorNameGroup.style.display = "none";
        authorNameInput.required = false;
        authorNameInput.value = "";
    } else {
        authorNameGroup.style.display = "";
        authorNameInput.required = true;

        authorNameLabel.textContent =
            type === "pseudonym" ? "Tu seudónimo" : "Nombre y apellidos";

        authorNameInput.placeholder =
            type === "pseudonym"
                ? "Escribe tu seudónimo"
                : "Escribe tu nombre y apellidos";
    }
}

if (authorTypeSelect) {
    authorTypeSelect.addEventListener("change", updateAuthorField);
    updateAuthorField();
}

if (form && sendButton && message) {
    sendButton.addEventListener("click", async () => {
        updateAuthorField();

        if (!form.reportValidity()) return;

        const authorType = authorTypeSelect.value;
        const authorName = authorType === "anonymous"
            ? ""
            : authorNameInput.value.trim();

        const title = document.getElementById("reflection-title").value.trim();
        const text = document.getElementById("reflection-text").value.trim();
        const consent = document.getElementById("privacy-consent").checked;

        if (!consent || !title || !text) {
            message.textContent = "Revisa los campos obligatorios.";
            return;
        }

        sendButton.disabled = true;
        message.textContent = "Enviando tu reflexión...";

        try {
            if (auth.currentUser && !auth.currentUser.isAnonymous) {
                await signOut(auth);
            }

            if (!auth.currentUser) {
                await signInAnonymously(auth);
            }

            await addDoc(collection(db, "submissions"), {
                authorType,
                authorName,
                title,
                text,
                category: "",
                privacyConsent: true,
                status: "pending",
                createdAt: serverTimestamp()
            });

            message.textContent =
                "¡Gracias por compartir tus palabras! Tu reflexión queda pendiente de revisión por nuestro equipo de redacción.";

            form.reset();
            updateAuthorField();

        } catch (error) {
            console.error("Error al enviar la reflexión:", error);
            message.textContent =
                "No hemos podido enviar tu reflexión. Inténtalo de nuevo más tarde.";
        } finally {
            sendButton.disabled = false;
        }
    });
}
