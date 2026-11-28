
import { auth, db } from "./firebase-config.js";

import {
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut,
    EmailAuthProvider,
    reauthenticateWithCredential,
    updatePassword
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
    doc,
    getDoc,
    collection,
    getDocs,
    addDoc,
    updateDoc,
    serverTimestamp,
    writeBatch
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const loginSection = document.getElementById("login-section");
const workspace = document.getElementById("workspace");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const editorIdentity = document.getElementById("editor-identity");
const logoutButton = document.getElementById("logout-button");
const submissionsList = document.getElementById("submissions-list");
const commentsList = document.getElementById("comments-list");
const publicationForm = document.getElementById("publication-form");
const changePasswordForm = document.getElementById("change-password-form");
const currentPasswordInput = document.getElementById("current-password");
const newPasswordInput = document.getElementById("new-password");
const confirmPasswordInput = document.getElementById("confirm-password");
const passwordMessage = document.getElementById("password-message");
if (changePasswordForm) {
    changePasswordForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        passwordMessage.textContent = "";

        const user = auth.currentUser;
        const currentPassword = currentPasswordInput.value;
        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (!user || !user.email) {
            passwordMessage.textContent = "No hay una sesión activa.";
            return;
        }

        if (newPassword.length < 6) {
            passwordMessage.textContent = "La nueva contraseña debe tener al menos 6 caracteres.";
            return;
        }

        if (newPassword !== confirmPassword) {
            passwordMessage.textContent = "Las nuevas contraseñas no coinciden.";
            return;
        }

        if (currentPassword === newPassword) {
            passwordMessage.textContent = "La nueva contraseña debe ser diferente de la actual.";
            return;
        }

        try {
            const credential = EmailAuthProvider.credential(
                user.email,
                currentPassword
            );

            await reauthenticateWithCredential(user, credential);
            await updatePassword(user, newPassword);

            passwordMessage.textContent = "Contraseña actualizada correctamente.";
            changePasswordForm.reset();

        } catch (error) {
            console.error("Error al cambiar la contraseña:", error);

            if (
                error.code === "auth/wrong-password" ||
                error.code === "auth/invalid-credential"
            ) {
                passwordMessage.textContent = "La contraseña actual no es correcta.";
            } else if (error.code === "auth/weak-password") {
                passwordMessage.textContent = "La nueva contraseña es demasiado débil.";
            } else {
                passwordMessage.textContent = "No se pudo cambiar la contraseña. Inténtalo de nuevo.";
            }
        }
    });
}
function showLogin(message = "") {
    loginSection.classList.remove("hidden");
    workspace.classList.add("hidden");
    loginMessage.textContent = message;
}

async function checkEditor(user) {
    const snapshot = await getDoc(doc(db, "editors", user.uid));
    return snapshot.exists() && snapshot.data().role === "editor";
}

async function changeSubmission(id, changes, action) {
    const batch = writeBatch(db);
    const submissionRef = doc(db, "submissions", id);
    const historyRef = doc(collection(db, "submissions", id, "history"));

    batch.update(submissionRef, {
        ...changes,
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser.uid
    });

    batch.set(historyRef, {
        action,
        editorUid: auth.currentUser.uid,
        timestamp: serverTimestamp()
    });

    await batch.commit();
    await loadSubmissions();
}

// Las colaboraciones de lectores se publican siempre en Inquietum.
async function publishSubmission(id, item) {
    const batch = writeBatch(db);

    const publicationRef = doc(db, "publications", `submission-${id}`);
    const submissionRef = doc(db, "submissions", id);
    const historyRef = doc(collection(db, "submissions", id, "history"));

    const authorName = item.authorType === "anonymous"
        ? "Anónimo"
        : (item.authorName || "Anónimo");

    batch.set(publicationRef, {
        title: item.title,
        text: item.text,
        section: "inquietum",
        status: "published",
        category: "",
        authorName,
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser.uid,
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser.uid
    });

    batch.update(submissionRef, {
        status: "published",
        publishedAt: serverTimestamp(),
        publishedBy: auth.currentUser.uid,
        publicationSection: "inquietum",
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser.uid
    });

    batch.set(historyRef, {
        action: "published",
        editorUid: auth.currentUser.uid,
        timestamp: serverTimestamp()
    });

    await batch.commit();
    await loadSubmissions();

    alert("La colaboración se ha publicado en Inquietum.");
}

