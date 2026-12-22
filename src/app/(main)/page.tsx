import type { Metadata } from "next";
import HeroSection from "@/components/hero";
import { getActiveUserAction } from "@/actions/user-action";
import { getActiveSkillsAction } from "@/actions/skill-action";
import { getActiveProjectsAction } from "@/actions/project-action";
import { getActiveCategoriesAction } from "@/actions/category-action";
import { getActiveUser } from "@/lib/services/user-service";
import { SITE_URL, serializeJsonLd, truncateDescription } from "@/lib/seo";
import Projects from "@/components/projects";
import About from "@/components/about";
import SkillsSection from "@/components/skills-section";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const user = await getActiveUser();
    const title = `${user.name} — ${user.job_title}`;
    const description = truncateDescription(
      user.hero_description || user.about_description,
      160
    );

    return {
      title: { absolute: title },
      description,
      alternates: {
        canonical: "/",
      },
      openGraph: {
        type: "profile",
        url: SITE_URL,
        title,
        description,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    };
  } catch {
    return {
      alternates: { canonical: "/" },
    };
  }
}

const page = async () => {
  const [user, skills, projects, projectCategories, skillCategories] = await Promise.all([
    getActiveUserAction(),
    getActiveSkillsAction(),
    getActiveProjectsAction(),
    getActiveCategoriesAction("project"),
    getActiveCategoriesAction("skill"),
  ]);

  const featuredProjects = [...projects]
    .sort((a, b) => a.sort_order - b.sort_order)
    .slice(0, 3);

  const sameAs = [user.github_url, user.linkedin_url].filter(Boolean);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: user.name,
        description: truncateDescription(user.hero_description, 160),
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: user.name,
        jobTitle: user.job_title,
        description: truncateDescription(user.about_description || user.hero_description, 300),
        url: SITE_URL,
        ...(user.picture_url ? { image: user.picture_url } : {}),
        ...(sameAs.length > 0 ? { sameAs } : {}),
        ...(skills.length > 0 ? { knowsAbout: skills.map((s) => s.name) } : {}),
      },
    ],
  };

  return (
    <div className="flex flex-col gap-10 md:gap-24 relative overflow-hidden pb-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      {/* Background glow effects */}
      <div className="absolute top-0 inset-x-0 h-[600px] bg-gradient-to-b from-[#38bdf8]/10 via-transparent to-transparent pointer-events-none -z-10 blur-3xl opacity-60" />

      <HeroSection user={user} skills={skills} />
      <Projects projects={featuredProjects} categories={projectCategories} />
      <SkillsSection skills={skills} categories={skillCategories} />
      <About title={user.about_title} description={user.about_description} />
    </div>
  );
};

export default page;

