// Die CSS-Regeln erhalten die Mausposition, damit wir keine Inline-Styles brauchen.
const portfolioSeiten = document.querySelectorAll(".portfolio");

// Diese Funktion findet eine Regel auch dann, wenn sie in einer Media Query liegt.
function findeCssRegel(waehler) {
    for (const stylesheet of document.styleSheets) {
        try {
            for (const regel of stylesheet.cssRules) {
                if (regel.selectorText === waehler) {
                    return regel;
                }

                if (regel.cssRules) {
                    const passendeRegel = Array.from(regel.cssRules).find(
                        (unterregel) => unterregel.selectorText === waehler
                    );

                    if (passendeRegel) {
                        return passendeRegel;
                    }
                }
            }
        } catch (fehler) {
            // Fremde Stylesheets dürfen aus Sicherheitsgründen nicht ausgelesen werden.
        }
    }
}

const cursorRegel = findeCssRegel(".portfolio--cursoraktiv");
const maskenRegel = findeCssRegel(".portfolio__bild--scharf");
const weiterPfeil = document.querySelector(".portfolio__weiterpfeil");
let aktuellesProjekt = portfolioSeiten[0] || null;

// Eine gemeinsame Kopf- und Fusszeile zeigt immer das Projekt in der Fenstermitte.
const portfolioTitel = document.querySelector(".portfolio__titel");
const portfolioNummer = document.querySelector(".portfolio__projektnummer");
const portfolioZaehler = document.querySelector(".portfolio__zaehler");
const projektLinks = Array.from(document.querySelectorAll(".portfolio__zahlen ol a"));
const persoenlichLink = document.querySelector(".portfolio__persoenlich");
const portfolioProjektlink = document.querySelector(".portfolio__zahlen .portfolio__projektlink");

if (portfolioTitel && portfolioNummer && portfolioZaehler && projektLinks.length) {
    function aktualisiereAnzeige(portfolio) {
        const projektnummer = portfolio.dataset.projektnummer;
        aktuellesProjekt = portfolio;
        portfolioTitel.textContent = portfolio.dataset.titel;
        portfolioNummer.textContent = projektnummer || "";
        portfolioZaehler.textContent = `1/${portfolio.dataset.umfang}`;

        if (portfolioProjektlink) {
            const istProfil = portfolio.id === "projekt-11";
            portfolioProjektlink.setAttribute("aria-disabled", String(!istProfil));
            portfolioProjektlink.tabIndex = istProfil ? 0 : -1;
        }

        projektLinks.forEach((link) => {
            const istAktiv = link.getAttribute("href") === `#${portfolio.id}`;
            link.parentElement.classList.toggle("portfolio__zahl--aktiv", istAktiv);

            if (istAktiv) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        if (persoenlichLink) {
            persoenlichLink.hidden = !projektnummer;
            persoenlichLink.removeAttribute("aria-current");
        }
    }

    const projektBeobachter = new IntersectionObserver((eintraege) => {
        const sichtbaresProjekt = eintraege
            .filter((eintrag) => eintrag.isIntersecting)
            .sort((eintragA, eintragB) => eintragB.intersectionRatio - eintragA.intersectionRatio)[0];

        if (sichtbaresProjekt) {
            aktualisiereAnzeige(sichtbaresProjekt.target);
        }
    }, { threshold: 0.5 });

    portfolioSeiten.forEach((portfolio) => projektBeobachter.observe(portfolio));
    aktualisiereAnzeige(portfolioSeiten[0]);
}

if (portfolioProjektlink) {
    portfolioProjektlink.addEventListener("click", (ereignis) => {
        if (portfolioProjektlink.getAttribute("aria-disabled") === "true") {
            ereignis.preventDefault();
        }
    });
}

// Ein Klick auf ein Startbild öffnet die passende Projektgalerie.
document.querySelectorAll(".projekte .portfolio").forEach((portfolio) => {
    portfolio.addEventListener("click", () => {
        window.location.href = portfolio.dataset.galerie;
    });
});

// Titel und Projects-Link behalten beim Zurückkehren das ausgewählte Projekt.
const startseite = document.querySelector(".projekte");
const ruecksprungSchluessel = "portfolio-projekt-ruecksprung";
document.querySelectorAll(
    ".projektgalerie__fuss .portfolio__projektlink, .projektgalerie__kopf .projektgalerie__startlink"
).forEach((link) => {
    link.addEventListener("click", () => {
        try {
            sessionStorage.setItem(ruecksprungSchluessel, "ja");
        } catch (fehler) {
            // Der Rücksprung führt auch ohne Sitzungsspeicher über den Link zurück.
        }
    });
});

let kamAusGalerieZurueck = false;
const startseitenHash = window.location.hash;

if (startseite) {
    history.scrollRestoration = "manual";
    let ruecksprungMarkiert = false;

    try {
        ruecksprungMarkiert = sessionStorage.getItem(ruecksprungSchluessel) === "ja";
        sessionStorage.removeItem(ruecksprungSchluessel);
    } catch (fehler) {
        // Ohne Sitzungsspeicher startet die Website sicherheitshalber oben.
    }

    const zielProjekt = /^#projekt-\d+$/.test(startseitenHash)
        ? document.querySelector(startseitenHash)
        : null;
    kamAusGalerieZurueck = ruecksprungMarkiert && Boolean(zielProjekt);

    if (kamAusGalerieZurueck && zielProjekt) {
        // Der Link aus der Galerie landet beim richtigen Projekt, der Hash bleibt aber nicht gespeichert.
        history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}`);
        requestAnimationFrame(() => zielProjekt.scrollIntoView({ block: "start" }));
    } else {
        // Ein erneutes Öffnen startet beim ersten Projekt statt an einer alten Scrollposition.
        if (startseitenHash) {
            history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}`);
        }

        window.scrollTo(0, 0);
    }

    // pageshow läuft nach einer möglichen Wiederherstellung der alten Browser-Scrollposition.
    window.addEventListener("pageshow", () => {
        if (!kamAusGalerieZurueck) {
            window.scrollTo(0, 0);
        }
    }, { once: true });
}

