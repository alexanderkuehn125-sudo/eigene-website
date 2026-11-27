import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import type { ImgHTMLAttributes } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ImpressumContent } from "@/components/ImpressumContent";
import { CuratorRoulette } from "@/components/CuratorRoulette";
import { ContactForm } from "@/components/ContactForm";

export const Route = createFileRoute("/ausstellung")({
  head: () => ({
    meta: [
      { title: "Ausstellung — Fotografie von Alexander Kühn" },
      {
        name: "description",
        content:
          "Eine persönliche fotografische Ausstellung von Alexander Kühn — Architektur, Street und Details.",
      },
      {
        tagName: "style",
        content: `
          @import url('https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500&display=swap');
        `,
      },
    ],
  }),
  component: DoPage,
});

export type Photo = {
  id: string;
  src: string;
  title: string;
  caption: string;
  category: string;
  span?: "tall" | "wide" | "square";
  originalIndex: number;
};

export type PhotoCategory = "Architektur" | "Street" | "Details";

export const CATEGORIES: readonly ("Alle" | PhotoCategory)[] = [
  "Alle",
  "Architektur",
  "Street",
  "Details",
];

// Inhaltlich kuratierte Zuordnung aller 74 Ausstellungsfotos nach Dateiname
// Regel: "Street" = Straße sichtbar oder direkt draußen auf der Straße fotografiert (keine Innenräume).
const PHOTO_CATEGORIES: Record<string, PhotoCategory> = {
  // Architektur (29 — Gebäude, Fassaden, Treppen, Brücken, Hallen, Stadträume)
  "2008_02050072.jpeg": "Architektur",
  "DSCF0029.jpeg": "Architektur",
  "DSCF0030.jpeg": "Architektur",
  "DSCF0269.jpeg": "Architektur",
  "DSCF0284.jpeg": "Architektur",
  "DSCF0285.jpeg": "Architektur",
  "DSCF0591.jpeg": "Architektur",
  "DSCF9014.jpeg": "Architektur",
  "DSCF9246.jpeg": "Architektur",
  "DSC_0001 30.jpeg": "Architektur",
  "DSC_0004 48.jpeg": "Architektur",
  "DSC_0024 26.jpeg": "Architektur",
  "DSC_0027 38.jpeg": "Architektur",
  "DSC_0032 18.jpeg": "Architektur",
  "DSC_0032 7.jpeg": "Architektur",
  "DSC_0051 18.jpeg": "Architektur",
  "DSC_0052 6.jpeg": "Architektur",
  "DSC_0059 30.jpeg": "Architektur",
  "DSC_0064 28.jpeg": "Architektur",
  "DSC_0074 10.jpeg": "Architektur",
  "DSC_0102 18.jpeg": "Architektur",
  "DSC_0134 11.jpeg": "Architektur",
  "DSC_0184 2.jpeg": "Architektur",
  "DSC_0206 4.jpeg": "Architektur",
  "DSC_0213 4.jpeg": "Architektur",
  "DSC_0268 3.jpeg": "Architektur",
  "Isma Haus.png": "Architektur",
  "NYC 489 (309) 2.jpeg": "Architektur",
  "basketball.jpeg": "Architektur",

  // Street (17 — Straße sichtbar oder direkt draußen auf der Straße / Straßenecke / Gasse fotografiert)
  "2007_03060284 2.jpeg": "Street",
  "DC NYC 387 2.jpeg": "Street",
  "DSCF0415.jpeg": "Street",
  "DSC_0052 16.jpeg": "Street",
  "DSC_0054 12.jpeg": "Street",
  "DSC_0062 23.jpeg": "Street",
  "DSC_0067 13.jpeg": "Street",
  "DSC_0095 13.jpeg": "Street",
  "DSC_0140 9.jpeg": "Street",
  "DSC_0174.jpeg": "Street",
  "DSC_0225 2.jpeg": "Street",
  "DSC_0341.jpeg": "Street",
  "Havei Bras.png": "Street",
  "IMGP0054 2.jpeg": "Street",
  "NYC 489 (477).jpeg": "Street",
  "Parken_web.jpeg": "Street",
  "rom_2007_085.jpeg": "Street",

  // Details (28 — Ausschnitte, Innenräume, Szenen abseits der Straße, Türen, Container, Texturen, Gegenlicht)
  "DC NYC 289.jpeg": "Details",
  "DSCF0023.jpeg": "Details",
  "DSCF0033.jpeg": "Details",
  "DSCF0036.jpeg": "Details",
  "DSCF0589.jpeg": "Details",
  "DSCF9010.jpeg": "Details",
  "DSCF9123.jpeg": "Details",
  "DSCF9133.jpeg": "Details",
  "DSCF9137.jpeg": "Details",
  "DSCF9153.jpeg": "Details",
  "DSCF9155.jpeg": "Details",
  "DSCF9241.jpeg": "Details",
  "DSC_0011 6.jpeg": "Details",
  "DSC_0014 26.jpeg": "Details",
  "DSC_0019 39.jpeg": "Details",
  "DSC_0034 32.jpeg": "Details",
  "DSC_0038 11.jpeg": "Details",
  "DSC_0043 23.jpeg": "Details",
  "DSC_0051 20.jpeg": "Details",
  "DSC_0079 8.jpeg": "Details",
  "DSC_0080 16.jpeg": "Details",
  "DSC_0097 19.jpeg": "Details",
  "DSC_0099 19.jpeg": "Details",
  "DSC_0117 13.jpeg": "Details",
  "IMG_8116.jpeg": "Details",
  "JB.png": "Details",
  "NYC 489 (30).jpeg": "Details",
  "bodyofsteel 2.jpeg": "Details",
};

