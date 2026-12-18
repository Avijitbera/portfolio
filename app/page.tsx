import { PortfolioShell } from "@/components/portfolio-shell";
import { getPortfolioData } from "@/lib/portfolio-queries";

export default async function Home() {
  const data = await getPortfolioData();
  
  console.log("[page.tsx] Portfolio data fetched:", {
    profileName: data.profile.name,
    projectCount: data.projects.length,
    source: data.source,
  });
  
  return <PortfolioShell data={data} />;
}
