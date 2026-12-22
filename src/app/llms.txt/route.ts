import { getActiveUser } from "@/lib/services/user-service";
import { getActiveSkills } from "@/lib/services/skills-service";
import { getActiveProjects } from "@/lib/services/project-service";
import { getActiveCategories } from "@/lib/services/category-service";
import { getActiveExperiences } from "@/lib/services/experience-service";
import { getActiveEducation } from "@/lib/services/education-service";
import { getActiveCourses } from "@/lib/services/course-service";
import { SITE_URL } from "@/lib/seo";
import { Project } from "@/lib/models/project";
import { Experience } from "@/lib/models/experience";
import { Education } from "@/lib/models/education";
import { Course } from "@/lib/models/course";

export async function GET() {
  try {
    const [
      user,
      skills,
      rawProjects,
      skillCategories,
      projectCategories,
      experiences,
      education,
      courses,
    ] = await Promise.all([
      getActiveUser(),
      getActiveSkills(),
      getActiveProjects(),
      getActiveCategories("skill"),
      getActiveCategories("project"),
      getActiveExperiences(),
      getActiveEducation(),
      getActiveCourses(),
    ]);

    const projects = ([...rawProjects] as Project[]).sort(
      (a, b) => a.sort_order - b.sort_order
    );

    const lines: string[] = [
      `# ${user.name}`,
      "",
      `> ${user.job_title} — ${user.hero_description.replace(/\s+/g, " ").trim()}`,
      "",
      "## Pages",
      `- [Home](${SITE_URL}/): Overview, featured projects, skills, and bio`,
      `- [About](${SITE_URL}/about): Full background, capabilities, experience, education, and certifications`,
      `- [Projects](${SITE_URL}/projects): Complete project catalog and GitHub stats`,
      "",
      "## Links",
      `- Portfolio: ${SITE_URL}`,
      ...(user.github_url ? [`- GitHub: ${user.github_url}`] : []),
      ...(user.linkedin_url ? [`- LinkedIn: ${user.linkedin_url}`] : []),
      ...(user.resume_url ? [`- Resume: ${user.resume_url}`] : []),
      `- Contact: ${SITE_URL}/#contact`,
      "",
      "## About",
      user.about_title,
      "",
      user.about_description,
    ];

    if (skills.length > 0) {
      lines.push("", "## Skills");
      const byCategory = new Map<number | null, string[]>();
      for (const skill of skills) {
        const key = skill.category_id ?? null;
        const list = byCategory.get(key) ?? [];
        list.push(skill.name);
        byCategory.set(key, list);
      }

      const sortedSkillCats = [...skillCategories].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      );
      for (const cat of sortedSkillCats) {
        const items = byCategory.get(cat.id ?? null);
        if (items && items.length > 0) {
          lines.push(`- **${cat.name}:** ${items.join(", ")}`);
          byCategory.delete(cat.id ?? null);
        }
      }
      const uncategorized = [...byCategory.values()].flat();
      if (uncategorized.length > 0) {
        lines.push(`- **Other:** ${uncategorized.join(", ")}`);
      }
    }

    if (experiences && experiences.length > 0) {
      lines.push("", "## Experience");
      for (const exp of experiences as Experience[]) {
        const period = exp.period || [exp.start_date, exp.end_date || "Present"].join(" – ");
        lines.push(`- **${exp.role}** at ${exp.company} (${period}): ${exp.description.replace(/\s+/g, " ").trim()}`);
      }
    }

    if (education && education.length > 0) {
      lines.push("", "## Education");
      for (const edu of education as Education[]) {
        const details = [edu.degree, edu.period, edu.location, edu.grade]
          .filter(Boolean)
          .join(" · ");
        lines.push(`- **${edu.institution}**${details ? ` — ${details}` : ""}`);
      }
    }

    if (courses && courses.length > 0) {
      lines.push("", "## Courses & Certifications");
      for (const course of courses as Course[]) {
        const meta = [course.provider, course.year, course.type].filter(Boolean).join(" · ");
        const cert = course.certificate_url ? ` ([Certificate](${course.certificate_url}))` : "";
        lines.push(`- **${course.title}** (${meta})${cert}`);
      }
    }

    if (projects.length > 0) {
      const catNames = new Map(projectCategories.map((c) => [c.id, c.name]));
      lines.push("", "## Projects");
      for (const project of projects) {
        const cat = project.category_id ? catNames.get(project.category_id) : undefined;
        const meta = [
          project.year,
          project.role,
          project.client,
          cat,
          project.status.replace(/_/g, " "),
        ]
          .filter(Boolean)
          .join(" · ");
        const links = [
          project.live_url ? `[Live Demo](${project.live_url})` : null,
          project.github_url ? `[GitHub](${project.github_url})` : null,
        ]
          .filter(Boolean)
          .join(" | ");
        lines.push(
          `### ${project.title}`,
          `${meta}`,
          project.description.replace(/\s+/g, " ").trim(),
          `- Tech: ${project.technologies}`,
          ...(links ? [`- Links: ${links}`] : []),
          ""
        );
      }
    }

    return new Response(lines.join("\n").trim() + "\n", {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("Failed to generate llms.txt:", error);
    return new Response(
      `# Zaid Alradaideh\n\nPortfolio: ${SITE_URL}\n- [About](${SITE_URL}/about)\n- [Projects](${SITE_URL}/projects)\n`,
      {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
        },
      }
    );
  }
}
