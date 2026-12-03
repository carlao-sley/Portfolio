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

if (portfolioTitel && portfolioZaehler && projektLinks.length) {
    function aktualisiereAnzeige(portfolio) {
        const projektIndex = Array.from(portfolioSeiten).indexOf(portfolio);

        portfolioTitel.textContent = portfolio.dataset.titel;
        portfolioZaehler.textContent = `1/${portfolio.dataset.umfang}`;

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

// Ein Klick auf ein Startbild öffnet die passende Projektgalerie.
document.querySelectorAll(".projekte .portfolio").forEach((portfolio) => {
    portfolio.addEventListener("click", () => {
        window.location.href = portfolio.dataset.galerie;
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

// Waagrechte Wischbewegungen blättern durch Fotos; Klicks führen zurück zur Übersicht.
document.querySelectorAll(".projektgalerie").forEach((galerie) => {
    const streifen = galerie.querySelector(".projektgalerie__streifen");
    const zaehler = galerie.querySelector(".projektgalerie__zaehler");
    const rueckwaerts = galerie.querySelector(".projektgalerie__pfeil--zurueck");
    const vorwaerts = galerie.querySelector(".projektgalerie__pfeil--weiter");
    const seiten = Array.from(galerie.querySelectorAll(".projektgalerie__seite"));
    let sichtbareSeite = -1;
    let wischstart = null;
    let klickNachWisch = false;
    let wischklickTimer = null;
    let scrollradGesperrt = false;
    let scrollradDistanz = 0;
    let scrollradTimer = null;
    const scrollradSchwelle = 80;
    const scrollradSperrzeit = 60;
    const scrollradRuecksetzzeit = 150;

    if (!streifen || !zaehler || !rueckwaerts || !vorwaerts || seiten.length === 0) {
        return;
    }

    function aktualisiereZaehler() {
        const index = Math.min(seiten.length - 1, Math.round(streifen.scrollLeft / streifen.clientWidth));

        if (index !== sichtbareSeite) {
            zaehler.textContent = `${index + 1}/${seiten.length}`;
            sichtbareSeite = index;
        }

        rueckwaerts.setAttribute("aria-label", "Zurück zur Projektübersicht");
        vorwaerts.disabled = seiten.length === 1;
    }

    function wechsleFoto(richtung) {
        const aktuelleSeite = Math.round(streifen.scrollLeft / streifen.clientWidth);
        const zielseite = (aktuelleSeite + richtung + seiten.length) % seiten.length;
        streifen.scrollTo({ left: zielseite * streifen.clientWidth, behavior: "smooth" });
    }

    function unterdrueckeKlickNachWisch() {
        klickNachWisch = true;
        window.clearTimeout(wischklickTimer);
        wischklickTimer = window.setTimeout(() => {
            klickNachWisch = false;
        }, 300);
    }

    rueckwaerts.addEventListener("click", () => {
        window.location.href = galerie.dataset.uebersicht;
    });

    vorwaerts.addEventListener("click", () => {
        wechsleFoto(1);
    });

    streifen.addEventListener("scroll", aktualisiereZaehler, { passive: true });
    streifen.addEventListener("wheel", (ereignis) => {
        // Vertikales Scrollen blättert; horizontale Trackpad-Bewegungen bleiben unverändert.
        if (Math.abs(ereignis.deltaY) <= Math.abs(ereignis.deltaX)) {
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
    streifen.addEventListener("click", () => {
        if (klickNachWisch) {
            klickNachWisch = false;
            return;
        }

        window.location.href = galerie.dataset.uebersicht;
    });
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

        if (Math.abs(bewegungX) >= 50 || Math.abs(bewegungY) >= 50) {
            unterdrueckeKlickNachWisch();
        }
    });
    streifen.addEventListener("pointercancel", () => {
        if (wischstart) {
            unterdrueckeKlickNachWisch();
        }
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
