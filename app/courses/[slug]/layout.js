import { createClient } from '@/lib/supabase/server';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const supabase = await createClient();
  try {
    const { data: course } = await supabase
      .from('courses')
      .select('title, short_description, image_url')
      .eq('slug', slug)
      .single();
      
    if (!course) return { title: 'Course Not Found' };
    
    return {
      title: course.title,
      description: course.short_description || `Join ${course.title} at Krishna Chetana.`,
      openGraph: {
        title: course.title,
        description: course.short_description || `Join ${course.title} at Krishna Chetana.`,
        images: course.image_url ? [{ url: course.image_url }] : [],
      }
    };
  } catch (err) {
    return { title: 'Course' };
  }
}

export default function CourseSlugLayout({ children }) {
  return children;
}
