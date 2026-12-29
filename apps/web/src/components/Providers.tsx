'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ThemeProvider } from './ThemeProvider';
import { SidebarProvider } from './ui/sidebar';
import { TooltipProvider } from './ui/tooltip';

type Props = {
  children: ReactNode;
  sidebarDefaultOpen?: boolean;
};

const Providers = ({ children, sidebarDefaultOpen }: Props) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
      }),
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem={true}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <SidebarProvider defaultOpen={sidebarDefaultOpen}>
            {children}
          </SidebarProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default Providers;
