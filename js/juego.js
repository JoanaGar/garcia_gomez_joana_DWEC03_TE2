document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    if (page === "login") initLogin();
    if (page === "bienvenida") initBienvenida();
    if (page === "juego") initJuego();
    if (page === "resultado") initResultado();
});

// ---------- LOGIN ----------
function initLogin() {
    const form = document.querySelector("#login-form");
    const error = document.querySelector("#login-error");
    const usuarioInput = document.querySelector("#login-user");
    const contraInput = document.querySelector("#login-pass");

    let usuarios = [];
    fetch("recursos/usuarios.json")
        .then(res => res.json())
        .then(data => { usuarios = data; });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        error.hidden = true;

        const usuario = usuarioInput.value.trim();
        const contrasenia = contraInput.value.trim();

        if (!usuario || !contrasenia) {
            mostrarError("Introduce usuario y contraseña");
            return;
        }

        const formato = /^[A-Za-z0-9]+$/;
        if (!formato.test(contrasenia)) {
            mostrarError("La contraseña debe ser alfanumérica (solo letras y números)");
            return;
        }

        const usuarioValido = usuarios.find(
            (u) => u.usuario === usuario && u.contraseña === contrasenia
        );

        if (usuarioValido) {
            // Guardamos nombre completo
            sessionStorage.setItem("usuario", usuarioValido.nombre + " " + usuarioValido.apellido);
            window.location.href = "bienvenida.html";
        } else {
            mostrarError("Usuario o contraseña incorrectos");
            console.log("Intento fallido:", usuario, contrasenia);
        }
    });

    function mostrarError(msg) {
        error.textContent = msg;
        error.hidden = false;
    }
}

// ---------- BIENVENIDA ----------
function initBienvenida() {
    const usuario = sessionStorage.getItem("usuario");
    if (!usuario) {
        window.location.href = "index.html";
        return;
    }
    document.querySelector("#player-name").textContent = usuario;

    document.querySelector("#level-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const nivel = document.querySelector("input[name='level']:checked").value;
        window.location.href = `juego.html?nivel=${nivel}`;
    });

    document.querySelector("#logout-btn").addEventListener("click", () => {
        sessionStorage.clear();
        window.location.href = "index.html";
    });
}

// ---------- JUEGO ----------
function initJuego() {
    const params = new URLSearchParams(window.location.search);
    const nivel = params.get("nivel") || "principiante";
    const usuario = sessionStorage.getItem("usuario");

    if (!usuario) {
        window.location.href = "index.html";
        return;
    }

    document.querySelector("#player-display").textContent = usuario;
    document.querySelector("#level-display").textContent = nivel;

    const niveles = {
        principiante: { parejas: 2, tiempo: 30 },
        intermedio: { parejas: 4, tiempo: 20 },
        avanzado: { parejas: 6, tiempo: 15 },
    };

    const conf = niveles[nivel];
    const animales = [
        "perro.jpg", "gato.jpg", "raton.jpg", "hamster.jpg",
        "zorro.jpg", "oso.jpg", "koala.jpg", "panda.jpg",
        "tigre.jpg", "leon.jpg", "rana.jpg", "cerdo.jpg"
    ];
    const seleccion = animales.slice(0, conf.parejas);
    const baraja = [...seleccion, ...seleccion].sort(() => Math.random() - 0.5);

    const area = document.querySelector("#game-area");
    area.className = "grid";
    if (baraja.length <= 4) area.classList.add("cols-2");
    else if (baraja.length <= 6) area.classList.add("cols-3");
    else area.classList.add("cols-4");

    area.innerHTML = ""; // limpiar área antes de crear cartas
    baraja.forEach((animal) => {
        let carta = document.createElement("button");
        carta.className = "card-tile";
        carta.innerHTML = `
            <div class="card-face card-front">?</div>
            <div class="card-face card-back">
                <img src="img/${animal}" alt="${animal}">
            </div>`;
        carta.dataset.value = animal;
        area.appendChild(carta);
    });

    let primera = null;
    let bloqueo = false;
    let aciertos = 0;
    let puntuacion = 0;
    let tiempo = conf.tiempo;

    const timer = setInterval(() => {
        document.querySelector("#timer").textContent = `00:${tiempo.toString().padStart(2, "0")}`;
        tiempo--;
        if (tiempo < 0) {
            clearInterval(timer);
            finalizar(false);
        }
    }, 1000);

    area.addEventListener("click", (e) => {
        const carta = e.target.closest(".card-tile");
        if (!carta || bloqueo || carta.classList.contains("flipped")) return;

        carta.classList.add("flipped");

        if (!primera) {
            primera = carta;
            return;
        }

        bloqueo = true;

        if (primera.dataset.value === carta.dataset.value) {
            primera.classList.add("matched");
            carta.classList.add("matched");
            aciertos++;
            puntuacion += 10;
            bloqueo = false;
            primera = null;
            if (aciertos === conf.parejas) {
                clearInterval(timer);
                finalizar(true);
            }
        } else {
            setTimeout(() => {
                primera.classList.remove("flipped");
                carta.classList.remove("flipped");
                primera = null;
                bloqueo = false;
            }, 800);
        }

        document.querySelector("#found").textContent = aciertos;
        document.querySelector("#puntuacion").textContent = puntuacion;
    });

    document.querySelector("#restart-btn").onclick = () =>
        (window.location.href = "bienvenida.html");
    document.querySelector("#give-up-btn").onclick = () => finalizar(false);

    function finalizar(victoria) {
        clearInterval(timer);
        const res = victoria ? "victoria" : "derrota";
        const tiempoEmpleado = conf.tiempo - Math.max(tiempo, 0);
        window.location.href =
            `resultado.html?res=${res}&puntuacion=${puntuacion}&usuario=${usuario}&tiempo=${tiempoEmpleado}`;
    }
}

// ---------- RESULTADO ----------
function initResultado() {
    const params = new URLSearchParams(window.location.search);
    const res = params.get("res");
    const puntuacion = params.get("puntuacion");
    const usuario = params.get("usuario");
    const tiempoEmpleado = Number(params.get("tiempo")) || 0;

    // 🔹 variables corregidas (antes usabas 'user' y 'score')
    document.querySelector("#res-player").textContent = usuario;
    document.querySelector("#res-outcome").textContent =
        res === "victoria" ? "Victoria" : "Derrota";
    document.querySelector("#res-score").textContent = puntuacion;
    document.querySelector("#result-outcome").textContent =
        res === "victoria"
            ? "¡Has ganado! 🎉"
            : "Has perdido 😢. ¡Inténtalo otra vez!";

    // Formatear tiempo empleado a mm:ss
    const minutos = Math.floor(tiempoEmpleado / 60);
    const segundos = tiempoEmpleado % 60;
    document.querySelector("#res-time").textContent =
        `${minutos.toString().padStart(2,'0')}:${segundos.toString().padStart(2,'0')}`;

    document.querySelector("#play-again").onclick = () =>
        (window.location.href = "bienvenida.html");
    document.querySelector("#exit-btn").onclick = () => {
        sessionStorage.clear();
        window.location.href = "index.html";
    };
}