"use client";
import { Project } from "@/lib/models/project";
import { Category } from "@/lib/models/category";
import Image from "next/image";
import type { Swiper as SwiperInstance } from "swiper/types";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import "swiper/css/effect-fade";
import { FaGithub, FaExternalLinkAlt, FaTag, FaSearchPlus } from "react-icons/fa";
import { motion } from "framer-motion";
import { useEffect, useState, useSyncExternalStore } from "react";
import { checkLiveUrlAction } from "@/actions/project-action";
import { ImageLightbox } from "@/components/ui/image-lightbox";

// ---------------------------------------------------------------------------
// LiveUrlButton
// ---------------------------------------------------------------------------
function LiveUrlButton({ url }: { url: string | null | undefined }) {
    const [isLive, setIsLive] = useState(false);

    useEffect(() => {
        if (!url) return;
        checkLiveUrlAction(url).then((alive) => {
            if (alive) setIsLive(true);
        });
    }, [url]);

    if (!url || !isLive) return null;

    return (
        <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-transparent border border-primary text-primary hover:bg-primary/10 font-bold px-6 py-2.5 rounded-full text-sm transition-all duration-normal ease-smooth transform hover:-translate-y-1 w-max"
        >
            <FaExternalLinkAlt className="w-4 h-4" />
            Live Demo
        </a>
    );
}

// ---------------------------------------------------------------------------
// ImageSlider
// ---------------------------------------------------------------------------
const emptySubscribe = () => () => {};

function ImageSlider({
    imgeurl,
    projectName,
    isFirstProject = false,
}: {
    imgeurl: string[];
    projectName: string;
    isFirstProject?: boolean;
}) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const [swiperInstance, setSwiperInstance] = useState<SwiperInstance | null>(null);
    const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);

    // Pause autoplay when lightbox zoom is open, resume when closed
    useEffect(() => {
        if (!swiperInstance) return;
        if (isLightboxOpen) {
            swiperInstance.autoplay?.stop();
        } else {
            swiperInstance.autoplay?.start();
        }
    }, [isLightboxOpen, swiperInstance]);

    const slidesToRender = isClient ? imgeurl : imgeurl.slice(0, 1);

    return (
        <div className="relative w-full aspect-video group/slider overflow-hidden rounded-[2rem]">
            <Swiper
                modules={[Navigation, Pagination, Autoplay, EffectFade]}
                effect="fade"
                fadeEffect={{ crossFade: true }}
                spaceBetween={0}
                slidesPerView={1}
                navigation
                pagination={{ clickable: true }}
                autoplay={{ delay: 5000, disableOnInteraction: false }}
                loop={slidesToRender.length > 1}
                onSwiper={(swiper) => setSwiperInstance(swiper)}
                onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
                className="w-full h-full bg-transparent rounded-[2rem] overflow-hidden"
            >
                {slidesToRender.map((slide, index) => (
                    <SwiperSlide key={index}>
                        <div
                            className="relative w-full h-full cursor-zoom-in group/slide"
                            onClick={() => {
                                setActiveIndex(index);
                                setIsLightboxOpen(true);
                            }}
                            title="Click to view full image & zoom"
                        >
                            <Image
                                src={slide}
                                alt={`${projectName} preview ${index + 1}`}
                                fill
                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                preload={isFirstProject && index === 0}
                                className="object-cover object-center transform transition-transform duration-[10s] hover:scale-105"
                            />
                        </div>
                    </SwiperSlide>
                ))}
            </Swiper>

            {/* Floating Zoom Button Overlay */}
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    setIsLightboxOpen(true);
                }}
                className="absolute bottom-4 right-4 z-20 flex items-center gap-2 px-3 py-2 rounded-xl bg-black/60 hover:bg-black/85 text-white/90 hover:text-white border border-white/20 backdrop-blur-md shadow-xl transition-all duration-300 transform hover:scale-105 opacity-90 md:opacity-0 md:group-hover/slider:opacity-100 cursor-pointer"
                title="View full image & zoom"
                aria-label="View full image & zoom"
            >
                <FaSearchPlus className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-semibold tracking-wide hidden sm:inline">Zoom</span>
            </button>

            {/* Fullscreen Lightbox Modal */}
            <ImageLightbox
                images={imgeurl}
                initialIndex={activeIndex}
                projectName={projectName}
                isOpen={isLightboxOpen}
                onClose={() => setIsLightboxOpen(false)}
            />
        </div>
    );
}

// ---------------------------------------------------------------------------
// statusColor helper
// ---------------------------------------------------------------------------
function statusColor(status: string): string {
    const normalized = status.toLowerCase().replace(/_/g, " ").trim();
    switch (normalized) {
        case "completed":
            return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
        case "in progress":
            return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
        case "suspended":
            return "bg-red-500/10 text-red-400 border border-red-500/20";
        default:
            return "bg-slate-500/10 text-slate-400 border border-slate-500/20";
    }
}

