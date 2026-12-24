"use client";

import {
  Activity,
  About,
  Achievements,
  Contact,
  Experience,
  Footer,
  Hero,
  Skills,
} from "@/components";
import { useSyncExternalStore } from "react";
import ScrollRevealObserver from "@/components/ScrollRevealObserver";
import ThemeNavbar from "@/components/ThemeNavbar";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  subscribeToTheme,
} from "@/lib/theme";

function ThemeActivity() {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  return <Activity theme={theme} />;
}

export default function Home({ initialBlogOpen = false }) {
  return (
    <div className="page homePage">
      <main className="container">
        <ScrollRevealObserver />
        <Hero initialBlogOpen={initialBlogOpen} />
        <About />
        <Experience />
        <Achievements />
        <ThemeActivity />
        <Skills />
        <Contact />
        <Footer />
      </main>
      <ThemeNavbar />
    </div>
  );
}
