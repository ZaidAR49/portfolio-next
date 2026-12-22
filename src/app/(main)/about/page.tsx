import type { Metadata } from 'next'
import { getActiveUserAction } from '@/actions/user-action'
import { getActiveSkillsAction } from '@/actions/skill-action'
import { getActiveCategoriesAction } from '@/actions/category-action'
import { getActiveUser } from '@/lib/services/user-service'
import { getActiveExperiences } from '@/lib/services/experience-service'
import { getActiveEducation } from '@/lib/services/education-service'
import { getActiveCourses } from '@/lib/services/course-service'
import type { Education } from '@/lib/models/education'
import type { Course } from '@/lib/models/course'
import { SITE_URL, serializeJsonLd, truncateDescription } from '@/lib/seo'
import { Suspense } from 'react'
import { Loading } from '@/components/loading'
import { FaGithub, FaLinkedin } from 'react-icons/fa'
import ExperienceTimeline from '@/components/experience-timeline'
import EducationTimeline from '@/components/education-timeline'
import CoursesTimeline from '@/components/courses-timeline'
import SkillsSection from '@/components/skills-section'

import GlowButton from '@/components/ui/glow-button'

export async function generateMetadata(): Promise<Metadata> {
    try {
        const user = await getActiveUser();
        const description = truncateDescription(
            user.about_description || user.capabilities_description || user.hero_description,
            160
        );
        return {
            title: 'About',
            description,
            alternates: {
                canonical: '/about',
            },
            openGraph: {
                type: 'profile',
                url: `${SITE_URL}/about`,
                title: `About ${user.name}`,
                description,
            },
            twitter: {
                card: 'summary_large_image',
                title: `About ${user.name}`,
                description,
            },
        };
    } catch {
        return {
            title: 'About',
            alternates: { canonical: '/about' },
        };
    }
}