async function loadSubmissions() {
    submissionsList.textContent = "Cargando colaboraciones...";

    try {
        const snapshot = await getDocs(collection(db, "submissions"));

        const submissions = snapshot.docs
            .map(document => ({
                id: document.id,
                ...document.data()
            }))
            .filter(item =>
                item.status === "pending" || item.status === "approved"
            );

        submissionsList.replaceChildren();

        if (submissions.length === 0) {
            submissionsList.textContent =
                "No hay colaboraciones pendientes ni aprobadas.";
            return;
        }

        submissions.forEach(item => {
            const card = document.createElement("article");
            card.className = "editor-card";

            const title = document.createElement("h3");
            title.textContent = item.title || "Sin título";

            const status = document.createElement("p");
            status.textContent = item.status === "approved"
                ? "Estado: Aprobada"
                : "Estado: Pendiente de revisión";

            const author = document.createElement("p");
            author.textContent = item.authorType === "anonymous"
                ? "Firma: Anónimo"
                : "Firma: " + (item.authorName || "Sin autor");

            const destination = document.createElement("p");
            destination.textContent = "Destino de publicación: Inquietum";

            const content = document.createElement("p");
            content.textContent = item.text || "";

            const actions = document.createElement("div");
            actions.className = "editor-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Editar";

            editButton.onclick = async () => {
                const newTitle = prompt("Corrige el título:", item.title);
                if (newTitle === null) return;

                const newText = prompt("Corrige el texto:", item.text);
                if (newText === null) return;

                if (
                    !newTitle.trim() ||
                    !newText.trim() ||
                    newTitle.trim().length > 150 ||
                    newText.trim().length > 10000
                ) {
                    alert("Comprueba la extensión del título y del texto.");
                    return;
                }

                editButton.disabled = true;

                try {
                    await changeSubmission(item.id, {
                        title: newTitle.trim(),
                        text: newText.trim()
                    }, "edited");
                } catch (error) {
                    console.error(error);
                    alert("No se han podido guardar los cambios.");
                    editButton.disabled = false;
                }
            };

            const rejectButton = document.createElement("button");
            rejectButton.type = "button";
            rejectButton.textContent = "Rechazar";

            rejectButton.onclick = async () => {
                if (!confirm("¿Quieres rechazar esta colaboración?")) return;

                rejectButton.disabled = true;

                try {
                    await changeSubmission(
                        item.id,
                        { status: "rejected" },
                        "rejected"
                    );
                } catch (error) {
                    console.error(error);
                    alert("No se ha podido rechazar.");
                    rejectButton.disabled = false;
                }
            };

            actions.append(editButton);

            if (item.status === "pending") {
                const approveButton = document.createElement("button");
                approveButton.type = "button";
                approveButton.textContent = "Aprobar";

                approveButton.onclick = async () => {
                    approveButton.disabled = true;

                    try {
                        await changeSubmission(
                            item.id,
                            { status: "approved" },
                            "approved"
                        );
                    } catch (error) {
                        console.error(error);
                        alert("No se ha podido aprobar.");
                        approveButton.disabled = false;
                    }
                };

                actions.append(approveButton);
            }

            if (item.status === "approved") {
                const publishButton = document.createElement("button");
                publishButton.type = "button";
                publishButton.textContent = "Publicar en Inquietum";

                publishButton.onclick = async () => {
                    if (!confirm("¿Quieres publicar esta colaboración en Inquietum?")) {
                        return;
                    }

                    publishButton.disabled = true;

                    try {
                        await publishSubmission(item.id, item);
                    } catch (error) {
                        console.error(error);
                        alert("No se ha podido publicar. Comprueba los permisos.");
                        publishButton.disabled = false;
                    }
                };

                actions.append(publishButton);
            }

            actions.append(rejectButton);
            card.append(title, status, author, destination, content, actions);
            submissionsList.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        submissionsList.textContent =
            "No se han podido cargar las colaboraciones.";
    }
}
async function loadComments() {
    commentsList.textContent = "Cargando comentarios...";

    try {
        const snapshot = await getDocs(collection(db, "comments"));

        const comments = snapshot.docs
            .map(document => ({
                id: document.id,
                ...document.data()
            }))
            .filter(item =>
                item.status === "pending" || item.status === "approved"
            );

        commentsList.replaceChildren();

        if (comments.length === 0) {
            commentsList.textContent = "No hay comentarios pendientes.";
            return;
        }

        for (const item of comments) {
            const card = document.createElement("article");
            card.className = "editor-card";

            const author = document.createElement("h3");
            author.textContent = item.authorName || "Anónimo";

            const text = document.createElement("p");
            text.textContent = item.text;

            const publication = document.createElement("p");
            publication.textContent = "Publicación: " + item.publicationId;

            const status = document.createElement("p");
            status.textContent = item.status === "pending"
                ? "Pendiente de aprobación"
                : "Aprobado";

            card.append(author, publication, text, status);

            if (item.status === "pending") {
                const approve = document.createElement("button");
                approve.type = "button";
                approve.textContent = "Aprobar";

                approve.onclick = async () => {
                    approve.disabled = true;

                    try {
                        await updateDoc(doc(db, "comments", item.id), {
                            status: "approved",
                            moderatedAt: serverTimestamp(),
                            moderatedBy: auth.currentUser.uid
                        });

                        await loadComments();
                    } catch (error) {
                        console.error(error);
                        alert("No se ha podido aprobar el comentario.");
                        approve.disabled = false;
                    }
                };

                const reject = document.createElement("button");
                reject.type = "button";
                reject.textContent = "Rechazar";

                reject.onclick = async () => {
                    if (!confirm("¿Quieres rechazar este comentario?")) return;

                    reject.disabled = true;

                    try {
                        await updateDoc(doc(db, "comments", item.id), {
                            status: "rejected",
                            moderatedAt: serverTimestamp(),
                            moderatedBy: auth.currentUser.uid
                        });

                        await loadComments();
                    } catch (error) {
                        console.error(error);
                        alert("No se ha podido rechazar el comentario.");
                        reject.disabled = false;
                    }
                };

                card.append(approve, reject);
            }

            if (item.status === "approved") {
                const replyLabel = document.createElement("p");
                replyLabel.textContent = item.editorReply
                    ? "Respuesta actual: " + item.editorReply
                    : "Todavía no hay respuesta del equipo.";

                const replyButton = document.createElement("button");
                replyButton.type = "button";
                replyButton.textContent = item.editorReply
                    ? "Editar respuesta"
                    : "Responder";

                replyButton.onclick = async () => {
                    const reply = prompt(
                        "Escribe la respuesta del equipo de redacción:",
                        item.editorReply || ""
                    );

                    if (reply === null) return;

                    if (!reply.trim() || reply.trim().length > 3000) {
                        alert("La respuesta debe tener entre 1 y 3000 caracteres.");
                        return;
                    }

                    replyButton.disabled = true;

                    try {
                        await updateDoc(doc(db, "comments", item.id), {
                            editorReply: reply.trim(),
                            repliedAt: serverTimestamp(),
                            repliedBy: auth.currentUser.uid
                        });

                        await loadComments();
                    } catch (error) {
                        console.error(error);
                        alert("No se ha podido guardar la respuesta.");
                        replyButton.disabled = false;
                    }
                };

                card.append(replyLabel, replyButton);
            }

            commentsList.appendChild(card);
        }

    } catch (error) {
        console.error("Error al cargar comentarios:", error);
        commentsList.textContent =
            "No se han podido cargar los comentarios.";
    }
}
loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.getElementById("editor-email").value.trim();
    const password = document.getElementById("editor-password").value;

    loginMessage.textContent = "Comprobando acceso...";

    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
        console.error(error);
        showLogin("No se ha podido iniciar sesión. Revisa tus datos.");
    }
});

