import { useState, useEffect } from 'react';
import BentoGrid from './BentoGrid';
import AddCompanySheet from './AddCompanySheet';
import ManualHunt from './ManualHunt';
import { ToastContainer, useToast } from './Toast';

interface Company {
  id: string;
  name: string;
  tier: 'high' | 'medium' | 'low';
  logo_url: string | null;
  challenges?: any[];
  last_hunted?: string;
}

interface DashboardClientProps {
  initialCompanies: Company[];
}

export default function DashboardClient({ initialCompanies }: DashboardClientProps) {
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const { toasts, addToast, removeToast } = useToast();

  // Listen for add company button click
  useEffect(() => {
    const addButton = document.getElementById('add-company-btn');
    if (addButton) {
      addButton.addEventListener('click', () => setIsAddSheetOpen(true));
    }
  }, []);

  return (
    <>
      <BentoGrid initialCompanies={initialCompanies} />
      <AddCompanySheet
        open={isAddSheetOpen}
        onOpenChange={setIsAddSheetOpen}
      />
      <ManualHunt />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </>
  );
}
