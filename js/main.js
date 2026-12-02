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

// Eine gemeinsame Kopf- und Fusszeile zeigt immer das Projekt in der Fenstermitte.
const portfolioTitel = document.querySelector(".portfolio__titel");
const portfolioZaehler = document.querySelector(".portfolio__zaehler");
const projektLinks = Array.from(document.querySelectorAll(".portfolio__zahlen a"));
const projektZurueck = document.querySelector(".portfolio__anzeige .portfolio__pfeil--zurueck");
const projektWeiter = document.querySelector(".portfolio__anzeige .portfolio__pfeil--weiter");

if (portfolioTitel && portfolioZaehler && projektLinks.length && projektZurueck && projektWeiter) {
    function aktualisiereAnzeige(portfolio) {
        const projektIndex = Array.from(portfolioSeiten).indexOf(portfolio);
        const vorherigesProjekt = portfolioSeiten[(projektIndex - 1 + portfolioSeiten.length) % portfolioSeiten.length];

        portfolioTitel.textContent = portfolio.dataset.titel;
        portfolioZaehler.textContent = `1/${portfolio.dataset.umfang}`;
        projektZurueck.href = `#${vorherigesProjekt.id}`;
        projektWeiter.href = portfolio.dataset.galerie;

        projektLinks.forEach((link, index) => {
            const istAktiv = index === projektIndex;
            link.parentElement.classList.toggle("portfolio__zahl--aktiv", istAktiv);

            if (istAktiv) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });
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

// Ein Wisch nach links auf einem Titelbild öffnet die Fotoübersicht des Projekts.
portfolioSeiten.forEach((portfolio) => {
    let startpunkt = null;
    let radbewegung = 0;
    let radtimer = null;

    // Auf der Übersicht öffnet ein horizontaler Trackpad-Wisch das Projekt.
    portfolio.addEventListener("wheel", (ereignis) => {
        if (ereignis.deltaX <= 0 || Math.abs(ereignis.deltaX) <= Math.abs(ereignis.deltaY)) {
            return;
        }

        const galerieAdresse = portfolio.dataset.galerie;
        if (!galerieAdresse) {
            return;
        }

        ereignis.preventDefault();
        radbewegung += ereignis.deltaX;
        window.clearTimeout(radtimer);
        radtimer = window.setTimeout(() => {
            if (radbewegung >= 12) {
                window.location.href = galerieAdresse;
            }

            radbewegung = 0;
        }, 80);
    }, { passive: false });

    portfolio.addEventListener("pointerdown", (ereignis) => {
        if (ereignis.pointerType === "touch") {
            startpunkt = {
                x: ereignis.clientX,
                y: ereignis.clientY,
                id: ereignis.pointerId
            };
        }
    });

    portfolio.addEventListener("pointerup", (ereignis) => {
        if (!startpunkt || startpunkt.id !== ereignis.pointerId) {
            return;
        }

        const bewegungX = ereignis.clientX - startpunkt.x;
        const bewegungY = ereignis.clientY - startpunkt.y;
        const galerieAdresse = portfolio.dataset.galerie;
        startpunkt = null;

        if (galerieAdresse && bewegungX < -70 && Math.abs(bewegungX) > Math.abs(bewegungY) * 1.2) {
            window.location.href = galerieAdresse;
        }
    });

    portfolio.addEventListener("pointercancel", () => {
        startpunkt = null;
    });
});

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

            // Die Eckklammer sitzt im Bühnenraster, die Maske braucht Bildkoordinaten.
            cursorRegel.style.setProperty("--cursor-x", `${ereignis.clientX - portfolioRahmen.left}px`);
            cursorRegel.style.setProperty("--cursor-y", `${ereignis.clientY - portfolioRahmen.top}px`);
            maskenRegel.style.setProperty("--maske-x", `${ereignis.clientX - bildRahmen.left}px`);
            maskenRegel.style.setProperty("--maske-y", `${ereignis.clientY - bildRahmen.top}px`);

            portfolio.classList.add("portfolio--cursoraktiv");
        });

        portfolio.addEventListener("pointerleave", () => {
            portfolio.classList.remove("portfolio--cursoraktiv");
        });
    });
}

