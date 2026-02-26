import Hero from "@/components/Hero";
import FeaturedCourses from "@/components/FeaturedCourses";
import LearningPaths from "@/components/LearningPaths";
import Benefits from "@/components/Benefits";
import TeacherHighlights from "@/components/TeacherHighlights";
import Testimonials from "@/components/Testimonials";
import UpcomingLivePrograms from "@/components/UpcomingLivePrograms";
import CTA from "@/components/CTA";

export default function Home() {
  return (
    <main>
      <Hero />
      <FeaturedCourses />
      <LearningPaths />
      <Benefits />
      <TeacherHighlights />
      <Testimonials />
      <UpcomingLivePrograms />
      <CTA />
    </main>
  );
}
