import { motion } from 'framer-motion';
import { ExternalLink, Calendar, Trophy } from 'lucide-react';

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
}

interface CompanyCardProps {
  company: Company;
}

export default function CompanyCard({ company }: CompanyCardProps) {
  const openChallenges = company.challenges?.filter((c) => c.status === 'open') || [];
  const latestChallenge = company.challenges?.[0];
  
  // Check if updated in last 24 hours
  const isLive = latestChallenge 
    ? (Date.now() - new Date(latestChallenge.updated_at).getTime()) < 24 * 60 * 60 * 1000
    : false;


  return (
    <motion.div
      className="relative h-full w-full border border-red-700 bg-red-600 overflow-hidden"
      whileHover={{ scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      {/* Live Indicator */}
      {isLive && (
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          <motion.div
            className="w-2 h-2 rounded-full bg-green-500"
            animate={{
              scale: [1, 1.2, 1],
              opacity: [1, 0.7, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <span className="text-xs text-green-400 font-medium">LIVE</span>
        </div>
      )}

      {/* Card Content */}
      <div className="p-6 h-full flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-white mb-2">{company.name}</h3>
            <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-medium border border-red-500 bg-red-700 text-red-100">
              <Trophy className="w-3 h-3" />
              {company.tier.toUpperCase()} TIER
            </div>
          </div>
        </div>

        {/* Challenges */}
        <div className="flex-1 overflow-y-auto space-y-3 mb-4 custom-scrollbar">
          {openChallenges.length > 0 ? (
            openChallenges.map((challenge) => (
              <motion.a
                key={challenge.id}
                href={challenge.link}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-3 bg-red-700 border border-red-800 hover:border-red-500 transition-all group/link"
                whileHover={{ x: 4 }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate group-hover/link:text-white transition-colors">
                      {challenge.challenge_name}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-red-200">
                      <Calendar className="w-3 h-3" />
                      <span>
                        {new Date(challenge.deadline).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-red-200 group-hover/link:text-white flex-shrink-0" />
                </div>
              </motion.a>
            ))
          ) : (
            <div className="flex items-center justify-center h-24 text-red-100 text-sm">
              No active challenges
            </div>
          )}
        </div>

        {/* Footer Stats */}
        <div className="flex items-center justify-between text-xs text-red-100 pt-3 border-t border-red-800">
          <span>{openChallenges.length} Active</span>
          <span>{company.challenges?.length || 0} Total</span>
        </div>
      </div>
    </motion.div>
  );
}
