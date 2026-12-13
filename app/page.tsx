import { PortfolioShell } from "@/components/portfolio-shell";
import { getPortfolioData } from "@/lib/portfolio-queries";

  export default async function Home() {
    const data = await getPortfolioData();
    return <PortfolioShell data={data} />;
  }
