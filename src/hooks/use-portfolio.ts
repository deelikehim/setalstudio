import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fallbackItems, toItem, type PortfolioItem } from "@/lib/portfolio";

export function usePortfolio(): PortfolioItem[] {
  const { data } = useQuery({
    queryKey: ["portfolio", "public"],
    queryFn: async () => {
      const { data, error } = await supabase.from("portfolio_projects").select("*").eq("is_published", true);
      if (error) throw error;
      return data.map(toItem);
    },
    staleTime: 60_000,
  });
  return data ?? fallbackItems;
}