// Wischbewegungen steuern Fotos und Projekte; diese Regeln halten Zähler und Pfeile synchron.
document.querySelectorAll(".projektgalerie").forEach((galerie) => {
    const streifen = galerie.querySelector(".projektgalerie__streifen");
    const zaehler = galerie.querySelector(".projektgalerie__zaehler");
    const rueckwaerts = galerie.querySelector(".projektgalerie__pfeil--zurueck");
    const vorwaerts = galerie.querySelector(".projektgalerie__pfeil--weiter");
    const seiten = Array.from(galerie.querySelectorAll(".projektgalerie__seite"));
    const projektLinks = Array.from(galerie.querySelectorAll(".projektgalerie__fuss .portfolio__zahlen a"));
    const projektIndex = projektLinks.findIndex((link) => link.getAttribute("aria-current") === "page");
    let sichtbareSeite = -1;
    let wischstart = null;
    let radbewegung = 0;
    let radachse = null;
    let radtimer = null;

    if (!streifen || !zaehler || !rueckwaerts || !vorwaerts || seiten.length === 0) {
        return;
    }

    function aktualisiereZaehler() {
        const index = Math.min(seiten.length - 1, Math.round(streifen.scrollLeft / streifen.clientWidth));

        if (index !== sichtbareSeite) {
            zaehler.textContent = `${index + 1}/${seiten.length}`;
            sichtbareSeite = index;
        }

        galerie.classList.toggle("projektgalerie--startbild-aktiv", index === 0);
        rueckwaerts.setAttribute("aria-label", "Vorheriges Foto");
        rueckwaerts.disabled = seiten.length === 1;
        vorwaerts.disabled = seiten.length === 1;
    }

    function wechsleFoto(richtung) {
        const aktuelleSeite = Math.round(streifen.scrollLeft / streifen.clientWidth);
        const zielseite = (aktuelleSeite + richtung + seiten.length) % seiten.length;
        streifen.scrollTo({ left: zielseite * streifen.clientWidth, behavior: "instant" });
    }

    function wechsleProjekt(richtung) {
        if (projektIndex < 0 || projektLinks.length < 2) {
            return;
        }

        const zielindex = (projektIndex + richtung + projektLinks.length) % projektLinks.length;
        window.location.href = projektLinks[zielindex].href;
    }

    rueckwaerts.addEventListener("click", () => {
        wechsleFoto(-1);
    });

    vorwaerts.addEventListener("click", () => {
        wechsleFoto(1);
    });

    streifen.addEventListener("scroll", aktualisiereZaehler, { passive: true });
    streifen.addEventListener("wheel", (ereignis) => {
        const achse = Math.abs(ereignis.deltaX) > Math.abs(ereignis.deltaY) ? "waagrecht" : "senkrecht";
        const bewegung = achse === "waagrecht" ? ereignis.deltaX : ereignis.deltaY;

        if (bewegung === 0 || Math.abs(ereignis.deltaX) === Math.abs(ereignis.deltaY)) {
            return;
        }

        ereignis.preventDefault();
        if (radachse !== achse) {
            radbewegung = 0;
            radachse = achse;
        }
        radbewegung += bewegung;
        window.clearTimeout(radtimer);
        radtimer = window.setTimeout(() => {
            if (Math.abs(radbewegung) >= 12) {
                const richtung = radbewegung > 0 ? 1 : -1;

                if (radachse === "senkrecht") {
                    wechsleProjekt(richtung);
                } else {
                    wechsleFoto(richtung);
                }
            }

            radbewegung = 0;
            radachse = null;
        }, 80);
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

        if (Math.abs(bewegungX) >= 50 && Math.abs(bewegungX) > Math.abs(bewegungY) * 1.2) {
            wechsleFoto(bewegungX < 0 ? 1 : -1);
        } else if (Math.abs(bewegungY) >= 50 && Math.abs(bewegungY) > Math.abs(bewegungX) * 1.2) {
            wechsleProjekt(bewegungY < 0 ? 1 : -1);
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
