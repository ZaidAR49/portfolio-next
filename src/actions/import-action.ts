"use server";
import { checkAuth } from "@/lib/auth";
import { cookies } from "next/headers";
import { addUser, getActiveUser } from "@/lib/services/user-service";
import {
    addProject,
    getProjectsByUserId,
    getActiveProjects,
    getProjectById,
    reorderProjects,
} from "@/lib/services/project-service";
import {
    addCategory,
    getCategoriesByUserId,
    getCategoryById,
} from "@/lib/services/category-service";
import {
    addSkill,
    getSkillsByUserId,
    getActiveSkills,
    getSkillById,
} from "@/lib/services/skills-service";
import {
    addExperience,
    getExperiencesByUserId,
    getActiveExperiences,
    getExperienceById,
} from "@/lib/services/experience-service";
import { parsePeriodToDates } from "@/lib/utils/experience-date";
import {
    addCourse,
    getCoursesByUserId,
    getActiveCourses,
    getCourseById,
    reorderCourses,
} from "@/lib/services/course-service";
import {
    addEducation,
    getEducationByUserId,
    getActiveEducation,
    getEducationById,
    reorderEducation,
} from "@/lib/services/education-service";
import { revalidatePath, updateTag } from "next/cache";

export async function importDataAction(data: any) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('auth_code')?.value;
        if (!token) {
            return { success: false, message: "Unauthorized", status: 401 };
        }
        const auth = await checkAuth(token);
        if (!auth) {
            return { success: false, message: "Unauthorized", status: 401 };
        }
        if (!data.user || !data.projects || !data.skills || !data.experiences) {
            throw new Error("Invalid import data format.");
        }
        const newUserToInsert = {
            name: data.user.name,
            job_title: data.user.job_title,
            email: data.user.email,
            hero_description: data.user.hero_description,
            about_description: data.user.about_description,
            capabilities_description: data.user.capabilities_description,
            about_title: data.user.about_title,
            linkedin_url: data.user.linkedin_url,
            github_url: data.user.github_url,
            resume_url: data.user.resume_url,
            picture_url: data.user.picture_url,
            portfolio_name: data.user.portfolio_name,
            is_active: false
        };
        let newUserId: number;
        try {
            const newUser = await addUser(newUserToInsert);
            newUserId = newUser.id;
        } catch (error) {
            console.error("Error adding user:", error);
            throw new Error("Failed to add user.");
        }

        // 2. Prepare and add categories (if present in export)
        const categoryIdMap = new Map<number, number>();
        const categoryNameMap = new Map<string, number>();

        if (Array.isArray(data.categories)) {
            for (const cat of data.categories) {
                if (cat && typeof cat.name === 'string' && cat.name.trim()) {
                    try {
                        const catType = cat.type ?? "project";
                        const created = await addCategory(
                            cat.name.trim(),
                            newUserId,
                            catType,
                            cat.sort_order ?? 0
                        );
                        if (cat.id !== undefined && cat.id !== null && created.id) {
                            categoryIdMap.set(cat.id, created.id);
                        }
                        if (created.id) {
                            categoryNameMap.set(`${catType}:${cat.name.trim().toLowerCase()}`, created.id);
                            categoryNameMap.set(cat.name.trim().toLowerCase(), created.id);
                        }
                    } catch (catErr) {
                        console.error("Error adding category during import:", catErr);
                    }
                }
            }
        }

        // 3. Prepare and add projects (mapping old category IDs to new category IDs)
        if (Array.isArray(data.projects)) {
            for (const proj of data.projects) {
                let targetCategoryId: number | null = null;
                if (proj.category_id !== undefined && proj.category_id !== null) {
                    if (categoryIdMap.has(proj.category_id)) {
                        targetCategoryId = categoryIdMap.get(proj.category_id)!;
                    }
                }
                if (!targetCategoryId && proj.category_name) {
                    const lookupKey = `project:${proj.category_name.toLowerCase().trim()}`;
                    if (categoryNameMap.has(lookupKey)) {
                        targetCategoryId = categoryNameMap.get(lookupKey)!;
                    } else if (categoryNameMap.has(proj.category_name.toLowerCase().trim())) {
                        targetCategoryId = categoryNameMap.get(proj.category_name.toLowerCase().trim())!;
                    }
                }

                const newProj = {
                    user_id: newUserId,
                    title: proj.title,
                    client: proj.client,
                    role: proj.role,
                    year: proj.year,
                    status: proj.status,
                    sort_order: proj.sort_order,
                    description: proj.description,
                    github_url: proj.github_url,
                    live_url: proj.live_url || null,
                    technologies: proj.technologies,
                    images: proj.images,
                    category_id: targetCategoryId,
                };
                try {
                    await addProject(newProj);
                } catch (error) {
                    console.error("Error adding project:", error);
                    throw new Error("Failed to add project.");
                }
            }
            await reorderProjects(newUserId);
        }

        // 4. Prepare and add skills (mapping old category IDs to new category IDs)
        if (Array.isArray(data.skills)) {
            for (const skill of data.skills) {
                let targetCategoryId: number | null = null;
                if (skill.category_id !== undefined && skill.category_id !== null) {
                    if (categoryIdMap.has(skill.category_id)) {
                        targetCategoryId = categoryIdMap.get(skill.category_id)!;
                    }
                }
                if (!targetCategoryId && skill.category_name) {
                    const lookupKey = `skill:${skill.category_name.toLowerCase().trim()}`;
                    if (categoryNameMap.has(lookupKey)) {
                        targetCategoryId = categoryNameMap.get(lookupKey)!;
                    } else if (categoryNameMap.has(skill.category_name.toLowerCase().trim())) {
                        targetCategoryId = categoryNameMap.get(skill.category_name.toLowerCase().trim())!;
                    }
                }

                const newSkill = {
                    user_id: newUserId,
                    name: skill.name,
                    category_id: targetCategoryId,
                    type: skill.type,
                };
                try {
                    await addSkill(newSkill);
                } catch (error) {
                    console.error("Error adding skill:", error);
                    throw new Error("Failed to add skill.");
                }
            }
        }

        // 5. Prepare and add experiences
        if (Array.isArray(data.experiences)) {
            for (const exp of data.experiences) {
                const parsedDates = !exp.start_date ? parsePeriodToDates(exp.period) : null;
                const newExp = {
                    user_id: newUserId,
                    role: exp.role,
                    period: exp.period,
                    start_date: exp.start_date || parsedDates?.start_date || "",
                    end_date: exp.end_date !== undefined ? exp.end_date : (parsedDates?.end_date ?? null),
                    description: exp.description,
                    company: exp.company,
                };
                try {
                    await addExperience(newExp);
                } catch (error) {
                    console.error("Error adding experience:", error);
                    throw new Error("Failed to add experience.");
                }
            }
        }

        // 6. Prepare and add courses
        if (Array.isArray(data.courses)) {
            for (const course of data.courses) {
                const newCourse = {
                    user_id: newUserId,
                    title: course.title,
                    provider: course.provider,
                    credential_id: course.credential_id,
                    certificate_url: course.certificate_url,
                    description: course.description,
                    sort_order: course.sort_order,
                    year: course.year,
                    type: course.type,
                    hours: course.hours,
                };
                try {
                    await addCourse(newCourse);
                } catch (error) {
                    console.error("Error adding course:", error);
                    throw new Error("Failed to add course.");
                }
            }
        }

        // 7. Prepare and add education
        if (Array.isArray(data.education)) {
            for (const edu of data.education) {
                const newEdu = {
                    user_id: newUserId,
                    institution: edu.institution,
                    degree: edu.degree,
                    period: edu.period,
                    grade: edu.grade,
                    location: edu.location,
                    description: edu.description,
                    sort_order: edu.sort_order,
                };
                try {
                    await addEducation(newEdu);
                } catch (error) {
                    console.error("Error adding education:", error);
                    throw new Error("Failed to add education.");
                }
            }
        }

        updateTag("users");
        updateTag("categories");
        updateTag("projects");
        updateTag("skills");
        updateTag("experiences");
        updateTag("courses");
        updateTag("education");

        revalidatePath("/");
        revalidatePath("/projects");
        revalidatePath("/dashboard");

        return { success: true, message: "Data imported successfully!" };
    } catch (error) {
        console.error("Error importing data:", error);
        throw new Error("Failed to import user data.");
    }
}