if (startseite && weiterPfeil) {
    let weiterPfeilTimer;

    function naechstesProjekt() {
        const aktuellerIndex = Array.from(portfolioSeiten).indexOf(aktuellesProjekt);
        return portfolioSeiten[aktuellerIndex + 1] || null;
    }

    function planeWeiterPfeil() {
        window.clearTimeout(weiterPfeilTimer);
        weiterPfeil.hidden = true;
        weiterPfeilTimer = window.setTimeout(() => {
            weiterPfeil.hidden = !naechstesProjekt();
        }, 2000);
    }

    window.addEventListener("scroll", planeWeiterPfeil, { passive: true });
    window.addEventListener("resize", planeWeiterPfeil);
    weiterPfeil.addEventListener("click", () => {
        const zielProjekt = naechstesProjekt();

        if (zielProjekt) {
            zielProjekt.scrollIntoView({
                block: "start",
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "auto"
                    : "smooth"
            });
        }
    });

    planeWeiterPfeil();
}

// Beim ersten Besuch zeigt eine kleine Bewegung, dass die Startseite nach unten weitergeht.
const scrollHinweisSchluessel = "portfolio-scrollhinweis-gezeigt";
let scrollHinweisSchonGezeigt = false;

try {
    scrollHinweisSchonGezeigt = sessionStorage.getItem(scrollHinweisSchluessel) === "ja";
} catch (fehler) {
    // Falls der Browser den Sitzungsspeicher sperrt, bleibt der Hinweis trotzdem nutzbar.
}

