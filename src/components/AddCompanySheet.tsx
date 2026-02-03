import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';

interface AddCompanySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AddCompanySheet({ open, onOpenChange }: AddCompanySheetProps) {
  const [companyName, setCompanyName] = useState('');
  const [url, setUrl] = useState('');
  const [tier, setTier] = useState<'high' | 'medium' | 'low'>('medium');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus('idle');

    try {
      const response = await fetch('/api/company/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          companyName,
          url,
          tier,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage(`Success! Found ${data.challengesFound} challenges. The grid will update in seconds.`);
        setTimeout(() => {
          onOpenChange(false);
          resetForm();
        }, 3000);
      } else {
        setStatus('error');
        setMessage(data.error || 'Failed to add company');
      }
    } catch (error) {
      setStatus('error');
      setMessage('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCompanyName('');
    setUrl('');
    setTier('medium');
    setStatus('idle');
    setMessage('');
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Add New Company</SheetTitle>
          <SheetDescription>
            Enter the company details and a URL to scrape for hackathons. The system will
            extract challenges in under 5 seconds.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="company-name">Company Name *</Label>
            <Input
              id="company-name"
              type="text"
              placeholder="e.g., Google, Microsoft"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="url">Target URL *</Label>
            <Input
              id="url"
              type="url"
              placeholder="https://example.com/hackathons"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              disabled={loading}
            />
            <p className="text-xs text-zinc-500">
              LinkedIn post, Devfolio page, or company careers page
            </p>
          </div>

          <div className="space-y-2">
            <Label>Company Tier</Label>
            <div className="grid grid-cols-3 gap-2">
              {(['high', 'medium', 'low'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTier(t)}
                  disabled={loading}
                  className={`
                    py-2 px-3 rounded-lg border text-sm font-medium transition-all
                    ${
                      tier === t
                        ? 'bg-purple-500/20 border-purple-500 text-purple-300'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-600'
                    }
                    disabled:opacity-50
                  `}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-500">
              High tier companies get larger grid blocks
            </p>
          </div>

          <AnimatePresence mode="wait">
            {status !== 'idle' && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={`
                  p-4 rounded-lg flex items-start gap-3
                  ${status === 'success' ? 'bg-green-500/10 border border-green-500/30' : ''}
                  ${status === 'error' ? 'bg-red-500/10 border border-red-500/30' : ''}
                `}
              >
                {status === 'success' && <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />}
                {status === 'error' && <XCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />}
                <p className={`text-sm ${status === 'success' ? 'text-green-300' : 'text-red-300'}`}>
                  {message}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Scraping...
                </>
              ) : (
                'Add & Scrape'
              )}
            </Button>
          </div>
        </form>

        <div className="mt-8 pt-6 border-t border-zinc-800">
          <h4 className="text-sm font-medium text-white mb-3">How it works:</h4>
          <ol className="space-y-2 text-xs text-zinc-400">
            <li className="flex gap-2">
              <span className="text-purple-400">1.</span>
              <span>We scrape the URL using Firecrawl's headless browser</span>
            </li>
            <li className="flex gap-2">
              <span className="text-purple-400">2.</span>
              <span>Gemini 1.5 Flash extracts challenge data into structured JSON</span>
            </li>
            <li className="flex gap-2">
              <span className="text-purple-400">3.</span>
              <span>Challenges are inserted into Supabase and broadcast via Realtime</span>
            </li>
            <li className="flex gap-2">
              <span className="text-purple-400">4.</span>
              <span>Your Bento Grid updates instantly with zero page refresh</span>
            </li>
          </ol>
        </div>
      </SheetContent>
    </Sheet>
  );
}
