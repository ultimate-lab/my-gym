import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDfQ2BC4G1CUgQd4bz1svh8MJND19vJeUM",
  authDomain: "mygym-2013.firebaseapp.com",
  projectId: "mygym-2013",
  storageBucket: "mygym-2013.firebasestorage.app",
  messagingSenderId: "175066522061",
  appId: "1:175066522061:web:ab6bd5aa62496b23dca484",
  measurementId: "G-V48CKNB3JG"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
let currentUser = null;
let saveTimer = null;
let getLocalData = () => null;
let applyRemoteData = () => {};
let statusNode = null;
let cloudStatusNode = null;

const accountDoc = uid => doc(db, "users", uid, "appData", "main");

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function sameData(a, b) {
  return stableStringify(a) === stableStringify(b);
}

function status(message, error = false) {
  for (const node of [statusNode, cloudStatusNode]) {
    if (!node) continue;
    node.textContent = message;
    node.dataset.error = error ? "true" : "false";
  }
  if (!error && /sincroniz|Cloud Save está actualizado|recuperados de Cloud Save|guardado en Cloud Save|subido a Cloud Save|Copia inicial creada/i.test(message)) {
    const stamp = new Date().toISOString();
    try { localStorage.setItem("mygym_cloud_last_sync", stamp); } catch {}
    const last = document.querySelector("#cloud-last-sync");
    if (last) last.textContent = "Última sincronización: " + new Date(stamp).toLocaleString();
  }
}

export function cloudSave(data = getLocalData()) {
  if (!currentUser || !data) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await setDoc(accountDoc(currentUser.uid), {
        schemaVersion: 1,
        updatedAt: serverTimestamp(),
        data
      });
      status("Sincronizado con Cloud Save.");
    } catch (error) {
      console.error("Cloud Save:", error);
      status("No se pudo sincronizar. Tus datos siguen guardados en este dispositivo.", true);
    }
  }, 900);
}

export async function cloudSaveNow(data = getLocalData()) {
  if (!currentUser) { status("Inicia sesión con GymID para sincronizar.", true); return false; }
  if (!data) { status("No hay datos locales disponibles para sincronizar.", true); return false; }
  clearTimeout(saveTimer);
  saveTimer = null;
  try {
    const ref = accountDoc(currentUser.uid);
    const snapshot = await getDoc(ref);
    const remote = snapshot.exists() ? snapshot.data()?.data : null;
    if (remote && !sameData(remote, data)) {
      const confirmed = confirm("Los datos de este dispositivo son diferentes de Cloud Save.\n\nAceptar: subir los datos de este dispositivo y reemplazar la copia de la nube.\nCancelar: no modificar ninguna copia.");
      if (!confirmed) { status("Sincronización cancelada. No se modificó Cloud Save."); return false; }
    }
    await setDoc(ref, { schemaVersion: 1, updatedAt: serverTimestamp(), data });
    status("Sincronizado con Cloud Save.");
    return true;
  } catch (error) {
    console.error("Cloud Save manual:", error);
    status("No se pudo sincronizar. Tus datos siguen guardados en este dispositivo.", true);
    return false;
  }
}