if (
    startseite &&
    !kamAusGalerieZurueck &&
    !window.location.hash &&
    window.scrollY === 0 &&
    !scrollHinweisSchonGezeigt &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
    try {
        sessionStorage.setItem(scrollHinweisSchluessel, "ja");
    } catch (fehler) {
        // Ohne Sitzungsspeicher erscheint der Hinweis einmal bei jedem Seitenaufruf.
    }

    const htmlElement = document.documentElement;
    const scrollHinweisEreignisse = ["wheel", "touchstart", "pointerdown", "keydown"];
    let scrollHinweisTimer;

    function beendeScrollHinweis() {
        window.clearTimeout(scrollHinweisTimer);
        // Eine echte Eingabe soll die automatische Bewegung sofort stoppen.
        window.scrollTo(0, window.scrollY);
        htmlElement.classList.remove("portfolio--scrollhinweis");
        scrollHinweisEreignisse.forEach((ereignis) => {
            window.removeEventListener(ereignis, beendeScrollHinweis);
        });
    }

    scrollHinweisEreignisse.forEach((ereignis) => {
        window.addEventListener(ereignis, beendeScrollHinweis, { once: true, passive: true });
    });

    htmlElement.classList.add("portfolio--scrollhinweis");
    const scrollHinweisStrecke = Math.min(48, Math.max(24, window.innerHeight * 0.06));

    scrollHinweisTimer = window.setTimeout(() => {
        window.scrollTo({ top: scrollHinweisStrecke, behavior: "smooth" });
        scrollHinweisTimer = window.setTimeout(() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            scrollHinweisTimer = window.setTimeout(beendeScrollHinweis, 600);
        }, 650);
    }, 900);
}

if (cursorRegel && maskenRegel) {
    portfolioSeiten.forEach((portfolio) => {
        const scharfesBild = portfolio.querySelector(".portfolio__bild--scharf");

        if (!scharfesBild) {
            return;
        }

        portfolio.addEventListener("pointermove", (ereignis) => {
            // Ein Touch bleibt beim gewohnten Verhalten des Geräts.
            if (ereignis.pointerType === "touch") {
                return;
            }

            const portfolioRahmen = portfolio.getBoundingClientRect();
            const bildRahmen = scharfesBild.getBoundingClientRect();
            let maskenX = ereignis.clientX - bildRahmen.left;
            let maskenY = ereignis.clientY - bildRahmen.top;

            if (scharfesBild.classList.contains("portfolio__bild--gedreht")) {
                // Bei 90° Drehung werden Bildschirm-X/Y zu Bild-Y/X gespiegelt.
                const xImBildrahmen = ereignis.clientX - bildRahmen.left;
                const yImBildrahmen = ereignis.clientY - bildRahmen.top;
                maskenX = yImBildrahmen;
                maskenY = bildRahmen.width - xImBildrahmen;
            }

            // Die Eckklammer sitzt im Bühnenraster, die Maske braucht Bildkoordinaten.
            cursorRegel.style.setProperty("--cursor-x", `${ereignis.clientX - portfolioRahmen.left}px`);
            cursorRegel.style.setProperty("--cursor-y", `${ereignis.clientY - portfolioRahmen.top}px`);
            maskenRegel.style.setProperty("--maske-x", `${maskenX}px`);
            maskenRegel.style.setProperty("--maske-y", `${maskenY}px`);

            portfolio.classList.add("portfolio--cursoraktiv");
        });

        portfolio.addEventListener("pointerleave", () => {
            portfolio.classList.remove("portfolio--cursoraktiv");
        });
    });
}

