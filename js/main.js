/* ==========================================================================
   main.js — Shared behaviour for every page.
   Plain ES2018+, zero dependencies, zero build step.

   Modules (each one bails out quietly if its markup is absent):
      1. theme        light/dark switch, persisted, respects OS preference
      2. nav          sticky header state, mobile drawer, accurate active state
      3. reveal       subtle fade-in on scroll via IntersectionObserver
      4. typewriter   cycling focus areas in the hero
      5. filters      client-side project filtering with live counts
      6. contactForm  validation, bilingual error/success states, WhatsApp/email
      7. i18n         Indonesian/English switch, persisted
      8. misc         footer year, back-to-top button + progress ring
      9. parallax     subtle background grid drift
     10. field        single lightweight ambient dot-helix canvas (30fps cap)
     11. accents      warm hue per primary language
     12. navIndicator sliding underline for desktop nav
     13. spotlight    subtle pointer highlight on project cards
     14. progress     hairline scroll-progress bar along the top
     15. magnetic     subtle button pull on pointer devices
     16. langPill     sliding pill between ID and EN
   ========================================================================== */

(function () {
    "use strict";

    var THEME_KEY = "may-portfolio-theme";
    var LANG_KEY = "may-portfolio-lang";
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var lang = "id";
    try {
        if (window.localStorage.getItem(LANG_KEY) === "en") lang = "en";
    } catch (error) {
        /* Storage disabled — Indonesian is the default. */
    }

    function $(selector, scope) {
        return (scope || document).querySelector(selector);
    }

    function $$(selector, scope) {
        return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
    }

    function tr(pairs) {
        return lang === "en" && pairs.en ? pairs.en : pairs.id;
    }

    /* ======================================================================
       1. Theme
       ====================================================================== */

    var THEME_COLORS = { dark: "#080808", light: "#f4f1ea" };

    var Theme = {
        init: function () {
            Theme.apply(document.documentElement.getAttribute("data-theme") || "dark", false);

            var toggle = $(".theme-toggle");
            if (!toggle) return;

            toggle.addEventListener("click", function () {
                var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
                Theme.apply(next, true);
            });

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
            if (persist) {
                try {
                    window.localStorage.setItem(THEME_KEY, theme);
                } catch (error) {
                    /* Private mode / storage disabled. */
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
                    if (window.innerWidth > 820) setOpen(false);
                });
            }

            // Normalize relative "./" prefix so active state matches reliably on static hosts.
            var rawPath = window.location.pathname.split("/").pop();
            var current = rawPath && rawPath.indexOf(".") !== -1 ? rawPath : "index.html";
            $$(".nav__link[href]").forEach(function (link) {
                var target = link.getAttribute("href").replace(/^\.\//, "").split("#")[0].split("?")[0] || "index.html";
                if (target === current) {
                    link.setAttribute("aria-current", "page");
                } else {
                    link.removeAttribute("aria-current");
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
                { rootMargin: "0px 0px -2% 0px", threshold: 0.05 }
            );

            items.forEach(function (el) {
                if (!el.style.getPropertyValue("--reveal-delay")) {
                    var siblings = el.parentElement ? $$(".reveal", el.parentElement) : [];
                    var position = siblings.indexOf(el);
                    if (position > 0) el.style.setProperty("--reveal-delay", Math.min(position, 4) * 55 + "ms");
                }
                observer.observe(el);
            });
        }
    };

    /* ======================================================================
       4. Typewriter (hero focus areas)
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
            var chars = roles[0].length;
            var deleting = true;

            var tick = function () {
                var role = roles[word];
                chars += deleting ? -1 : 1;
                target.textContent = role.slice(0, chars);

                var delay = deleting ? 40 : 75;

                if (!deleting && chars === role.length) {
                    deleting = true;
                    delay = 1900;
                } else if (deleting && chars === 0) {
                    deleting = false;
                    word = (word + 1) % roles.length;
                    delay = 300;
                }

                Typewriter.timer = window.setTimeout(tick, delay);
            };

            target.textContent = roles[0];
            Typewriter.timer = window.setTimeout(tick, 1900);
        }
    };

    /* ======================================================================
       5. Portfolio filters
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

                projects.forEach(function (project) {
                    var categories = (project.getAttribute("data-category") || "").split(/\s+/);
                    var match = value === "all" || categories.indexOf(value) !== -1;

                    project.hidden = !match;
                    if (match) {
                        shown += 1;
                        if (!reduceMotion && !silent) {
                            project.style.animationDelay = Math.min(shown, 6) * 40 + "ms";
                            project.style.animation = "none";
                            void project.offsetWidth;
                            project.style.animation = "";
                        }
                    }
                });

                controls.forEach(function (control) {
                    control.setAttribute("aria-pressed", String(control.getAttribute("data-filter") === value));
                });

                if (empty) empty.classList.toggle("is-visible", shown === 0);
                if (counter) {
                    counter.textContent =
                        shown === projects.length
                            ? tr({
                                  id: "Menampilkan seluruh " + projects.length + " proyek arsip",
                                  en: "Showing all " + projects.length + " archived projects"
                              })
                            : tr({
                                  id: "Menampilkan " + shown + " dari " + projects.length + " proyek arsip",
                                  en: "Showing " + shown + " of " + projects.length + " archived projects"
                              });
                }
            };

            Filters.apply = apply;

            controls.forEach(function (control) {
                control.addEventListener("click", function () {
                    apply(control.getAttribute("data-filter"), false);
                });
            });

            var requested = new URLSearchParams(window.location.search).get("filter");
            var known = controls.some(function (c) {
                return c.getAttribute("data-filter") === requested;
            });
            apply(known ? requested : "all", true);
        }
    };

    /* ======================================================================
       6. Contact form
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

            if (message && counter) {
                var max = parseInt(message.getAttribute("maxlength"), 10) || 2000;
                var updateCount = function () {
                    counter.textContent = message.value.length + " / " + max;
                };
                message.addEventListener("input", updateCount);
                updateCount();
            }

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
                        : { id: "Format email belum benar.", en: "Please enter a valid email address." };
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

            $$(".field__control", form).forEach(function (field) {
                field.addEventListener("input", function () {
                    if (field.closest(".field").classList.contains("has-error") && rules[field.id]) {
                        setFieldError(field, rules[field.id](field.value.trim()));
                    }
                });
            });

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
                        ? "Hi Afiq, my name is " + name + " and I would like to get in touch.\n\n" +
                          "Subject: " + subject + "\n\n" +
                          body + "\n\n" +
                          "My email: " + email
                        : "Halo Afiq, saya " + name + " ingin menghubungi Anda.\n\n" +
                          "Subjek: " + subject + "\n\n" +
                          body + "\n\n" +
                          "Email saya: " + email;

                var channel = form.getAttribute("data-channel") || "whatsapp";

                if (channel === "whatsapp") {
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
                $$(".field", form).forEach(function (wrapper) {
                    wrapper.classList.remove("has-error");
                    var slot = $(".field__error", wrapper);
                    if (slot) slot.textContent = "";
                    var control = $(".field__control", wrapper);
                    if (control) control.setAttribute("aria-invalid", "false");
                });
            });
        },

        rerender: function () {
            /* replaced during init when a form is present */
        }
    };

    /* ======================================================================
       7. Language (ID / EN)
       ====================================================================== */

    var I18n = {
        ATTRS: [
            ["data-en-alt", "alt"],
            ["data-en-aria", "aria-label"],
            ["data-en-ph", "placeholder"]
        ],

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
                        /* Storage disabled. */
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

            if (Typewriter.target) Typewriter.start();
            if (Filters.apply) Filters.apply(Filters.active, true);
            if (typeof ContactForm.rerender === "function") ContactForm.rerender();
            if (typeof NavIndicator.rest === "function") NavIndicator.rest();
        }
    };

    /* ======================================================================
       8. Misc
       ====================================================================== */

    var Misc = {
        init: function () {
            $$("[data-year]").forEach(function (el) {
                el.textContent = String(new Date().getFullYear());
            });

            var toTop = $(".back-to-top");
            if (toTop) {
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
       9. Parallax
       ====================================================================== */

    var Parallax = {
        init: function () {
            if (reduceMotion) return;
            var root = document.documentElement;
            var ticking = false;
            var update = function () {
                ticking = false;
                root.style.setProperty("--scroll-shift", (-window.scrollY * 0.05).toFixed(2) + "px");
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
       10. Ambient dot helix (single lightweight canvas, 30fps cap)
       ====================================================================== */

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
        lastFrame: 0,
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

            Field.readColors();
            Field.resize();

            window.addEventListener("resize", Field.resize);
            window.addEventListener("pointermove", Field.onPointer, { passive: true });
            document.addEventListener("visibilitychange", Field.onVisibility);

            if (window.MutationObserver) {
                new MutationObserver(Field.readColors).observe(document.documentElement, {
                    attributes: true,
                    attributeFilter: ["data-theme"]
                });
            }

            if (reduceMotion) {
                Field.draw(1200);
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
            Field.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            Field.w = window.innerWidth;
            Field.h = window.innerHeight;
            Field.canvas.width = Math.round(Field.w * Field.dpr);
            Field.canvas.height = Math.round(Field.h * Field.dpr);
            Field.build();
        },

        build: function () {
            var TAU = Math.PI * 2;
            var TURNS = 3;
            var RADIUS = 0.22;
            var HEIGHT = 1.65;
            var mobile = Field.w < 720;
            var strandCount = mobile ? 32 : 52;
            var rungCount = mobile ? 8 : 12;
            var rungDots = 3;
            var points = [];
            var i;

            for (i = 0; i < strandCount; i++) {
                var u = i / (strandCount - 1);
                var y = (u - 0.5) * HEIGHT;
                var angle = u * TURNS * TAU;
                var strandX = Math.cos(angle) * RADIUS;
                var strandZ = Math.sin(angle) * RADIUS;
                var size = 0.85 + Math.random() * 0.2;
                points.push({ x: strandX, y: y, z: strandZ, tint: 0, size: size, gain: 0.72 });
                points.push({ x: -strandX, y: y, z: -strandZ, tint: 1, size: size, gain: 0.72 });
            }

            for (i = 0; i < rungCount; i++) {
                var ru = i / (rungCount - 1);
                var ry = (ru - 0.5) * HEIGHT;
                var rangle = ru * TURNS * TAU;
                var rungX = Math.cos(rangle) * RADIUS;
                var rungZ = Math.sin(rangle) * RADIUS;
                for (var j = 1; j <= rungDots; j++) {
                    var f = j / (rungDots + 1);
                    points.push({
                        x: rungX * (1 - 2 * f),
                        y: ry,
                        z: rungZ * (1 - 2 * f),
                        tint: j % 2,
                        size: 0.6,
                        gain: 0.38
                    });
                }
            }

            Field.points = points;
        },

        onPointer: function (event) {
            Field.mx = (event.clientX / Field.w) * 2 - 1;
            Field.my = (event.clientY / Field.h) * 2 - 1;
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
            // Cap at ~30fps to keep GPU and battery usage low.
            if (now - Field.lastFrame >= 32) {
                Field.lastFrame = now;
                Field.draw(now);
            }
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

            Field.cx += (Field.mx - Field.cx) * 0.05;
            Field.cy += (Field.my - Field.cy) * 0.05;

            var spread = Math.min(w, h) * 0.42;
            var focal = spread * 2.2;
            var originX = w * 0.5;
            var originY = h * 0.5;
            var rBase = spread * 0.0038;

            var t = now * 0.001;
            var ry = t * 0.34 + Field.cx * 0.5 + window.scrollY * 0.0005;
            var rx = 0.16 + Field.cy * 0.25;
            var cosY = Math.cos(ry);
            var sinY = Math.sin(ry);
            var cosX = Math.cos(rx);
            var sinX = Math.sin(rx);

            var points = Field.points;
            var proj = Field.proj;

            for (var i = 0; i < points.length; i++) {
                var p = points[i];
                var x1 = p.x * cosY - p.z * sinY;
                var z1 = p.x * sinY + p.z * cosY;
                var y1 = p.y * cosX - z1 * sinX;
                var z2 = p.y * sinX + z1 * cosX;

                var scale = focal / (focal + z2 * spread);
                var depth = 1 - (z2 + 0.4) / 0.8;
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

            for (var n = 0; n < points.length; n++) {
                var q = proj[n];
                var radius = rBase * q.size * (0.4 + 0.9 * q.depth);
                var alpha = (0.06 + 0.45 * q.depth) * q.gain;
                var col = Field.colors[q.tint] || Field.colors[0];

                ctx.beginPath();
                ctx.arc(q.sx, q.sy, radius, 0, 6.2832);
                ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + alpha.toFixed(3) + ")";
                ctx.fill();
            }
        }
    };

    /* ======================================================================
       11. Project accents
       ====================================================================== */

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
                var langEl = project.querySelector(".project__lang");
                if (!langEl) return;
                var color = langColor(langEl.textContent);
                if (color) project.style.setProperty("--project-color", color);
            });
        }
    };

    /* ======================================================================
       12. Nav indicator
       ====================================================================== */

    var NavIndicator = {
        rest: null,

        init: function () {
            var nav = $(".nav");
            if (!nav) return;

            var links = $$(".nav__link", nav);
            if (links.length < 2) return;

            var bar = document.createElement("span");
            bar.className = "nav__indicator";
            bar.setAttribute("aria-hidden", "true");
            nav.appendChild(bar);

            var place = function (link) {
                if (!link) return;
                bar.style.setProperty("--ind-x", link.offsetLeft + link.offsetWidth / 2 + "px");
                bar.style.setProperty("--ind-w", link.offsetWidth + "px");
            };
            var rest = function () {
                var active = $(".nav__link[aria-current='page']", nav) || links[0];
                place(active);
            };

            NavIndicator.rest = rest;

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
       13. Card spotlight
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
       14. Scroll progress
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
       15. Magnetic buttons
       ====================================================================== */

    var Magnetic = {
        init: function () {
            if (reduceMotion || !window.matchMedia("(pointer: fine)").matches) return;

            $$(".btn, .icon-btn").forEach(function (el) {
                el.addEventListener("pointermove", function (event) {
                    var rect = el.getBoundingClientRect();
                    el.style.setProperty("--mag-x", ((event.clientX - (rect.left + rect.width / 2)) * 0.2).toFixed(1) + "px");
                    el.style.setProperty("--mag-y", ((event.clientY - (rect.top + rect.height / 2)) * 0.2).toFixed(1) + "px");
                });
                el.addEventListener("pointerleave", function () {
                    el.style.setProperty("--mag-x", "0px");
                    el.style.setProperty("--mag-y", "0px");
                });
            });
        }
    };

    /* ======================================================================
       16. Language pill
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
        Filters.init();
        ContactForm.init();
        Misc.init();
        Parallax.init();
        Field.init();
        ProjectAccents.init();
        Spotlight.init();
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
