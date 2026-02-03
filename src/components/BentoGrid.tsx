import { useEffect, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { supabase } from '../lib/supabase';
import CompanyCard from './CompanyCard';

interface Challenge {
  id: string;
  company_id: string;
  company_name: string;
  challenge_name: string;
  link: string;
  deadline: string;
  status: 'open' | 'closed';
  created_at: string;
  updated_at: string;
  last_checked: string;
}

interface Company {
  id: string;
  name: string;
  tier: 'high' | 'medium' | 'low';
  logo_url: string | null;
  challenges?: Challenge[];
  last_hunted?: string;
}

interface BentoGridProps {
  initialCompanies: Company[];
}

export default function BentoGrid({ initialCompanies }: BentoGridProps) {
  const [companies, setCompanies] = useState<Company[]>(initialCompanies);

  useEffect(() => {
    // Set up Supabase Realtime for challenges
    const channel = supabase
      .channel('challenges-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'challenges',
        },
        async (payload: any) => {
          console.log('Challenge update received:', payload);
          
          // Refetch companies data when challenges change
          const { data } = await supabase
            .from('companies')
            .select(`
              *,
              challenges:challenges(*)
            `)
            .order('tier', { ascending: true });

          if (data) {
            setCompanies(data);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Calculate grid span with random sizes for visual variety
  const getGridSpan = (index: number) => {
    // Create predictable but random-looking pattern based on index
    const patterns = [
      'col-span-1 row-span-1', // Small
      'col-span-2 row-span-1', // Wide
      'col-span-1 row-span-2', // Tall
      'col-span-2 row-span-2', // Large
      'col-span-1 row-span-1', // Small
      'col-span-1 row-span-1', // Small
    ];
    return patterns[index % patterns.length];
  };

  return (
    <>
      <LayoutGroup>
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 auto-rows-[180px] max-h-[calc(100vh-12rem)] overflow-hidden"
        >
          <AnimatePresence mode="popLayout">
            {companies.map((company: Company, index: number) => (
              <motion.div
                key={company.id}
                layout
                layoutId={company.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{
                  layout: {
                    type: 'spring',
                    stiffness: 300,
                    damping: 30,
                  },
                }}
                className={getGridSpan(index)}
              >
                <CompanyCard company={company} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </LayoutGroup>
    </>
  );
}