onAuthStateChanged(auth, async user => {
    if (!user) {
        showLogin();
        return;
    }

    try {
        if (!await checkEditor(user)) {
            await signOut(auth);
            showLogin("Esta cuenta no tiene permisos de redacción.");
            return;
        }

        loginSection.classList.add("hidden");
        workspace.classList.remove("hidden");
        editorIdentity.textContent = user.email || "Redactor";

        await loadSubmissions();
        await loadComments();

    } catch (error) {
        console.error(error);
        await signOut(auth);
        showLogin("No se ha podido verificar el acceso.");
    }
});

logoutButton.addEventListener("click", () => signOut(auth));

// Publicaciones propias de los redactores:
// Reflexiones con categoría o Inquieta sin categoría.
publicationForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = document.getElementById("publication-title").value.trim();
    const text = document.getElementById("publication-text").value.trim();
    const section = document.getElementById("publication-category").value;
    const category = document.getElementById("publication-topic").value;

    if (
        !title ||
        title.length > 150 ||
        !text ||
        text.length > 10000 ||
        !["reflexiones", "inquieta"].includes(section) ||
        (
            section === "reflexiones" &&
            ![
                "filosofia",
                "sociedad",
                "arte-cultura",
                "amor-relaciones",
                "religion-espiritualidad",
                "ciencia-tecnologia",
                "psicologia-emociones",
                "actualidad",
                "misterios-paranormal"
            ].includes(category)
        )
    ) {
        alert("Comprueba el título, el texto y el apartado.");
        return;
    }

    const authorName = prompt("¿Con qué nombre quieres firmar esta publicación?");

    if (authorName === null) return;

    if (!authorName.trim() || authorName.trim().length > 100) {
        alert("Escribe un nombre de firma de hasta 100 caracteres.");
        return;
    }

    const submitButton = publicationForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
        const batch = writeBatch(db);

        const publicationRef = doc(collection(db, "publications"));
        const historyRef = doc(
            collection(db, "publications", publicationRef.id, "history")
        );

        batch.set(publicationRef, {
            title,
            text,
            section,
            category: section === "inquieta" ? "" : category,
            status: "published",
            authorName: authorName.trim(),
            createdAt: serverTimestamp(),
            createdBy: auth.currentUser.uid,
            updatedAt: serverTimestamp(),
            updatedBy: auth.currentUser.uid
        });

        batch.set(historyRef, {
            action: "published",
            editorUid: auth.currentUser.uid,
            timestamp: serverTimestamp()
        });

        await batch.commit();

        document.getElementById("publication-message").textContent =
            "La publicación se ha guardado correctamente.";

        publicationForm.reset();

    } catch (error) {
        console.error(error);
        document.getElementById("publication-message").textContent =
            "No se ha podido guardar. Comprueba los permisos.";
    } finally {
        submitButton.disabled = false;
    }
});