// Dynamisches Laden aller Bilder im Ordner (funktioniert durch Vite automatisch)
const imageModules = import.meta.glob("@/assets/photos/*.{jpeg,jpg,png,webp}", {
  eager: true,
  import: "default",
});

let photos: Photo[] = Object.entries(imageModules)
  .map(([path, url], index) => {
    const filename = path.split("/").pop() || `foto-${index}`;
    const title = filename.split(".")[0].replace(/[-_]/g, " ") || `Foto ${index + 1}`;
    const category: PhotoCategory = PHOTO_CATEGORIES[filename] ?? "Details";

    return {
      id: `p${index}`,
      src: url as string,
      title: title,
      caption: title,
      category: category,
      span: "tall" as const,
      originalIndex: index,
    };
  })
  .sort((a, b) => a.originalIndex - b.originalIndex);

// Gewünschte Umordnung: Spezifische Bilder ans Ende verschieben
const reorderedPhotos = [...photos];

function moveToBottom(origIndex: number) {
  const idx = reorderedPhotos.findIndex((p) => p.originalIndex === origIndex);
  if (idx !== -1) {
    const photo = reorderedPhotos.splice(idx, 1)[0];
    reorderedPhotos.push(photo);
  }
}

moveToBottom(39);
moveToBottom(36);

photos = reorderedPhotos;

type LazyImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "loading"> & {
  eager?: boolean;
};

