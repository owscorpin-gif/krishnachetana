import { supabase } from '@/lib/supabase';

export async function generateMetadata({ params }) {
  const { slug } = params;
  try {
    const { data: teacher } = await supabase
      .from('teachers')
      .select('name, bio, image')
      .eq('slug', slug)
      .single();
      
    if (!teacher) return { title: 'Teacher Not Found' };
    
    return {
      title: teacher.name,
      description: teacher.bio || `Learn with ${teacher.name} at Krishna Chetana.`,
      openGraph: {
        title: teacher.name,
        description: teacher.bio || `Learn with ${teacher.name} at Krishna Chetana.`,
        images: teacher.image ? [{ url: teacher.image }] : [],
      }
    };
  } catch (err) {
    return { title: 'Teacher Profile' };
  }
}

export default function TeacherSlugLayout({ children }) {
  return children;
}