const page = async () => {
    const user = await getActiveUserAction();
    const skills = await getActiveSkillsAction();
    const skillCategories = await getActiveCategoriesAction("skill");
    const experiences = await getActiveExperiences();
    const education = await getActiveEducation();
    const courses = await getActiveCourses();

    const sameAs = [user.github_url, user.linkedin_url].filter(Boolean);
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        url: `${SITE_URL}/about`,
        mainEntity: {
            "@type": "Person",
            "@id": `${SITE_URL}/#person`,
            name: user.name,
            jobTitle: user.job_title,
            description: truncateDescription(user.about_description || user.hero_description, 300),
            url: SITE_URL,
            ...(user.picture_url ? { image: user.picture_url } : {}),
            ...(sameAs.length > 0 ? { sameAs } : {}),
            ...(skills.length > 0 ? { knowsAbout: skills.map((s) => s.name) } : {}),
            ...(education && education.length > 0
                ? {
                    alumniOf: (education as Education[]).map((edu) => ({
                        "@type": "EducationalOrganization",
                        name: edu.institution,
                    })),
                }
                : {}),
            ...(courses && courses.length > 0
                ? {
                    hasCredential: (courses as Course[]).map((course) => ({
                        "@type": "EducationalOccupationalCredential",
                        name: course.title,
                        credentialCategory: course.type,
                        recognizedBy: {
                            "@type": "Organization",
                            name: course.provider,
                        },
                        ...(course.certificate_url ? { url: course.certificate_url } : {}),
                    })),
                }
                : {}),
        },
    };

    return (
        <div className="min-h-screen pt-32 pb-24 relative z-10 w-full mt-32">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
            />
            <Suspense fallback={<Loading />}>
                <section id="aboutfirst" className='flex flex-col md:flex-row items-start gap-12 lg:gap-20 max-w-[1600px] mx-auto px-4 md:px-8 xl:px-12 w-full'>
                    {/* Left Column: Header */}
                    <div className='w-full md:w-1/3 lg:w-[30%]'>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-medium text-slate-800 dark:text-slate-100 tracking-tight">About</h1>
                    </div>

                    {/* Right Column: Content */}
                    <div className='w-full md:w-2/3 lg:w-[70%] flex flex-col gap-6 max-w-4xl'>
                        <p className='text-lg md:text-xl lg:text-2xl font-medium text-slate-800 dark:text-slate-100 leading-relaxed'>{user.about_title}</p>

                        <p className='text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed font-light whitespace-pre-wrap'>{user.about_description}</p>

                        <div className="flex items-center gap-6 mt-6">
                            <GlowButton
                                href={user.resume_url}
                                variant="primary"
                                size="sm"
                                target="_blank"
                                rel="noreferrer"
                            >
                                Download My Resume
                            </GlowButton>
                            <a
                                href={user.github_url}
                                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="GitHub"
                            >
                                <FaGithub size={26} />
                            </a>
                            <a
                                href={user.linkedin_url}
                                className="text-slate-500 hover:text-[#0a66c2] dark:text-slate-400 dark:hover:text-white transition-colors"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="LinkedIn"
                            >
                                <FaLinkedin size={26} />
                            </a>
                        </div>
                    </div>
                </section>


                <section id="skills" className="flex flex-col items-center max-w-[1600px] mx-auto px-4 md:px-8 xl:px-12 w-full mt-32 md:mt-48">
                    {/* Capabilities Title */}
                    <div className="flex flex-col items-center text-center max-w-3xl mb-12">
                        <span className="text-[#0ea5e9] dark:text-[#38bdf8] text-xs font-bold tracking-[0.2em] uppercase mb-4">My Skills</span>
                        <h2 className="text-4xl md:text-5xl font-bold text-slate-800 dark:text-slate-100 mb-8">Capabilities</h2>
                        <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base leading-relaxed font-light">{user.capabilities_description}</p>
                    </div>

                    {/* Categorized Skills Section */}
                    <div className="w-full">
                        <SkillsSection skills={skills} categories={skillCategories} showHeader={false} />
                    </div>
                </section>

                {/* Experience Section */}
                {experiences && experiences.length > 0 && (
                    <section id="experience" className="flex flex-col items-center max-w-[1200px] mx-auto px-4 md:px-8 xl:px-12 w-full mt-32 md:mt-48 pb-32">
                        {/* Experience Title */}
                        <div className="flex flex-col items-center text-center max-w-3xl mb-24">
                            <span className="text-[#0ea5e9] dark:text-[#38bdf8] text-xs font-bold tracking-[0.2em] uppercase mb-4">My Journey</span>
                            <h2 className="text-4xl md:text-5xl font-bold text-slate-800 dark:text-slate-100 mb-8">Experience</h2>
                        </div>

                        <div className="relative w-full max-w-5xl mx-auto">
                            {/* Vertical line faintly visible on desktop */}
                            <div className="absolute left-2.5 top-8 bottom-8 w-1 bg-gradient-to-b from-primary/5 via-primary/20 to-primary/5 hidden md:block z-0 rounded-full blur-[1px]"></div>
                            <div className="absolute left-3 top-0 bottom-0 w-px bg-border hidden md:block z-0"></div>

                            <ExperienceTimeline experiences={experiences} />
                        </div>
                    </section>
                )}

                {/* Education Section */}
                {education && education.length > 0 && (
                    <section id="education" className="flex flex-col items-center max-w-[1200px] mx-auto px-4 md:px-8 xl:px-12 w-full mt-16 md:mt-32 pb-32">
                        <div className="flex flex-col items-center text-center max-w-3xl mb-24">
                            <span className="text-[#0ea5e9] dark:text-[#38bdf8] text-xs font-bold tracking-[0.2em] uppercase mb-4">Academic Background</span>
                            <h2 className="text-4xl md:text-5xl font-bold text-slate-800 dark:text-slate-100 mb-8">Education</h2>
                        </div>

                        <div className="relative w-full max-w-5xl mx-auto">
                            <div className="absolute left-2.5 top-8 bottom-8 w-1 bg-gradient-to-b from-primary/5 via-primary/20 to-primary/5 hidden md:block z-0 rounded-full blur-[1px]"></div>
                            <div className="absolute left-3 top-0 bottom-0 w-px bg-border hidden md:block z-0"></div>

                            <EducationTimeline education={education} />
                        </div>
                    </section>
                )}

                {/* Courses Section */}
                {courses && courses.length > 0 && (
                    <section id="courses" className="flex flex-col items-center max-w-[1200px] mx-auto px-4 md:px-8 xl:px-12 w-full mt-16 md:mt-32 pb-32">
                        <div className="flex flex-col items-center text-center max-w-3xl mb-24">
                            <span className="text-[#0ea5e9] dark:text-[#38bdf8] text-xs font-bold tracking-[0.2em] uppercase mb-4">Continuous Learning</span>
                            <h2 className="text-4xl md:text-5xl font-bold text-slate-800 dark:text-slate-100 mb-8">Courses & Certifications</h2>
                        </div>

                        <div className="relative w-full max-w-5xl mx-auto">
                            <div className="absolute left-2.5 top-8 bottom-8 w-1 bg-gradient-to-b from-primary/5 via-primary/20 to-primary/5 hidden md:block z-0 rounded-full blur-[1px]"></div>
                            <div className="absolute left-3 top-0 bottom-0 w-px bg-border hidden md:block z-0"></div>

                            <CoursesTimeline courses={courses} />
                        </div>
                    </section>
                )}
            </Suspense>
        </div>
    )
}

export default page