function LazyImage({ eager, className = "", onLoad, ...rest }: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (!img) return;

    if (img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }

    const handleLoad = () => setLoaded(true);
    img.addEventListener("load", handleLoad);
    img.addEventListener("error", handleLoad);

    return () => {
      img.removeEventListener("load", handleLoad);
      img.removeEventListener("error", handleLoad);
    };
  }, [rest.src]);

  return (
    <img
      {...rest}
      ref={ref}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      draggable={false}
      className={`${className} transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={() => setLoaded(true)}
    />
  );
}

function preloadImage(src: string) {
  if (typeof window === "undefined") return;
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  img.decode?.().catch(() => {});
}

interface MasonryCardProps {
  photo: Photo;
  index: number;
  total: number;
  gap: number;
  onOpen: (id: string) => void;
}

function MasonryCard({ photo, index, total, gap, onOpen }: MasonryCardProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [rowSpan, setRowSpan] = useState<number>(360);

  const measure = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    const height = Math.ceil(el.getBoundingClientRect().height);
    if (height > 0) {
      setRowSpan(height + gap);
    }
  }, [gap]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    measure();

    const observer = new ResizeObserver(() => {
      measure();
    });
    observer.observe(el);

    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const numLabel = `${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`;

  return (
    <article
      id={photo.id}
      style={{ gridRowEnd: `span ${rowSpan}` }}
      className="min-w-0"
    >
      <div
        ref={contentRef}
        role="button"
        tabIndex={0}
        onClick={() => onOpen(photo.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(photo.id);
          }
        }}
        onPointerEnter={() => preloadImage(photo.src)}
        className="rp-card group block w-full cursor-pointer focus:outline-none md:cursor-none cursor-trigger-zoom"
      >
        <div className="relative w-full overflow-hidden bg-[#141312]">
          <LazyImage
            src={photo.src}
            alt={`Ausstellungsfoto ${numLabel}`}
            eager={index < 12}
            onLoad={measure}
            className="rp-card-img block w-full h-auto"
          />

          {/* Hover-Tags links unten im Rose-Pistola-Stil, in Original-Roboto */}
          <div className="rp-card-tags pointer-events-none absolute bottom-3 left-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="rp-tag">{photo.category}</span>
            <span className="rp-tag">{numLabel}</span>
          </div>
        </div>

        {/* Bündiger Balken direkt unter dem Bild (invertiert bei Hover) */}
        <div className="rp-card-bar">
          <span>
            {numLabel} · {photo.category}
          </span>
        </div>
      </div>
    </article>
  );
}

function DoPage() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState<"kontakt" | "impressum" | null>(null);
  const [activeCategory, setActiveCategory] = useState("Alle");
  const [mounted, setMounted] = useState(false);
  const [gap, setGap] = useState(12);
  const [isAtBottom, setIsAtBottom] = useState(false);
  const footerSentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const updateGap = () => {
      setGap(window.innerWidth <= 600 ? 6 : 12);
    };
    updateGap();
    window.addEventListener("resize", updateGap);
    return () => window.removeEventListener("resize", updateGap);
  }, []);

  useEffect(() => {
    const el = footerSentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsAtBottom(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeCategory]);

  const filteredPhotos = useMemo(() => {
    return activeCategory === "Alle" ? photos : photos.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  // Zwingt den Browser, beim Neuladen (F5 / Refresh) wieder ganz oben zu starten
  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
  }, []);

  const active = filteredPhotos.find((p) => p.id === openId);

  useEffect(() => {
    if (!openId) return;
    const idx = filteredPhotos.findIndex((p) => p.id === openId);
    if (idx < 0) return;
    preloadImage(filteredPhotos[idx].src);
    preloadImage(filteredPhotos[(idx + 1) % filteredPhotos.length].src);
    preloadImage(filteredPhotos[(idx - 1 + filteredPhotos.length) % filteredPhotos.length].src);
  }, [openId, filteredPhotos]);

  const openPhoto = useCallback(
    (id: string) => {
      const p = filteredPhotos.find((x) => x.id === id);
      if (p) preloadImage(p.src);
      setOpenId(id);
    },
    [filteredPhotos]
  );

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  const navigateLightbox = (dir: 1 | -1) => {
    setOpenId((prev) => {
      if (!prev) return prev;
      const idx = filteredPhotos.findIndex((p) => p.id === prev);
      if (idx < 0) return prev;
      return filteredPhotos[(idx + dir + filteredPhotos.length) % filteredPhotos.length].id;
    });
  };

  useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenId(null);
      if (e.key === "ArrowRight") navigateLightbox(1);
      if (e.key === "ArrowLeft") navigateLightbox(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openId, filteredPhotos]);

  return (
    <main
      className="relative min-h-screen w-full bg-[#050504] text-[#EFECE4] overflow-clip md:[&_a]:cursor-none md:[&_button]:cursor-none"
      style={{
        background: "radial-gradient(circle at 50% 30%, #1c1a18 0%, #050504 100%)",
        color: "#EFECE4",
        fontFamily: "'Roboto', sans-serif",
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <style>{`
        /* 4-Spalten-Masonry vollflächig (100% Breite) mit grauem #999999 Rahmen */
        .rp-masonry {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          column-gap: 12px;
          row-gap: 0px;
          grid-auto-rows: 1px;
          width: 100%;
          background-color: #999999;
          padding: 12px 12px 0 12px;
        }

        @media (max-width: 1100px) {
          .rp-masonry {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            width: 100%;
          }
        }

        @media (max-width: 768px) {
          .rp-masonry {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            width: 100%;
          }
        }

        @media (max-width: 600px) {
          .rp-masonry {
            grid-template-columns: 1fr;
            width: 100%;
            column-gap: 6px;
            padding: 6px 6px 0 6px;
          }
        }

        .rp-card-img {
          transition: filter 0.25s ease, opacity 0.5s ease;
        }

        .rp-card:hover .rp-card-img {
          filter: blur(4px);
        }

        .rp-card-tags {
          opacity: 0;
          transition: opacity 0.25s ease;
        }

        .rp-card:hover .rp-card-tags {
          opacity: 1;
        }

        .rp-tag {
          display: inline-flex;
          align-items: center;
          height: 12px;
          padding: 0 6px;
          border-radius: 6px;
          background-color: #000000;
          color: #EFECE4;
          font-family: 'Roboto', sans-serif;
          font-weight: 400;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.2em;
          line-height: 1;
          white-space: nowrap;
          box-shadow:
            0 0 4px #000000,
            0 0 8px #000000,
            0 0 16px #000000;
        }

        .rp-card-bar {
          background-color: #c5c5c5;
          color: #000000;
          padding: 5px 8px;
          font-family: 'Roboto', sans-serif;
          font-weight: 400;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.25em;
          line-height: 1.2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          transition: background-color 0.2s ease, color 0.2s ease;
        }

        .rp-card:hover .rp-card-bar {
          background-color: #000000;
          color: #EFECE4;
        }

        /* Vorschlag 3: Gedämpftes Ocker / Warmes Gelb (#E6D35C) im weichen Airbrush-Glow */
        .rp-ochre-nav {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 3px 10px;
          border-radius: 9999px;
          background-color: #E6D35C;
          color: #050504;
          font-weight: 500;
          box-shadow:
            0 0 4px #E6D35C,
            0 0 9px rgba(230, 211, 92, 0.85),
            0 0 16px rgba(230, 211, 92, 0.5),
            0 0 24px rgba(230, 211, 92, 0.25);
          transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
        }

        .rp-ochre-nav:hover {
          background-color: rgba(230, 211, 92, 0.16);
          color: #E6D35C;
          box-shadow:
            0 0 8px rgba(230, 211, 92, 0.45),
            0 0 18px rgba(230, 211, 92, 0.25);
        }

        .rp-ochre-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 3px 10px;
          border-radius: 9999px;
          transition: background-color 0.25s ease, color 0.25s ease, box-shadow 0.25s ease, opacity 0.25s ease, transform 0.25s ease;
        }

        .rp-ochre-btn-active,
        .rp-ochre-btn:hover {
          background-color: #E6D35C;
          color: #050504 !important;
          opacity: 1 !important;
          font-weight: 500;
          box-shadow:
            0 0 4px #E6D35C,
            0 0 9px rgba(230, 211, 92, 0.85),
            0 0 16px rgba(230, 211, 92, 0.5),
            0 0 24px rgba(230, 211, 92, 0.25);
        }
      `}</style>

      <div className="relative z-10 flex min-h-screen w-full flex-col pt-5 pb-5 md:pt-8 md:pb-8">
        {/* Header bündig mit den Außenkanten des vollflächigen Grids */}
        <header className="flex w-full items-center justify-between px-3 pt-1 relative z-50">
          <Link
            to="/"
            className="rp-ochre-nav text-[10px] uppercase tracking-[0.3em]"
          >
            ← Start
          </Link>
          <Link
            to="/portfolio"
            className="rp-ochre-nav text-[10px] uppercase tracking-[0.3em]"
          >
            Portfolio →
          </Link>
        </header>

        {/* Original Titel & Filter (Jost & Roboto exakt wie Online-Original) */}
        <section className="mx-auto mt-6 mb-10 md:mt-8 md:mb-14 flex max-w-6xl justify-center px-6 md:px-12 relative z-50">
          <FadeIn>
            <h1
              className="text-4xl md:text-5xl lg:text-6xl text-center leading-tight tracking-wide"
              style={{
                fontFamily: "'Jost', sans-serif",
                fontWeight: 400,
                color: "#EFECE4",
              }}
            >
              Ausstellung
            </h1>

            {/* Filters */}
            <div className="mt-8 md:mt-10 flex flex-wrap justify-center gap-4 md:gap-8 text-[10px] md:text-xs uppercase tracking-[0.25em]">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`rp-ochre-btn ${
                    activeCategory === cat
                      ? "rp-ochre-btn-active scale-105"
                      : "opacity-55 hover:scale-105"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </FadeIn>
        </section>

        {/* Rose-Pistola 3-Spalten-Masonry (85% Breite, 12px Fuge) */}
        <section className="rp-masonry relative z-10" aria-label="Fotografie-Ausstellung">
          {filteredPhotos.map((p, i) => (
            <MasonryCard
              key={`${activeCategory}-${p.id}`}
              photo={p}
              index={i}
              total={filteredPhotos.length}
              gap={gap}
              onOpen={openPhoto}
            />
          ))}
        </section>

        {/* Original Footer */}
        <div
          ref={footerSentinelRef}
          className="w-full relative z-[99] pointer-events-auto pt-12"
        >
          {/* Mobile-only KI-Kurator erst ganz unten nach dem Scrollen */}
          <div className="w-full md:hidden flex justify-center pt-4">
            <CuratorRoulette photos={photos} mobileInline={true} />
          </div>

          <div className="mt-8 flex flex-col items-center gap-6 md:mt-12">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="rp-ochre-btn text-[10px] uppercase tracking-[0.3em] opacity-65 cursor-pointer md:cursor-none"
            >
              nach oben ↑
            </button>
          </div>

          <footer className="mt-16 flex flex-col items-center gap-4 text-[11px] uppercase tracking-[0.35em] opacity-70 md:mt-24">
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setModalOpen("kontakt")}
                className="rp-ochre-btn text-[10px] uppercase tracking-[0.3em] opacity-65 cursor-pointer md:cursor-none"
              >
                Kontakt
              </button>
              <button
                type="button"
                onClick={() => setModalOpen("impressum")}
                className="rp-ochre-btn text-[10px] uppercase tracking-[0.3em] opacity-65 cursor-pointer md:cursor-none"
              >
                Impressum
              </button>
            </div>
            <span className="opacity-70 text-center">
              © {new Date().getFullYear()} Alexander Kühn · Alle Rechte vorbehalten
            </span>
          </footer>
        </div>
      </div>

      {/* Modals im React Portal (Original) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {modalOpen && (
              <motion.div
                key="do-modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-8 md:cursor-none cursor-trigger-close"
                style={{
                  background: "rgba(45, 42, 34, 0.55)",
                  backdropFilter: "blur(4px)",
                }}
                onClick={() => setModalOpen(null)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex w-full max-w-3xl max-h-[90vh] flex-col overflow-y-auto rounded-2xl border border-white/10 bg-[#1A1918] p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] md:p-12 md:[&_a]:cursor-none md:[&_button]:cursor-none cursor-content-area"
                  style={{ color: "#EFECE4" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setModalOpen(null)}
                    aria-label="Schließen"
                    className="absolute right-4 top-4 text-2xl leading-none opacity-70 transition-opacity hover:opacity-100 p-4 -m-4"
                  >
                    ×
                  </button>
                  <h2
                    className="mb-8 pr-8 text-4xl leading-tight tracking-tight md:text-5xl"
                    style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 300 }}
                  >
                    {modalOpen === "kontakt" ? "Kontakt" : "Impressum"}
                  </h2>
                  {modalOpen === "kontakt" ? (
                    <div className="text-base md:text-lg lg:text-xl leading-relaxed opacity-80 font-light">
                      <ContactForm />
                    </div>
                  ) : (
                    <ImpressumContent />
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Lightbox im React Portal (Original) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {active && (
              <motion.div
                key="lightbox-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 md:cursor-none cursor-trigger-close"
                style={{
                  background: "rgba(20, 18, 15, 0.95)",
                  backdropFilter: "blur(12px)",
                }}
                onClick={() => setOpenId(null)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex max-h-[95vh] max-w-[95vw] flex-col overflow-hidden bg-[#11100F] cursor-default rounded-sm shadow-2xl md:[&_a]:cursor-none md:[&_button]:cursor-none cursor-content-area"
                  style={{ color: "#EFECE4" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(null)}
                    aria-label="Schließen"
                    className="absolute right-4 top-4 z-10 text-3xl leading-none opacity-60 transition-opacity hover:opacity-100 mix-blend-difference text-white p-4 -m-4"
                  >
                    ×
                  </button>

                  <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#11100F]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={active.id}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.02 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                        className="flex items-center justify-center h-full w-full"
                      >
                        <LazyImage
                          src={active.src}
                          alt={active.title}
                          eager
                          className="block max-h-[90vh] max-w-[90vw] w-auto h-auto object-contain md:cursor-none cursor-trigger-close"
                          onClick={() => setOpenId(null)}
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <div className="absolute bottom-4 left-4 flex items-center justify-center mix-blend-difference text-white">
                    <span className="text-[9px] sm:text-[11px] tracking-[0.3em] font-medium uppercase opacity-50">
                      {String(photos.findIndex((p) => p.id === active.id) + 1).padStart(2, "0")}/
                      {String(photos.length).padStart(2, "0")}
                    </span>
                  </div>

                  <div
                    className="absolute inset-y-0 left-0 w-1/3 z-20 flex items-center pl-4 cursor-pointer md:hidden opacity-50 mix-blend-difference text-white text-2xl"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateLightbox(-1);
                    }}
                  >
                    ◀
                  </div>
                  <div
                    className="absolute inset-y-0 right-0 w-1/3 z-20 flex items-center justify-end pr-4 cursor-pointer md:hidden opacity-50 mix-blend-difference text-white text-2xl"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateLightbox(1);
                    }}
                  >
                    ▶
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <CustomCursor />

      {/* Desktop-only floating KI-Kurator Button — erscheint erst ganz unten */}
      <div className="hidden md:block">
        <CuratorRoulette photos={photos} visible={isAtBottom} />
      </div>
    </main>
  );
}

