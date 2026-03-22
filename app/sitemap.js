import { publicApi } from '@/lib/publicApi';

export default async function sitemap() {
  const baseUrl = 'https://krishnachetana.in';

  // Securely fetch dynamic data for SEO mapping
  let courses = [];
  let teachers = [];
  try {
      courses = await publicApi.getCourses();
      teachers = await publicApi.getTeachers();
  } catch (err) {
      console.error("Sitemap generation error:", err);
  }

  const courseUrls = (courses || []).map((course) => ({
    url: `${baseUrl}/courses/${course.slug}`,
    lastModified: course.created_at ? new Date(course.created_at) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const teacherUrls = (teachers || []).map((teacher) => ({
    url: `${baseUrl}/teachers/${teacher.slug}`,
    lastModified: teacher.created_at ? new Date(teacher.created_at) : new Date(),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/courses`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/teachers`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/library`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/paths`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    ...courseUrls,
    ...teacherUrls,
  ];
}
