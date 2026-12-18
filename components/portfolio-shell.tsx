"use client";

import { useState } from "react";
import { PortfolioAssistant } from "@/components/chat/portfolio-assistant";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { ScrollProgressBar } from "@/components/motion/primitives";
import { ContactSection } from "@/components/sections/contact";
import { CoursesSection } from "@/components/sections/courses";
import { ExperienceSection } from "@/components/sections/experience";
import { HeroSection } from "@/components/sections/hero";
import { ProjectModal } from "@/components/sections/project-modal";
import { ProjectsSection } from "@/components/sections/projects";
import { SkillsSection } from "@/components/sections/skills";
import type { Project } from "@/data/portfolio";
import type { DynamicPortfolioData } from "@/lib/portfolio-queries";

export function PortfolioShell({ data }: { data: DynamicPortfolioData }) {
  const [activeSkillFilter, setActiveSkillFilter] = useState<string | null>(
    null,
  );
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Debug: Log received data
  console.log("[PortfolioShell] Received data:", {
    profileName: data.profile.name,
    projectCount: data.projects.length,
    skillCategoryCount: data.skillCategories.length,
    experienceCount: data.experience.length,
    courseCount: data.courses.length,
    source: data.source,
    firstProject: data.projects[0]?.title,
  });

  const handleSelectSkill = (skillName: string) => {
    setActiveSkillFilter((prev) =>
      prev?.toLowerCase() === skillName.toLowerCase() ? null : skillName,
    );
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      <ScrollProgressBar />
      <Navbar profile={data.profile} />
      <main className="flex-1">
        <HeroSection
          profile={data.profile}
          projects={data.projects}
          courses={data.courses}
          experience={data.experience}
        />
        <ProjectsSection
          projects={data.projects}
          activeSkillFilter={activeSkillFilter}
          onClearSkillFilter={() => setActiveSkillFilter(null)}
          onOpenProject={setSelectedProject}
        />
        <SkillsSection
          skillCategories={data.skillCategories}
          projects={data.projects}
          activeSkillFilter={activeSkillFilter}
          onSelectSkill={handleSelectSkill}
        />
        <ExperienceSection experience={data.experience} />
        <CoursesSection courses={data.courses} />
        <ContactSection profile={data.profile} />
      </main>
      <Footer profile={data.profile} />
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
      <PortfolioAssistant
        ownerName={data.profile.name}
        projects={data.projects}
        onOpenProject={setSelectedProject}
      />
    </div>
  );
}