// Wischbewegungen und Pfeile blättern durch die Fotos.
document.querySelectorAll(".projektgalerie").forEach((galerie) => {
    const streifen = galerie.querySelector(".projektgalerie__streifen");
    const zaehler = galerie.querySelector(".projektgalerie__zaehler");
    const rueckwaerts = galerie.querySelector(".projektgalerie__pfeil--zurueck");
    const vorwaerts = galerie.querySelector(".projektgalerie__pfeil--weiter");
    const seiten = Array.from(galerie.querySelectorAll(".projektgalerie__seite"));
    let sichtbareSeite = -1;
    let wischstart = null;
    let scrollradGesperrt = false;
    let scrollradDistanz = 0;
    let scrollradTimer = null;
    const scrollradSchwelle = 80;
    const scrollradSperrzeit = 60;
    const scrollradRuecksetzzeit = 150;

    if (!streifen || !zaehler || !rueckwaerts || !vorwaerts || seiten.length === 0) {
        return;
    }

    if (!galerie.classList.contains("projektgalerie--profil")) {
        // Die Sprachspalten lassen sich so auch mit der Tastatur einzeln scrollen.
        streifen.querySelectorAll(".projektgalerie__text").forEach((textSpalte) => {
            textSpalte.tabIndex = 0;
        });
    }

    function aktualisiereZaehler() {
        const index = Math.min(seiten.length - 1, Math.round(streifen.scrollLeft / streifen.clientWidth));

        if (index !== sichtbareSeite) {
            zaehler.textContent = `${index + 1}/${seiten.length}`;
            sichtbareSeite = index;
        }

        rueckwaerts.setAttribute("aria-label", "Vorheriges Foto");
        rueckwaerts.disabled = seiten.length === 1;
        vorwaerts.disabled = seiten.length === 1;
    }

    function wechsleFoto(richtung) {
        const aktuelleSeite = Math.round(streifen.scrollLeft / streifen.clientWidth);
        const zielseite = (aktuelleSeite + richtung + seiten.length) % seiten.length;
        streifen.scrollTo({ left: zielseite * streifen.clientWidth, behavior: "smooth" });
    }

    rueckwaerts.addEventListener("click", () => {
        wechsleFoto(-1);
    });

    vorwaerts.addEventListener("click", () => {
        wechsleFoto(1);
    });

    streifen.addEventListener("scroll", aktualisiereZaehler, { passive: true });
    streifen.addEventListener("wheel", (ereignis) => {
        // In einer Sprachspalte scrollt der Text, bevor die Galerie weiterblättert.
        if (Math.abs(ereignis.deltaY) <= Math.abs(ereignis.deltaX)) {
            return;
        }

        const textScrollbereich = ereignis.target instanceof Element
            ? ereignis.target.closest(".projektgalerie--profil .projektgalerie__texte")
                || ereignis.target.closest(".projektgalerie__text")
            : null;
        const kannTextScrollen = textScrollbereich && (ereignis.deltaY > 0
            ? textScrollbereich.scrollTop + textScrollbereich.clientHeight < textScrollbereich.scrollHeight
            : textScrollbereich.scrollTop > 0);

        if (kannTextScrollen) {
            return;
        }

        ereignis.preventDefault();
        if (scrollradGesperrt) {
            window.clearTimeout(scrollradTimer);
            scrollradTimer = window.setTimeout(() => {
                scrollradGesperrt = false;
                scrollradDistanz = 0;
            }, scrollradSperrzeit);
            return;
        }

        scrollradDistanz += ereignis.deltaY;
        if (Math.abs(scrollradDistanz) >= scrollradSchwelle) {
            scrollradGesperrt = true;
            wechsleFoto(scrollradDistanz > 0 ? 1 : -1);
            scrollradDistanz = 0;
        }

        window.clearTimeout(scrollradTimer);
        scrollradTimer = window.setTimeout(() => {
            scrollradGesperrt = false;
            scrollradDistanz = 0;
        }, scrollradGesperrt ? scrollradSperrzeit : scrollradRuecksetzzeit);
    }, { passive: false });
    streifen.addEventListener("pointerdown", (ereignis) => {
        if (ereignis.pointerType === "touch") {
            wischstart = {
                x: ereignis.clientX,
                y: ereignis.clientY,
                id: ereignis.pointerId
            };
        }
    });
    streifen.addEventListener("pointerup", (ereignis) => {
        if (!wischstart || wischstart.id !== ereignis.pointerId) {
            return;
        }

        const bewegungX = ereignis.clientX - wischstart.x;
        const bewegungY = ereignis.clientY - wischstart.y;
        wischstart = null;

        if (Math.abs(bewegungX) >= 50 && Math.abs(bewegungX) > Math.abs(bewegungY)) {
            wechsleFoto(bewegungX < 0 ? 1 : -1);
        }
    });
    streifen.addEventListener("pointercancel", () => {
        wischstart = null;
    });
    streifen.addEventListener("keydown", (ereignis) => {
        if (ereignis.key === "ArrowLeft" || ereignis.key === "ArrowRight") {
            ereignis.preventDefault();
            wechsleFoto(ereignis.key === "ArrowLeft" ? -1 : 1);
        }
    });

    window.addEventListener("resize", aktualisiereZaehler);

    const startbild = window.location.hash ? galerie.querySelector(window.location.hash) : null;
    if (startbild && startbild.classList.contains("projektgalerie__seite")) {
        requestAnimationFrame(() => startbild.scrollIntoView({ block: "nearest", inline: "start" }));
    }

    requestAnimationFrame(aktualisiereZaehler);
});