export async function getItemsFromPortfolioAction(sourceUserId: number, entityType: 'courses' | 'projects' | 'education' | 'experience' | 'skills') {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_code')?.value;
    if (!token) return [];
    
    const auth = await checkAuth(token);
    if (!auth) return [];

    try {
        if (entityType === 'courses') return await getCoursesByUserId(sourceUserId);
        if (entityType === 'projects') return await getProjectsByUserId(sourceUserId);
        if (entityType === 'skills') return await getSkillsByUserId(sourceUserId);
        if (entityType === 'education') return await getEducationByUserId(sourceUserId);
        if (entityType === 'experience') return await getExperiencesByUserId(sourceUserId);
        return [];
    } catch (e) {
        console.error("Error fetching items:", e);
        return [];
    }
}

export async function importEntityFromPortfolioAction(recordId: number, entityType: 'courses' | 'projects' | 'education' | 'experience' | 'skills') {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('auth_code')?.value;
        if (!token) return { success: false, message: "Unauthorized", status: 401 };
        
        const auth = await checkAuth(token);
        if (!auth) return { success: false, message: "Unauthorized", status: 401 };

        const activeUserResult = await getActiveUser();
        if (!activeUserResult) {
            return { success: false, message: "No active user found." };
        }
        const activeUserId = activeUserResult.id;

        if (entityType === 'courses') {
            const res = await getCourseById(recordId);
            const course = res?.[0];
            if (!course) return { success: false, message: "Course not found." };
            const activeCourses = await getActiveCourses();
            const exists = activeCourses.some((ac: any) => ac.title === course.title);
            if (exists) return { success: false, message: `Course "${course.title}" already exists.` };
            const newCourse = { ...course, user_id: activeUserId };
            delete newCourse.id;
            delete newCourse.users; // remove join data if any
            await addCourse(newCourse);
            await reorderCourses(activeUserId);
        } else if (entityType === 'projects') {
            const res = await getProjectById(recordId);
            const proj = res?.[0];
            if (!proj) return { success: false, message: "Project not found." };
            const activeProjects = await getActiveProjects();
            const exists = activeProjects.some((ap: any) => ap.title === proj.title);
            if (exists) return { success: false, message: `Project "${proj.title}" already exists.` };

            // Reconcile category for imported project
            let reconciledCategoryId: number | null = null;
            if (proj.category_id) {
                try {
                    const sourceCategory = await getCategoryById(proj.category_id);
                    if (sourceCategory && sourceCategory.name) {
                        const activeCategories = await getCategoriesByUserId(activeUserId, "project");
                        const existingCategory = activeCategories.find(
                            (c: any) => c.name.toLowerCase().trim() === sourceCategory.name.toLowerCase().trim()
                        );
                        if (existingCategory) {
                            reconciledCategoryId = existingCategory.id ?? null;
                        } else {
                            const created = await addCategory(
                                sourceCategory.name.trim(),
                                activeUserId,
                                sourceCategory.type ?? "project",
                                sourceCategory.sort_order ?? 0
                            );
                            reconciledCategoryId = created.id ?? null;
                        }
                    }
                } catch (catErr) {
                    console.error("Error reconciling category for imported project:", catErr);
                    reconciledCategoryId = null;
                }
            }

            const newProj = {
                ...proj,
                user_id: activeUserId,
                category_id: reconciledCategoryId,
            };
            delete newProj.id;
            delete newProj.users;
            await addProject(newProj);
            await reorderProjects(activeUserId);
        } else if (entityType === 'skills') {
            const skill = await getSkillById(recordId);
            if (!skill) return { success: false, message: "Skill not found." };
            const activeSkills = await getActiveSkills();
            const exists = activeSkills.some((as: any) => as.name.toLowerCase().trim() === skill.name.toLowerCase().trim());
            if (exists) return { success: false, message: `Skill "${skill.name}" already exists.` };

            // Reconcile category for imported skill
            let reconciledCategoryId: number | null = null;
            if (skill.category_id) {
                try {
                    const sourceCategory = await getCategoryById(skill.category_id);
                    if (sourceCategory && sourceCategory.name) {
                        const activeCategories = await getCategoriesByUserId(activeUserId, "skill");
                        const existingCategory = activeCategories.find(
                            (c: any) => c.name.toLowerCase().trim() === sourceCategory.name.toLowerCase().trim()
                        );
                        if (existingCategory) {
                            reconciledCategoryId = existingCategory.id ?? null;
                        } else {
                            const created = await addCategory(
                                sourceCategory.name.trim(),
                                activeUserId,
                                sourceCategory.type ?? "skill",
                                sourceCategory.sort_order ?? 0
                            );
                            reconciledCategoryId = created.id ?? null;
                        }
                    }
                } catch (catErr) {
                    console.error("Error reconciling category for imported skill:", catErr);
                    reconciledCategoryId = null;
                }
            }

            const newSkill = {
                ...skill,
                user_id: activeUserId,
                category_id: reconciledCategoryId,
            };
            delete newSkill.id;
            delete (newSkill as any).users;
            await addSkill(newSkill);
        } else if (entityType === 'education') {
            const res = await getEducationById(recordId);
            const edu = res?.[0];
            if (!edu) return { success: false, message: "Education not found." };
            const activeEdu = await getActiveEducation();
            const exists = activeEdu.some((ae: any) => ae.institution === edu.institution && ae.degree === edu.degree);
            if (exists) return { success: false, message: `Education "${edu.degree} at ${edu.institution}" already exists.` };
            const newEdu = { ...edu, user_id: activeUserId };
            delete newEdu.id;
            delete newEdu.users;
            await addEducation(newEdu);
            await reorderEducation(activeUserId);
        } else if (entityType === 'experience') {
            const res = await getExperienceById(recordId);
            const exp = res?.[0];
            if (!exp) return { success: false, message: "Experience not found." };
            const activeExp = await getActiveExperiences();
            const exists = activeExp.some((ae: any) => ae.company === exp.company && ae.role === exp.role);
            if (exists) return { success: false, message: `Experience "${exp.role} at ${exp.company}" already exists.` };
            const newExp = { ...exp, user_id: activeUserId };
            delete newExp.id;
            delete newExp.users;
            await addExperience(newExp);
        } else {
            return { success: false, message: "Invalid entity type for import." };
        }

        updateTag("categories");
        updateTag("projects");
        updateTag("skills");
        updateTag("courses");
        updateTag("education");
        updateTag("experiences");

        revalidatePath("/");
        revalidatePath("/about");
        revalidatePath("/projects");
        revalidatePath("/dashboard");
        return { success: true, message: `${entityType} imported successfully!` };
    } catch (error: any) {
        console.error("Error importing entity:", error);
        return { success: false, message: error.message || "Failed to import." };
    }
}

