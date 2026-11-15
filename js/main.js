/* ==========================================================================
   main.js — Shared behaviour for every page.
   Plain ES2018+, no dependencies, no build step.

Modules (each one bails out quietly if its markup is absent):
      1. theme        light/dark switch, persisted, respects OS preference
      2. nav          sticky header state + mobile drawer
      3. reveal       fade-in on scroll via IntersectionObserver
      4. typewriter   cycling job titles in the hero
      5. skills       animate proficiency bars when scrolled into view
      6. filters      client-side project filtering
      7. contactForm  validation + hand-off to WhatsApp / email
      8. i18n         Indonesian/English switch, persisted
      9. misc         footer year, back-to-top button + progress ring
      10. parallax     background grid drift
      11. particle     dot helix, binary rain, scan line, click sonar
      12. accents      one warm hue per primary language
      13. navIndicator single underline that slides between nav items
      14. spotlight    warm highlight that follows the pointer on cards
      15. countUp      hero statistics count up when scrolled into view
      16. progress     hairline scroll-progress bar along the top
      17. magnetic     buttons lean towards the cursor
      18. langPill     pill that slides between the language options
    ====================================================================== */

    (function () {
"use strict";

    var THEME_KEY = "may-portfolio-theme";
    var LANG_KEY = "may-portfolio-lang";
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* Indonesian is the source language baked into the HTML. English lives in
       data-* attributes and is swapped in by I18n when the visitor asks for it. */
    var lang = "id";
    try {
        if (window.localStorage.getItem(LANG_KEY) === "en") lang = "en";
    } catch (error) {
        /* Storage disabled — Indonesian is a safe default. */
    }

    function $(selector, scope) {
        return (scope || document).querySelector(selector);
    }

    function $$(selector, scope) {
        return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
    }

    /* Picks the right string from an { id, en } pair. */
    function tr(pairs) {
        return (lang === "en" && pairs.en) ? pairs.en : pairs.id;
    }

    /* ======================================================================
       1. Theme
       ====================================================================== */

    var THEME_COLORS = { dark: "#000000", light: "#f2eee5" };

    var Theme = {
        init: function () {
            // The inline <head> script already picked the theme. Sync the logos
            // and browser chrome to it so a stored "light" doesn't keep a white logo.
            Theme.apply(document.documentElement.getAttribute("data-theme") || "dark", false);

            var toggle = $(".theme-toggle");
            if (!toggle) return;

            toggle.addEventListener("click", function () {
                var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
                Theme.apply(next, true);
            });

            // Follow the OS only while the visitor has not made a choice.
            window
                .matchMedia("(prefers-color-scheme: dark)")
                .addEventListener("change", function (event) {
                    if (!Theme.getStored()) Theme.apply(event.matches ? "dark" : "light", false);
                });
        },

        apply: function (theme, persist) {
            document.documentElement.setAttribute("data-theme", theme);
            var color = THEME_COLORS[theme] || THEME_COLORS.dark;
            document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
                meta.setAttribute("content", color);
            });
            // Swap every cut-out logo (header and footer) so it stays legible.
            document.querySelectorAll("[data-logo-dark]").forEach(function (logo) {
                logo.setAttribute(
                    "src",
                    theme === "light" ? logo.getAttribute("data-logo-light") : logo.getAttribute("data-logo-dark")
                );
            });
            if (persist) {
                try {
                    window.localStorage.setItem(THEME_KEY, theme);
                } catch (error) {
                    /* Private mode / storage disabled — theme still works for this visit. */
                }
            }
        },

        getStored: function () {
            try {
                return window.localStorage.getItem(THEME_KEY);
            } catch (error) {
                return null;
            }
        }
    };

    /* ======================================================================
       2. Navigation
       ====================================================================== */

    var Nav = {
        init: function () {
            var header = $(".header");
            var toggle = $(".nav-toggle");
            var drawer = $(".nav");

            if (header) {
                var onScroll = function () {
                    header.classList.toggle("is-scrolled", window.scrollY > 12);
                };
                onScroll();
                window.addEventListener("scroll", onScroll, { passive: true });
            }

            if (toggle && drawer) {
                var setOpen = function (open) {
                    drawer.classList.toggle("is-open", open);
                    toggle.setAttribute("aria-expanded", String(open));
                };

                toggle.addEventListener("click", function () {
                    setOpen(toggle.getAttribute("aria-expanded") !== "true");
                });

                // Close after choosing a destination.
                $$("a", drawer).forEach(function (link) {
                    link.addEventListener("click", function () {
                        setOpen(false);
                    });
                });

                document.addEventListener("keydown", function (event) {
                    if (event.key === "Escape") setOpen(false);
                });

                document.addEventListener("click", function (event) {
                    if (!drawer.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
                });

                window.addEventListener("resize", function () {
                    if (window.innerWidth > 800) setOpen(false);
                });
            }

            // Static hosting gives us no server-side active state, so derive it
            // from the current filename.
            var current = window.location.pathname.split("/").pop() || "index.html";
            $$(".nav__link[href]").forEach(function (link) {
                if (link.getAttribute("href").split("#")[0] === current) {
                    link.setAttribute("aria-current", "page");
                }
            });
        }
    };

    /* ======================================================================
       3. Scroll reveal
       ====================================================================== */

    var Reveal = {
        init: function () {
            var items = $$(".reveal");
            if (!items.length) return;

            if (reduceMotion || !("IntersectionObserver" in window)) {
                items.forEach(function (el) {
                    el.classList.add("is-visible");
                });
                return;
            }

            var observer = new IntersectionObserver(
                function (entries) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) return;
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    });
                },
                { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
            );

            items.forEach(function (el, index) {
                // Stagger siblings slightly for a hand-off feel.
                if (!el.style.getPropertyValue("--reveal-delay")) {
                    var siblings = el.parentElement ? $$(".reveal", el.parentElement) : [];
                    var position = siblings.indexOf(el);
                    if (position > 0) el.style.setProperty("--reveal-delay", Math.min(position, 6) * 70 + "ms");
                    el.style.setProperty("--reveal-index", index);
                }
                observer.observe(el);
            });
        }
    };

    /* ======================================================================
       4. Typewriter (hero job titles)
       ====================================================================== */

    var Typewriter = {
        target: null,
        timer: null,

        roles: function () {
            var target = Typewriter.target;
            if (!target) return [];

            var source =
                lang === "en"
                    ? target.getAttribute("data-roles-en") || target.getAttribute("data-roles")
                    : target.getAttribute("data-roles");

            return (source || "")
                .split("|")
                .map(function (role) {
                    return role.trim();
                })
                .filter(Boolean);
        },

        init: function () {
            Typewriter.target = $("[data-typewriter]");
            Typewriter.start();
        },

        /* Restartable, so a language switch picks up the other set of roles. */
        start: function () {
            var target = Typewriter.target;
            if (!target) return;

            var roles = Typewriter.roles();
            if (!roles.length) return;

            window.clearTimeout(Typewriter.timer);

            if (reduceMotion) {
                target.textContent = roles[0];
                return;
            }

            var word = 0;
            var chars = 0;
            var deleting = false;

            var tick = function () {
                var role = roles[word];
                chars += deleting ? -1 : 1;
                target.textContent = role.slice(0, chars);

                var delay = deleting ? 45 : 85;

                if (!deleting && chars === role.length) {
                    deleting = true;
                    delay = 1700;
                } else if (deleting && chars === 0) {
                    deleting = false;
                    word = (word + 1) % roles.length;
                    delay = 320;
                }

                Typewriter.timer = window.setTimeout(tick, delay);
            };

            target.textContent = "";
            Typewriter.timer = window.setTimeout(tick, 320);
        }
    };

    /* ======================================================================
       5. Skill bars
       ====================================================================== */

    var Skills = {
        init: function () {
            var fills = $$("[data-skill-fill]");
            if (!fills.length) return;

            var apply = function (el) {
                // data-skill-fill is the single source of truth, e.g. data-skill-fill="88".
                var value = parseFloat(el.getAttribute("data-skill-fill"));
                if (isNaN(value)) value = 100;
                value = Math.min(100, Math.max(0, value));

                el.style.setProperty("--skill-width", value + "%");
                if (reduceMotion) {
                    el.classList.add("is-filled");
                    return;
                }
                // Force a reflow so the width transition has a start value to run from.
                void el.offsetWidth;
                el.classList.add("is-filled");
            };

            if (!("IntersectionObserver" in window)) {
                fills.forEach(apply);
                return;
            }

            var observer = new IntersectionObserver(
                function (entries) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) return;
                        apply(entry.target);
                        observer.unobserve(entry.target);
                    });
                },
                { threshold: 0.4 }
            );

            fills.forEach(function (el) {
                observer.observe(el);
            });
        }
    };

    /* ======================================================================
       6. Portfolio filters
       ====================================================================== */

    var Filters = {
        active: "all",

        init: function () {
            var controls = $$("[data-filter]");
            var grid = $("[data-work-grid]");
            if (!controls.length || !grid) return;

            var projects = $$("[data-category]", grid);
            var empty = $("[data-work-empty]");
            var counter = $("[data-work-count]");

            /* Derive the per-category counts from the markup so the pills can
               never drift out of sync when a project is added or removed. */
            controls.forEach(function (control) {
                var value = control.getAttribute("data-filter");
                var slot = $("[data-filter-count]", control);
                if (!slot) return;
                var matches =
                    value === "all"
                        ? projects.length
                        : projects.filter(function (project) {
                              return (project.getAttribute("data-category") || "").split(/\s+/).indexOf(value) !== -1;
                          }).length;
                slot.textContent = String(matches);
            });

            var apply = function (value, silent) {
                Filters.active = value;
                var shown = 0;

                projects.forEach(function (project, index) {
                    var categories = (project.getAttribute("data-category") || "").split(/\s+/);
                    var match = value === "all" || categories.indexOf(value) !== -1;

                    project.hidden = !match;
                    if (match) {
                        shown += 1;
                        if (!reduceMotion && !silent) {
                            project.style.animationDelay = Math.min(shown, 8) * 45 + "ms";
                            // Restart the entry animation.
                            project.style.animation = "none";
                            void project.offsetWidth;
                            project.style.animation = "";
                        }
                    }
                    void index;
                });

                controls.forEach(function (control) {
                    control.setAttribute("aria-pressed", String(control.getAttribute("data-filter") === value));
                });

                if (empty) empty.classList.toggle("is-visible", shown === 0);
                if (counter) {
                    counter.textContent =
                        shown === projects.length
                            ? tr({
                                  id: "Menampilkan seluruh " + projects.length + " proyek",
                                  en: "Showing all " + projects.length + " projects"
                              })
                            : tr({
                                  id: "Menampilkan " + shown + " dari " + projects.length + " proyek",
                                  en: "Showing " + shown + " of " + projects.length + " projects"
                              });
                }
            };

            Filters.apply = apply;

            controls.forEach(function (control) {
                control.addEventListener("click", function () {
                    apply(control.getAttribute("data-filter"), false);
                });
            });

            // Pre-select the filter named in the query string, e.g. ?filter=laravel
            var requested = new URLSearchParams(window.location.search).get("filter");
            var known = controls.some(function (c) {
                return c.getAttribute("data-filter") === requested;
            });
            apply(known ? requested : "all", true);
        }
    };

    /* ======================================================================
       7. Contact form
       Validates in the browser, then hands the message to WhatsApp (primary)
       or the mail client (fallback). No backend required.
       ====================================================================== */

    var ContactForm = {
        init: function () {
            var form = $("[data-contact-form]");
            if (!form) return;

            var status = $("[data-form-status]", form);
            var message = $("#message", form);
            var counter = $("[data-char-counter]");

            /* --- Live character counter --- */
            if (message && counter) {
                var max = parseInt(message.getAttribute("maxlength"), 10) || 2000;
                var updateCount = function () {
                    counter.textContent = message.value.length + " / " + max;
                };
                message.addEventListener("input", updateCount);
                updateCount();
            }

            /* --- Helpers --- */
            var errors = {};
            var lastStatus = null;

            var setFieldError = function (field, pairs) {
                var wrapper = field.closest(".field");
                var slot = wrapper ? $(".field__error", wrapper) : null;
                var messageText = pairs ? tr(pairs) : "";

                if (pairs) errors[field.id] = pairs;
                else delete errors[field.id];

                if (wrapper) wrapper.classList.toggle("has-error", Boolean(pairs));
                if (slot) slot.textContent = messageText;
                field.setAttribute("aria-invalid", pairs ? "true" : "false");
            };

            var setStatus = function (state, pairs) {
                if (!status) return;
                lastStatus = state ? { state: state, pairs: pairs } : null;
                status.className = "form__status" + (state ? " is-visible is-" + state : "");
                status.textContent = state ? tr(pairs) : "";
            };

            var validate = function (field, test) {
                var value = field.value.trim();
                if (!value) {
                    setFieldError(field, { id: "Wajib diisi.", en: "This field is required." });
                    return false;
                }
                var error = test(value);
                setFieldError(field, error || null);
                return !error;
            };

            var rules = {
                name: function (value) {
                    return value.length >= 2
                        ? ""
                        : { id: "Nama minimal 2 karakter.", en: "Name must be at least 2 characters." };
                },
                email: function (value) {
                    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
                        ? ""
                        : { id: "Format email belum benar.", en: "That email format is not valid." };
                },
                subject: function (value) {
                    return value.length >= 3
                        ? ""
                        : { id: "Subjek minimal 3 karakter.", en: "Subject must be at least 3 characters." };
                },
                message: function (value) {
                    return value.length >= 10
                        ? ""
                        : { id: "Pesan minimal 10 karakter.", en: "Message must be at least 10 characters." };
                }
            };

            ContactForm.rerender = function () {
                Object.keys(errors).forEach(function (id) {
                    var field = document.getElementById(id);
                    var slot = field ? $(".field__error", field.closest(".field")) : null;
                    if (slot) slot.textContent = tr(errors[id]);
                });
                if (lastStatus && status) status.textContent = tr(lastStatus.pairs);
            };

            /* --- Clear the error as soon as the field becomes valid --- */
            $$(".field__control", form).forEach(function (field) {
                field.addEventListener("input", function () {
                    if (field.closest(".field").classList.contains("has-error") && rules[field.id]) {
                        setFieldError(field, rules[field.id](field.value.trim()));
                    }
                });
            });

            /* --- Submit --- */
            form.addEventListener("submit", function (event) {
                event.preventDefault();

                var fields = ["name", "email", "subject", "message"].map(function (id) {
                    return document.getElementById(id);
                });

                var firstInvalid = null;
                fields.forEach(function (field) {
                    if (!field) return;
                    var ok = validate(field, rules[field.id] || function () { return ""; });
                    if (!ok && !firstInvalid) firstInvalid = field;
                });

                if (firstInvalid) {
                    setStatus("error", {
                        id: "Ada beberapa kolom yang perlu diperbaiki sebelum dikirim.",
                        en: "Please fix the highlighted fields before sending."
                    });
                    firstInvalid.focus();
                    return;
                }

                var name = document.getElementById("name").value.trim();
                var email = document.getElementById("email").value.trim();
                var subject = document.getElementById("subject").value.trim();
                var body = document.getElementById("message").value.trim();

                var text =
                    lang === "en"
                        ? "Hi Afiq, I would like to get in touch.\n\n" +
                          "Subject: " + subject + "\n\n" +
                          body + "\n\n" +
                          "My email: " + email
                        : "Halo Afiq, saya " + name + " ingin menghubungi Anda.\n\n" +
                          "Subjek: " + subject + "\n\n" +
                          body + "\n\n" +
                          "Email saya: " + email;

                var channel = form.getAttribute("data-channel") || "whatsapp";

                if (channel === "whatsapp") {
                    // Digits only, no "+" — wa.me expects that format.
                    var phone = (form.getAttribute("data-phone") || "").replace(/\D/g, "");
                    window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(text), "_blank", "noopener");
                    setStatus("success", {
                        id:
                            "Terima kasih, " + name + "! Pesan Anda sudah dibuka di WhatsApp — tekan kirim untuk menyelesaikannya.",
                        en:
                            "Thank you, " + name + "! Your message is open in WhatsApp — press send to finish."
                    });
                } else {
                    window.location.href =
                        "mailto:" +
                        form.getAttribute("data-email") +
                        "?subject=" +
                        encodeURIComponent("[Portofolio] " + subject) +
                        "&body=" +
                        encodeURIComponent(text);
                    setStatus("success", {
                        id: "Aplikasi email Anda sudah dibuka dengan pesan yang terisi.",
                        en: "Your email app is open with the message ready to send."
                    });
                }

                form.reset();
                if (counter) counter.textContent = "0 / 2000";
                errors = {};
                lastStatus = null;
                $$(".field", form).forEach(function (wrapper) {
                    wrapper.classList.remove("has-error");
                    var slot = $(".field__error", wrapper);
                    if (slot) slot.textContent = "";
                });
            });
        },

        /* Re-renders validation messages after a language switch. */
        rerender: function () {
            /* replaced during init when a form is present */
        }
    };

    /* ======================================================================
       8. Language
       Indonesian is baked into the HTML. English sits in data-* attributes
       and is swapped in here, so the Indonesian copy stays readable in the
       source and remains the fallback when JavaScript is unavailable.
       ====================================================================== */

    var I18n = {
        /* Attribute-driven translations, in the form [marker, real attribute]. */
        ATTRS: [
            ["data-en-alt", "alt"],
            ["data-en-aria", "aria-label"],
            ["data-en-ph", "placeholder"]
        ],

        /* The Indonesian copy lives in the markup, so it is captured once before the
           first swap. Without this, elements that contain markup (<strong>, <em>)
           would lose it permanently the first time English is applied. */
        originals: new WeakMap(),

        capture: function (el) {
            var record = I18n.originals.get(el);
            if (record) return record;

            record = { html: el.innerHTML, attrs: {} };
            I18n.ATTRS.forEach(function (pair) {
                record.attrs[pair[1]] = el.getAttribute(pair[1]);
            });
            I18n.originals.set(el, record);
            return record;
        },

        init: function () {
            var buttons = $$("[data-lang]");
            if (!buttons.length) return;

            var targets = $$("[data-en]");
            I18n.ATTRS.forEach(function (pair) {
                targets = targets.concat($$("[" + pair[0] + "]"));
            });
            targets.forEach(I18n.capture);

            buttons.forEach(function (button) {
                button.addEventListener("click", function () {
                    var next = button.getAttribute("data-lang") === "en" ? "en" : "id";
                    if (next === lang) return;
                    lang = next;
                    try {
                        window.localStorage.setItem(LANG_KEY, lang);
                    } catch (error) {
                        /* Storage disabled — the choice lasts for this visit only. */
                    }
                    I18n.apply();
                });
            });

            I18n.apply();
        },

        apply: function () {
            var en = lang === "en";
            document.documentElement.setAttribute("lang", lang);

            $$("[data-en]").forEach(function (el) {
                var record = I18n.capture(el);
                // textContent towards English keeps any markup in data-en unparsed;
                // innerHTML back to Indonesian restores the original <strong>/<em> nodes.
                if (en) el.textContent = el.getAttribute("data-en") || record.html;
                else el.innerHTML = record.html;
            });

            I18n.ATTRS.forEach(function (pair) {
                var marker = pair[0];
                var attribute = pair[1];
                $$("[" + marker + "]").forEach(function (el) {
                    var record = I18n.capture(el);
                    var value = en ? el.getAttribute(marker) : record.attrs[attribute];
                    if (value !== null) el.setAttribute(attribute, value);
                });
            });

            // Title and description live on <html> so the validator can still read a plain <title>.
            var root = document.documentElement;
            var idTitle = root.getAttribute("data-id-title");
            if (idTitle === null) {
                root.setAttribute("data-id-title", document.title);
                idTitle = document.title;
            }
            var enTitle = root.getAttribute("data-en-title");
            if (enTitle) document.title = en ? enTitle : idTitle;

            var idDesc = root.getAttribute("data-id-desc");
            var description = document.querySelector('meta[name="description"]');
            if (description) {
                if (idDesc === null) {
                    root.setAttribute("data-id-desc", description.getAttribute("content") || "");
                    idDesc = root.getAttribute("data-id-desc");
                }
                document.querySelectorAll('meta[name="description"]').forEach(function (meta) {
                    meta.setAttribute("content", en ? root.getAttribute("data-en-desc") || idDesc : idDesc);
                });
            }

            $$("[data-lang]").forEach(function (button) {
                button.setAttribute("aria-pressed", String(button.getAttribute("data-lang") === lang));
            });

            // Re-render anything the modules generated in the other language.
            if (Typewriter.target) Typewriter.start();
            if (Filters.apply) Filters.apply(Filters.active, true);
            if (typeof ContactForm.rerender === "function") ContactForm.rerender();
        }
    };

    /* ======================================================================
       9. Odds and ends
       ====================================================================== */

    var Misc = {
        init: function () {
            $$("[data-year]").forEach(function (el) {
                el.textContent = String(new Date().getFullYear());
            });

            var toTop = $(".back-to-top");
            if (toTop) {
                // A thin ring around the button that doubles as a scroll gauge.
                var svgNS = "http://www.w3.org/2000/svg";
                var ring = document.createElementNS(svgNS, "svg");
                ring.setAttribute("class", "back-to-top__ring");
                ring.setAttribute("viewBox", "0 0 42 42");
                ring.setAttribute("aria-hidden", "true");
                var circle = document.createElementNS(svgNS, "circle");
                circle.setAttribute("cx", "21");
                circle.setAttribute("cy", "21");
                circle.setAttribute("r", "19");
                ring.appendChild(circle);
                toTop.appendChild(ring);

                var circumference = 2 * Math.PI * 19;
                circle.style.strokeDasharray = circumference + " " + circumference;

                var onScroll = function () {
                    toTop.classList.toggle("is-visible", window.scrollY > 520);
                    var max = document.documentElement.scrollHeight - window.innerHeight;
                    var progress = max > 0 ? window.scrollY / max : 0;
                    if (progress < 0) progress = 0;
                    else if (progress > 1) progress = 1;
                    circle.style.strokeDashoffset = (circumference * (1 - progress)).toFixed(2);
                };
                onScroll();
                window.addEventListener("scroll", onScroll, { passive: true });
                toTop.addEventListener("click", function () {
                    window.scrollTo({
                        top: 0,
                        behavior: reduceMotion ? "auto" : "smooth"
                    });
                });
            }
        }
    };

    /* ======================================================================
       10. Parallax
       ====================================================================== */

    var Parallax = {
        init: function () {
            if (reduceMotion) return;
            var root = document.documentElement;
            var ticking = false;
            var update = function () {
                ticking = false;
                root.style.setProperty("--scroll-shift", (-window.scrollY * 0.06).toFixed(2) + "px");
            };
            var onScroll = function () {
                if (ticking) return;
                ticking = true;
                window.requestAnimationFrame(update);
            };
            update();
            window.addEventListener("scroll", onScroll, { passive: true });
        }
    };

    /* ======================================================================
       11. Particle field
       A double helix of dots turning in the dark, with binary rain (0/1
       glyphs), a slow scan line, and click sonar pings behind it.
       Warm-only, depth-driven, and very subtle for a cyber-tech feel.
       ====================================================================== */

    /* "#rrggbb" or "#rgb" (as read from the theme tokens) to [r, g, b]. */
    function cssRGB(value) {
        value = (value || "").trim();
        if (value.charAt(0) === "#") {
            if (value.length === 4) {
                value = "#" + value[1] + value[1] + value[2] + value[2] + value[3] + value[3];
            }
            return [
                parseInt(value.slice(1, 3), 16),
                parseInt(value.slice(3, 5), 16),
                parseInt(value.slice(5, 7), 16)
            ];
        }
        return [255, 255, 255];
    }

    var Field = {
        canvas: null,
        ctx: null,
        streamsCanvas: null,
        streams: null,
        binCols: [],
        binFont: 14,
        last: 0,
        ripples: [],
        points: [],
        proj: [],
        colors: [],
        composite: "lighter",
        w: 0,
        h: 0,
        dpr: 1,
        mx: 0,
        my: 0,
        cx: 0,
        cy: 0,
        raf: 0,

        init: function () {
            if (!document.body) return;

            var canvas = document.createElement("canvas");
            canvas.className = "particles";
            canvas.setAttribute("aria-hidden", "true");
            document.body.appendChild(canvas);

            Field.canvas = canvas;
            Field.ctx = canvas.getContext("2d");
            if (!Field.ctx) {
                canvas.parentNode.removeChild(canvas);
                return;
            }

            // A second, dimmer canvas behind the helix: binary rain (0/1 glyphs).
            var streams = document.createElement("canvas");
            streams.className = "particles streams";
            streams.setAttribute("aria-hidden", "true");
            document.body.appendChild(streams);
            Field.streamsCanvas = streams;
            Field.streams = streams.getContext("2d");

            Field.readColors();
            Field.resize();

            window.addEventListener("resize", Field.resize);
            window.addEventListener("pointermove", Field.onPointer, { passive: true });
            window.addEventListener("pointerdown", Field.onPing, { passive: true });
            document.addEventListener("visibilitychange", Field.onVisibility);

            // Swapping the theme swaps the dot colours too.
            if (window.MutationObserver) {
                new MutationObserver(Field.readColors).observe(document.documentElement, {
                    attributes: true,
                    attributeFilter: ["data-theme"]
                });
            }

            if (reduceMotion) {
                Field.draw(1200); // one still frame, no loop
                return;
            }
            Field.raf = window.requestAnimationFrame(Field.loop);
        },

        readColors: function () {
            var styles = window.getComputedStyle(document.documentElement);
            Field.colors = [cssRGB(styles.getPropertyValue("--dot")), cssRGB(styles.getPropertyValue("--dot-2"))];
            Field.composite =
                document.documentElement.getAttribute("data-theme") === "light" ? "source-over" : "lighter";
        },

        resize: function () {
            Field.dpr = Math.min(window.devicePixelRatio || 1, 2);
            Field.w = window.innerWidth;
            Field.h = window.innerHeight;
            Field.canvas.width = Math.round(Field.w * Field.dpr);
            Field.canvas.height = Math.round(Field.h * Field.dpr);
            if (Field.streamsCanvas) {
                Field.streamsCanvas.width = Math.round(Field.w * Field.dpr);
                Field.streamsCanvas.height = Math.round(Field.h * Field.dpr);
            }
            Field.build();
        },

        /* Lay out a double helix: two strands wound 180° apart, with dots for
           the base pairs bridging them. Coordinates live in a unit ball so
           draw() can spin the whole thing and project it. */
        build: function () {
            var TAU = Math.PI * 2;
            var TURNS = 3.2;
            var RADIUS = 0.22;
            var HEIGHT = 1.7;
            var mobile = Field.w < 720;
            var strandCount = mobile ? 42 : 64;
            var rungCount = mobile ? 10 : 16;
            var rungDots = 4;
            var points = [];
            var i;
            var u;
            var y;
            var angle;

            for (i = 0; i < strandCount; i++) {
                u = i / (strandCount - 1);
                y = (u - 0.5) * HEIGHT;
                angle = u * TURNS * TAU;
                var strandX = Math.cos(angle) * RADIUS;
                var strandZ = Math.sin(angle) * RADIUS;
                var size = 0.85 + Math.random() * 0.25;
                points.push({ x: strandX, y: y, z: strandZ, tint: 0, size: size, gain: 1 });
                points.push({ x: -strandX, y: y, z: -strandZ, tint: 1, size: size, gain: 1 });
            }

            for (i = 0; i < rungCount; i++) {
                u = i / (rungCount - 1);
                y = (u - 0.5) * HEIGHT;
                angle = u * TURNS * TAU;
                var rungX = Math.cos(angle) * RADIUS;
                var rungZ = Math.sin(angle) * RADIUS;
                for (var j = 1; j <= rungDots; j++) {
                    var f = j / (rungDots + 1);
                    points.push({
                        x: rungX * (1 - 2 * f),
                        y: y,
                        z: rungZ * (1 - 2 * f),
                        tint: j % 2,
                        size: 0.65,
                        gain: 0.5
                    });
                }
            }

            Field.points = points;

            // Binary-rain columns: vertical lanes of 0/1 glyphs behind the helix.
            if (Field.streams) {
                var fs = Field.binFont;
                var cols = Math.max(6, Math.floor(Field.w / (fs * 1.4)));
                Field.binCols = [];
                for (i = 0; i < cols; i++) {
                    Field.binCols.push({
                        x: i * fs * 1.4 + fs * 0.2,
                        y: Math.random() * Field.h,
                        speed: 24 + Math.random() * 70,
                        tail: 8 + Math.floor(Math.random() * 22),
                        step: Math.random() * 100,
                        tint: i % 2,
                        alpha: 0.08 + Math.random() * 0.2
                    });
                }
            }
        },

        onPointer: function (event) {
            Field.mx = (event.clientX / Field.w) * 2 - 1;
            Field.my = (event.clientY / Field.h) * 2 - 1;
        },

        // Every click/tap drops a sonar ping: a ring of dots that blooms out.
        onPing: function (event) {
            if (reduceMotion) return;
            Field.ripples.push({ x: event.clientX, y: event.clientY, born: performance.now() });
            if (Field.ripples.length > 6) Field.ripples.shift();
        },

        onVisibility: function () {
            if (document.hidden) {
                window.cancelAnimationFrame(Field.raf);
                Field.raf = 0;
            } else if (!reduceMotion && !Field.raf) {
                Field.raf = window.requestAnimationFrame(Field.loop);
            }
        },

        loop: function (now) {
            Field.draw(now);
            Field.raf = window.requestAnimationFrame(Field.loop);
        },

        draw: function (now) {
            var ctx = Field.ctx;
            if (!ctx) return;

            var w = Field.w;
            var h = Field.h;
            ctx.setTransform(Field.dpr, 0, 0, Field.dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.globalCompositeOperation = Field.composite;

            // Binary rain: columns of 0/1 glyphs drifting down behind the helix.
            var dt = Field.last ? Math.min((now - Field.last) / 1000, 0.05) : 0.016;
            Field.last = now;
            if (Field.streams) {
                var sctx = Field.streams;
                sctx.setTransform(Field.dpr, 0, 0, Field.dpr, 0, 0);
                sctx.clearRect(0, 0, w, h);
                sctx.globalCompositeOperation = Field.composite;
                var fs = Field.binFont;
                sctx.font = fs + "px ui-monospace, SFMono-Regular, Menlo, monospace";
                sctx.textBaseline = "top";
                for (var sc = 0; sc < Field.binCols.length; sc++) {
                    var col = Field.binCols[sc];
                    col.y += col.speed * dt;
                    col.step += dt * 3.5;
                    if (col.y - col.tail * fs > h) {
                        col.y = -Math.random() * h * 0.4;
                        col.speed = 24 + Math.random() * 70;
                        col.tail = 8 + Math.floor(Math.random() * 22);
                    }
                    var base = Field.colors[col.tint % Field.colors.length] || Field.colors[0];
                    for (var k = 0; k < col.tail; k++) {
                        var cy = col.y - k * fs;
                        if (cy < -fs || cy > h) continue;
                        var cell = Math.floor(cy / fs);
                        var bit = ((cell * 31 + sc * 17 + Math.floor(col.step)) & 1) === 0 ? "0" : "1";
                        var decay = 1 - k / col.tail;
                        var a = k === 0 ? Math.min(1, col.alpha * 1.7) : col.alpha * decay * decay;
                        sctx.fillStyle = "rgba(" + base[0] + "," + base[1] + "," + base[2] + "," + a.toFixed(3) + ")";
                        sctx.fillText(bit, col.x, cy);
                    }
                }
            }

            // A faint horizontal scanner drifts down the field: a soft band
            // with a dotted leading edge. Ambient, dots only.
            var scanY = ((now * 0.028) % (h + 240)) - 120;
            var scanCol = Field.colors[1] || Field.colors[0];
            var scanRGB = scanCol[0] + "," + scanCol[1] + "," + scanCol[2];
            var band = ctx.createLinearGradient(0, scanY - 46, 0, scanY + 46);
            band.addColorStop(0, "rgba(" + scanRGB + ",0)");
            band.addColorStop(0.5, "rgba(" + scanRGB + ",0.045)");
            band.addColorStop(1, "rgba(" + scanRGB + ",0)");
            ctx.fillStyle = band;
            ctx.fillRect(0, scanY - 46, w, 92);
            ctx.beginPath();
            for (var sx = 0; sx < w; sx += 12) {
                ctx.rect(sx, scanY, 1.4, 1.4);
            }
            ctx.fillStyle = "rgba(" + scanRGB + ",0.09)";
            ctx.fill();

            // Ease the pointer so the parallax feels weighted, not jittery.
            Field.cx += (Field.mx - Field.cx) * 0.05;
            Field.cy += (Field.my - Field.cy) * 0.05;

            var spread = Math.min(w, h) * 0.42;
            var focal = spread * 2.2;
            var originX = w * 0.5;
            var originY = h * 0.5;
            var rBase = spread * 0.004;

            // Spin the helix around its own (vertical) axis; the pointer nudges
            // the angle and tilt so it feels alive under the cursor.
            var t = now * 0.001;
            var ry = t * 0.42 + Field.cx * 0.7 + window.scrollY * 0.0006;
            var rx = 0.16 + Field.cy * 0.3;
            var cosY = Math.cos(ry);
            var sinY = Math.sin(ry);
            var cosX = Math.cos(rx);
            var sinX = Math.sin(rx);
            var pulse = 0.92 + Math.sin(t * 0.24) * 0.08;

            var points = Field.points;
            var proj = Field.proj || (Field.proj = []);

            for (var i = 0; i < points.length; i++) {
                var p = points[i];

                var x1 = p.x * cosY - p.z * sinY;
                var z1 = p.x * sinY + p.z * cosY;
                var y1 = p.y * cosX - z1 * sinX;
                var z2 = p.y * sinX + z1 * cosX;

                var scale = focal / (focal + z2 * spread);
                var depth = 1 - (z2 + 0.4) / 0.8; // 0 far … 1 near, over the helix range
                if (depth < 0) depth = 0;
                else if (depth > 1) depth = 1;

                var slot = proj[i] || (proj[i] = {});
                slot.sx = originX + x1 * spread * scale;
                slot.sy = originY + y1 * spread * scale;
                slot.depth = depth;
                slot.tint = p.tint;
                slot.size = p.size;
                slot.gain = p.gain;
            }

            // Dots only — no connecting lines, just the points.
            for (var n = 0; n < points.length; n++) {
                var q = proj[n];
                var radius = rBase * q.size * (0.4 + 1.0 * q.depth);
                var alpha = (0.07 + 0.6 * q.depth) * q.gain * pulse;
                var col = Field.colors[q.tint] || Field.colors[0];

                ctx.beginPath();
                ctx.arc(q.sx, q.sy, radius, 0, 6.2832);
                ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + alpha.toFixed(3) + ")";
                ctx.fill();
            }

            // Sonar pings: each click blooms a ring of dots outwards.
            if (Field.ripples.length) {
                var life = 850;
                for (var ri = Field.ripples.length - 1; ri >= 0; ri--) {
                    var rip = Field.ripples[ri];
                    var age = now - rip.born;
                    if (age < 0 || age > life) {
                        Field.ripples.splice(ri, 1);
                        continue;
                    }
                    var prog = age / life;
                    var rad = 12 + prog * 150;
                    var fade = (1 - prog) * (1 - prog);
                    var pc = Field.colors[0] || [255, 200, 150];
                    ctx.beginPath();
                    for (var pi = 0; pi < 30; pi++) {
                        var ang = (pi / 30) * 6.2832 + prog * 1.4;
                        ctx.rect(rip.x + Math.cos(ang) * rad, rip.y + Math.sin(ang) * rad, 1.8, 1.8);
                    }
                    ctx.fillStyle = "rgba(" + pc[0] + "," + pc[1] + "," + pc[2] + "," + (0.55 * fade).toFixed(3) + ")";
                    ctx.fill();
                }
            }
        }
    };

    /* ======================================================================
       12. Project accents
       ====================================================================== */

    // One warm hue per primary language. Kept in the warm range on purpose.
    var LANG_COLORS = {
        typescript: "#d99a2b",
        javascript: "#c9a52e",
        laravel: "#c4552f",
        astro: "#d1703a",
        php: "#b0703f",
        html: "#a9743f"
    };

    function langColor(text) {
        var t = String(text).toLowerCase();
        for (var key in LANG_COLORS) {
            if (t.indexOf(key) > -1) return LANG_COLORS[key];
        }
        return null;
    }

    var ProjectAccents = {
        init: function () {
            document.querySelectorAll(".project").forEach(function (project) {
                var lang = project.querySelector(".project__lang");
                if (!lang) return;
                var color = langColor(lang.textContent);
                if (color) project.style.setProperty("--project-color", color);
            });
        }
    };

    /* ======================================================================
       13. Nav indicator
       One underline that rests under the active page and slides to whichever
       item is hovered or focused. Built here so no markup has to repeat it.
       ====================================================================== */

    var NavIndicator = {
        init: function () {
            var nav = $(".nav");
            if (!nav) return;

            var links = $$(".nav__link", nav);
            if (links.length < 2) return;

            var bar = document.createElement("span");
            bar.className = "nav__indicator";
            bar.setAttribute("aria-hidden", "true");
            nav.appendChild(bar);

            var active = $(".nav__link[aria-current='page']", nav) || links[0];

            var place = function (link) {
                bar.style.setProperty("--ind-x", link.offsetLeft + link.offsetWidth / 2 + "px");
                bar.style.setProperty("--ind-w", link.offsetWidth + "px");
            };
            var rest = function () {
                place(active);
            };

            links.forEach(function (link) {
                link.addEventListener("pointerenter", function () {
                    place(link);
                });
                link.addEventListener("focus", function () {
                    place(link);
                });
            });

            nav.addEventListener("pointerleave", rest);
            nav.addEventListener("focusout", function (event) {
                if (!nav.contains(event.relatedTarget)) rest();
            });
            window.addEventListener("resize", rest);
            window.addEventListener("load", rest);

            rest();
        }
    };

    /* ======================================================================
       14. Card spotlight
       Tracks the pointer inside each project card and hands the position to
       CSS as custom properties. Pointer devices only.
       ====================================================================== */

    var Spotlight = {
        init: function () {
            if (reduceMotion || !window.matchMedia("(pointer: fine)").matches) return;

            $$(".project").forEach(function (card) {
                card.addEventListener("pointermove", function (event) {
                    var rect = card.getBoundingClientRect();
                    card.style.setProperty("--spot-x", event.clientX - rect.left + "px");
                    card.style.setProperty("--spot-y", event.clientY - rect.top + "px");
                });
            });
        }
    };

    /* ======================================================================
       15. Count up
       Hero statistics tick from zero to their real value once they are on
       screen. Text-only values (e.g. "Tersedia") are left untouched.
       ====================================================================== */

    var CountUp = {
        init: function () {
            var values = $$(".hero__fact-value").filter(function (el) {
                return /^\d+\+?$/.test(el.textContent.trim());
            });
            if (!values.length) return;
            if (reduceMotion || !("IntersectionObserver" in window)) return;

            var run = function (el) {
                var raw = el.textContent.trim();
                var suffix = raw.indexOf("+") > -1 ? "+" : "";
                var target = parseInt(raw, 10);
                var duration = 900;
                var start = null;

                var step = function (now) {
                    if (start === null) start = now;
                    var progress = Math.min((now - start) / duration, 1);
                    var eased = 1 - Math.pow(1 - progress, 3);
                    el.textContent = Math.round(target * eased) + suffix;
                    if (progress < 1) window.requestAnimationFrame(step);
                    else el.textContent = target + suffix;
                };

                el.textContent = "0" + suffix;
                window.requestAnimationFrame(step);
            };

            var observer = new IntersectionObserver(
                function (entries) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) return;
                        observer.unobserve(entry.target);
                        run(entry.target);
                    });
                },
                { threshold: 0.5 }
            );

            values.forEach(function (el) {
                observer.observe(el);
            });
        }
    };

    /* ======================================================================
       16. Scroll progress
       A hairline across the top of the viewport that fills as you scroll.
       ====================================================================== */

    var ScrollProgress = {
        init: function () {
            if (!document.body) return;

            var bar = document.createElement("div");
            bar.className = "scroll-progress";
            bar.setAttribute("aria-hidden", "true");
            document.body.appendChild(bar);

            var ticking = false;
            var update = function () {
                ticking = false;
                var max = document.documentElement.scrollHeight - window.innerHeight;
                var progress = max > 0 ? window.scrollY / max : 0;
                if (progress < 0) progress = 0;
                else if (progress > 1) progress = 1;
                bar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
            };
            var onScroll = function () {
                if (ticking) return;
                ticking = true;
                window.requestAnimationFrame(update);
            };

            update();
            window.addEventListener("scroll", onScroll, { passive: true });
            window.addEventListener("resize", update);
        }
    };

    /* ======================================================================
       17. Magnetic buttons
       Buttons lean a few pixels towards the cursor, then settle back.
       ====================================================================== */

    var Magnetic = {
        init: function () {
            if (reduceMotion || !window.matchMedia("(pointer: fine)").matches) return;

            $$(".btn, .icon-btn").forEach(function (el) {
                el.addEventListener("pointermove", function (event) {
                    var rect = el.getBoundingClientRect();
                    el.style.setProperty("--mag-x", ((event.clientX - (rect.left + rect.width / 2)) * 0.28).toFixed(1) + "px");
                    el.style.setProperty("--mag-y", ((event.clientY - (rect.top + rect.height / 2)) * 0.28).toFixed(1) + "px");
                });
                el.addEventListener("pointerleave", function () {
                    el.style.setProperty("--mag-x", "0px");
                    el.style.setProperty("--mag-y", "0px");
                });
            });
        }
    };

    /* ======================================================================
       18. Language pill
       One pill slides between ID and EN instead of the highlight popping.
       ====================================================================== */

    var LangPill = {
        init: function () {
            var wrap = $(".lang-switch");
            if (!wrap) return;

            var buttons = $$(".lang-switch__btn", wrap);
            if (buttons.length < 2) return;

            var pill = document.createElement("span");
            pill.className = "lang-switch__pill";
            pill.setAttribute("aria-hidden", "true");
            wrap.insertBefore(pill, wrap.firstChild);

            var move = function () {
                var active = $(".lang-switch__btn[aria-pressed='true']", wrap) || buttons[0];
                pill.style.setProperty("--pill-x", active.offsetLeft + "px");
                pill.style.setProperty("--pill-w", active.offsetWidth + "px");
            };

            // I18n flips aria-pressed on click, and its listener is registered
            // first, so the pill can read the new state straight away.
            buttons.forEach(function (button) {
                button.addEventListener("click", move);
            });
            window.addEventListener("resize", move);
            window.addEventListener("load", move);
            move();
        }
    };

    /* ======================================================================
       Boot
       ====================================================================== */

    function init() {
        I18n.init();
        Theme.init();
        Nav.init();
        NavIndicator.init();
        Reveal.init();
        Typewriter.init();
        Skills.init();
        Filters.init();
        ContactForm.init();
        Misc.init();
        Parallax.init();
        Field.init();
        ProjectAccents.init();
        Spotlight.init();
        CountUp.init();
        ScrollProgress.init();
        Magnetic.init();
        LangPill.init();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