// ---------------------------------------------------------------------------
// ProjectCard — exported for reuse on home & /projects page
// ---------------------------------------------------------------------------
export function ProjectCard({ project, index, categories }: { project: Project; index: number; categories?: Category[] }) {
    const isReversed = index % 2 !== 0;
    const categoryName = categories?.find((c) => c.id === project.category_id)?.name;

    return (
        <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
            key={project.id}
            data-spotlight-ignore="true"
            className={`project-card flex flex-col ${isReversed ? "xl:flex-row-reverse" : "xl:flex-row"} gap-12 xl:gap-20 mb-32 lg:mb-40 items-center justify-between w-full will-change-transform`}
        >
            {/* Image side */}
            <div className="w-full xl:w-[58%] relative group">
                <div className="absolute -inset-4 bg-gradient-to-tr from-primary/10 to-indigo-500/10 rounded-[2.5rem] blur-2xl opacity-0 group-hover:opacity-100 transition duration-[700ms] ease-smooth pointer-events-none" />

                {/* Animated light border wrapper */}
                <div className="relative rounded-[2rem] overflow-hidden p-[2px] shadow-2xl group">
                    {/* Spinning beam */}
                    <div className="absolute top-1/2 left-1/2 h-[200%] w-[200%] -translate-x-1/2 -translate-y-1/2 animate-[spin_5s_linear_infinite] bg-[conic-gradient(from_0deg,transparent_75%,var(--primary)_100%)] opacity-80 will-change-transform transform-gpu" />

                    {/* Inner container */}
                    <div className="relative w-full h-full bg-surface rounded-[calc(2rem-2px)] p-2 z-10 overflow-hidden">
                        <div className="rounded-[1.5rem] overflow-hidden relative border border-border">
                            <div className={`absolute top-6 left-6 z-10 ${statusColor(project.status || "Completed")} px-4 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.15em] rounded-full backdrop-blur-md shadow-lg`}>
                                {(project.status || "Completed").replace(/_/g, " ")}
                            </div>
                            {categoryName && (
                                <div className="absolute top-6 right-6 z-10 inline-flex items-center gap-1.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 px-3 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.15em] rounded-full backdrop-blur-md shadow-lg">
                                    <FaTag className="w-2.5 h-2.5" />
                                    {categoryName}
                                </div>
                            )}
                            {project.images && (
                                <ImageSlider
                                    imgeurl={project.images}
                                    projectName={project.title}
                                    isFirstProject={index === 0}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Details side */}
            <div className="w-full xl:w-[40%] flex flex-col justify-center">
                <motion.div
                    initial={{ opacity: 0, x: isReversed ? -20 : 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.2, ease: [0.4, 0, 0.2, 1] }}
                >
                    <h3 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-4">
                        {project.title}
                    </h3>

                    <p className="text-muted text-base md:text-lg mb-10 leading-relaxed font-light">
                        {project.description}
                    </p>

                    {/* Metadata bento box */}
                    <div className="relative bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 backdrop-blur-md rounded-[2rem] p-6 md:p-8 grid grid-cols-2 gap-y-8 gap-x-4 mb-10 shadow-xl lg:shadow-2xl hover:border-primary/30 transition-all duration-normal ease-smooth group">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-normal ease-smooth pointer-events-none rounded-[2rem]" />
                        <div className="flex flex-col gap-2 relative z-10">
                            <span className="text-[10px] text-muted font-bold uppercase tracking-widest leading-none">Year</span>
                            <span className="text-sm md:text-base font-bold text-foreground leading-none">{project.year}</span>
                        </div>
                        <div className="flex flex-col gap-2 relative z-10">
                            <span className="text-[10px] text-muted font-bold uppercase tracking-widest leading-none">Role</span>
                            <span className="text-sm md:text-base font-bold text-foreground leading-none">{project.role}</span>
                        </div>
                        <div className="flex flex-col gap-2 relative z-[60] group/tech cursor-pointer">
                            <span className="text-[10px] text-muted font-bold uppercase tracking-widest leading-none">Technologies</span>
                            <span className="text-sm md:text-base font-bold text-primary drop-shadow-[0_0_8px_var(--primary-glow)] leading-snug line-clamp-2">{project.technologies}</span>

                            {/* Hover popup */}
                            <div className="absolute bottom-full left-0 mb-3 w-max max-w-[260px] md:max-w-[320px] p-4 bg-surface border border-primary/30 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] opacity-0 invisible group-hover/tech:opacity-100 group-hover/tech:visible group-hover/tech:-translate-y-1 transition-all duration-300 z-[100]">
                                <div className="absolute -bottom-2 left-6 w-4 h-4 bg-surface border-b border-r border-primary/30 transform rotate-45" />
                                <p className="text-sm font-bold text-primary leading-relaxed relative z-10">
                                    {project.technologies}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-col gap-2 relative z-10">
                            <span className="text-[10px] text-muted font-bold uppercase tracking-widest leading-none">Client</span>
                            <span className="text-sm md:text-base font-bold text-foreground leading-none">{project.client}</span>
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-4 flex-wrap mt-2">
                        {project.github_url && (
                            <a
                                href={project.github_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-inverse font-bold px-6 py-2.5 rounded-full text-sm transition-all duration-normal ease-smooth transform hover:-translate-y-1 hover:shadow-[0_8px_30px_var(--primary-glow)] w-max"
                            >
                                <FaGithub className="w-4 h-4" />
                                View Code
                            </a>
                        )}
                        <LiveUrlButton url={project.live_url} />
                    </div>
                </motion.div>
            </div>
        </motion.div>
    );
}