export function initCloudAccount({ getData, applyData, resetLocalData }) {
  getLocalData = getData;
  applyRemoteData = applyData;
  statusNode = document.querySelector("#gymid-status");
  cloudStatusNode = document.querySelector("#cloud-status");

  const email = document.querySelector("#gymid-email");
  const password = document.querySelector("#gymid-password");
  const accountLabel = document.querySelector("#gymid-account");
  const register = document.querySelector("#gymid-register");
  const login = document.querySelector("#gymid-login");
  const logout = document.querySelector("#gymid-logout");
  const reset = document.querySelector("#gymid-reset");

  register?.addEventListener("click", async () => {
    try {
      if (!email.value.trim() || password.value.length < 6) {
        status("Introduce un correo y una contraseña de al menos 6 caracteres.", true);
        return;
      }
      await createUserWithEmailAndPassword(auth, email.value.trim(), password.value);
      status("GymID creado correctamente.");
    } catch (error) {
      status(authMessage(error), true);
    }
  });

  login?.addEventListener("click", async () => {
    try {
      await signInWithEmailAndPassword(auth, email.value.trim(), password.value);
    } catch (error) {
      status(authMessage(error), true);
    }
  });

  logout?.addEventListener("click", async () => {
    const shouldReset = confirm("¿Quieres restablecer este dispositivo antes de cerrar sesión?\n\nAceptar: borrar las rutinas, ejercicios, historial y ajustes locales de este dispositivo. La copia de Cloud Save NO se eliminará.\n\nCancelar: conservar los datos locales (podrán seguir visibles en este dispositivo).");
    try {
      clearTimeout(saveTimer);
      saveTimer = null;
      if (shouldReset && typeof resetLocalData === "function") resetLocalData();
      await signOut(auth);
      status(shouldReset ? "Sesión cerrada. Este dispositivo está restablecido." : "Sesión cerrada. Los datos locales se han conservado.");
    } catch (error) { status(authMessage(error), true); }
  });

  reset?.addEventListener("click", async () => {
    try {
      if (!email.value.trim()) return status("Escribe tu correo para recibir el enlace.", true);
      await sendPasswordResetEmail(auth, email.value.trim());
      status("Hemos enviado el correo de recuperación si la dirección está registrada.");
    } catch (error) { status(authMessage(error), true); }
  });

  onAuthStateChanged(auth, async user => {
    currentUser = user;
    if (!user) {
      accountLabel.textContent = "No has iniciado sesión";
      register.hidden = false;
      login.hidden = false;
      logout.hidden = true;
      status("Crea un GymID o inicia sesión para activar Cloud Save.");
      return;
    }
    accountLabel.textContent = user.email || "GymID activo";
    register.hidden = true;
    login.hidden = true;
    logout.hidden = false;
    try {
      const snapshot = await getDoc(accountDoc(user.uid));
      if (snapshot.exists() && snapshot.data()?.data) {
        const remote = snapshot.data().data;
        const local = getLocalData();
        const localHasData = (local?.routines?.length || 0) + (local?.history?.length || 0) > 0;
        const remoteHasData = (remote?.routines?.length || 0) + (remote?.history?.length || 0) > 0;
        if (localHasData && remoteHasData) {
          if (sameData(local, remote)) {
            status("Cloud Save está actualizado.");
          } else {
            const useRemote = confirm("Hay datos diferentes en este dispositivo y en Cloud Save.\n\nAceptar: cargar la copia de la nube en este dispositivo.\nCancelar: conservar los datos locales y subirlos a la nube.");
            if (useRemote) {
              applyRemoteData(remote);
              status("Datos recuperados de Cloud Save.");
            } else {
              await setDoc(accountDoc(user.uid), { schemaVersion: 1, updatedAt: serverTimestamp(), data: local });
              status("Los datos locales se han guardado en Cloud Save.");
            }
          }
        } else if (localHasData) {
          await setDoc(accountDoc(user.uid), { schemaVersion: 1, updatedAt: serverTimestamp(), data: local });
          status("Tus datos locales se han subido a Cloud Save.");
        } else {
          applyRemoteData(remote);
          status("Datos recuperados de Cloud Save.");
        }
      } else {
        await setDoc(accountDoc(user.uid), { schemaVersion: 1, updatedAt: serverTimestamp(), data: getLocalData() });
        status("Copia inicial creada en Cloud Save.");
      }
    } catch (error) {
      console.error("Cloud Save initial sync:", error);
      status("GymID conectado, pero Firestore no está listo o sus reglas impiden el acceso.", true);
    }
  });
}

function authMessage(error) {
  const messages = {
    "auth/email-already-in-use": "Ese correo ya tiene un GymID.",
    "auth/invalid-email": "El correo no tiene un formato válido.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/network-request-failed": "No hay conexión. Inténtalo de nuevo."
  };
  return messages[error?.code] || "No se pudo completar la operación. Revisa los datos e inténtalo de nuevo.";
}