function FadeIn({
  children,
  className = "",
  style = {},
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  delay?: number;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150px", threshold: 0.01 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${className} transition-all duration-[1800ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
      }`}
      style={{ ...style, transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let state = "default";
    let isTouch = false;
    let rAF = 0;

    const onTouch = () => {
      isTouch = true;
    };
    window.addEventListener("touchstart", onTouch, { once: true });

    const onMouseMove = (e: MouseEvent) => {
      if (isTouch) return;

      const el = e.target as HTMLElement;
      if (!el || !el.closest) return;

      if (el.closest(".cursor-trigger-zoom")) {
        state = "zoom";
      } else if (el.closest(".cursor-trigger-close") && !el.closest(".cursor-content-area")) {
        state = "close";
      } else if (el.closest(".widget-cursor-area") && el.closest("a, button, input")) {
        state = "widget";
      } else if (el.closest("input") || el.closest("textarea")) {
        state = "input";
      } else if (el.closest("a, button")) {
        state = "hover";
      } else {
        state = "default";
      }

      if (rAF) cancelAnimationFrame(rAF);
      rAF = requestAnimationFrame(() => {
        if (cursorRef.current && ringRef.current && textRef.current) {
          const dot = document.getElementById("cursor-dot");
          cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;

          if (state === "default") {
            ringRef.current.style.opacity = "0";
            ringRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(1)`;
            textRef.current.innerText = "";
            if (dot) dot.style.opacity = "0";
          } else if (state === "zoom") {
            ringRef.current.style.opacity = "1";
            ringRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(1.5)`;
            textRef.current.innerText = "";
            if (dot) dot.style.opacity = "1";
          } else if (state === "close") {
            ringRef.current.style.opacity = "1";
            ringRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(1.5)`;
            textRef.current.innerText = "";
            if (dot) dot.style.opacity = "1";
          } else if (state === "hover") {
            ringRef.current.style.opacity = "1";
            ringRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(1)`;
            textRef.current.innerText = "";
            if (dot) dot.style.opacity = "1";
          } else if (state === "widget") {
            ringRef.current.style.opacity = "1";
            ringRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(1.5)`;
            textRef.current.innerText = "";
            if (dot) dot.style.opacity = "1";
          } else if (state === "input") {
            ringRef.current.style.opacity = "0";
            ringRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(0.5)`;
            textRef.current.innerText = "";
            if (dot) dot.style.opacity = "0";
          } else {
            ringRef.current.style.opacity = "1";
            ringRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(1.5)`;
            textRef.current.innerText = "";
            if (dot) dot.style.opacity = "1";
          }
        }
      });
    };

    window.addEventListener("mousemove", onMouseMove);
    return () => {
      if (rAF) cancelAnimationFrame(rAF);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchstart", onTouch);
    };
  }, []);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;

  return createPortal(
    <div
      ref={cursorRef}
      className="pointer-events-none fixed left-0 top-0 z-[9999] hidden md:flex"
      style={{ width: 0, height: 0 }}
    >
      <div
        ref={ringRef}
        className="absolute left-0 top-0 flex items-center justify-center rounded-full text-white shadow-sm transition-all duration-300 ease-out overflow-hidden"
        style={{
          width: "32px",
          height: "32px",
          opacity: 0,
          transform: "translate3d(-50%, -50%, 0) scale(1)",
        }}
      >
        <div className="absolute inset-0 z-0 rounded-full border border-white/60" />
        <div
          id="cursor-dot"
          className="absolute inset-0 m-auto h-1.5 w-1.5 rounded-full bg-white opacity-0 transition-opacity duration-300 z-30"
        />
        <span
          ref={textRef}
          className="relative z-20 text-[10px] uppercase tracking-[0.2em] font-medium"
        />
      </div>
    </div>,
    document.body
  );
}
